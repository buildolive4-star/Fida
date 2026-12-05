import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  BellRing,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudUpload,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  Lock,
  Play,
  Radio,
  Send,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SafeImage, SubPageHeader } from '../components/AppChrome';
import { ProfessionalVideoPlayer } from '../components/ProfessionalVideoPlayer';
import { WebRTCLiveRoom } from '../components/WebRTCLiveRoom';
import {
  DEFAULT_CLOUDINARY_CLOUD_NAME,
  DEFAULT_CLOUDINARY_UPLOAD_PRESET,
  uploadToCloudinary,
} from '../utils/cloudinary';
import { getGatewayProviderLabel, openIfdaRazorpayCheckout } from '../utils/paymentApi';
import { LiveClassItem } from '../types/app';

/* ============================================================
   SCREEN 8: MY COURSES PAGE
============================================================ */
export const MyCoursesPage: React.FC = () => {
  const { courses, enrolledCourses, navigate } = useApp();
  const [tab, setTab] = useState<'all' | 'ongoing' | 'completed'>('all');

  const items = enrolledCourses.filter((e) => (tab === 'all' ? true : e.status === tab));

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-8">
      <div className="bg-white border-b border-black/[0.06] px-4 pt-4 pb-3 sticky top-0 z-20">
        <h1 className="text-lg font-bold text-[#181818]">My Courses</h1>
        <div className="mt-3 grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F4EEF1]">
          {(['all', 'ongoing', 'completed'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`py-2 rounded-lg text-xs font-semibold capitalize transition ${
                tab === t
                  ? 'bg-[#A50050] text-white shadow-xs'
                  : 'text-[#555] hover:text-[#181818]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-4">
        {items.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-black/5">
            <BookOpen className="w-10 h-10 text-[#A50050]/40 mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#181818]">No courses in this tab yet</p>
            <button
              type="button"
              onClick={() => navigate('all-courses')}
              className="mt-4 px-5 py-2.5 rounded-xl bg-[#A50050] text-white text-xs font-semibold"
            >
              Explore IFDA Courses
            </button>
          </div>
        ) : (
          items.map((enrolled) => {
            const course = courses.find((c) => c.id === enrolled.courseId);
            if (!course) return null;
            const percent = Math.round(
              (enrolled.completedLessonIds.length / Math.max(1, enrolled.totalLessons)) * 100
            );
            const isDone = enrolled.status === 'completed' || percent >= 100;

            return (
              <article
                key={enrolled.courseId}
                className="bg-white rounded-2xl overflow-hidden border border-black/[0.06] shadow-xs"
              >
                <div className="flex flex-col sm:flex-row">
                  <div className="sm:w-44 h-36 sm:h-auto shrink-0 bg-[#F9E4EF]">
                    <SafeImage
                      src={course.image}
                      alt={course.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#666]">
                        <span>Batch: {enrolled.batchCode}</span>
                        <span
                          className={`font-semibold ${
                            isDone ? 'text-emerald-700' : 'text-[#A50050]'
                          }`}
                        >
                          {isDone ? 'Course Completed' : 'Ongoing'}
                        </span>
                      </div>
                      <h2 className="text-[15px] font-bold text-[#181818] mt-1">{course.name}</h2>
                      <p className="text-xs text-[#555] mt-0.5">Faculty: {course.faculty.name}</p>

                      {/* Magenta Progress Bar */}
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-xs mb-1 tabular-nums">
                          <span className="font-medium text-[#444]">
                            Completed Lessons: {enrolled.completedLessonIds.length}/
                            {enrolled.totalLessons}
                          </span>
                          <span className="font-bold text-[#A50050]">{percent}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[#F8DDEB] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#A50050] transition-all duration-300"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-[#666]">{enrolled.nextClassText}</span>
                      <div className="flex items-center gap-2">
                        {isDone && (
                          <button
                            type="button"
                            onClick={() => navigate('certificates')}
                            className="px-3.5 py-2 rounded-xl bg-[#F9E4EF] text-[#A50050] text-xs font-semibold flex items-center gap-1"
                          >
                            <Award className="w-3.5 h-3.5" />
                            Certificate
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => navigate('course-learning', { courseId: course.id })}
                          className="px-4 py-2 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold flex items-center gap-1 active:scale-95 transition"
                        >
                          <span>{isDone ? 'Review Lessons' : 'Continue Learning'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 9: COURSE LEARNING INTERFACE
============================================================ */
export const CourseLearningPage: React.FC = () => {
  const { route, courses, studyMaterials, profile, enrolledCourses, navigate, showToast } = useApp();
  const courseId = route.params?.courseId || courses[0]?.id || 'acfd';
  const course = courses.find((c) => c.id === courseId) || courses[0];
  const enrollment = course ? enrolledCourses.find((e) => e.courseId === course.id) : undefined;
  const completedIds = enrollment?.completedLessonIds || [];
  const totalLessons = course ? course.modules.reduce((acc, m) => acc + m.lessons.length, 0) : 0;
  const percent = Math.round((completedIds.length / Math.max(1, totalLessons)) * 100);

  const [tab, setTab] = useState<'curriculum' | 'materials' | 'assignments' | 'discussion'>(
    'curriculum'
  );
  const [openMod, setOpenMod] = useState(course?.modules[0]?.id || '');
  const [discussionInput, setDiscussionInput] = useState('');
  const [posts, setPosts] = useState<
    { id: string; author: string; time: string; text: string; reply?: string }[]
  >([]);

  const handleAddPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!discussionInput.trim()) return;
    setPosts((prev) => [
      { id: `d-${Date.now()}`, author: `${profile.name} (You)`, time: 'Just now', text: discussionInput },
      ...prev,
    ]);
    setDiscussionInput('');
    showToast('Question posted to course discussion.');
  };

  if (!course) {
    return (
      <div className="min-h-full bg-[#FAF7F9]">
        <SubPageHeader title="Learning Hub" />
        <div className="p-8 text-center text-sm text-[#666]">Course not found.</div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-8">
      <SubPageHeader title={course.shortCode + ' Learning Hub'} />

      {/* Progress Banner */}
      <div className="bg-white px-4 py-4 border-b border-black/[0.06]">
        <h2 className="text-base font-bold text-[#181818]">{course.name}</h2>
        <div className="mt-2.5 flex items-center justify-between text-xs tabular-nums">
          <span className="font-medium text-[#555]">
            Course Progress ({completedIds.length}/{totalLessons} Lessons)
          </span>
          <span className="font-bold text-[#A50050]">{percent}%</span>
        </div>
        <div className="w-full h-2 rounded-full bg-[#F8DDEB] mt-1.5 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#A50050] transition-all duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>

        {/* Learning Tabs */}
        <div className="mt-4 grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F4EEF1]">
          {(['curriculum', 'materials', 'assignments', 'discussion'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`py-2 rounded-lg text-[11px] sm:text-xs font-semibold capitalize transition ${
                tab === t ? 'bg-[#A50050] text-white' : 'text-[#555]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-3">
        {tab === 'curriculum' &&
          course.modules.map((mod) => {
            const isOpen = openMod === mod.id;
            return (
              <div
                key={mod.id}
                className="bg-white rounded-2xl border border-black/[0.06] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenMod(isOpen ? '' : mod.id)}
                  className="w-full px-4 py-3.5 flex items-center justify-between text-left"
                >
                  <div>
                    <p className="text-[11px] font-semibold text-[#A50050]">
                      Module {mod.number}
                    </p>
                    <p className="text-sm font-bold text-[#181818]">{mod.title}</p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#A50050]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#666]" />
                  )}
                </button>

                {isOpen && (
                  <div className="border-t border-black/[0.06] divide-y divide-black/[0.05]">
                    {mod.lessons.map((lesson, idx) => {
                      const done = completedIds.includes(lesson.id);
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() =>
                            navigate('lesson-player', {
                              courseId: course.id,
                              lessonId: lesson.id,
                            })
                          }
                          className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#FAF7F9] text-left transition"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                                done
                                  ? 'bg-emerald-50 text-emerald-600'
                                  : 'bg-[#F9E4EF] text-[#A50050]'
                              }`}
                            >
                              {done ? (
                                <CheckCircle2 className="w-4 h-4" />
                              ) : (
                                <Play className="w-3.5 h-3.5 fill-current" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-semibold text-[#181818] truncate">
                                Lesson {idx + 1}: {lesson.title}
                              </p>
                              <p className="text-[11px] text-[#666]">{lesson.duration} · Video &amp; Notes</p>
                            </div>
                          </div>
                          <ArrowRight className="w-4 h-4 text-[#A50050] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

        {tab === 'materials' && (
          <div className="space-y-3">
            {studyMaterials.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center border border-black/[0.06]">
                <FileText className="w-8 h-8 text-[#A50050]/40 mx-auto mb-2" />
                <p className="text-sm font-semibold text-[#181818]">No study materials yet</p>
                <p className="text-xs text-[#666] mt-1">
                  PDFs published by IFDA Admin will appear here automatically.
                </p>
              </div>
            ) : (
              studyMaterials.slice(0, 6).map((mat) => (
                <div
                  key={mat.id}
                  className="bg-white rounded-2xl p-4 border border-black/[0.06] flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#F9E4EF] text-[#A50050] flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#181818] truncate">{mat.title}</p>
                      <p className="text-xs text-[#666]">
                        {mat.fileType} · {mat.pages} Pages · {mat.fileSize}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('pdf-viewer', { materialId: mat.id })}
                    className="px-3.5 py-2 rounded-xl bg-[#A50050] text-white text-xs font-semibold shrink-0"
                  >
                    View PDF
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'assignments' && (
          <div className="bg-white rounded-2xl p-6 text-center border border-black/[0.06]">
            <BookOpen className="w-8 h-8 text-[#A50050]/40 mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#181818]">No assignments posted yet</p>
            <p className="text-xs text-[#666] mt-1">
              Course assignments from your faculty will appear here when assigned.
            </p>
          </div>
        )}

        {tab === 'discussion' && (
          <div className="space-y-3">
            <form onSubmit={handleAddPost} className="bg-white rounded-2xl p-3 border border-black/[0.06] flex gap-2">
              <input
                value={discussionInput}
                onChange={(e) => setDiscussionInput(e.target.value)}
                placeholder="Ask a question to your faculty or batchmates..."
                className="flex-1 text-xs sm:text-sm px-3 py-2 rounded-xl bg-[#FAF7F9] focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#A50050] text-white text-xs font-semibold flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" />
                Post
              </button>
            </form>

            {posts.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 text-center border border-black/[0.06]">
                <p className="text-xs text-[#666]">
                  No discussion posts yet. Be the first to ask a question!
                </p>
              </div>
            ) : (
              posts.map((p) => (
                <div key={p.id} className="bg-white rounded-2xl p-4 border border-black/[0.06] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#181818]">{p.author}</span>
                    <span className="text-[#777]">{p.time}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#333]">{p.text}</p>
                  {p.reply && (
                    <div className="p-3 rounded-xl bg-[#F9E4EF]/70 text-xs text-[#181818]">
                      {p.reply}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 10: LESSON VIDEO PLAYER PAGE (CLOUDINARY / YOUTUBE / ZOOM)
============================================================ */
export const LessonVideoPlayerPage: React.FC = () => {
  const { route, courses, profile, enrolledCourses, toggleLessonComplete, navigate, showToast } =
    useApp();
  const courseId = route.params?.courseId || courses[0]?.id || 'acfd';
  const course = courses.find((c) => c.id === courseId) || courses[0];
  const allLessons = course ? course.modules.flatMap((m) => m.lessons) : [];
  const currentIdx = Math.max(
    0,
    allLessons.findIndex((l) => l.id === route.params?.lessonId)
  );
  const lesson = allLessons[currentIdx] || allLessons[0];
  const prevLesson = allLessons[currentIdx - 1];
  const nextLesson = allLessons[currentIdx + 1];

  const enrollment = course ? enrolledCourses.find((e) => e.courseId === course.id) : undefined;
  const isCompleted = lesson ? enrollment?.completedLessonIds.includes(lesson.id) || false : false;

  const hasNotesUrl = Boolean(lesson?.notesUrl && /^https?:\/\//i.test(lesson.notesUrl));
  const watermark = [profile?.studentId, profile?.name, profile?.phone || profile?.email]
    .filter(Boolean)
    .join(' · ');

  if (!course || !lesson) {
    return (
      <div className="min-h-full bg-[#FAF7F9]">
        <SubPageHeader title="Lesson Video Player" />
        <div className="p-8 text-center text-sm text-[#666]">Lesson not found.</div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-10">
      <SubPageHeader title="Lesson Video Player" />

      <ProfessionalVideoPlayer
        title={lesson.title}
        subtitle={`${course.shortCode} · Lesson ${currentIdx + 1}`}
        videoUrl={lesson.videoUrl}
        posterUrl={course.image}
        watermarkText={watermark}
        emptyHint="Admin can upload a direct video lecture (MP4/MOV) or attach a Zoom link for this lesson."
        hasPrev={Boolean(prevLesson)}
        hasNext={Boolean(nextLesson)}
        onPrev={
          prevLesson
            ? () => navigate('lesson-player', { courseId: course.id, lessonId: prevLesson.id })
            : undefined
        }
        onNext={
          nextLesson
            ? () => navigate('lesson-player', { courseId: course.id, lessonId: nextLesson.id })
            : undefined
        }
        onEnded={() => {
          if (!isCompleted && course) {
            void toggleLessonComplete(course.id, lesson.id);
            showToast('Lesson completed! Progress saved.');
          }
        }}
      />

      {/* Lesson Details & Actions */}
      <div className="px-4 py-5 space-y-4">
        <div className="bg-white rounded-2xl p-4 border border-black/[0.06]">
          <p className="text-xs font-semibold text-[#A50050]">
            Lesson {currentIdx + 1} of {allLessons.length}
          </p>
          <h1 className="text-lg font-bold text-[#181818] mt-1">{lesson.title}</h1>
          <p className="text-sm text-[#4A4A4A] mt-2 leading-relaxed">{lesson.description}</p>

          <div className="mt-4 pt-3 border-t border-black/[0.06]">
            <p className="text-xs font-semibold text-[#181818] mb-2">Key Topics Covered</p>
            <div className="space-y-1.5">
              {lesson.videoTopics.map((topic) => (
                <div key={topic} className="flex items-center gap-2 text-xs text-[#444]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#A50050] shrink-0" />
                  <span>{topic}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {hasNotesUrl ? (
            <a
              href={lesson.notesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3 px-4 rounded-xl bg-white border border-[#A50050]/25 text-[#A50050] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#F9E4EF]/50 transition"
            >
              <Download className="w-4 h-4" />
              Download Notes PDF
            </a>
          ) : (
            <button
              type="button"
              onClick={() => showToast(`Notes ready: ${lesson.notesFilename}`)}
              className="py-3 px-4 rounded-xl bg-white border border-[#A50050]/25 text-[#A50050] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#F9E4EF]/50 transition"
            >
              <Download className="w-4 h-4" />
              Download Notes
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              void toggleLessonComplete(course.id, lesson.id);
              showToast(
                isCompleted ? 'Lesson marked incomplete.' : 'Lesson completed! Progress updated.'
              );
            }}
            className={`py-3 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition ${
              isCompleted
                ? 'bg-emerald-600 text-white'
                : 'bg-[#A50050] hover:bg-[#840040] text-white shadow-md shadow-[#A50050]/20'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {isCompleted ? 'Completed' : 'Mark as Completed'}
          </button>
        </div>

        {/* Prev / Next Navigation */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            disabled={!prevLesson}
            onClick={() =>
              prevLesson &&
              navigate('lesson-player', { courseId: course.id, lessonId: prevLesson.id })
            }
            className="py-3 px-3 rounded-xl bg-white border border-black/10 text-xs sm:text-sm font-semibold text-[#181818] disabled:opacity-40 flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous Lesson
          </button>
          <button
            type="button"
            disabled={!nextLesson}
            onClick={() =>
              nextLesson &&
              navigate('lesson-player', { courseId: course.id, lessonId: nextLesson.id })
            }
            className="py-3 px-3 rounded-xl bg-[#181818] text-white text-xs sm:text-sm font-semibold disabled:opacity-40 flex items-center justify-center gap-1.5"
          >
            Next Lesson
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 11: LIVE CLASSES PAGE (REAL WEBRTC + ZOOM + CLOUDINARY RECORDINGS)
============================================================ */
export const LiveClassesPage: React.FC = () => {
  const {
    route,
    liveClasses,
    payments,
    instituteConfig,
    adminRole,
    profile,
    firebaseUser,
    remindedClassIds,
    toggleClassReminder,
    submitLiveClassPayment,
    registerVerifiedServerPayment,
    isServerPaymentVerified,
    navigate,
    showToast,
  } = useApp();
  const [tab, setTab] = useState<'upcoming' | 'live' | 'recorded'>(() => {
    const requested = route.params?.tab;
    if (requested === 'recorded' || requested === 'upcoming' || requested === 'live') {
      return requested;
    }
    const hasLive = liveClasses.some((c) => c.status === 'live');
    if (hasLive) return 'live';
    const hasRecorded = liveClasses.some((c) => c.status === 'recorded');
    return hasRecorded ? 'recorded' : 'live';
  });
  const [joinedWebRtcClassId, setJoinedWebRtcClassId] = useState<string | null>(null);
  const [watchingRecordingId, setWatchingRecordingId] = useState<string | null>(null);
  const [payingClass, setPayingClass] = useState<LiveClassItem | null>(null);
  const [utrInput, setUtrInput] = useState('');
  const [payMethod, setPayMethod] = useState('UPI / QR Transfer');
  const [proofUrl, setProofUrl] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const [submittingPay, setSubmittingPay] = useState(false);
  const [payingOnlineClassId, setPayingOnlineClassId] = useState<string | null>(null);

  const isClassUnlocked = (cls: LiveClassItem): boolean => {
    const isPaidClass = Boolean(cls.isPaid && (cls.price || 0) > 0);
    if (!isPaidClass || adminRole !== 'none') return true;
    const paidRecord = payments.find((p) => p.courseId === cls.id && p.status === 'Paid');
    const pendingRecord = payments.find((p) => p.courseId === cls.id && p.status === 'Pending');
    const serverPaid =
      isServerPaymentVerified(cls.id) ||
      (pendingRecord?.utrNumber ? isServerPaymentVerified(pendingRecord.utrNumber) : false);
    return Boolean(paidRecord) || serverPaid;
  };

  const joinedWebRtcClass = liveClasses.find((c) => c.id === joinedWebRtcClassId);
  const watchingRecording = liveClasses.find((c) => c.id === watchingRecordingId);
  const recordedClasses = liveClasses.filter((c) => c.status === 'recorded');
  const liveCount = liveClasses.filter((c) => c.status === 'live').length;
  const upcomingCount = liveClasses.filter((c) => c.status === 'upcoming').length;
  const recordedCount = recordedClasses.length;
  const filtered = liveClasses.filter((c) => c.status === tab);

  const handleJoinWebRtc = (classId: string) => {
    if (!firebaseUser) {
      showToast('Please sign in inside the app to join the live WebRTC class.');
      navigate('login');
      return;
    }
    setJoinedWebRtcClassId(classId);
  };

  const openPayModal = (cls: LiveClassItem) => {
    if (!firebaseUser) {
      showToast('Please sign in first to pay and unlock this class.');
      navigate('login');
      return;
    }
    const existingPending = payments.find((p) => p.courseId === cls.id && p.status === 'Pending');
    setUtrInput(existingPending?.utrNumber || '');
    setProofUrl(existingPending?.paymentScreenshotUrl || '');
    setPayMethod(existingPending?.method || 'UPI / QR Transfer');
    setPayingClass(cls);
  };

  const handleDirectChromePay = async (cls: LiveClassItem, autoWatch = true) => {
    if (!firebaseUser) {
      showToast('Please sign in first to pay and unlock this class.');
      navigate('login');
      return;
    }
    const amount = Math.max(1, Math.round(Number(cls.price) || 0));
    setPayingClass(null);
    setPayingOnlineClassId(cls.id);
    try {
      const verified = await openIfdaRazorpayCheckout({
        amount,
        paymentType: 'LIVE_CLASS',
        itemId: cls.id,
        courseId: cls.id,
        itemTitle: cls.title,
        studentName: profile.name || firebaseUser.displayName || 'Student',
        studentEmail: profile.email || firebaseUser.email || '',
        studentPhone: profile.phone || '',
        userId: firebaseUser.uid,
      });
      registerVerifiedServerPayment(verified);
      await submitLiveClassPayment(
        cls,
        `Razorpay Online (${verified.method})`,
        verified.paymentId,
        '',
        { silentSuccessToast: true, serverPaymentVerified: true }
      ).catch(() => false);
      setUtrInput('');
      setProofUrl('');
      showToast(
        cls.status === 'recorded'
          ? 'Payment verified! Recorded video unlocked.'
          : 'Payment verified! Class unlocked immediately.'
      );
      if (autoWatch && cls.status === 'recorded') {
        setWatchingRecordingId(cls.id);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Online payment failed.';
      if (msg !== 'Payment cancelled.') {
        showToast(msg);
      }
    } finally {
      setPayingOnlineClassId(null);
    }
  };

  const handleUploadProof = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProof(true);
    try {
      const url = await uploadToCloudinary(
        file,
        instituteConfig.cloudinaryCloudName || DEFAULT_CLOUDINARY_CLOUD_NAME,
        instituteConfig.cloudinaryUploadPreset || DEFAULT_CLOUDINARY_UPLOAD_PRESET,
        'image'
      );
      setProofUrl(url);
      showToast('Payment screenshot uploaded!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Screenshot upload failed.');
    } finally {
      setUploadingProof(false);
      e.target.value = '';
    }
  };

  const handleSubmitClassPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingClass) return;
    setSubmittingPay(true);
    try {
      const ok = await submitLiveClassPayment(payingClass, payMethod, utrInput, proofUrl);
      if (ok) {
        setPayingClass(null);
        setUtrInput('');
        setProofUrl('');
      }
    } catch {
      showToast('Could not submit UTR. Please check your UTR and retry.');
    } finally {
      setSubmittingPay(false);
    }
  };

  if (joinedWebRtcClass) {
    const liveWatermark = [profile?.studentId, profile?.name, profile?.phone || profile?.email]
      .filter(Boolean)
      .join(' · ');
    return (
      <WebRTCLiveRoom
        liveClass={joinedWebRtcClass}
        mode="viewer"
        displayName={profile.name}
        watermarkText={liveWatermark}
        onExit={() => {
          setJoinedWebRtcClassId(null);
          showToast('You left the live WebRTC classroom.');
        }}
      />
    );
  }

  if (watchingRecording) {
    const watermark = [profile?.studentId, profile?.name, profile?.phone || profile?.email]
      .filter(Boolean)
      .join(' · ');
    const recIdx = recordedClasses.findIndex((c) => c.id === watchingRecording.id);
    const prevRec = recIdx > 0 ? recordedClasses[recIdx - 1] : undefined;
    const nextRec =
      recIdx >= 0 && recIdx < recordedClasses.length - 1 ? recordedClasses[recIdx + 1] : undefined;

    const openOtherRecording = (target: LiveClassItem) => {
      if (isClassUnlocked(target)) {
        setWatchingRecordingId(target.id);
      } else {
        setWatchingRecordingId(null);
        void handleDirectChromePay(target, true);
      }
    };

    return (
      <div className="min-h-full bg-[#FAF7F9] pb-10">
        <SubPageHeader
          title="Recorded Lecture"
          onBack={() => setWatchingRecordingId(null)}
        />

        <ProfessionalVideoPlayer
          title={watchingRecording.title}
          subtitle={`${watchingRecording.courseName} · ${watchingRecording.faculty}`}
          videoUrl={watchingRecording.recordingUrl || watchingRecording.zoomLink}
          posterUrl={watchingRecording.thumbnail}
          watermarkText={watermark}
          emptyHint="Recording video has not been uploaded yet. Admin can upload MP4/MOV video directly in Admin Panel → Live & Recorded."
          hasPrev={Boolean(prevRec)}
          hasNext={Boolean(nextRec)}
          onPrev={prevRec ? () => openOtherRecording(prevRec) : undefined}
          onNext={nextRec ? () => openOtherRecording(nextRec) : undefined}
        />

        <div className="px-4 py-5 space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-black/[0.06] space-y-2">
            <p className="text-xs font-semibold text-[#A50050]">
              {watchingRecording.faculty} · {watchingRecording.date} · {watchingRecording.duration}
            </p>
            <h1 className="text-lg font-bold text-[#181818]">{watchingRecording.title}</h1>
            <p className="text-sm text-[#4A4A4A] leading-relaxed">
              {watchingRecording.topicSummary}
            </p>
          </div>

          {recordedClasses.length > 1 && (
            <div className="bg-white rounded-2xl p-4 border border-black/[0.06] space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#A50050]">
                More Recorded Lectures ({recordedClasses.length})
              </p>
              <div className="space-y-2">
                {recordedClasses.map((item) => {
                  const isCurrent = item.id === watchingRecording.id;
                  const unlocked = isClassUnlocked(item);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openOtherRecording(item)}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-center gap-3 transition ${
                        isCurrent
                          ? 'bg-[#FFF5FA] border-[#A50050]/40'
                          : 'bg-[#FAF7F9] border-black/[0.06] hover:border-[#A50050]/25'
                      }`}
                    >
                      <div className="w-16 h-11 rounded-lg overflow-hidden bg-black shrink-0 relative">
                        <SafeImage
                          src={item.thumbnail}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                        {!unlocked && (
                          <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                            <Lock className="w-3.5 h-3.5 text-[#D4A017]" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#181818] truncate">{item.title}</p>
                        <p className="text-[11px] text-[#666] truncate">
                          {item.faculty} · {item.duration}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 ${
                          isCurrent
                            ? 'bg-[#A50050] text-white'
                            : unlocked
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-[#D4A017]/20 text-[#8A6500]'
                        }`}
                      >
                        {isCurrent ? 'Playing' : unlocked ? 'Play' : `₹${item.price || 0}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const onlineGatewayActive =
    instituteConfig.paymentOnlineEnabled !== false &&
    instituteConfig.paymentGatewayProvider !== 'upi-only';
  const gatewayLabel = getGatewayProviderLabel(instituteConfig.paymentGatewayProvider);

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-8">
      <SubPageHeader title="Live & Recorded Classes" />

      <div className="bg-white px-4 py-3 border-b border-black/[0.06]">
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F4EEF1]">
          {[
            { id: 'live' as const, label: `Live Now (${liveCount})` },
            { id: 'upcoming' as const, label: `Upcoming (${upcomingCount})` },
            { id: 'recorded' as const, label: `Recorded (${recordedCount})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`py-2 rounded-lg text-xs font-semibold transition ${
                tab === t.id ? 'bg-[#A50050] text-white' : 'text-[#555]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-black/5">
            <Radio className="w-10 h-10 text-[#A50050]/40 mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#181818]">No {tab} classes right now</p>
            <p className="text-xs text-[#666] mt-1">
              Check other tabs or wait for faculty to publish a new session.
            </p>
          </div>
        ) : (
          filtered.map((cls) => {
            const isReminded = remindedClassIds.includes(cls.id);
            const hasZoom = Boolean(cls.zoomLink && /^https?:\/\//i.test(cls.zoomLink));
            const supportsWebRtc = cls.deliveryMode !== 'zoom';
            const isPaidClass = Boolean(cls.isPaid && (cls.price || 0) > 0);
            const paidRecord = payments.find(
              (p) => p.courseId === cls.id && p.status === 'Paid'
            );
            const pendingRecord = payments.find(
              (p) => p.courseId === cls.id && p.status === 'Pending'
            );
            const serverPaid =
              isServerPaymentVerified(cls.id) ||
              (pendingRecord?.utrNumber ? isServerPaymentVerified(pendingRecord.utrNumber) : false);
            const isUnlocked =
              !isPaidClass || Boolean(paidRecord) || serverPaid || adminRole !== 'none';

            return (
              <article
                key={cls.id}
                className="bg-white rounded-2xl overflow-hidden border border-black/[0.06] shadow-xs"
              >
                <div className="relative h-40 bg-[#181818]">
                  <SafeImage
                    src={cls.thumbnail}
                    alt={cls.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                          cls.status === 'live'
                            ? 'bg-red-600 text-white'
                            : cls.status === 'upcoming'
                            ? 'bg-[#A50050] text-white'
                            : 'bg-[#181818]/90 text-white'
                        }`}
                      >
                        {cls.status === 'live'
                          ? 'LIVE NOW'
                          : cls.status === 'upcoming'
                          ? 'UPCOMING'
                          : 'RECORDED'}
                      </span>
                      {cls.status !== 'recorded' && (
                        <span className="px-2 py-1 rounded-md bg-black/60 text-white text-[10px] font-semibold">
                          {cls.deliveryMode === 'zoom' ? 'Zoom' : 'WebRTC Live'}
                        </span>
                      )}
                    </div>

                    {isPaidClass ? (
                      <span
                        className={`px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wide shadow-sm ${
                          isUnlocked
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#D4A017] text-[#181818]'
                        }`}
                      >
                        {isUnlocked ? 'UNLOCKED' : `₹${(cls.price || 0).toLocaleString('en-IN')}`}
                      </span>
                    ) : (
                      <span className="px-2 py-1 rounded-md bg-emerald-600/90 text-white text-[10px] font-bold">
                        FREE
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 text-white">
                    <h2 className="text-sm sm:text-base font-bold leading-snug">{cls.title}</h2>
                    <p className="text-[11px] text-white/85 mt-0.5">
                      Faculty: {cls.faculty} · {cls.date} · {cls.time}
                    </p>
                  </div>
                </div>

                <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs text-[#444] leading-relaxed">{cls.topicSummary}</p>
                    <p className="text-[11px] text-[#777] flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#A50050]" />
                      {cls.attendees} students · {cls.duration}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!isUnlocked ? (
                      <div className="flex flex-wrap items-center gap-2">
                        {onlineGatewayActive && (
                          <button
                            type="button"
                            disabled={payingOnlineClassId === cls.id}
                            onClick={() => void handleDirectChromePay(cls, cls.status === 'recorded')}
                            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#A50050] to-[#7C003C] hover:opacity-95 disabled:opacity-60 text-white text-xs font-bold shadow-sm flex items-center gap-1.5"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>
                              {payingOnlineClassId === cls.id
                                ? 'Waiting for Chrome...'
                                : `Pay ₹${(cls.price || 0).toLocaleString('en-IN')} in Chrome`}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openPayModal(cls)}
                          className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold ${
                            onlineGatewayActive
                              ? 'border border-[#A50050]/30 bg-white text-[#A50050] hover:bg-[#F9E4EF]/60'
                              : 'bg-gradient-to-r from-[#A50050] to-[#7C003C] text-white shadow-sm'
                          }`}
                        >
                          {pendingRecord
                            ? 'UTR Pending · Edit'
                            : onlineGatewayActive
                            ? 'UPI QR / UTR'
                            : `Pay ₹${(cls.price || 0).toLocaleString('en-IN')} via UPI QR`}
                        </button>
                      </div>
                    ) : (
                      <>
                        {cls.status === 'live' && supportsWebRtc && (
                          <button
                            type="button"
                            onClick={() => void handleJoinWebRtc(cls.id)}
                            className="px-4 py-2.5 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold shadow-sm flex items-center gap-1.5"
                          >
                            <Radio className="w-3.5 h-3.5" />
                            Join Live Class
                          </button>
                        )}

                        {cls.status !== 'recorded' && hasZoom && (
                          <a
                            href={cls.zoomLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2.5 rounded-xl bg-[#181818] hover:bg-black text-white text-xs font-semibold flex items-center gap-1.5"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Join via Zoom
                          </a>
                        )}

                        {cls.status === 'upcoming' && (
                          <button
                            type="button"
                            onClick={() => toggleClassReminder(cls.id)}
                            className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                              isReminded
                                ? 'bg-[#F9E4EF] text-[#A50050]'
                                : 'bg-[#A50050] text-white'
                            }`}
                          >
                            {isReminded ? (
                              <BellRing className="w-3.5 h-3.5" />
                            ) : (
                              <Bell className="w-3.5 h-3.5" />
                            )}
                            {isReminded ? 'Reminder Set' : 'Set Reminder'}
                          </button>
                        )}

                        {cls.status === 'recorded' && (
                          <button
                            type="button"
                            onClick={() => setWatchingRecordingId(cls.id)}
                            className="px-4 py-2.5 rounded-xl bg-[#181818] hover:bg-black text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                          >
                            <Play className="w-3.5 h-3.5 fill-white" />
                            Watch Recording
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Paid Class / Recording UPI Payment Modal */}
      {payingClass && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="px-5 py-4 bg-[#181818] text-white flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold text-[#D4A017] uppercase tracking-wider">
                  Unlock Paid Class / Recording
                </p>
                <h3 className="text-sm font-bold leading-snug mt-0.5">{payingClass.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPayingClass(null)}
                className="p-1.5 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitClassPayment} className="p-5 space-y-4">
              <div className="p-3.5 rounded-xl bg-[#FAF7F9] border border-[#A50050]/20 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#555]">Class Fee Payable</span>
                <span className="text-lg font-extrabold text-[#A50050]">
                  ₹{(payingClass.price || 0).toLocaleString('en-IN')}/-
                </span>
              </div>

              {onlineGatewayActive && (
                <>
                  <button
                    type="button"
                    disabled={Boolean(payingOnlineClassId) || submittingPay}
                    onClick={() => {
                      if (payingClass) {
                        void handleDirectChromePay(payingClass, payingClass.status === 'recorded');
                      }
                    }}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-[#A50050] to-[#7C003C] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-md disabled:opacity-60"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>
                      {payingOnlineClassId === payingClass.id
                        ? 'Waiting for Chrome Payment...'
                        : `Pay ₹${(payingClass.price || 0).toLocaleString('en-IN')} in Chrome (${gatewayLabel})`}
                    </span>
                  </button>

                  <p className="text-[11px] text-center text-[#666] font-semibold">
                    — OR pay manually via UPI QR &amp; submit UTR —
                  </p>
                </>
              )}

              {(instituteConfig.upiId || instituteConfig.paymentQrUrl) ? (
                <div className="p-4 rounded-xl bg-white border border-black/10 space-y-3 text-center">
                  {instituteConfig.paymentQrUrl && (
                    <img
                      src={instituteConfig.paymentQrUrl}
                      alt="IFDA UPI QR Code"
                      className="w-44 h-44 mx-auto rounded-xl object-contain border border-black/10 p-1 bg-white"
                    />
                  )}
                  {instituteConfig.upiId && (
                    <div className="flex items-center justify-center gap-2 bg-[#FAF7F9] px-3 py-2 rounded-xl border border-black/10">
                      <span className="text-xs font-mono font-bold text-[#181818]">
                        {instituteConfig.upiId}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(instituteConfig.upiId || '');
                          showToast('UPI ID copied!');
                        }}
                        className="p-1.5 rounded-lg bg-[#F9E4EF] text-[#A50050]"
                        aria-label="Copy UPI ID"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  {instituteConfig.paymentNote && (
                    <p className="text-[11px] text-[#666]">{instituteConfig.paymentNote}</p>
                  )}
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  Contact IFDA Support ({instituteConfig.institutePhone || '+91 97206 90868'}) for
                  UPI details, then enter your Transaction / UTR ID below.
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#181818] mb-1">
                  Payment Mode
                </label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm bg-white"
                >
                  <option value="UPI / QR Transfer">UPI / QR Code (GPay / PhonePe / Paytm)</option>
                  <option value="Bank Transfer (IMPS/NEFT)">Bank Transfer (IMPS / NEFT)</option>
                  <option value="Institute Fee Desk">Paid at IFDA Fee Desk</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181818] mb-1">
                  UTR / Transaction Reference ID *
                </label>
                <input
                  value={utrInput}
                  onChange={(e) => setUtrInput(e.target.value)}
                  placeholder="Enter 12-digit UTR / Transaction ID"
                  required
                  minLength={6}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181818] mb-1">
                  Payment Screenshot (Optional)
                </label>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F9E4EF] text-[#A50050] text-xs font-semibold cursor-pointer">
                    <CloudUpload className="w-4 h-4" />
                    <span>{uploadingProof ? 'Uploading...' : proofUrl ? 'Change Screenshot' : 'Upload Screenshot'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadProof}
                      disabled={uploadingProof}
                      className="hidden"
                    />
                  </label>
                  {proofUrl && (
                    <span className="text-[11px] font-semibold text-emerald-700">Uploaded ✓</span>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingPay || uploadingProof}
                className="w-full py-3 rounded-xl bg-[#A50050] hover:bg-[#840040] disabled:opacity-60 text-white text-sm font-semibold"
              >
                {submittingPay ? 'Submitting...' : 'Submit Payment for Unlock'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
