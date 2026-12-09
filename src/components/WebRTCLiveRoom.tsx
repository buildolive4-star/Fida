import React, { useEffect, useRef, useState } from 'react';
import {
  Circle,
  Download,
  ExternalLink,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Radio,
  RefreshCw,
  Send,
  Square,
  Users,
  Video,
  VideoOff,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, makeSafeDocId, OperationType } from '../firebase';
import { LiveClassItem } from '../types/app';
import { ForensicWatermark } from './ForensicWatermark';

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
  ],
};

interface ChatMsg {
  id: string;
  senderName: string;
  senderRole: 'admin' | 'student';
  text: string;
}

interface WebRTCLiveRoomProps {
  liveClass: LiveClassItem;
  mode: 'host' | 'viewer';
  displayName: string;
  watermarkText?: string;
  onExit: () => void;
  onBroadcastStateChange?: (isLive: boolean) => void;
}

export const WebRTCLiveRoom: React.FC<WebRTCLiveRoomProps> = ({
  liveClass,
  mode,
  displayName,
  watermarkText,
  onExit,
  onBroadcastStateChange,
}) => {
  const roomId = liveClass.webrtcRoomId || `room-${liveClass.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const peerUnsubsRef = useRef<Map<string, (() => void)[]>>(new Map());
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const [statusText, setStatusText] = useState(
    mode === 'host' ? 'Initializing studio camera...' : 'Connecting to IFDA WebRTC stream...'
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [screenSharing, setScreenSharing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedBlobUrl, setRecordedBlobUrl] = useState<string | null>(null);
  const [connectedPeers, setConnectedPeers] = useState<string[]>([]);
  const [roomIsLive, setRoomIsLive] = useState(mode === 'host');
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([]);

  const cleanupHostPeers = () => {
    peerConnectionsRef.current.forEach((pc) => pc.close());
    peerConnectionsRef.current.clear();
    peerUnsubsRef.current.forEach((unsubs) => unsubs.forEach((u) => u()));
    peerUnsubsRef.current.clear();
  };

  // Real-time Firestore Chat Listener
  useEffect(() => {
    if (!auth.currentUser) return;
    const msgPath = `webrtcRooms/${roomId}/messages`;
    const q = query(
      collection(db, msgPath),
      where('roomId', '==', roomId),
      orderBy('createdAt', 'asc')
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: ChatMsg[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            senderName: String(data.senderName || 'Student'),
            senderRole: data.senderRole === 'admin' ? 'admin' : 'student',
            text: String(data.text || ''),
          };
        });
        setMessages(list);
      },
      (err) => {
        console.warn('Live chat listener waiting for room:', err.message);
      }
    );
    return () => unsub();
  }, [roomId]);

  // Main WebRTC Host OR Viewer Lifecycle
  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
      setErrorMsg('Please sign in to join or host WebRTC live studio sessions.');
      return;
    }

    let cancelled = false;
    let roomUnsub: (() => void) | null = null;
    let peersUnsub: (() => void) | null = null;
    let viewerPc: RTCPeerConnection | null = null;
    let viewerPeerUnsub: (() => void) | null = null;
    let viewerCandUnsub: (() => void) | null = null;

    const startHost = async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error(
            'Camera API unavailable in this browser/WebView. Please grant Camera & Microphone permission in Android App Settings or use HTTPS.'
          );
        }

        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: true,
          });
        } catch {
          try {
            stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
          } catch {
            try {
              stream = await navigator.mediaDevices.getUserMedia({ video: true });
              setMicOn(false);
              setStatusText('Video-only broadcast active (microphone unavailable).');
            } catch {
              stream = await navigator.mediaDevices.getUserMedia({ audio: true });
              setCamOn(false);
              setStatusText('Audio-only broadcast active (camera unavailable).');
            }
          }
        }

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        localStreamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }

        const roomDocRef = doc(db, 'webrtcRooms', roomId);
        const safeTitle = (liveClass.title || 'IFDA Live Studio').trim().slice(0, 180) || 'IFDA Live Studio';
        const safeHostName = (displayName || 'IFDA Faculty').trim().slice(0, 120) || 'IFDA Faculty';
        try {
          const existingRoom = await getDoc(roomDocRef).catch(() => null);
          if (existingRoom && existingRoom.exists()) {
            await updateDoc(roomDocRef, {
              classId: liveClass.id,
              title: safeTitle,
              hostUid: user.uid,
              hostName: safeHostName,
              isLive: true,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(roomDocRef, {
              id: roomId,
              classId: liveClass.id,
              title: safeTitle,
              hostUid: user.uid,
              hostName: safeHostName,
              isLive: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `webrtcRooms/${roomId}`);
        }

        setRoomIsLive(true);
        setStatusText('Live on Air · Waiting for students to connect');
        onBroadcastStateChange?.(true);

        // Listen for incoming student peer requests
        peersUnsub = onSnapshot(
          collection(db, `webrtcRooms/${roomId}/peers`),
          (snap) => {
            const activeNames: string[] = [];

            snap.docs.forEach((peerDoc) => {
              const pData = peerDoc.data();
              const peerId = peerDoc.id;
              if (pData.status === 'left') {
                const existingPc = peerConnectionsRef.current.get(peerId);
                if (existingPc) {
                  existingPc.close();
                  peerConnectionsRef.current.delete(peerId);
                }
                const unsubs = peerUnsubsRef.current.get(peerId);
                if (unsubs) {
                  unsubs.forEach((u) => u());
                  peerUnsubsRef.current.delete(peerId);
                }
                return;
              }

              activeNames.push(String(pData.studentName || 'Student'));

              if (!peerConnectionsRef.current.has(peerId) && pData.status === 'joining') {
                const pc = new RTCPeerConnection(ICE_SERVERS);
                peerConnectionsRef.current.set(peerId, pc);

                const activeStream = localStreamRef.current;
                if (activeStream) {
                  activeStream.getTracks().forEach((track) => pc.addTrack(track, activeStream));
                }

                pc.onicecandidate = async (event) => {
                  if (event.candidate && auth.currentUser) {
                    const candId = makeSafeDocId('hc');
                    try {
                      await setDoc(
                        doc(db, `webrtcRooms/${roomId}/peers/${peerId}/hostCandidates`, candId),
                        {
                          candidate: event.candidate.candidate,
                          sdpMid: event.candidate.sdpMid || '',
                          sdpMLineIndex: event.candidate.sdpMLineIndex ?? 0,
                          senderUid: auth.currentUser.uid,
                          createdAt: serverTimestamp(),
                        }
                      );
                    } catch {
                      // ignore closed session candidate write
                    }
                  }
                };

                pc.createOffer()
                  .then(async (offer) => {
                    await pc.setLocalDescription(offer);
                    await updateDoc(doc(db, `webrtcRooms/${roomId}/peers`, peerId), {
                      offerSdp: offer.sdp || '',
                      offerType: offer.type,
                      status: 'offered',
                      updatedAt: serverTimestamp(),
                    });
                  })
                  .catch((e) => console.error('WebRTC host offer error:', e));

                // Watch for student answer
                const unsubPeer = onSnapshot(
                  doc(db, `webrtcRooms/${roomId}/peers`, peerId),
                  async (docSnap) => {
                    const d = docSnap.data();
                    if (d?.answerSdp && !pc.currentRemoteDescription) {
                      try {
                        await pc.setRemoteDescription(
                          new RTCSessionDescription({
                            type: (d.answerType as RTCSdpType) || 'answer',
                            sdp: d.answerSdp,
                          })
                        );
                      } catch (e) {
                        console.error('Error setting student answer:', e);
                      }
                    }
                  }
                );

                // Watch for student ICE candidates
                const unsubCands = onSnapshot(
                  collection(db, `webrtcRooms/${roomId}/peers/${peerId}/guestCandidates`),
                  (candSnap) => {
                    candSnap.docChanges().forEach((change) => {
                      if (change.type === 'added') {
                        const c = change.doc.data();
                        if (c.candidate) {
                          pc.addIceCandidate(
                            new RTCIceCandidate({
                              candidate: c.candidate,
                              sdpMid: c.sdpMid || undefined,
                              sdpMLineIndex: typeof c.sdpMLineIndex === 'number' ? c.sdpMLineIndex : undefined,
                            })
                          ).catch(() => {});
                        }
                      }
                    });
                  }
                );

                peerUnsubsRef.current.set(peerId, [unsubPeer, unsubCands]);
              }
            });

            setConnectedPeers(activeNames);
          },
          (err) => {
            console.error('Peer listener error:', err);
          }
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to start live broadcast.';
        const isFirestoreErr = msg.includes('operationType') || msg.includes('permissions');
        setErrorMsg(
          isFirestoreErr
            ? 'Unable to open live studio room right now. Please sign in as Admin/Co-Admin and retry.'
            : `Camera/Microphone access needed to broadcast: ${msg}`
        );
      }
    };

    const startViewer = async () => {
      const roomDocRef = doc(db, 'webrtcRooms', roomId);
      let joinedPeer = false;

      roomUnsub = onSnapshot(
        roomDocRef,
        async (roomSnap) => {
          if (!roomSnap.exists() || !roomSnap.data()?.isLive) {
            setRoomIsLive(false);
            setStatusText('Faculty has not started the WebRTC broadcast yet (or session ended).');
            return;
          }

          setRoomIsLive(true);
          if (joinedPeer) return;
          joinedPeer = true;
          setStatusText('Faculty is LIVE · Establishing peer video stream...');

          const pc = new RTCPeerConnection(ICE_SERVERS);
          viewerPc = pc;
          const remoteStream = new MediaStream();

          pc.ontrack = (event) => {
            event.streams[0]?.getTracks().forEach((track) => remoteStream.addTrack(track));
            if (videoRef.current) {
              videoRef.current.srcObject = remoteStream;
              videoRef.current.play().catch(() => {});
            }
            setStatusText('Connected to Live IFDA Studio');
          };

          pc.onicecandidate = async (event) => {
            if (event.candidate && auth.currentUser) {
              const candId = makeSafeDocId('gc');
              try {
                await setDoc(
                  doc(db, `webrtcRooms/${roomId}/peers/${user.uid}/guestCandidates`, candId),
                  {
                    candidate: event.candidate.candidate,
                    sdpMid: event.candidate.sdpMid || '',
                    sdpMLineIndex: event.candidate.sdpMLineIndex ?? 0,
                    senderUid: auth.currentUser.uid,
                    createdAt: serverTimestamp(),
                  }
                );
              } catch {
                // ignore if room ended
              }
            }
          };

          const myPeerRef = doc(db, `webrtcRooms/${roomId}/peers`, user.uid);
          const safeStudentName = (displayName || 'IFDA Student').trim().slice(0, 120) || 'IFDA Student';
          try {
            await deleteDoc(myPeerRef).catch(() => {});
            await setDoc(myPeerRef, {
              peerId: user.uid,
              userId: user.uid,
              studentName: safeStudentName,
              status: 'joining',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            setErrorMsg('Unable to register in live WebRTC room. Please check your login.');
            console.error(err);
            return;
          }

          viewerPeerUnsub = onSnapshot(myPeerRef, async (peerSnap) => {
            const p = peerSnap.data();
            if (p?.offerSdp && !pc.currentRemoteDescription) {
              try {
                await pc.setRemoteDescription(
                  new RTCSessionDescription({
                    type: (p.offerType as RTCSdpType) || 'offer',
                    sdp: p.offerSdp,
                  })
                );
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);
                await updateDoc(myPeerRef, {
                  answerSdp: answer.sdp || '',
                  answerType: answer.type,
                  status: 'connected',
                  updatedAt: serverTimestamp(),
                });
              } catch (e) {
                console.error('Viewer SDP answer error:', e);
              }
            }
          });

          viewerCandUnsub = onSnapshot(
            collection(db, `webrtcRooms/${roomId}/peers/${user.uid}/hostCandidates`),
            (candSnap) => {
              candSnap.docChanges().forEach((change) => {
                if (change.type === 'added') {
                  const c = change.doc.data();
                  if (c.candidate) {
                    pc.addIceCandidate(
                      new RTCIceCandidate({
                        candidate: c.candidate,
                        sdpMid: c.sdpMid || undefined,
                        sdpMLineIndex:
                          typeof c.sdpMLineIndex === 'number' ? c.sdpMLineIndex : undefined,
                      })
                    ).catch(() => {});
                  }
                }
              });
            }
          );
        },
        (err) => {
          console.warn('Waiting for host room:', err.message);
          setStatusText('Waiting for faculty to start the live WebRTC room...');
        }
      );
    };

    if (mode === 'host') {
      void startHost();
    } else {
      void startViewer();
    }

    return () => {
      cancelled = true;
      roomUnsub?.();
      peersUnsub?.();
      viewerPeerUnsub?.();
      viewerCandUnsub?.();
      viewerPc?.close();
      cleanupHostPeers();
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;

      if (mode === 'viewer' && auth.currentUser) {
        deleteDoc(doc(db, `webrtcRooms/${roomId}/peers`, auth.currentUser.uid)).catch(() => {});
      }
    };
  }, [roomId, mode, liveClass.id, liveClass.title, displayName]);

  const toggleMic = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = !micOn;
    });
    setMicOn(!micOn);
  };

  const toggleCam = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    stream.getVideoTracks().forEach((t) => {
      t.enabled = !camOn;
    });
    setCamOn(!camOn);
  };

  const switchCamera = async () => {
    if (mode !== 'host' || !navigator.mediaDevices?.getUserMedia) return;
    const nextMode: 'user' | 'environment' = facingMode === 'user' ? 'environment' : 'user';
    try {
      const nextStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: nextMode } },
        audio: false,
      });
      const newVideoTrack = nextStream.getVideoTracks()[0];
      if (!newVideoTrack) return;

      const currentStream = localStreamRef.current;
      if (currentStream) {
        currentStream.getVideoTracks().forEach((oldTrack) => {
          oldTrack.stop();
          currentStream.removeTrack(oldTrack);
        });
        currentStream.addTrack(newVideoTrack);
      } else {
        localStreamRef.current = nextStream;
      }

      peerConnectionsRef.current.forEach((pc) => {
        const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
        if (sender) sender.replaceTrack(newVideoTrack).catch(() => {});
      });

      if (videoRef.current && localStreamRef.current) {
        videoRef.current.srcObject = localStreamRef.current;
        videoRef.current.play().catch(() => {});
      }
      setFacingMode(nextMode);
      setCamOn(true);
      setErrorMsg('');
    } catch {
      setErrorMsg('Unable to switch camera on this device.');
    }
  };

  const toggleScreenShare = async () => {
    if (mode !== 'host' || !localStreamRef.current) return;
    try {
      if (!screenSharing) {
        const displayStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const screenTrack = displayStream.getVideoTracks()[0];
        if (!screenTrack) return;

        peerConnectionsRef.current.forEach((pc) => {
          const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
          if (sender) sender.replaceTrack(screenTrack).catch(() => {});
        });
        if (videoRef.current) videoRef.current.srcObject = displayStream;
        setScreenSharing(true);

        screenTrack.onended = () => {
          const camTrack = localStreamRef.current?.getVideoTracks()[0];
          if (camTrack) {
            peerConnectionsRef.current.forEach((pc) => {
              const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
              if (sender) sender.replaceTrack(camTrack).catch(() => {});
            });
          }
          if (videoRef.current && localStreamRef.current) {
            videoRef.current.srcObject = localStreamRef.current;
          }
          setScreenSharing(false);
        };
      } else {
        const camTrack = localStreamRef.current.getVideoTracks()[0];
        if (camTrack) {
          peerConnectionsRef.current.forEach((pc) => {
            const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
            if (sender) sender.replaceTrack(camTrack).catch(() => {});
          });
        }
        if (videoRef.current) videoRef.current.srcObject = localStreamRef.current;
        setScreenSharing(false);
      }
    } catch {
      // User cancelled screen picker
    }
  };

  const toggleLocalRecording = () => {
    if (!localStreamRef.current) return;
    if (!isRecording) {
      try {
        recordedChunksRef.current = [];
        const recorder = new MediaRecorder(localStreamRef.current, {
          mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
            ? 'video/webm;codecs=vp8,opus'
            : 'video/webm',
        });
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) recordedChunksRef.current.push(e.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
          const url = URL.createObjectURL(blob);
          setRecordedBlobUrl(url);
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
        setIsRecording(true);
      } catch {
        setErrorMsg('Recording is not supported in this browser.');
      }
    } else {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
    }
  };

  const handleEndOrLeave = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
    }
    if (mode === 'host' && auth.currentUser) {
      try {
        await updateDoc(doc(db, 'webrtcRooms', roomId), {
          isLive: false,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // ignore
      }
      onBroadcastStateChange?.(false);
    }
    onExit();
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || !auth.currentUser) return;
    setChatInput('');
    try {
      const msgId = makeSafeDocId('msg');
      await setDoc(doc(db, `webrtcRooms/${roomId}/messages`, msgId), {
        id: msgId,
        roomId,
        senderUid: auth.currentUser.uid,
        senderName: displayName.slice(0, 120),
        senderRole: mode === 'host' ? 'admin' : 'student',
        text: trimmed.slice(0, 500),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      console.error('Chat send error:', err);
    }
  };

  return (
    <div className="min-h-[82vh] bg-[#120E10] text-white flex flex-col rounded-none lg:rounded-2xl overflow-hidden border border-white/10">
      {/* Top Studio Bar */}
      <div className="px-4 py-3 flex items-center justify-between gap-3 border-b border-white/10 bg-[#1A1317]">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-[#F8DDEB]">
            <Radio className={`w-3.5 h-3.5 ${roomIsLive ? 'text-red-500' : 'text-white/50'}`} />
            <span>{mode === 'host' ? 'WebRTC Faculty Studio' : 'WebRTC Live Classroom'}</span>
            {mode === 'host' && (
              <span className="text-white/70 tabular-nums">
                · {connectedPeers.length} Connected
              </span>
            )}
          </div>
          <h2 className="text-sm sm:text-base font-bold truncate mt-0.5">{liveClass.title}</h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {liveClass.zoomLink && (
            <a
              href={liveClass.zoomLink}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Zoom
            </a>
          )}
          <button
            type="button"
            onClick={handleEndOrLeave}
            className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-semibold flex items-center gap-1.5"
          >
            <PhoneOff className="w-3.5 h-3.5" />
            {mode === 'host' ? 'End Class' : 'Leave'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mx-4 mt-3 p-3 rounded-xl bg-red-500/20 border border-red-400/40 text-xs text-red-100">
          {errorMsg}
        </div>
      )}

      {/* Video Stage + Chat Grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3">
        <div className="lg:col-span-2 flex flex-col bg-black relative">
          <div className="relative aspect-video w-full flex-1 bg-[#090708] flex items-center justify-center overflow-hidden">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              disablePictureInPicture
              disableRemotePlayback
              controlsList="nodownload noplaybackrate noremoteplayback"
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              muted={mode === 'host'}
              className="w-full h-full object-cover"
            />
            {mode === 'viewer' && (
              <ForensicWatermark text={watermarkText || displayName} compact />
            )}
            {!roomIsLive && mode === 'viewer' && (
              <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center p-6 text-center">
                <Video className="w-10 h-10 text-[#A50050] mb-3" />
                <p className="text-sm font-semibold text-white">{statusText}</p>
                {liveClass.zoomLink && (
                  <a
                    href={liveClass.zoomLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 px-4 py-2 rounded-xl bg-[#A50050] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Backup Zoom Link
                  </a>
                )}
              </div>
            )}

            <div className="absolute top-3 left-3 bg-black/65 backdrop-blur-xs px-3 py-1 rounded-lg text-[11px] text-white/90">
              {statusText}
            </div>
          </div>

          {/* Host Controls Toolbar */}
          {mode === 'host' && (
            <div className="p-3 bg-[#1A1317] border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMic}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                    micOn ? 'bg-white/15 text-white' : 'bg-red-600 text-white'
                  }`}
                >
                  {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                  {micOn ? 'Mic On' : 'Muted'}
                </button>
                <button
                  type="button"
                  onClick={toggleCam}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                    camOn ? 'bg-white/15 text-white' : 'bg-red-600 text-white'
                  }`}
                >
                  {camOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                  {camOn ? 'Cam On' : 'Cam Off'}
                </button>
                <button
                  type="button"
                  onClick={() => void switchCamera()}
                  className="px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 bg-white/15 text-white"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Flip Cam
                </button>
                <button
                  type="button"
                  onClick={toggleScreenShare}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                    screenSharing ? 'bg-[#D4A017] text-black' : 'bg-white/15 text-white'
                  }`}
                >
                  <MonitorUp className="w-4 h-4" />
                  {screenSharing ? 'Stop Share' : 'Share Screen'}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleLocalRecording}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                    isRecording ? 'bg-red-600 text-white' : 'bg-white/15 text-white'
                  }`}
                >
                  {isRecording ? <Square className="w-3.5 h-3.5 fill-white" /> : <Circle className="w-3.5 h-3.5 text-red-400 fill-red-400" />}
                  {isRecording ? 'Stop Rec' : 'Record Lecture'}
                </button>
                {recordedBlobUrl && (
                  <a
                    href={recordedBlobUrl}
                    download={`IFDA_${liveClass.id}_recording.webm`}
                    className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Save .webm (Upload to Cloudinary)
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Real-Time Firestore Live Chat */}
        <div className="flex flex-col border-t lg:border-t-0 lg:border-l border-white/10 bg-[#161013] p-4 min-h-[280px]">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-semibold text-white/85 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-[#D4A017]" />
              Live Classroom Chat
            </p>
            {mode === 'host' && (
              <span className="text-[11px] text-white/60 inline-flex items-center gap-1 tabular-nums">
                <Users className="w-3.5 h-3.5" /> {connectedPeers.length}
              </span>
            )}
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto max-h-72 pr-1">
            {messages.length === 0 ? (
              <p className="text-xs text-white/45 py-6 text-center">
                No messages yet. Ask a doubt or greet the studio!
              </p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl px-3 py-2 text-xs ${
                    m.senderRole === 'admin'
                      ? 'bg-[#A50050]/35 border border-[#A50050]/50'
                      : 'bg-white/10'
                  }`}
                >
                  <span className="font-bold text-[#F8DDEB]">
                    {m.senderName}
                    {m.senderRole === 'admin' ? ' (Faculty)' : ''}:{' '}
                  </span>
                  <span className="text-white/95">{m.text}</span>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleSendMessage} className="mt-3 flex gap-2">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Write a message..."
              maxLength={450}
              className="flex-1 px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-white/45 focus:outline-none focus:border-[#D4A017]"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold flex items-center gap-1"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
