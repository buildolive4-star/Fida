import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  CloudUpload,
  CreditCard,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Film,
  GraduationCap,
  Headphones,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  Link2,
  Lock,
  LogOut,
  Mail,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ASSETS, HERO_SLIDES } from '../data/mockData';
import { SIX_MONTH_CURRICULUM, SIX_MONTH_SYLLABUS_PDF_PATH } from '../data/sixMonthCurriculum';
import {
  auth,
  FIREBASE_AUTH_PROVIDERS_URL,
  FIREBASE_AUTH_SETTINGS_URL,
  FIREBASE_AUTH_USERS_URL,
  MAIN_ADMIN_EMAIL,
  makeSafeDocId,
} from '../firebase';
import {
  ChalkboardCategory,
  ChalkboardVideoItem,
  CoAdminPermission,
  CourseItem,
  CourseLesson,
  CourseModule,
  ExamQuestion,
  FashionEvent,
  HeroSlide,
  LiveClassItem,
  NotificationItem,
  OfferRegistrationRecord,
  OnlineTestItem,
  PaymentGatewayProvider,
  PromoOfferConfig,
  ScreenId,
  ShopOrder,
  ShopProduct,
  StudyMaterialItem,
  SupportTicket,
} from '../types/app';
import {
  CloudinaryUploadProgress,
  DEFAULT_CLOUDINARY_CLOUD_NAME,
  DEFAULT_CLOUDINARY_UPLOAD_PRESET,
  formatBytes,
  getCloudinaryVideoPosterUrl,
  isCloudinaryVideoUrl,
  uploadToCloudinary,
} from '../utils/cloudinary';
import {
  checkIfdaPaymentGateway,
  DEFAULT_IFDA_PAYMENT_DISPLAY_NAME,
  DEFAULT_IFDA_PAYMENT_SERVER,
  fetchIfdaAdminTransactions,
  getGatewayProviderLabel,
  IfdaServerPaymentRecord,
  sanitizePaymentServerUrl,
} from '../utils/paymentApi';
import { IfdaLogoMark, SafeImage } from '../components/AppChrome';
import { WebRTCLiveRoom } from '../components/WebRTCLiveRoom';

/* ============================================================
   ADMIN GATE PAGE (100% IN-APP MAIN ADMIN & CO-ADMIN LOGIN)
============================================================ */
export const AdminGatePage: React.FC = () => {
  const {
    adminRole,
    loginMainAdminWithPassword,
    loginAsMainAdminWithGoogle,
    resetPasswordByEmail,
    loginAsCoAdmin,
    navigate,
    exitAdminPanel,
  } = useApp();

  const [mode, setMode] = useState<'main' | 'co'>('main');
  const [mainPass, setMainPass] = useState('');
  const [mainConfirmPass, setMainConfirmPass] = useState('');
  const [showMainPass, setShowMainPass] = useState(false);
  const [mainFirstTime, setMainFirstTime] = useState(false);
  const [coName, setCoName] = useState('');
  const [coPass, setCoPass] = useState('');
  const [showCoPass, setShowCoPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [needsEnable, setNeedsEnable] = useState(false);

  if (adminRole !== 'none') {
    return (
      <div className="min-h-screen bg-[#F6F1F4] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-black/10 p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[#F9E4EF] text-[#A50050] flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#181818]">Admin Access Verified</h1>
          <p className="text-xs text-[#555]">
            Signed in as{' '}
            <span className="font-semibold text-[#181818]">
              {adminRole === 'main-admin' ? `Main Admin (${MAIN_ADMIN_EMAIL})` : 'Active Co-Admin'}
            </span>
          </p>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => navigate('admin-dashboard')}
              className="w-full py-3 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-sm font-semibold"
            >
              Open IFDA Admin Panel
            </button>
            <button
              type="button"
              onClick={exitAdminPanel}
              className="w-full py-2.5 rounded-xl border border-black/10 text-xs font-semibold text-[#444]"
            >
              Return to Student User Panel
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleMainPasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setNeedsEnable(false);
    if (mainFirstTime) {
      if (mainPass.length < 6) {
        setError('Naya password kam se kam 6 characters ka hona chahiye.');
        return;
      }
      if (mainPass !== mainConfirmPass) {
        setError('Dono password match nahi kar rahe. Kripya dubara check karein.');
        return;
      }
    }
    setBusy(true);
    const res = await loginMainAdminWithPassword(mainPass, mainFirstTime);
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Main Admin sign-in failed.');
      if (res.needsProviderEnable) setNeedsEnable(true);
      if (mainFirstTime && res.error?.includes('pehle se bana hua hai')) {
        setMainFirstTime(false);
        setMainConfirmPass('');
      }
    }
  };

  const handleMainGoogleFallback = async () => {
    setError('');
    setInfoMsg('');
    setBusy(true);
    const res = await loginAsMainAdminWithGoogle();
    setBusy(false);
    if (!res.ok) {
      setError(
        res.error ||
          'Google sign-in did not complete. Tap "Send Password Setup / Reset Link" below to sign in with password inside the app.'
      );
    }
  };

  const handleMainReset = async () => {
    setError('');
    setInfoMsg('');
    setBusy(true);
    const res = await resetPasswordByEmail(MAIN_ADMIN_EMAIL);
    setBusy(false);
    if (res.ok) {
      setInfoMsg(
        `Password setup / reset link sent to ${MAIN_ADMIN_EMAIL}. Check both Inbox & Spam/Junk folder (sender: noreply@gen-lang-client-0723952664.firebaseapp.com), set your password via the link, then sign in right here.`
      );
    } else {
      setError(res.error || 'Could not send reset email.');
      if (res.needsProviderEnable) setNeedsEnable(true);
    }
  };

  const handleCoLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setNeedsEnable(false);
    setBusy(true);
    const res = await loginAsCoAdmin(coName, coPass);
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Invalid Co-Admin credentials.');
      if (res.needsProviderEnable) setNeedsEnable(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#151013] text-white flex flex-col justify-between p-4 sm:p-6">
      <div className="flex items-center justify-between max-w-lg w-full mx-auto">
        <button
          type="button"
          onClick={exitAdminPanel}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/75 hover:text-white py-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to User Panel
        </button>
        <span className="text-[11px] font-mono text-[#D4A017]">IFDA ADMIN GATE</span>
      </div>

      <div className="max-w-md w-full mx-auto my-8 bg-white text-[#181818] rounded-2xl p-6 shadow-2xl border border-white/10">
        <div className="flex items-center justify-between mb-5">
          <IfdaLogoMark compact />
          <span className="text-xs font-semibold text-[#A50050] flex items-center gap-1">
            <Shield className="w-4 h-4" />
            Admin Access
          </span>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F4EEF1] mb-5">
          <button
            type="button"
            onClick={() => {
              setMode('main');
              setError('');
              setInfoMsg('');
            }}
            className={`py-2 rounded-lg text-xs font-semibold transition ${
              mode === 'main' ? 'bg-[#A50050] text-white shadow-xs' : 'text-[#555]'
            }`}
          >
            Main Admin
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('co');
              setError('');
              setInfoMsg('');
            }}
            className={`py-2 rounded-lg text-xs font-semibold transition ${
              mode === 'co' ? 'bg-[#A50050] text-white shadow-xs' : 'text-[#555]'
            }`}
          >
            Co-Admin Login
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        {infoMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
            {infoMsg}
          </div>
        )}

        {needsEnable && (
          <div className="mb-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
            <p className="font-bold">Enable Email/Password Sign-In (One Time)</p>
            <p>
              In Firebase Console → Authentication → Sign-in method → enable{' '}
              <span className="font-semibold">Email/Password</span> → Save.
            </p>
            <a
              href={FIREBASE_AUTH_PROVIDERS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#A50050] font-semibold underline"
            >
              Open Firebase Auth Providers
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {mode === 'main' ? (
          <form onSubmit={handleMainPasswordLogin} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#FAF7F9] border border-black/[0.06] space-y-2">
              <div>
                <p className="text-[11px] font-semibold text-[#666]">Authorized Main Admin Email</p>
                <p className="text-xs font-mono font-bold text-[#A50050]">{MAIN_ADMIN_EMAIL}</p>
              </div>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-white border border-black/10">
                <button
                  type="button"
                  onClick={() => {
                    setMainFirstTime(false);
                    setError('');
                    setInfoMsg('');
                  }}
                  className={`py-1.5 rounded-md text-[11px] font-semibold transition ${
                    !mainFirstTime ? 'bg-[#181818] text-white' : 'text-[#555]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMainFirstTime(true);
                    setError('');
                    setInfoMsg('');
                  }}
                  className={`py-1.5 rounded-md text-[11px] font-semibold transition ${
                    mainFirstTime ? 'bg-[#A50050] text-white' : 'text-[#555]'
                  }`}
                >
                  First-Time Setup
                </button>
              </div>
            </div>

            {mainFirstTime && (
              <p className="text-[11px] text-[#555] bg-[#FFF6FA] border border-[#A50050]/20 rounded-xl px-3 py-2">
                Pehli baar login kar rahe hain? <span className="font-bold text-[#A50050]">{MAIN_ADMIN_EMAIL}</span> ke liye apna naya Main Admin password yahan set karein.
              </p>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#181818] mb-1">
                {mainFirstTime ? 'Create New Main Admin Password *' : 'Main Admin Password *'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A50050] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showMainPass ? 'text' : 'password'}
                  value={mainPass}
                  onChange={(e) => setMainPass(e.target.value)}
                  placeholder="Min 6 characters"
                  required
                  minLength={6}
                  autoComplete={mainFirstTime ? 'new-password' : 'current-password'}
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                />
                <button
                  type="button"
                  onClick={() => setShowMainPass(!showMainPass)}
                  aria-label="Toggle Main Admin password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#666] p-1"
                >
                  {showMainPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mainFirstTime && (
              <div>
                <label className="block text-xs font-semibold text-[#181818] mb-1">
                  Confirm New Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#A50050] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showMainPass ? 'text' : 'password'}
                    value={mainConfirmPass}
                    onChange={(e) => setMainConfirmPass(e.target.value)}
                    placeholder="Re-enter new password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-xl bg-[#A50050] hover:bg-[#840040] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition"
            >
              <ShieldCheck className="w-4 h-4" />
              {busy
                ? 'Verifying...'
                : mainFirstTime
                ? 'Create Password & Open Admin Panel'
                : 'Sign In as Main Admin'}
            </button>

            <div className="pt-2 space-y-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleMainReset()}
                className="w-full py-2.5 rounded-xl border border-[#A50050]/25 bg-[#FFF6FA] hover:bg-[#F9E4EF] text-xs font-semibold text-[#A50050] flex items-center justify-center gap-1.5 transition"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Send Password Setup / Reset Link to {MAIN_ADMIN_EMAIL}</span>
              </button>

              <div className="flex items-center justify-between text-[11px] pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setMainFirstTime(!mainFirstTime);
                    setMainConfirmPass('');
                    setError('');
                  }}
                  className="font-semibold text-[#555] hover:text-[#A50050] hover:underline"
                >
                  {mainFirstTime ? 'Already have account? Sign In' : 'Brand new account? First-Time Setup'}
                </button>
                <a
                  href={FIREBASE_AUTH_SETTINGS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#666] hover:text-[#181818] inline-flex items-center gap-1"
                >
                  <span>Auth Domains</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            <div className="pt-3 border-t border-black/[0.06] space-y-1.5 text-center">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleMainGoogleFallback()}
                className="w-full py-2.5 rounded-xl border border-black/15 bg-[#FAF7F9] hover:bg-[#F9E4EF] text-xs font-semibold text-[#181818] transition"
              >
                Sign in with Google ({MAIN_ADMIN_EMAIL})
              </button>
              <p className="text-[10.5px] text-[#666]">
                Mobile App &amp; ifda.co.in par Password login best kaam karta hai. Agar pehle Google se login kiya tha toh upar &ldquo;Send Password Setup / Reset Link&rdquo; tap karke password set karein.
              </p>
            </div>
          </form>
        ) : (
          <form onSubmit={handleCoLogin} className="space-y-4">
            <p className="text-xs text-[#555] leading-relaxed">
              Sign in directly inside the app with the Co-Admin{' '}
              <span className="font-semibold text-[#181818]">Name</span> and{' '}
              <span className="font-semibold text-[#181818]">Password</span> created by Main Admin.
            </p>

            <div>
              <label className="block text-xs font-semibold text-[#181818] mb-1">
                Co-Admin Name *
              </label>
              <input
                type="text"
                value={coName}
                onChange={(e) => setCoName(e.target.value)}
                placeholder="Enter your Co-Admin name"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#181818] mb-1">Password *</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A50050] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showCoPass ? 'text' : 'password'}
                  value={coPass}
                  onChange={(e) => setCoPass(e.target.value)}
                  placeholder="Enter Co-Admin password"
                  required
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                />
                <button
                  type="button"
                  onClick={() => setShowCoPass(!showCoPass)}
                  aria-label="Toggle Co-Admin password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#666] p-1"
                >
                  {showCoPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-xl bg-[#181818] hover:bg-black disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition"
            >
              <KeyRound className="w-4 h-4 text-[#D4A017]" />
              {busy ? 'Verifying Credentials...' : 'Login as Co-Admin'}
            </button>
          </form>
        )}
      </div>

      <p className="text-center text-[11px] text-white/45">
        Tip: Tap &ldquo;IFDA&rdquo; 5 times in the Student App header anytime to open Admin Access.
      </p>
    </div>
  );
};

/* ============================================================
   CLOUDINARY DIRECT UPLOAD HELPER BUTTON
============================================================ */
const CloudinaryUploadBtn: React.FC<{
  accept: string;
  resourceType: 'image' | 'video' | 'raw' | 'auto';
  label: string;
  onUploaded: (url: string) => void;
}> = ({ accept, resourceType, label, onUploaded }) => {
  const { instituteConfig, showToast } = useApp();
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number>(0);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const activeCloud = instituteConfig.cloudinaryCloudName || DEFAULT_CLOUDINARY_CLOUD_NAME;
    const activePreset = instituteConfig.cloudinaryUploadPreset || DEFAULT_CLOUDINARY_UPLOAD_PRESET;
    setUploading(true);
    setProgress(0);
    try {
      const url = await uploadToCloudinary(file, activeCloud, activePreset, resourceType, {
        onProgress: (info) => setProgress(info.percent),
      });
      onUploaded(url);
      showToast('Uploaded to Cloudinary successfully!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cloudinary upload failed.');
    } finally {
      setUploading(false);
      setProgress(0);
      e.target.value = '';
    }
  };

  return (
    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F9E4EF] hover:bg-[#F8DDEB] text-[#A50050] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition">
      <CloudUpload className="w-3.5 h-3.5" />
      <span className="tabular-nums">
        {uploading ? (progress > 0 ? `Uploading ${progress}%` : 'Uploading...') : label}
      </span>
      <input type="file" accept={accept} className="hidden" onChange={handleFile} disabled={uploading} />
    </label>
  );
};

/* ============================================================
   DIRECT VIDEO UPLOADER (CHUNKED PROGRESS + INSTANT PREVIEW)
============================================================ */
const DirectVideoUploader: React.FC<{
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
  title?: string;
  onPosterReady?: (posterUrl: string) => void;
}> = ({
  value,
  onChange,
  placeholder = 'Cloudinary MP4 Video URL OR Zoom Recording Link',
  title = 'Direct Video Upload (MP4, MOV, WebM, MKV)',
  onPosterReady,
}) => {
  const { instituteConfig, showToast } = useApp();
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [progressInfo, setProgressInfo] = useState<CloudinaryUploadProgress | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  const startUpload = async (file: File) => {
    setUploadError(null);
    const isVideo =
      file.type.startsWith('video/') ||
      /\.(mp4|mov|webm|mkv|m4v|avi|3gp|flv)$/i.test(file.name);
    if (!isVideo) {
      const msg = 'Please select a valid video file (MP4, MOV, WebM, MKV).';
      setUploadError(msg);
      showToast(msg);
      return;
    }

    const activeCloud = instituteConfig.cloudinaryCloudName || DEFAULT_CLOUDINARY_CLOUD_NAME;
    const activePreset =
      instituteConfig.cloudinaryUploadPreset || DEFAULT_CLOUDINARY_UPLOAD_PRESET;

    const controller = new AbortController();
    abortRef.current = controller;
    setUploading(true);
    setFileName(file.name || 'lecture_video.mp4');
    setProgressInfo({
      percent: 0,
      loadedBytes: 0,
      totalBytes: file.size,
      stage: 'uploading',
    });

    try {
      const url = await uploadToCloudinary(file, activeCloud, activePreset, 'video', {
        signal: controller.signal,
        onProgress: (info) => setProgressInfo(info),
      });
      onChange(url);
      setUploadError(null);
      const autoPoster = getCloudinaryVideoPosterUrl(url);
      if (autoPoster && onPosterReady) {
        onPosterReady(autoPoster);
      }
      showToast('Video uploaded directly! Preview is ready.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Video upload failed.';
      if (msg !== 'Upload cancelled.') {
        setUploadError(msg);
      }
      showToast(msg);
    } finally {
      setUploading(false);
      abortRef.current = null;
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    setUploading(false);
    setProgressInfo(null);
  };

  const hasDirectVideoPreview =
    Boolean(value.trim()) &&
    (isCloudinaryVideoUrl(value) ||
      /\.(mp4|webm|mov|m4v|ogg)(\?|$)/i.test(value.trim()));
  const posterPreview = getCloudinaryVideoPosterUrl(value);

  return (
    <div className="p-3.5 rounded-xl bg-white border border-[#A50050]/20 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#F9E4EF] text-[#A50050] flex items-center justify-center shrink-0">
            <Film className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#181818] truncate">{title}</p>
            <p className="text-[10px] text-[#666]">
              Supports direct phone/PC gallery upload &amp; large HD videos (auto-chunked)
            </p>
          </div>
        </div>

        {!uploading && (
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition">
            <CloudUpload className="w-3.5 h-3.5" />
            <span>Select Video</span>
            <input
              ref={inputRef}
              type="file"
              accept="video/*,.mp4,.mov,.webm,.mkv,.m4v"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void startUpload(file);
              }}
            />
          </label>
        )}
      </div>

      {/* Drop Zone when idle */}
      {!uploading && !hasDirectVideoPreview && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) void startUpload(dropped);
          }}
          onClick={() => inputRef.current?.click()}
          className={`rounded-xl border-2 border-dashed p-4 text-center cursor-pointer transition ${
            dragging
              ? 'border-[#A50050] bg-[#FFF5FA]'
              : 'border-black/15 hover:border-[#A50050]/50 bg-[#FAF7F9]'
          }`}
        >
          <Video className="w-6 h-6 text-[#A50050] mx-auto mb-1.5" />
          <p className="text-xs font-semibold text-[#181818]">
            Tap to pick or drop lecture video here
          </p>
          <p className="text-[11px] text-[#666] mt-0.5">
            MP4, MOV, WebM, MKV · Direct Cloudinary Video CDN (up to 100 MB on Free plan)
          </p>
        </div>
      )}

      {/* Persistent Inline Upload Error Banner */}
      {uploadError && !uploading && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold leading-snug">{uploadError}</p>
            <button
              type="button"
              onClick={() => setUploadError(null)}
              className="px-2 py-0.5 rounded bg-white border border-red-200 text-[10px] font-bold text-red-700 shrink-0"
            >
              Dismiss
            </button>
          </div>
          <p className="text-[11px] text-red-700">
            Tip: Agar video 100 MB se bada hai to compress karein ya neeche YouTube / Google Drive link paste karein.
          </p>
        </div>
      )}

      {/* Live Progress Bar */}
      {uploading && progressInfo && (
        <div className="p-3 rounded-xl bg-[#FFF6FA] border border-[#A50050]/25 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#181818] truncate">
              {progressInfo.stage === 'processing'
                ? 'Finalizing HD Video...'
                : `Uploading: ${fileName}`}
            </span>
            <span className="font-bold text-[#A50050] tabular-nums shrink-0">
              {progressInfo.percent}%
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-black/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#A50050] to-[#D4A017] transition-all duration-200"
              style={{ width: `${Math.max(4, progressInfo.percent)}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#666]">
            <span className="tabular-nums">
              {formatBytes(progressInfo.loadedBytes)} / {formatBytes(progressInfo.totalBytes)}
            </span>
            <button
              type="button"
              onClick={handleCancel}
              className="px-2.5 py-1 rounded-lg bg-white border border-red-200 text-red-600 font-semibold hover:bg-red-50"
            >
              Cancel Upload
            </button>
          </div>
        </div>
      )}

      {/* Instant Inline Preview */}
      {!uploading && hasDirectVideoPreview && (
        <div className="rounded-xl overflow-hidden border border-black/15 bg-black">
          <video
            src={value}
            poster={posterPreview}
            controls
            playsInline
            preload="metadata"
            controlsList="nodownload"
            className="w-full max-h-52 object-contain bg-black"
          />
          <div className="px-3 py-2 bg-[#141414] flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/90">
            <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Video Ready for Students
            </span>
            <div className="flex items-center gap-2">
              {posterPreview && onPosterReady && (
                <button
                  type="button"
                  onClick={() => {
                    onPosterReady(posterPreview);
                    showToast('Video thumbnail frame applied!');
                  }}
                  className="px-2 py-1 rounded bg-white/15 hover:bg-white/25 text-white font-semibold"
                >
                  Use Frame as Thumbnail
                </button>
              )}
              <button
                type="button"
                onClick={() => onChange('')}
                className="px-2 py-1 rounded bg-red-500/20 hover:bg-red-500/35 text-red-200 font-semibold"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Direct URL Fallback Input */}
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full px-3.5 py-2 rounded-xl bg-[#FAF7F9] border border-black/15 text-xs"
      />
    </div>
  );
};

/* ============================================================
   MAIN ADMIN DASHBOARD PAGE
============================================================ */
type AdminSection =
  | 'overview'
  | 'banners'
  | 'coadmins'
  | 'courses'
  | 'live'
  | 'chalkboard'
  | 'materials'
  | 'tests'
  | 'events'
  | 'admissions'
  | 'students'
  | 'shop'
  | 'support'
  | 'settings';

const PERMISSION_LABELS: { id: CoAdminPermission; label: string }[] = [
  { id: 'courses', label: 'Courses & Lessons' },
  { id: 'live-classes', label: 'WebRTC & Zoom Live Classes' },
  { id: 'materials', label: 'Cloudinary PDF Materials' },
  { id: 'exams', label: 'Online Tests' },
  { id: 'events', label: 'Events & Workshops' },
  { id: 'admissions', label: 'Admissions, Fees & Certificates' },
  { id: 'shop', label: 'IFDA Shop & Orders' },
  { id: 'support', label: 'Support & Broadcasts' },
];

export const AdminDashboardPage: React.FC = () => {
  const {
    adminRole,
    adminSession,
    exitAdminPanel,
    logoutAdminSession,
    navigate,
    courses,
    liveClasses,
    studyMaterials,
    onlineTests,
    events,
    shopProducts,
    chalkboardVideos,
    instituteConfig,
    coAdmins,
    allAdmissions,
    allPayments,
    allShopOrders,
    allTickets,
    allStudents,
    allCertificates,
    allEventRegistrations,
    courseDiscussions,
    replyCourseDiscussion,
    deleteCourseDiscussion,
    allOfferRegistrations,
    updateOfferRegistrationStatus,
    createCoAdmin,
    toggleCoAdminActive,
    resetCoAdminPassword,
    deleteCoAdmin,
    saveCourse,
    deleteCourse,
    saveLiveClass,
    deleteLiveClass,
    saveStudyMaterial,
    deleteStudyMaterial,
    saveOnlineTest,
    deleteOnlineTest,
    saveEvent,
    deleteEvent,
    saveShopProduct,
    deleteShopProduct,
    saveChalkboardVideo,
    deleteChalkboardVideo,
    updateShopOrderStatus,
    updatePaymentStatus,
    updateAdmissionStatus,
    replySupportTicket,
    issueCertificate,
    sendBroadcastNotification,
    saveInstituteConfig,
    resetStudentDeviceSession,
    resetPasswordByEmail,
    showToast,
  } = useApp();

  const [section, setSection] = useState<AdminSection>('overview');
  const [broadcastingClass, setBroadcastingClass] = useState<LiveClassItem | null>(null);
  const [startingCourseLiveId, setStartingCourseLiveId] = useState<string | null>(null);

  // Co-Admin form state
  const [newCoName, setNewCoName] = useState('');
  const [newCoPass, setNewCoPass] = useState('');
  const [newCoPerms, setNewCoPerms] = useState<CoAdminPermission[]>([
    'courses',
    'live-classes',
    'materials',
    'exams',
    'events',
    'admissions',
    'shop',
    'support',
  ]);
  const [coError, setCoError] = useState('');
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [resetPassValue, setResetPassValue] = useState('');

  // Course form state
  const [editingCourse, setEditingCourse] = useState<CourseItem | null>(null);
  const [courseFormOpen, setCourseFormOpen] = useState(false);
  const [cCode, setCCode] = useState('');
  const [cName, setCName] = useState('');
  const [cCategory, setCCategory] = useState<CourseItem['category']>('Fashion Design');
  const [cDuration, setCDuration] = useState('6 Months');
  const [cFees, setCFees] = useState('45000');
  const [cAdmFee, setCAdmFee] = useState('5000');
  const [cInstallments, setCInstallments] = useState('3');
  const [cImage, setCImage] = useState<string>(ASSETS.COURSE_CFD);
  const [cDesc, setCDesc] = useState('');
  const [cFaculty, setCFaculty] = useState('');
  const [cFacultyRole, setCFacultyRole] = useState('Lead Faculty');
  const [cFacultyQual, setCFacultyQual] = useState('');
  const [cFacultyExp, setCFacultyExp] = useState('');
  const [cFacultyPhoto, setCFacultyPhoto] = useState('');
  const [cFeatured, setCFeatured] = useState(true);
  const [cSyllabusPdfUrl, setCSyllabusPdfUrl] = useState('');
  const [cSyllabusPdfTitle, setCSyllabusPdfTitle] = useState('');
  const [cModulesDraft, setCModulesDraft] = useState<CourseModule[] | null>(null);
  const [cDayLessonsDraft, setCDayLessonsDraft] = useState<CourseLesson[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [resettingStudentUid, setResettingStudentUid] = useState<string | null>(null);
  const [sendingResetEmailKey, setSendingResetEmailKey] = useState<string | null>(null);
  const [sentResetEmails, setSentResetEmails] = useState<Record<string, boolean>>({});
  const [manualResetEmail, setManualResetEmail] = useState('');
  const [manualResetBusy, setManualResetBusy] = useState(false);
  const [manualResetStatus, setManualResetStatus] = useState<{ ok: boolean; text: string } | null>(
    null
  );
  // Lesson editor inside Course form
  const [lessonCourseId, setLessonCourseId] = useState<string | null>(null);
  const [lDayNum, setLDayNum] = useState('1');
  const [lTitle, setLTitle] = useState('');
  const [lDuration, setLDuration] = useState('30 min');
  const [lDesc, setLDesc] = useState('');
  const [lVideoUrl, setLVideoUrl] = useState('');
  const [lNotesUrl, setLNotesUrl] = useState('');

  // Live class form state (supports Add + Edit + Custom Thumbnail + Paid Fee)
  const [editingLiveClass, setEditingLiveClass] = useState<LiveClassItem | null>(null);
  const [lcTitle, setLcTitle] = useState('');
  const [lcCourse, setLcCourse] = useState('');
  const [lcFaculty, setLcFaculty] = useState('');
  const [lcDate, setLcDate] = useState('Today');
  const [lcTime, setLcTime] = useState('04:00 PM IST');
  const [lcDuration, setLcDuration] = useState('60 min');
  const [lcStatus, setLcStatus] = useState<LiveClassItem['status']>('live');
  const [lcDelivery, setLcDelivery] = useState<'webrtc' | 'zoom' | 'recording'>('webrtc');
  const [lcZoomLink, setLcZoomLink] = useState('');
  const [lcRecordingUrl, setLcRecordingUrl] = useState('');
  const [lcThumb, setLcThumb] = useState<string>(ASSETS.HERO_2);
  const [lcSummary, setLcSummary] = useState('');
  const [lcIsPaid, setLcIsPaid] = useState(false);
  const [lcPrice, setLcPrice] = useState('');

  // Study material form state
  const [mTitle, setMTitle] = useState('');
  const [mCategory, setMCategory] = useState<StudyMaterialItem['category']>('Fashion Design');
  const [mPages, setMPages] = useState('24');
  const [mSize, setMSize] = useState('3.2 MB');
  const [mAuthor, setMAuthor] = useState('IFDA Academic Cell');
  const [mPdfUrl, setMPdfUrl] = useState('');

  // Online Test form state
  const [tTitle, setTTitle] = useState('');
  const [tCourse, setTCourse] = useState('');
  const [tDuration, setTDuration] = useState('15');
  const [tPassing, setTPassing] = useState('60');
  const [tQuestions, setTQuestions] = useState<ExamQuestion[]>([]);
  const [qPrompt, setQPrompt] = useState('');
  const [qOpts, setQOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [qCorrect, setQCorrect] = useState(0);

  // Event form state (with Edit + Event-only Gallery uploader)
  const [editingEvent, setEditingEvent] = useState<FashionEvent | null>(null);
  const [eName, setEName] = useState('');
  const [eSubtitle, setESubtitle] = useState('');
  const [eDate, setEDate] = useState('20 Dec 2026');
  const [eTime, setETime] = useState('5:00 PM');
  const [eLocation, setELocation] = useState('');
  const [eVenue, setEVenue] = useState('IFDA Main Atelier');
  const [eFee, setEFee] = useState('0');
  const [eBanner, setEBanner] = useState<string>(ASSETS.EVENT_RUNWAY);
  const [eDesc, setEDesc] = useState('');
  const [eGallery, setEGallery] = useState<string[]>([]);
  const [eGalleryUrlInput, setEGalleryUrlInput] = useState('');

  // Certificate issue form
  const [certStudentUid, setCertStudentUid] = useState('');
  const [certStudentName, setCertStudentName] = useState('');
  const [certCourseName, setCertCourseName] = useState('');
  const [certGrade, setCertGrade] = useState('Distinction (A+)');
  const [certDirectorName, setCertDirectorName] = useState(
    instituteConfig.directorName || 'Mr. Saim Khan'
  );

  // Shop product form state
  const [editingProduct, setEditingProduct] = useState<ShopProduct | null>(null);
  const [pName, setPName] = useState('');
  const [pCategory, setPCategory] = useState<ShopProduct['category']>('Design Kits');
  const [pPrice, setPPrice] = useState('');
  const [pOriginalPrice, setPOriginalPrice] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pImage, setPImage] = useState('');
  const [pInStock, setPInStock] = useState(true);

  // Chalkboard 9:16 vertical video form state
  const [editingChalkId, setEditingChalkId] = useState<string | null>(null);
  const [chTitle, setChTitle] = useState('');
  const [chCategory, setChCategory] = useState<ChalkboardCategory>('Kurti Drafting');
  const [chDuration, setChDuration] = useState('02:30');
  const [chInstructor, setChInstructor] = useState('IFDA Pattern Studio');
  const [chDesc, setChDesc] = useState('');
  const [chVideoUrl, setChVideoUrl] = useState('');
  const [chPosterUrl, setChPosterUrl] = useState('');
  const [chStepsText, setChStepsText] = useState('');

  // Support reply, Discussion reply & Broadcast
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [discReplyMap, setDiscReplyMap] = useState<Record<string, string>>({});
  const [bCategory, setBCategory] = useState<NotificationItem['category']>('Courses');
  const [bTitle, setBTitle] = useState('');
  const [bDesc, setBDesc] = useState('');

  // Homepage Offer / Entrance Test / Competition Popup Draft
  const DEFAULT_PROMO_OFFER: PromoOfferConfig = {
    enabled: false,
    offerType: 'Competition',
    badge: 'IFDA National Showcase',
    title: 'IFDA Fashion Designing Competition & Scholarship Test',
    subtitle:
      'Showcase your fashion creativity, win exciting sewing machines, cash prizes & up to 100% IFDA course scholarship!',
    bannerImage: ASSETS.EVENT_RUNWAY,
    feeAmount: 49,
    ctaLabel: 'Register Now',
    registrationCloseIso: '2026-12-31T23:59',
    registrationCloseLabel: '31 Dec 2026',
    timeline: [
      {
        label: 'Registration Open',
        date: 'Open Now',
        detail: 'Fill the quick registration form inside the IFDA app.',
      },
      {
        label: 'Design / Test Round',
        date: 'Announced on WhatsApp',
        detail: 'Submit your garment creation or complete the online entrance quiz.',
      },
      {
        label: 'Results & Grand Prizes',
        date: 'Final Showcase Day',
        detail: 'Top winners receive certificates, gifts, and IFDA scholarships.',
      },
    ],
    prizesHeadline: 'Exciting Prizes & Scholarships Worth ₹50,000+',
    prizesSummary:
      '1st Prize: Sewing Machine + 100% Scholarship · 2nd Prize: Fashion Design Kit + 50% Scholarship · All Participants: Verified IFDA Certificate.',
    aboutText:
      'Open to all fashion enthusiasts, beginners, and boutique learners across India. Participate from home with full faculty guidance from IFDA.',
    rulesText:
      '1. One entry per student mobile number. 2. Original work or honest online test attempt required. 3. IFDA jury decision will be final.',
  };

  const [promoDraft, setPromoDraft] = useState<PromoOfferConfig>(
    instituteConfig.promoOffer || DEFAULT_PROMO_OFFER
  );

  // Institute, Support, UPI, Cloudinary & Header Slideshow config
  const [cloudName, setCloudName] = useState(
    instituteConfig.cloudinaryCloudName || DEFAULT_CLOUDINARY_CLOUD_NAME
  );
  const [uploadPreset, setUploadPreset] = useState(
    instituteConfig.cloudinaryUploadPreset || DEFAULT_CLOUDINARY_UPLOAD_PRESET
  );
  const [instPhone, setInstPhone] = useState(instituteConfig.institutePhone || '');
  const [instWhatsApp, setInstWhatsApp] = useState(instituteConfig.instituteWhatsApp || '');
  const [instEmail, setInstEmail] = useState(instituteConfig.instituteEmail || '');
  const [supportHours, setSupportHours] = useState(
    instituteConfig.supportHours || 'Mon–Sat, 9 AM – 7 PM'
  );
  const [instAddress, setInstAddress] = useState(instituteConfig.instituteAddress || '');
  const [directorName, setDirectorName] = useState(
    instituteConfig.directorName || 'Mr. Saim Khan'
  );
  const [upiId, setUpiId] = useState(instituteConfig.upiId || '');
  const [paymentQrUrl, setPaymentQrUrl] = useState(instituteConfig.paymentQrUrl || '');
  const [paymentNote, setPaymentNote] = useState(instituteConfig.paymentNote || '');
  const [gatewayProvider, setGatewayProvider] = useState<PaymentGatewayProvider>(
    instituteConfig.paymentGatewayProvider || 'razorpay'
  );
  const [gatewayServerUrl, setGatewayServerUrl] = useState(
    instituteConfig.paymentServerUrl || DEFAULT_IFDA_PAYMENT_SERVER
  );
  const [gatewayDisplayName, setGatewayDisplayName] = useState(
    instituteConfig.paymentDisplayName || DEFAULT_IFDA_PAYMENT_DISPLAY_NAME
  );
  const [gatewayOnlineEnabled, setGatewayOnlineEnabled] = useState<boolean>(
    instituteConfig.paymentOnlineEnabled !== false
  );
  const [gatewayTestResult, setGatewayTestResult] = useState<string>('');
  const [gatewayTesting, setGatewayTesting] = useState<boolean>(false);
  const [slidesDraft, setSlidesDraft] = useState<HeroSlide[]>(
    instituteConfig.heroSlides && instituteConfig.heroSlides.length > 0
      ? instituteConfig.heroSlides
      : HERO_SLIDES
  );

  const [rzpGateway, setRzpGateway] = useState<{
    checked: boolean;
    reachable: boolean;
    razorpayConfigured: boolean;
    serverUrl: string;
  }>({
    checked: false,
    reachable: false,
    razorpayConfigured: false,
    serverUrl: instituteConfig.paymentServerUrl || DEFAULT_IFDA_PAYMENT_SERVER,
  });
  const [rzpTransactions, setRzpTransactions] = useState<IfdaServerPaymentRecord[]>([]);
  const [rzpTotalRevenue, setRzpTotalRevenue] = useState<number>(0);
  const [rzpLoading, setRzpLoading] = useState<boolean>(false);

  const loadGatewayAndTransactions = React.useCallback(async () => {
    setRzpLoading(true);
    try {
      const status = await checkIfdaPaymentGateway();
      setRzpGateway({
        checked: true,
        reachable: status.reachable,
        razorpayConfigured: status.razorpayConfigured,
        serverUrl: status.serverUrl,
      });
      if (status.reachable && adminRole === 'main-admin' && auth.currentUser) {
        const token = await auth.currentUser.getIdToken();
        const txRes = await fetchIfdaAdminTransactions(token);
        if (txRes.ok) {
          setRzpTransactions(txRes.transactions);
          setRzpTotalRevenue(txRes.totalRevenue);
        }
      }
    } finally {
      setRzpLoading(false);
    }
  }, [adminRole]);

  useEffect(() => {
    if (section === 'admissions') {
      void loadGatewayAndTransactions();
    }
  }, [section, loadGatewayAndTransactions]);

  useEffect(() => {
    setCloudName(instituteConfig.cloudinaryCloudName || DEFAULT_CLOUDINARY_CLOUD_NAME);
    setUploadPreset(instituteConfig.cloudinaryUploadPreset || DEFAULT_CLOUDINARY_UPLOAD_PRESET);
    setInstPhone(instituteConfig.institutePhone || '');
    setInstWhatsApp(instituteConfig.instituteWhatsApp || '');
    setInstEmail(instituteConfig.instituteEmail || '');
    setSupportHours(instituteConfig.supportHours || 'Mon–Sat, 9 AM – 7 PM');
    setInstAddress(instituteConfig.instituteAddress || '');
    setDirectorName(instituteConfig.directorName || 'Mr. Saim Khan');
    setCertDirectorName(instituteConfig.directorName || 'Mr. Saim Khan');
    setUpiId(instituteConfig.upiId || '');
    setPaymentQrUrl(instituteConfig.paymentQrUrl || '');
    setPaymentNote(instituteConfig.paymentNote || '');
    setGatewayProvider(instituteConfig.paymentGatewayProvider || 'razorpay');
    setGatewayServerUrl(instituteConfig.paymentServerUrl || DEFAULT_IFDA_PAYMENT_SERVER);
    setGatewayDisplayName(
      instituteConfig.paymentDisplayName || DEFAULT_IFDA_PAYMENT_DISPLAY_NAME
    );
    setGatewayOnlineEnabled(instituteConfig.paymentOnlineEnabled !== false);
    if (instituteConfig.heroSlides && instituteConfig.heroSlides.length > 0) {
      setSlidesDraft(instituteConfig.heroSlides);
    }
    if (instituteConfig.promoOffer) {
      setPromoDraft(instituteConfig.promoOffer);
    }
  }, [instituteConfig]);

  if (adminRole === 'none') {
    return <AdminGatePage />;
  }

  // If hosting a live WebRTC broadcast right now
  if (broadcastingClass) {
    return (
      <div className="min-h-screen bg-[#120E10] p-0 sm:p-4">
        <div className="max-w-6xl mx-auto">
          <WebRTCLiveRoom
            liveClass={broadcastingClass}
            mode="host"
            displayName={adminSession?.name || broadcastingClass.faculty}
            onExit={() => setBroadcastingClass(null)}
            onBroadcastStateChange={(live) => {
              void saveLiveClass({
                ...broadcastingClass,
                status: live ? 'live' : 'recorded',
                deliveryMode: live ? 'webrtc' : broadcastingClass.deliveryMode || 'webrtc',
              });
            }}
          />
        </div>
      </div>
    );
  }

  const allNavItems: { id: AdminSection; label: string; icon: React.ReactNode; mainOnly?: boolean }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'banners', label: 'Home Banners / Offers', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'coadmins', label: 'Co-Admins', icon: <UserPlus className="w-4 h-4" />, mainOnly: true },
    { id: 'courses', label: 'Courses & Fees', icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'live', label: 'Live & Recorded', icon: <Radio className="w-4 h-4" /> },
    { id: 'chalkboard', label: 'Chalkboard (9:16)', icon: <Film className="w-4 h-4" /> },
    { id: 'materials', label: 'PDF Materials', icon: <FileText className="w-4 h-4" /> },
    { id: 'tests', label: 'Online Tests', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'events', label: 'Events & Gallery', icon: <Calendar className="w-4 h-4" /> },
    { id: 'admissions', label: 'Admissions & Fees', icon: <Award className="w-4 h-4" /> },
    { id: 'students', label: 'Students & Devices', icon: <Users className="w-4 h-4" /> },
    { id: 'shop', label: 'IFDA Shop', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'support', label: 'Support & Alerts', icon: <Headphones className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings & UPI', icon: <Settings className="w-4 h-4" /> },
  ];
  const navItems = allNavItems.filter((item) => !item.mainOnly || adminRole === 'main-admin');

  const handleCreateCoAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCoError('');
    const res = await createCoAdmin(newCoName, newCoPass, newCoPerms);
    if (!res.ok) {
      setCoError(res.error || 'Could not create Co-Admin.');
      return;
    }
    setNewCoName('');
    setNewCoPass('');
  };

  const openCourseEditor = (course?: CourseItem) => {
    if (course) {
      setEditingCourse(course);
      setCCode(course.shortCode);
      setCName(course.name);
      setCCategory(course.category);
      setCDuration(course.duration);
      setCFees(String(course.fees));
      setCAdmFee(String(course.admissionFee));
      setCInstallments(String(course.installmentsCount || 3));
      setCImage(course.image);
      setCDesc(course.description);
      setCFaculty(course.faculty?.name || '');
      setCFacultyRole(course.faculty?.role || 'Lead Faculty');
      setCFacultyQual(course.faculty?.qualification || '');
      setCFacultyExp(course.faculty?.experience || '');
      setCFacultyPhoto(course.faculty?.photo || '');
      setCFeatured(Boolean(course.featuredOnHome));
      setCSyllabusPdfUrl(course.syllabusPdfUrl || '');
      setCSyllabusPdfTitle(course.syllabusPdfTitle || '');
      const existingLessons = (course.modules || []).flatMap((m) => m.lessons || []);
      setCDayLessonsDraft(
        existingLessons.map((les, idx) => ({
          ...les,
          dayNumber: les.dayNumber || idx + 1,
        }))
      );
      setCModulesDraft(course.modules && course.modules.length > 1 ? course.modules : null);
    } else {
      setEditingCourse(null);
      setCCode('');
      setCName('');
      setCCategory('Fashion Design');
      setCDuration('6 Months');
      setCFees('45000');
      setCAdmFee('5000');
      setCInstallments('3');
      setCImage(ASSETS.COURSE_CFD);
      setCDesc('');
      setCFaculty('');
      setCFacultyRole('Lead Faculty');
      setCFacultyQual('');
      setCFacultyExp('');
      setCFacultyPhoto('');
      setCFeatured(true);
      setCSyllabusPdfUrl('');
      setCSyllabusPdfTitle('');
      setCModulesDraft(null);
      setCDayLessonsDraft([]);
    }
    setCourseFormOpen(true);
  };

  const addDraftDayLesson = () => {
    setCDayLessonsDraft((prev) => {
      const nextDay = prev.length + 1;
      return [
        ...prev,
        {
          id: makeSafeDocId('day', String(nextDay)),
          dayNumber: nextDay,
          title: `Day ${nextDay} Class`,
          duration: '35 min',
          description: '',
          videoTopics: ['Step-by-Step Studio Demo'],
          notesFilename: `Day_${nextDay}_Notes.pdf`,
          videoUrl: '',
          notesUrl: '',
        },
      ];
    });
  };

  const loadSixMonthCourseTemplate = () => {
    setEditingCourse(null);
    setCCode('CFD-6M');
    setCName('6-Month Fashion Design Course');
    setCCategory('Fashion Design');
    setCDuration('6 Months');
    setCFees('45000');
    setCAdmFee('5000');
    setCInstallments('3');
    setCImage(ASSETS.COURSE_CFD);
    setCDesc(
      'Official 6-Month IFDA Fashion Design program covering Introduction to Fashion Design, Textile Fabric & Colour, Fashion Illustration, Pattern Making & Garment Construction, Garment Details Fitting & Styling, Portfolio & Final Project, and Practical Work & Assessment.'
    );
    setCFaculty('IFDA Senior Faculty');
    setCFacultyRole('Lead Fashion Design Mentor');
    setCFacultyQual('Master in Fashion & Apparel Design');
    setCFacultyExp('10+ Years Studio & Industry');
    setCFeatured(true);
    setCSyllabusPdfUrl(SIX_MONTH_SYLLABUS_PDF_PATH);
    setCSyllabusPdfTitle('6-Month Fashion Design Course Syllabus (Official PDF)');
    let dayCounter = 0;
    const templateModules: CourseModule[] = SIX_MONTH_CURRICULUM.map((m, idx) => ({
      id: m.id,
      number: idx + 1,
      title: `${m.tag}: ${m.title}`,
      lessons: m.topics.map((topic, tIdx) => {
        dayCounter += 1;
        return {
          id: `${m.id}-l${tIdx + 1}`,
          dayNumber: dayCounter,
          title: topic,
          duration: '45 min',
          description: m.summary,
          videoTopics: [m.title, topic],
          notesFilename: 'IFDA-6-Month-Fashion-Design-Course-Syllabus.pdf',
          notesUrl: SIX_MONTH_SYLLABUS_PDF_PATH,
        };
      }),
    }));
    setCModulesDraft(templateModules);
    setCDayLessonsDraft(templateModules.flatMap((m) => m.lessons));
    setCourseFormOpen(true);
    showToast('Loaded official 6-Month Fashion Design syllabus (7 modules, 28 day classes)!');
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const feesNum = Math.max(0, Number(cFees) || 0);
    const admNum = Math.max(0, Number(cAdmFee) || 0);
    const instNum = Math.max(1, Math.min(12, Math.round(Number(cInstallments) || 1)));
    const facultyObj = {
      name: cFaculty.trim() || 'IFDA Senior Faculty',
      role: cFacultyRole.trim() || 'Lead Faculty',
      qualification: cFacultyQual.trim() || 'Fashion Design Specialist',
      experience: cFacultyExp.trim() || 'IFDA Faculty Member',
      photo: cFacultyPhoto.trim() || editingCourse?.faculty?.photo || ASSETS.FACULTY_PRIYA,
    };

    const cleanedDayLessons: CourseLesson[] = cDayLessonsDraft
      .filter((l) => l.title.trim())
      .map((l, idx) => ({
        id: l.id || makeSafeDocId('day', `${idx + 1}`),
        dayNumber: Number(l.dayNumber) > 0 ? Number(l.dayNumber) : idx + 1,
        title: l.title.trim(),
        duration: (l.duration || '35 min').trim(),
        description: (l.description || 'Step-by-step recorded class lecture.').trim(),
        videoTopics:
          Array.isArray(l.videoTopics) && l.videoTopics.length > 0
            ? l.videoTopics
            : ['Step-by-Step Studio Demo'],
        notesFilename: l.notesFilename || `Day_${idx + 1}_Notes.pdf`,
        ...(l.videoUrl?.trim() ? { videoUrl: l.videoUrl.trim() } : {}),
        ...(l.notesUrl?.trim() ? { notesUrl: l.notesUrl.trim() } : {}),
      }));

    const resolvedModules: CourseModule[] =
      cModulesDraft && cModulesDraft.length > 1 && cleanedDayLessons.length === cModulesDraft.flatMap((m) => m.lessons).length
        ? cModulesDraft
        : [
            {
              id: 'mod-1',
              number: 1,
              title: 'Day-by-Day Video Classes',
              lessons: cleanedDayLessons,
            },
          ];

    const item: CourseItem = editingCourse
      ? {
          ...editingCourse,
          shortCode: cCode.trim() || 'IFDA',
          name: cName.trim(),
          homeDisplayName: cName.trim(),
          category: cCategory,
          duration: cDuration.trim(),
          fees: feesNum,
          feesFormatted: `₹${feesNum.toLocaleString('en-IN')}/-`,
          admissionFee: admNum,
          installmentsCount: instNum,
          image: cImage.trim() || ASSETS.COURSE_CFD,
          description: cDesc.trim(),
          featuredOnHome: cFeatured,
          faculty: facultyObj,
          syllabusPdfUrl: cSyllabusPdfUrl.trim(),
          syllabusPdfTitle: cSyllabusPdfTitle.trim(),
          modules: resolvedModules,
        }
      : {
          id: makeSafeDocId('course', cCode || cName),
          shortCode: cCode.trim() || 'NEW',
          name: cName.trim(),
          homeDisplayName: cName.trim(),
          category: cCategory,
          duration: cDuration.trim(),
          fees: feesNum,
          feesFormatted: `₹${feesNum.toLocaleString('en-IN')}/-`,
          admissionFee: admNum,
          installmentsCount: instNum,
          rating: 4.9,
          studentsCount: 120,
          mode: 'Online / Offline / Hybrid',
          certificateType: 'Verified IFDA Institute Certificate',
          image: cImage.trim() || ASSETS.COURSE_CFD,
          featuredOnHome: cFeatured,
          description: cDesc.trim() || 'Comprehensive IFDA fashion training program.',
          highlights: [
            'Day-by-Day HD recorded video classes inside Classroom',
            'Live WebRTC & Zoom mentorship sessions',
            'Verified QR-code IFDA digital certificate',
          ],
          faculty: facultyObj,
          syllabusPdfUrl: cSyllabusPdfUrl.trim(),
          syllabusPdfTitle: cSyllabusPdfTitle.trim(),
          modules: resolvedModules,
          isPublished: true,
        };

    await saveCourse(item, !editingCourse);
    setCourseFormOpen(false);
    setEditingCourse(null);
    setCModulesDraft(null);
    setCDayLessonsDraft([]);
    setCSyllabusPdfUrl('');
    setCSyllabusPdfTitle('');
  };

  const handleAddLessonToCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = courses.find((c) => c.id === lessonCourseId);
    if (!target || !lTitle.trim()) return;
    const existingCount = (target.modules || []).reduce((acc, m) => acc + m.lessons.length, 0);
    const parsedDay = Math.max(1, Number(lDayNum) || existingCount + 1);
    const newLesson: CourseLesson = {
      id: makeSafeDocId('day', `${parsedDay}-${lTitle}`),
      dayNumber: parsedDay,
      title: lTitle.trim(),
      duration: lDuration.trim() || '30 min',
      description: lDesc.trim() || 'Day-by-day recorded fashion lecture & practical demonstration.',
      videoTopics: ['Live Demonstration', 'Atelier Notes'],
      notesFilename: `Day_${parsedDay}_${lTitle.trim().replace(/\s+/g, '_')}.pdf`,
      ...(lVideoUrl.trim() ? { videoUrl: lVideoUrl.trim() } : {}),
      ...(lNotesUrl.trim() ? { notesUrl: lNotesUrl.trim() } : {}),
    };
    const nextModules =
      target.modules && target.modules.length > 0
        ? target.modules.map((m, idx) =>
            idx === 0 ? { ...m, lessons: [...m.lessons, newLesson] } : m
          )
        : [{ id: 'mod-1', number: 1, title: 'Day-by-Day Video Classes', lessons: [newLesson] }];

    await saveCourse({ ...target, modules: nextModules }, false);
    setLDayNum(String(existingCount + 2));
    setLTitle('');
    setLDesc('');
    setLVideoUrl('');
    setLNotesUrl('');
  };

  const handleDeleteLessonFromCourse = async (course: CourseItem, lessonId: string) => {
    const nextModules = course.modules.map((m) => ({
      ...m,
      lessons: m.lessons.filter((l) => l.id !== lessonId),
    }));
    await saveCourse({ ...course, modules: nextModules }, false);
  };

  const handleGoLiveForCourse = async (course: CourseItem) => {
    if (startingCourseLiveId) return;
    setStartingCourseLiveId(course.id);
    try {
      const existing = liveClasses.find(
        (lc) =>
          lc.deliveryMode === 'webrtc' &&
          ((lc.courseName || '').toLowerCase() === course.name.toLowerCase() ||
            (lc.webrtcRoomId || '') === `room-${course.id}`)
      );
      const livePayload: LiveClassItem = existing
        ? {
            ...existing,
            status: 'live',
            date: 'Today',
            time: 'LIVE NOW',
            deliveryMode: 'webrtc',
            isPublished: true,
          }
        : {
            id: makeSafeDocId('live', course.shortCode || course.name),
            title: `${course.name} — Live Class`,
            courseName: course.name,
            faculty: course.faculty?.name || adminSession?.name || 'IFDA Faculty',
            facultyPhoto: course.faculty?.photo || ASSETS.FACULTY_PRIYA,
            date: 'Today',
            time: 'LIVE NOW',
            duration: '60 min',
            status: 'live',
            attendees: 0,
            thumbnail: course.image || ASSETS.HERO_2,
            topicSummary: `Live interactive studio class for ${course.name} enrolled students.`,
            deliveryMode: 'webrtc',
            webrtcRoomId: `room-${course.id}`.slice(0, 128),
            isPaid: false,
            price: 0,
            isPublished: true,
          };

      const saved = await saveLiveClass(livePayload, !existing);
      if (saved) {
        setBroadcastingClass(saved);
      }
    } finally {
      setStartingCourseLiveId(null);
    }
  };

  const resetLiveClassForm = () => {
    setEditingLiveClass(null);
    setLcTitle('');
    setLcCourse('');
    setLcFaculty('');
    setLcDate('Today');
    setLcTime('04:00 PM IST');
    setLcDuration('60 min');
    setLcStatus('live');
    setLcDelivery('webrtc');
    setLcZoomLink('');
    setLcRecordingUrl('');
    setLcThumb(ASSETS.HERO_2);
    setLcSummary('');
    setLcIsPaid(false);
    setLcPrice('');
  };

  const openLiveClassEditor = (cls: LiveClassItem) => {
    setEditingLiveClass(cls);
    setLcTitle(cls.title);
    setLcCourse(cls.courseName);
    setLcFaculty(cls.faculty);
    setLcDate(cls.date || 'Today');
    setLcTime(cls.time || '04:00 PM IST');
    setLcDuration(cls.duration || '60 min');
    setLcStatus(cls.status);
    setLcDelivery(cls.deliveryMode || 'webrtc');
    setLcZoomLink(cls.zoomLink || '');
    setLcRecordingUrl(cls.recordingUrl || '');
    setLcThumb(cls.thumbnail || ASSETS.HERO_2);
    setLcSummary(cls.topicSummary || '');
    setLcIsPaid(Boolean(cls.isPaid && (cls.price || 0) > 0));
    setLcPrice(cls.price ? String(cls.price) : '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateLiveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lcTitle.trim()) return;
    const isNew = !editingLiveClass;
    const id = editingLiveClass ? editingLiveClass.id : makeSafeDocId('live', lcTitle);
    const parsedPrice = lcIsPaid ? Math.max(0, Number(lcPrice) || 0) : 0;
    const item: LiveClassItem = {
      id,
      title: lcTitle.trim(),
      courseName: lcCourse.trim(),
      faculty: lcFaculty.trim(),
      facultyPhoto: editingLiveClass?.facultyPhoto || ASSETS.FACULTY_PRIYA,
      date: lcDate.trim(),
      time: lcTime.trim(),
      duration: lcDuration.trim(),
      status: lcStatus,
      attendees: editingLiveClass?.attendees || 1,
      thumbnail: lcThumb.trim() || ASSETS.HERO_2,
      topicSummary: lcSummary.trim() || 'Interactive IFDA studio session.',
      deliveryMode: lcDelivery,
      zoomLink: lcZoomLink.trim(),
      recordingUrl: lcRecordingUrl.trim(),
      webrtcRoomId: editingLiveClass?.webrtcRoomId || `room-${id}`,
      isPaid: lcIsPaid && parsedPrice > 0,
      price: parsedPrice,
      isPublished: true,
    };
    await saveLiveClass(item, isNew);
    resetLiveClassForm();
  };

  const handleCreateMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim()) return;
    const item: StudyMaterialItem = {
      id: makeSafeDocId('mat', mTitle),
      title: mTitle.trim(),
      category: mCategory,
      fileType: 'PDF',
      pages: Number(mPages) || 12,
      fileSize: mSize.trim() || '2.5 MB',
      fileName: `${mTitle.trim().replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`,
      pdfUrl: mPdfUrl.trim(),
      updatedAt: 'Today',
      author: mAuthor.trim() || 'IFDA Faculty',
      previewSections: [
        {
          heading: 'Study Guide Overview',
          body: mPdfUrl.trim()
            ? 'Hosted on Cloudinary PDF CDN. Use the embedded viewer or Download button above to read the complete handbook.'
            : 'Official IFDA course handout prepared by studio faculty.',
        },
      ],
      isPublished: true,
    };
    await saveStudyMaterial(item, true);
    setMTitle('');
    setMPdfUrl('');
  };

  const handleAddQuestionDraft = () => {
    if (!qPrompt.trim() || qOpts.some((o) => !o.trim())) {
      showToast('Enter question text and all 4 options.');
      return;
    }
    setTQuestions((prev) => [
      ...prev,
      {
        id: makeSafeDocId('q'),
        question: qPrompt.trim(),
        options: [qOpts[0].trim(), qOpts[1].trim(), qOpts[2].trim(), qOpts[3].trim()],
        correctIndex: qCorrect,
        explanation: 'Verified by IFDA Examination Cell.',
      },
    ]);
    setQPrompt('');
    setQOpts(['', '', '', '']);
    setQCorrect(0);
  };

  const handleCreateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tTitle.trim() || tQuestions.length === 0) {
      showToast('Add a test title and at least 1 MCQ question.');
      return;
    }
    const item: OnlineTestItem = {
      id: makeSafeDocId('test', tTitle),
      title: tTitle.trim(),
      courseName: tCourse.trim(),
      status: 'available',
      questionsCount: tQuestions.length,
      durationMinutes: Number(tDuration) || 15,
      passingPercent: Number(tPassing) || 60,
      questions: tQuestions,
      isPublished: true,
    };
    await saveOnlineTest(item, true);
    setTTitle('');
    setTQuestions([]);
  };

  const openEventEditor = (ev?: FashionEvent) => {
    if (ev) {
      setEditingEvent(ev);
      setEName(ev.name);
      setESubtitle(ev.subtitle);
      setEDate(ev.date);
      setETime(ev.time);
      setELocation(ev.location);
      setEVenue(ev.venue);
      setEFee(String(ev.fee));
      setEBanner(ev.banner);
      setEDesc(ev.description);
      setEGallery((ev.gallery || []).filter((g) => Boolean(g && g.trim())));
      setEGalleryUrlInput('');
    } else {
      setEditingEvent(null);
      setEName('');
      setESubtitle('');
      setEDate('20 Dec 2026');
      setETime('5:00 PM');
      setELocation('');
      setEVenue('IFDA Main Atelier');
      setEFee('0');
      setEBanner(ASSETS.EVENT_RUNWAY);
      setEDesc('');
      setEGallery([]);
      setEGalleryUrlInput('');
    }
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eName.trim()) return;
    const feeNum = Math.max(0, Number(eFee) || 0);
    const cleanedGallery = eGallery.map((u) => u.trim()).filter(Boolean);
    const item: FashionEvent = editingEvent
      ? {
          ...editingEvent,
          name: eName.trim(),
          subtitle: eSubtitle.trim() || 'IFDA Signature Fashion Event',
          date: eDate.trim(),
          time: eTime.trim(),
          location: eLocation.trim() || 'IFDA Campus',
          venue: eVenue.trim(),
          fee: feeNum,
          feeLabel: feeNum > 0 ? `₹${feeNum}/- (Free for IFDA Students)` : 'Free for IFDA Students',
          banner: eBanner.trim() || ASSETS.EVENT_RUNWAY,
          description: eDesc.trim() || 'Official IFDA showcase & fashion workshop.',
          gallery: cleanedGallery,
        }
      : {
          id: makeSafeDocId('evt', eName),
          name: eName.trim(),
          subtitle: eSubtitle.trim() || 'IFDA Signature Fashion Event',
          date: eDate.trim(),
          time: eTime.trim(),
          location: eLocation.trim() || 'IFDA Campus',
          venue: eVenue.trim(),
          fee: feeNum,
          feeLabel: feeNum > 0 ? `₹${feeNum}/- (Free for IFDA Students)` : 'Free for IFDA Students',
          organizer: 'IFDA – Institute of Fashion Design & Art',
          status: 'upcoming',
          featuredOnHome: true,
          banner: eBanner.trim() || ASSETS.EVENT_RUNWAY,
          description: eDesc.trim() || 'Official IFDA showcase & fashion workshop.',
          highlights: ['Live runway & student showcase', 'Participation certificate for all attendees'],
          gallery: cleanedGallery,
          isPublished: true,
        };
    await saveEvent(item, !editingEvent);
    openEventEditor();
  };

  const openProductEditor = (prod?: ShopProduct) => {
    if (prod) {
      setEditingProduct(prod);
      setPName(prod.name);
      setPCategory(prod.category);
      setPPrice(String(prod.price));
      setPOriginalPrice(prod.mrp ? String(prod.mrp) : '');
      setPDesc(prod.description);
      setPImage(prod.image);
      setPInStock(prod.inStock);
    } else {
      setEditingProduct(null);
      setPName('');
      setPCategory('Design Kits');
      setPPrice('');
      setPOriginalPrice('');
      setPDesc('');
      setPImage('');
      setPInStock(true);
    }
  };

  const handleSaveShopProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim() || !pPrice) return;
    const priceNum = Math.max(0, Number(pPrice) || 0);
    const origNum = Number(pOriginalPrice) || 0;
    const item: ShopProduct = {
      id: editingProduct ? editingProduct.id : makeSafeDocId('prod', pName),
      name: pName.trim(),
      category: pCategory,
      price: priceNum,
      mrp: origNum > priceNum ? origNum : undefined,
      description: pDesc.trim() || 'Official IFDA fashion studio product.',
      image: pImage.trim() || ASSETS.COURSE_CFD,
      inStock: pInStock,
      isPublished: true,
    };
    await saveShopProduct(item, !editingProduct);
    openProductEditor();
  };

  const handleIssueCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certStudentName.trim() || !certCourseName.trim()) return;
    const certNo = `IFDA-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    await issueCertificate({
      userId: certStudentUid || undefined,
      certificateNo: certNo,
      courseName: certCourseName.trim(),
      studentName: certStudentName.trim(),
      completionDate: new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      grade: certGrade,
      directorName: certDirectorName.trim() || instituteConfig.directorName || 'Mr. Saim Khan',
      credentialHash: `VERIFIED-${certNo}`,
    });
    setCertStudentName('');
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bTitle.trim() || !bDesc.trim()) return;
    await sendBroadcastNotification({
      category: bCategory,
      title: bTitle.trim(),
      description: bDesc.trim(),
    });
    setBTitle('');
    setBDesc('');
  };

  return (
    <div className="min-h-screen bg-[#F5F2F4] text-[#181818] flex flex-col">
      {/* Top Admin Bar */}
      <header className="sticky top-0 z-30 bg-[#181818] text-white border-b border-white/10 px-4 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#A50050] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold truncate leading-tight">IFDA Admin Console</p>
            <p className="text-[11px] text-white/70 truncate">
              {adminRole === 'main-admin' ? 'Main Admin' : 'Co-Admin'} · {adminSession?.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={exitAdminPanel}
            className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold whitespace-nowrap transition"
          >
            User Panel
          </button>
          <button
            type="button"
            onClick={logoutAdminSession}
            aria-label="Logout Admin"
            className="px-3 py-2 rounded-lg bg-[#A50050] hover:bg-[#840040] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Exit Admin</span>
          </button>
        </div>
      </header>

      {/* Mobile Horizontal Nav */}
      <div className="lg:hidden bg-white border-b border-black/[0.08] px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSection(item.id)}
            className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
              section === item.id
                ? 'bg-[#A50050] text-white'
                : 'text-[#444] hover:bg-[#F9E4EF]/60'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>

      {/* Main Workspace: Desktop Sidebar + Content */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <aside className="hidden lg:flex w-60 shrink-0 flex-col bg-white border-r border-black/[0.08] p-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 text-left transition ${
                section === item.id
                  ? 'bg-[#A50050] text-white'
                  : 'text-[#333] hover:bg-[#F9E4EF]/60 hover:text-[#A50050]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </aside>

        <div className="flex-1 p-4 sm:p-6 space-y-6 min-w-0">
          {/* ================= SECTION: OVERVIEW ================= */}
          {section === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-[#181818]">Institute Operations Overview</h1>
                  <p className="text-xs text-[#666] mt-0.5">
                    Live Firebase Firestore · Every real course, class, PDF, test &amp; event you
                    save here appears immediately in the Student User Panel.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSection('courses');
                    openCourseEditor();
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Add New Course
                </button>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                {[
                  { label: 'Courses', value: courses.length, target: 'courses' as AdminSection },
                  { label: 'Live & Recorded', value: liveClasses.length, target: 'live' as AdminSection },
                  { label: 'PDF Materials', value: studyMaterials.length, target: 'materials' as AdminSection },
                  { label: 'Online Tests', value: onlineTests.length, target: 'tests' as AdminSection },
                  { label: 'Events', value: events.length, target: 'events' as AdminSection },
                  { label: 'Admissions', value: allAdmissions.length, target: 'admissions' as AdminSection },
                  { label: 'Shop Orders', value: allShopOrders.length, target: 'shop' as AdminSection },
                  {
                    label: adminRole === 'main-admin' ? 'Co-Admins' : 'Support Tickets',
                    value: adminRole === 'main-admin' ? coAdmins.length : allTickets.length,
                    target: (adminRole === 'main-admin' ? 'coadmins' : 'support') as AdminSection,
                  },
                ].map((kpi) => (
                  <button
                    key={kpi.label}
                    type="button"
                    onClick={() => setSection(kpi.target)}
                    className="bg-white rounded-xl p-4 border border-black/[0.08] text-left hover:border-[#A50050]/40 transition"
                  >
                    <p className="text-xs text-[#666]">{kpi.label}</p>
                    <p className="text-2xl font-bold text-[#181818] mt-1">{kpi.value}</p>
                  </button>
                ))}
              </div>

              {/* Quick Actions */}
              <div className="bg-white rounded-xl p-5 border border-black/[0.08] space-y-3">
                <h2 className="text-sm font-bold text-[#181818]">Quick Launch Workflows</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <button
                    type="button"
                    onClick={() => setSection('banners')}
                    className="p-4 rounded-xl bg-[#FFF6FA] border border-[#A50050]/25 hover:border-[#A50050] text-left transition"
                  >
                    <ImageIcon className="w-5 h-5 text-[#A50050] mb-2" />
                    <p className="text-sm font-bold">Home Offer Banners</p>
                    <p className="text-xs text-[#666] mt-0.5">
                      Change top Home banner image &amp; run promotional offers
                    </p>
                  </button>
                  {adminRole === 'main-admin' && (
                    <button
                      type="button"
                      onClick={() => setSection('coadmins')}
                      className="p-4 rounded-xl bg-[#FAF7F9] border border-black/[0.07] hover:border-[#A50050] text-left transition"
                    >
                      <UserPlus className="w-5 h-5 text-[#A50050] mb-2" />
                      <p className="text-sm font-bold">Create Co-Admin</p>
                      <p className="text-xs text-[#666] mt-0.5">
                        Add faculty/staff using only Name &amp; Password
                      </p>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSection('live')}
                    className="p-4 rounded-xl bg-[#FAF7F9] border border-black/[0.07] hover:border-[#A50050] text-left transition"
                  >
                    <Radio className="w-5 h-5 text-[#A50050] mb-2" />
                    <p className="text-sm font-bold">Live &amp; Recorded Classes</p>
                    <p className="text-xs text-[#666] mt-0.5">
                      Set fee, custom thumbnail &amp; launch WebRTC/Zoom classes
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSection('materials')}
                    className="p-4 rounded-xl bg-[#FAF7F9] border border-black/[0.07] hover:border-[#A50050] text-left transition"
                  >
                    <Link2 className="w-5 h-5 text-[#A50050] mb-2" />
                    <p className="text-sm font-bold">Add Cloudinary PDFs</p>
                    <p className="text-xs text-[#666] mt-0.5">
                      Share Cloudinary PDF handbooks &amp; recorded lectures
                    </p>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ================= SECTION: HOME OFFER BANNERS / SLIDESHOW ================= */}
          {section === 'banners' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-[#181818]">
                    Home Top Offer Banners &amp; Slideshow ({slidesDraft.length})
                  </h1>
                  <p className="text-xs text-[#666] mt-0.5">
                    Upload your own offer posters or banner images for the top of the Student Home
                    screen. Turn on &ldquo;Full Offer Poster Image Only&rdquo; to display your
                    designed poster cleanly without overlay text.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSlidesDraft((prev) => [
                      ...prev,
                      {
                        id: makeSafeDocId('slide'),
                        badge: 'Special Offer',
                        headingPrefix: '',
                        headingBrand: '',
                        subheading: '',
                        ctaLabel: 'View Offer',
                        targetScreen: 'all-courses',
                        image: ASSETS.HERO_1,
                        imageOnly: true,
                      },
                    ])
                  }
                  className="px-4 py-2.5 rounded-xl bg-[#F9E4EF] text-[#A50050] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Add Offer Banner Slide
                </button>
              </div>

              <div className="space-y-4">
                {slidesDraft.map((slide, idx) => (
                  <div
                    key={slide.id}
                    className="bg-white rounded-xl p-5 border border-black/[0.08] space-y-4 shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-[#181818]">
                        Banner Slide #{idx + 1}
                      </p>
                      {slidesDraft.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setSlidesDraft((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-xs font-semibold text-red-600 inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remove Slide
                        </button>
                      )}
                    </div>

                    {/* Prominent Banner Image Preview + Direct Upload */}
                    <div className="space-y-2.5">
                      <label className="block text-xs font-bold text-[#A50050]">
                        Banner / Offer Poster Image
                      </label>
                      {slide.image && (
                        <div className="relative h-36 sm:h-44 rounded-xl overflow-hidden border border-black/10 bg-[#FAF7F9]">
                          <SafeImage
                            src={slide.image}
                            alt={`Banner Slide ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <input
                          value={slide.image}
                          onChange={(e) =>
                            setSlidesDraft((prev) =>
                              prev.map((s, i) => (i === idx ? { ...s, image: e.target.value } : s))
                            )
                          }
                          placeholder="Paste Banner Image URL or click Upload Banner Image"
                          className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FAF7F9] border border-black/15 text-xs"
                        />
                        <CloudinaryUploadBtn
                          accept="image/*"
                          resourceType="image"
                          label="Upload Banner Image"
                          onUploaded={(url) =>
                            setSlidesDraft((prev) =>
                              prev.map((s, i) => (i === idx ? { ...s, image: url } : s))
                            )
                          }
                        />
                      </div>
                    </div>

                    {/* Full Offer Poster Mode Toggle */}
                    <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FFF6FA] border border-[#A50050]/20 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(slide.imageOnly)}
                        onChange={(e) =>
                          setSlidesDraft((prev) =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, imageOnly: e.target.checked } : s
                            )
                          )
                        }
                        className="mt-0.5 accent-[#A50050]"
                      />
                      <div>
                        <p className="text-xs font-bold text-[#181818]">
                          Full Offer Poster Image Only (Hide Overlay Text)
                        </p>
                        <p className="text-[11px] text-[#666]">
                          Check this if your uploaded banner image already contains your offer text
                          and design. Uncheck to show text overlay on the left.
                        </p>
                      </div>
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#555] mb-1">
                          Button Text (Leave empty to hide button)
                        </label>
                        <input
                          value={slide.ctaLabel}
                          onChange={(e) =>
                            setSlidesDraft((prev) =>
                              prev.map((s, i) =>
                                i === idx ? { ...s, ctaLabel: e.target.value } : s
                              )
                            )
                          }
                          placeholder="e.g. Explore Offer / Enroll Now"
                          className="w-full px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#555] mb-1">
                          Open Screen On Tap
                        </label>
                        <select
                          value={slide.targetScreen}
                          onChange={(e) =>
                            setSlidesDraft((prev) =>
                              prev.map((s, i) =>
                                i === idx ? { ...s, targetScreen: e.target.value as ScreenId } : s
                              )
                            )
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                        >
                          <option value="all-courses">All Courses</option>
                          <option value="live-classes">Live &amp; Recorded Classes</option>
                          <option value="events">Events</option>
                          <option value="shop">IFDA Shop</option>
                          <option value="study-materials">Study Materials</option>
                        </select>
                      </div>

                      {!slide.imageOnly && (
                        <>
                          <input
                            value={slide.badge}
                            onChange={(e) =>
                              setSlidesDraft((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, badge: e.target.value } : s
                                )
                              )
                            }
                            placeholder="Top Badge (e.g. Flat 20% Off Offer)"
                            className="px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                          />
                          <input
                            value={slide.headingPrefix}
                            onChange={(e) =>
                              setSlidesDraft((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, headingPrefix: e.target.value } : s
                                )
                              )
                            }
                            placeholder="Heading Line"
                            className="px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                          />
                          <input
                            value={slide.headingBrand}
                            onChange={(e) =>
                              setSlidesDraft((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, headingBrand: e.target.value } : s
                                )
                              )
                            }
                            placeholder="Highlight Brand / Offer Text (e.g. IFDA)"
                            className="px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                          />
                          <input
                            value={slide.subheading}
                            onChange={(e) =>
                              setSlidesDraft((prev) =>
                                prev.map((s, i) =>
                                  i === idx ? { ...s, subheading: e.target.value } : s
                                )
                              )
                            }
                            placeholder="Short description line"
                            className="px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                          />
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => void saveInstituteConfig({ heroSlides: slidesDraft })}
                className="px-6 py-3 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-sm font-semibold shadow-md"
              >
                Save Home Banners Live
              </button>

              {/* ================= HOMEPAGE OFFER / ENTRANCE TEST / COMPETITION POPUP MANAGER ================= */}
              <div className="pt-4 border-t border-black/10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#181818]">
                      Homepage Offer / Entrance Test / Competition Popup
                    </h2>
                    <p className="text-xs text-[#666] mt-0.5">
                      Show a popup form on the Student Home screen for National Competitions,
                      Scholarship Entrance Tests, or Limited-Time Offers with live countdown timer
                      and registration tracking.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPromoDraft({ ...DEFAULT_PROMO_OFFER, enabled: true });
                      showToast('Loaded Competition & Entrance Test template. Tap Save Popup Live!');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#181818] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#D4A017]" />
                    Load Competition Template
                  </button>
                </div>

                <div className="bg-white rounded-xl p-5 border border-[#A50050]/25 space-y-4 shadow-xs">
                  <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FFF6FA] border border-[#A50050]/20 cursor-pointer">
                    <div>
                      <p className="text-sm font-bold text-[#181818]">
                        Enable Homepage Popup ({promoDraft.enabled ? 'LIVE ON HOME' : 'HIDDEN'})
                      </p>
                      <p className="text-[11px] text-[#666]">
                        Turn ON to display this popup &amp; offer strip on the Student Home screen.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(promoDraft.enabled)}
                      onChange={(e) =>
                        setPromoDraft((prev) => ({ ...prev, enabled: e.target.checked }))
                      }
                      className="w-5 h-5 accent-[#A50050]"
                    />
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#555] mb-1">
                        Popup Type
                      </label>
                      <select
                        value={promoDraft.offerType}
                        onChange={(e) =>
                          setPromoDraft((prev) => ({
                            ...prev,
                            offerType: e.target.value as PromoOfferConfig['offerType'],
                          }))
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-black/15 text-xs bg-white"
                      >
                        <option value="Competition">Fashion Competition</option>
                        <option value="Entrance Test">Entrance / Scholarship Test</option>
                        <option value="Special Offer">Special Admission Offer</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#555] mb-1">
                        Top Tag / Badge
                      </label>
                      <input
                        value={promoDraft.badge}
                        onChange={(e) =>
                          setPromoDraft((prev) => ({ ...prev, badge: e.target.value }))
                        }
                        placeholder="e.g. National Level Competition"
                        className="w-full px-3 py-2.5 rounded-xl border border-black/15 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#555] mb-1">
                        Registration Fee (₹ — 0 for Free)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={promoDraft.feeAmount}
                        onChange={(e) =>
                          setPromoDraft((prev) => ({
                            ...prev,
                            feeAmount: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="w-full px-3 py-2.5 rounded-xl border border-black/15 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#555] mb-1">
                        Popup Headline *
                      </label>
                      <input
                        value={promoDraft.title}
                        onChange={(e) =>
                          setPromoDraft((prev) => ({ ...prev, title: e.target.value }))
                        }
                        placeholder="e.g. National Fashion Designing Competition 2026"
                        className="w-full px-3 py-2.5 rounded-xl border border-black/15 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#555] mb-1">
                        Button Label
                      </label>
                      <input
                        value={promoDraft.ctaLabel}
                        onChange={(e) =>
                          setPromoDraft((prev) => ({ ...prev, ctaLabel: e.target.value }))
                        }
                        placeholder="e.g. Register Now"
                        className="w-full px-3 py-2.5 rounded-xl border border-black/15 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#555] mb-1">
                      Short Sub-Headline
                    </label>
                    <input
                      value={promoDraft.subtitle}
                      onChange={(e) =>
                        setPromoDraft((prev) => ({ ...prev, subtitle: e.target.value }))
                      }
                      placeholder="Short exciting summary shown under the title"
                      className="w-full px-3 py-2.5 rounded-xl border border-black/15 text-xs"
                    />
                  </div>

                  {/* Popup Poster Banner Image */}
                  <div className="space-y-2">
                    <label className="block text-[11px] font-bold text-[#A50050]">
                      Popup Banner / Poster Image
                    </label>
                    {promoDraft.bannerImage && (
                      <div className="h-32 sm:h-40 rounded-xl overflow-hidden border border-black/10 bg-[#FAF7F9]">
                        <SafeImage
                          src={promoDraft.bannerImage}
                          alt="Offer popup banner"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        value={promoDraft.bannerImage}
                        onChange={(e) =>
                          setPromoDraft((prev) => ({ ...prev, bannerImage: e.target.value }))
                        }
                        placeholder="Paste Banner Image URL or Upload Poster"
                        className="flex-1 px-3 py-2 rounded-xl bg-[#FAF7F9] border border-black/15 text-xs"
                      />
                      <CloudinaryUploadBtn
                        accept="image/*"
                        resourceType="image"
                        label="Upload Popup Poster"
                        onUploaded={(url) =>
                          setPromoDraft((prev) => ({ ...prev, bannerImage: url }))
                        }
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#555] mb-1">
                        Countdown End Date &amp; Time
                      </label>
                      <input
                        type="datetime-local"
                        value={promoDraft.registrationCloseIso}
                        onChange={(e) =>
                          setPromoDraft((prev) => ({
                            ...prev,
                            registrationCloseIso: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-black/15 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#555] mb-1">
                        Registration Close Label
                      </label>
                      <input
                        value={promoDraft.registrationCloseLabel}
                        onChange={(e) =>
                          setPromoDraft((prev) => ({
                            ...prev,
                            registrationCloseLabel: e.target.value,
                          }))
                        }
                        placeholder="e.g. 5th July 2026"
                        className="w-full px-3 py-2 rounded-xl border border-black/15 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#555] mb-1">
                        Prizes / Offer Highlight Heading
                      </label>
                      <input
                        value={promoDraft.prizesHeadline}
                        onChange={(e) =>
                          setPromoDraft((prev) => ({ ...prev, prizesHeadline: e.target.value }))
                        }
                        placeholder="e.g. Exciting Gifts & Scholarships"
                        className="w-full px-3 py-2 rounded-xl border border-black/15 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#555] mb-1">
                        Prizes / Rewards Details
                      </label>
                      <input
                        value={promoDraft.prizesSummary}
                        onChange={(e) =>
                          setPromoDraft((prev) => ({ ...prev, prizesSummary: e.target.value }))
                        }
                        placeholder="1st Prize, 2nd Prize, Participation Certificate..."
                        className="w-full px-3 py-2 rounded-xl border border-black/15 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#555] mb-1">
                        About Competition / Entrance Test
                      </label>
                      <textarea
                        rows={2}
                        value={promoDraft.aboutText}
                        onChange={(e) =>
                          setPromoDraft((prev) => ({ ...prev, aboutText: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-black/15 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#555] mb-1">
                        Rules &amp; Eligibility Guidelines
                      </label>
                      <textarea
                        rows={2}
                        value={promoDraft.rulesText}
                        onChange={(e) =>
                          setPromoDraft((prev) => ({ ...prev, rulesText: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-black/15 text-xs"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void saveInstituteConfig({ promoOffer: promoDraft })}
                    className="px-6 py-3 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-sm font-semibold shadow-md"
                  >
                    Save Offer Popup Live
                  </button>
                </div>

                {/* Live Registrations Submitted via Homepage Offer Popup */}
                <div className="bg-white rounded-xl border border-black/[0.08] overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-black/[0.06] flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#181818]">
                      Popup Registrations &amp; Leads ({allOfferRegistrations.length})
                    </h3>
                    <span className="text-[11px] text-[#666]">Real-time Firestore entries</span>
                  </div>
                  {allOfferRegistrations.length === 0 ? (
                    <p className="p-6 text-xs text-[#666] text-center">
                      No popup registrations submitted yet. When students register from the Home
                      popup, their Name, Mobile, State &amp; UTR appear here live.
                    </p>
                  ) : (
                    <div className="divide-y divide-black/[0.06]">
                      {allOfferRegistrations.map((reg) => (
                        <div
                          key={reg.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-bold text-[#181818]">{reg.fullName}</span>
                              <span className="font-mono text-[#A50050] font-semibold">
                                {reg.mobile}
                              </span>
                              <span className="text-[#666]">· {reg.state}</span>
                            </div>
                            <p className="text-[11px] text-[#555]">
                              {reg.offerType}: <strong>{reg.offerTitle}</strong> ·{' '}
                              {reg.feeAmount > 0 ? `Fee ₹${reg.feeAmount}` : 'Free Entry'}
                              {reg.utrNumber ? ` · UTR: ${reg.utrNumber}` : ''} ·{' '}
                              {reg.createdAtLabel}
                            </p>
                            {reg.note && (
                              <p className="text-[11px] text-[#666]">Note: {reg.note}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <select
                              value={reg.status}
                              onChange={(e) =>
                                void updateOfferRegistrationStatus(
                                  reg.id,
                                  e.target.value as OfferRegistrationRecord['status']
                                )
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-black/15 text-xs font-semibold bg-white"
                            >
                              <option value="Submitted">Submitted</option>
                              <option value="Contacted">Contacted</option>
                              <option value="Confirmed">Confirmed</option>
                            </select>
                            <a
                              href={`https://wa.me/91${reg.mobile.replace(/\D/g, '').slice(-10)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                            >
                              WhatsApp
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= SECTION: CO-ADMINS (MAIN ADMIN ONLY) ================= */}
          {section === 'coadmins' && adminRole === 'main-admin' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl font-bold text-[#181818]">Co-Admin Management</h1>
                <p className="text-xs text-[#666] mt-0.5">
                  Main Admin ({MAIN_ADMIN_EMAIL}) can create Co-Admins with only Name &amp;
                  Password. Passwords are SHA-256 hashed and verified directly in Firestore rules.
                </p>
              </div>

              <form
                onSubmit={handleCreateCoAdmin}
                className="bg-white rounded-xl p-5 border border-black/[0.08] space-y-4"
              >
                <h2 className="text-sm font-bold text-[#181818] flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[#A50050]" />
                  Create New Co-Admin
                </h2>

                {coError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                    {coError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Co-Admin Name *</label>
                    <input
                      value={newCoName}
                      onChange={(e) => setNewCoName(e.target.value)}
                      placeholder="e.g. Priya Sharma"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Password *</label>
                    <input
                      type="text"
                      value={newCoPass}
                      onChange={(e) => setNewCoPass(e.target.value)}
                      placeholder="Min 4 characters (e.g. priya@123)"
                      required
                      minLength={4}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                    />
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#181818] mb-2">Allowed Admin Modules</p>
                  <div className="flex flex-wrap gap-2">
                    {PERMISSION_LABELS.map((p) => {
                      const checked = newCoPerms.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            setNewCoPerms((prev) =>
                              checked ? prev.filter((x) => x !== p.id) : [...prev, p.id]
                            )
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                            checked
                              ? 'bg-[#A50050] text-white border-[#A50050]'
                              : 'bg-white text-[#555] border-black/15'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Create Co-Admin Account
                </button>
              </form>

              {/* Co-Admins List */}
              <div className="bg-white rounded-xl border border-black/[0.08] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-black/[0.06] flex items-center justify-between">
                  <h2 className="text-sm font-bold">Active &amp; Disabled Co-Admins ({coAdmins.length})</h2>
                </div>
                {coAdmins.length === 0 ? (
                  <p className="p-6 text-xs text-[#666] text-center">
                    No Co-Admins created yet. Use the form above to add one using Name &amp; Password.
                  </p>
                ) : (
                  <div className="divide-y divide-black/[0.06]">
                    {coAdmins.map((ca) => (
                      <div
                        key={ca.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-[#181818]">{ca.name}</p>
                            <span
                              className={`text-[11px] font-bold ${
                                ca.active ? 'text-emerald-700' : 'text-red-600'
                              }`}
                            >
                              · {ca.active ? 'Active' : 'Disabled'}
                            </span>
                          </div>
                          <p className="text-xs font-mono text-[#666] mt-0.5">
                            Login Name: {ca.name} (key: {ca.usernameKey})
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleCoAdminActive(ca)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                              ca.active
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {ca.active ? 'Disable' : 'Activate'}
                          </button>

                          {resetTargetId === ca.id ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                value={resetPassValue}
                                onChange={(e) => setResetPassValue(e.target.value)}
                                placeholder="New password"
                                className="px-2.5 py-1.5 rounded-lg border border-black/15 text-xs w-32"
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  if (resetPassValue.trim().length < 4) return;
                                  await resetCoAdminPassword(ca, resetPassValue);
                                  setResetTargetId(null);
                                  setResetPassValue('');
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[#A50050] text-white text-xs font-semibold"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setResetTargetId(null)}
                                className="p-1.5 text-[#666]"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setResetTargetId(ca.id);
                                setResetPassValue('');
                              }}
                              className="px-3 py-1.5 rounded-lg border border-black/15 text-xs font-semibold text-[#333]"
                            >
                              Reset Password
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => deleteCoAdmin(ca.id)}
                            aria-label="Delete Co-Admin"
                            className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= SECTION: COURSES & LESSONS ================= */}
          {section === 'courses' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-[#181818]">Courses &amp; Recorded Lectures</h1>
                  <p className="text-xs text-[#666]">
                    Attach Cloudinary video links, Zoom recording URLs, and Cloudinary PDF notes per lesson.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={loadSixMonthCourseTemplate}
                    className="px-3.5 py-2.5 rounded-xl bg-[#181818] hover:bg-black text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#D4A017]" />
                    Load 6-Month Syllabus
                  </button>
                  <button
                    type="button"
                    onClick={() => openCourseEditor()}
                    className="px-4 py-2.5 rounded-xl bg-[#A50050] text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    Add Course
                  </button>
                </div>
              </div>

              {courseFormOpen && (
                <form
                  onSubmit={handleSaveCourse}
                  className="bg-white rounded-xl p-5 border border-[#A50050]/30 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-bold">
                        {editingCourse ? `Edit Course: ${editingCourse.shortCode}` : 'Create New Course'}
                      </h2>
                      {!editingCourse && cModulesDraft && cModulesDraft.length > 0 && (
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-md">
                          {cModulesDraft.length} Modules ·{' '}
                          {cModulesDraft.reduce((acc, m) => acc + m.lessons.length, 0)} Lessons Ready
                        </span>
                      )}
                    </div>
                    <button type="button" onClick={() => setCourseFormOpen(false)}>
                      <X className="w-4 h-4 text-[#666]" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#555] mb-1">
                        Short Code *
                      </label>
                      <input
                        value={cCode}
                        onChange={(e) => setCCode(e.target.value)}
                        placeholder="e.g. CFD"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-semibold text-[#555] mb-1">
                        Full Course Title *
                      </label>
                      <input
                        value={cName}
                        onChange={(e) => setCName(e.target.value)}
                        placeholder="e.g. Certificate in Fashion Design"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#555] mb-1">
                        Category
                      </label>
                      <select
                        value={cCategory}
                        onChange={(e) => setCCategory(e.target.value as CourseItem['category'])}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm bg-white"
                      >
                        <option>Fashion Design</option>
                        <option>Boutique Management</option>
                        <option>Dress Making</option>
                        <option>Textile Design</option>
                        <option>Interior Design</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#555] mb-1">
                        Duration *
                      </label>
                      <input
                        value={cDuration}
                        onChange={(e) => setCDuration(e.target.value)}
                        placeholder="e.g. 6 Months"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                      />
                    </div>
                    <div className="flex items-end pb-2">
                      <label className="flex items-center gap-2 text-xs font-semibold px-2">
                        <input
                          type="checkbox"
                          checked={cFeatured}
                          onChange={(e) => setCFeatured(e.target.checked)}
                        />
                        Show on Home Grid
                      </label>
                    </div>
                  </div>

                  {/* Course Fees & Installment Setup */}
                  <div className="p-3.5 rounded-xl bg-[#FAF7F9] border border-black/[0.06] space-y-2.5">
                    <p className="text-xs font-bold text-[#A50050]">
                      Course Fee &amp; Installment Plan
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#555] mb-1">
                          Total Course Fee (₹) *
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={cFees}
                          onChange={(e) => setCFees(e.target.value)}
                          placeholder="e.g. 45000"
                          required
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-black/15 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#555] mb-1">
                          Admission / 1st Installment (₹) *
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={cAdmFee}
                          onChange={(e) => setCAdmFee(e.target.value)}
                          placeholder="e.g. 5000"
                          required
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-black/15 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#555] mb-1">
                          Total Installments (1–6)
                        </label>
                        <select
                          value={cInstallments}
                          onChange={(e) => setCInstallments(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-black/15 text-sm"
                        >
                          {[1, 2, 3, 4, 5, 6].map((n) => (
                            <option key={n} value={String(n)}>
                              {n === 1 ? '1 (Full Payment Only)' : `${n} Installments`}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Lead Faculty Details (Name, Role, Education, Experience, Photo Upload) */}
                  <div className="p-3.5 rounded-xl bg-[#FAF7F9] border border-black/[0.06] space-y-2.5">
                    <p className="text-xs font-bold text-[#A50050]">
                      Lead Faculty Details (Photo, Name &amp; Education)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#555] mb-1">
                          Lead Faculty Name *
                        </label>
                        <input
                          value={cFaculty}
                          onChange={(e) => setCFaculty(e.target.value)}
                          placeholder="e.g. Prof. Anjali Verma"
                          required
                          className="w-full px-3.5 py-2 rounded-xl bg-white border border-black/15 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#555] mb-1">
                          Designation / Role
                        </label>
                        <input
                          value={cFacultyRole}
                          onChange={(e) => setCFacultyRole(e.target.value)}
                          placeholder="e.g. Senior Fashion Faculty"
                          className="w-full px-3.5 py-2 rounded-xl bg-white border border-black/15 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#555] mb-1">
                          Education / Qualification
                        </label>
                        <input
                          value={cFacultyQual}
                          onChange={(e) => setCFacultyQual(e.target.value)}
                          placeholder="e.g. M.Des Fashion Design, NIFT"
                          className="w-full px-3.5 py-2 rounded-xl bg-white border border-black/15 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#555] mb-1">
                          Experience
                        </label>
                        <input
                          value={cFacultyExp}
                          onChange={(e) => setCFacultyExp(e.target.value)}
                          placeholder="e.g. 12+ Years Industry Experience"
                          className="w-full px-3.5 py-2 rounded-xl bg-white border border-black/15 text-sm"
                        />
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5 pt-1">
                      {cFacultyPhoto && (
                        <img
                          src={cFacultyPhoto}
                          alt="Faculty preview"
                          className="w-11 h-11 rounded-full object-cover border border-black/15 shrink-0"
                        />
                      )}
                      <input
                        value={cFacultyPhoto}
                        onChange={(e) => setCFacultyPhoto(e.target.value)}
                        placeholder="Faculty Photo URL (or click Upload Faculty Photo)"
                        className="flex-1 w-full px-3.5 py-2 rounded-xl bg-white border border-black/15 text-xs"
                      />
                      <CloudinaryUploadBtn
                        accept="image/*"
                        resourceType="image"
                        label="Upload Faculty Photo"
                        onUploaded={setCFacultyPhoto}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#555] mb-1">
                      Course Cover Image
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        value={cImage}
                        onChange={(e) => setCImage(e.target.value)}
                        placeholder="Cloudinary Cover Image URL"
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                      />
                      <CloudinaryUploadBtn
                        accept="image/*"
                        resourceType="image"
                        label="Upload Cover"
                        onUploaded={setCImage}
                      />
                    </div>
                  </div>

                  {/* Per-Course Syllabus / Brochure PDF Upload (Works for 6-Month, 1-Year, 2-Year, etc.) */}
                  <div className="p-3.5 rounded-xl bg-[#FFF6FA] border border-[#A50050]/20 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#A50050] flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5" />
                          Course Syllabus / Brochure PDF (Optional)
                        </p>
                        <p className="text-[11px] text-[#555] mt-0.5">
                          Upload this course&rsquo;s own Syllabus PDF (e.g. 1-Year, 6-Month, or
                          Diploma PDF) — students will see &amp; download it directly inside this
                          course.
                        </p>
                      </div>
                      {cSyllabusPdfUrl.trim() && (
                        <button
                          type="button"
                          onClick={() => {
                            setCSyllabusPdfUrl('');
                            setCSyllabusPdfTitle('');
                          }}
                          className="text-[11px] font-semibold text-red-600 hover:underline shrink-0"
                        >
                          Remove PDF
                        </button>
                      )}
                    </div>

                    <input
                      value={cSyllabusPdfTitle}
                      onChange={(e) => setCSyllabusPdfTitle(e.target.value)}
                      placeholder="PDF Title (e.g. 1-Year Fashion Design Course Syllabus PDF)"
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-black/15 text-xs"
                    />

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        value={cSyllabusPdfUrl}
                        onChange={(e) => setCSyllabusPdfUrl(e.target.value)}
                        placeholder="Course Syllabus PDF URL (or tap Upload Course PDF)"
                        className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-black/15 text-xs"
                      />
                      <CloudinaryUploadBtn
                        accept=".pdf,application/pdf"
                        resourceType="auto"
                        label="Upload Course PDF"
                        onUploaded={(url) => {
                          setCSyllabusPdfUrl(url);
                          if (!cSyllabusPdfTitle.trim() && cName.trim()) {
                            setCSyllabusPdfTitle(`${cName.trim()} — Official Syllabus PDF`);
                          }
                        }}
                      />
                    </div>

                    {cSyllabusPdfUrl.trim() && (
                      <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          Syllabus PDF attached and ready to publish with this course.
                        </span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#555] mb-1">
                      Course Description
                    </label>
                    <textarea
                      rows={3}
                      value={cDesc}
                      onChange={(e) => setCDesc(e.target.value)}
                      placeholder="Course overview, skills covered, and career outcomes..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                    />
                  </div>

                  {/* DAY-BY-DAY VIDEO CLASSES BUILDER (DAY 1, DAY 2, DAY 3...) */}
                  <div className="p-4 rounded-xl bg-[#FAF7F9] border border-[#A50050]/25 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#A50050] flex items-center gap-1.5">
                          <Video className="w-4 h-4" />
                          Day-by-Day Video Classes ({cDayLessonsDraft.length} Days Added)
                        </p>
                        <p className="text-[11px] text-[#555] mt-0.5">
                          Add Day-1, Day-2, Day-3 videos right here — enrolled students see them
                          immediately inside <strong>Go to Classroom</strong>.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={addDraftDayLesson}
                        className="px-3 py-2 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Day {cDayLessonsDraft.length + 1} Video
                      </button>
                    </div>

                    {cDayLessonsDraft.length === 0 ? (
                      <p className="text-xs text-[#666] bg-white rounded-xl p-3 border border-dashed border-black/15 text-center">
                        No day classes added yet. Tap <strong>+ Add Day 1 Video</strong> to start
                        building your Day-1, Day-2, Day-3 video course.
                      </p>
                    ) : (
                      <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                        {cDayLessonsDraft.map((dayLes, idx) => (
                          <div
                            key={dayLes.id || idx}
                            className="bg-white rounded-xl p-3 border border-black/10 space-y-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#A50050] tabular-nums">
                                Day {dayLes.dayNumber || idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setCDayLessonsDraft((prev) =>
                                    prev
                                      .filter((_, i) => i !== idx)
                                      .map((item, nIdx) => ({ ...item, dayNumber: nIdx + 1 }))
                                  )
                                }
                                className="text-[11px] font-semibold text-red-600 inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Remove
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                              <input
                                type="number"
                                min={1}
                                value={dayLes.dayNumber || idx + 1}
                                onChange={(e) =>
                                  setCDayLessonsDraft((prev) =>
                                    prev.map((item, i) =>
                                      i === idx
                                        ? { ...item, dayNumber: Math.max(1, Number(e.target.value) || 1) }
                                        : item
                                    )
                                  )
                                }
                                placeholder="Day #"
                                className="px-3 py-2 rounded-lg border border-black/15 text-xs tabular-nums"
                              />
                              <input
                                value={dayLes.title}
                                onChange={(e) =>
                                  setCDayLessonsDraft((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, title: e.target.value } : item
                                    )
                                  )
                                }
                                placeholder={`Day ${idx + 1} Class Title (e.g. Measurement & Cutting)`}
                                className="sm:col-span-2 px-3 py-2 rounded-lg border border-black/15 text-xs"
                              />
                              <input
                                value={dayLes.duration}
                                onChange={(e) =>
                                  setCDayLessonsDraft((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, duration: e.target.value } : item
                                    )
                                  )
                                }
                                placeholder="Duration (35 min)"
                                className="px-3 py-2 rounded-lg border border-black/15 text-xs"
                              />
                            </div>
                            <DirectVideoUploader
                              value={dayLes.videoUrl || ''}
                              onChange={(url) =>
                                setCDayLessonsDraft((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, videoUrl: url } : item
                                  )
                                )
                              }
                              title={`Day ${dayLes.dayNumber || idx + 1} Video Upload`}
                              placeholder="Paste Cloudinary MP4 / YouTube / Zoom Link or Upload from Phone/PC"
                            />
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                value={dayLes.notesUrl || ''}
                                onChange={(e) =>
                                  setCDayLessonsDraft((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, notesUrl: e.target.value } : item
                                    )
                                  )
                                }
                                placeholder="Day Notes PDF Link (Optional)"
                                className="flex-1 px-3 py-1.5 rounded-lg border border-black/15 text-xs"
                              />
                              <CloudinaryUploadBtn
                                accept=".pdf,application/pdf"
                                resourceType="auto"
                                label="Day PDF"
                                onUploaded={(url) =>
                                  setCDayLessonsDraft((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, notesUrl: url } : item
                                    )
                                  )
                                }
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#A50050] text-white text-xs font-semibold"
                  >
                    Save Course &amp; Day Classes to Firebase
                  </button>
                </form>
              )}

              {/* Courses List + Lesson Video/PDF Link Adder */}
              <div className="space-y-3">
                {courses.map((course) => {
                  const totalLessons = course.modules.reduce((s, m) => s + m.lessons.length, 0);
                  const isAddingLesson = lessonCourseId === course.id;

                  return (
                    <div
                      key={course.id}
                      className="bg-white rounded-xl border border-black/[0.08] overflow-hidden"
                    >
                      <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-16 h-12 rounded-lg overflow-hidden bg-[#F9E4EF] shrink-0">
                            <SafeImage
                              src={course.image}
                              alt={course.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#181818] truncate">
                              {course.shortCode} · {course.name}
                            </p>
                            <p className="text-xs text-[#666] tabular-nums">
                              {course.duration} · Fee: {course.feesFormatted} · 1st Inst: ₹
                              {course.admissionFee.toLocaleString('en-IN')} (
                              {course.installmentsCount || 3} inst.) · {totalLessons} Lessons
                            </p>
                            <p className="text-[11px] text-[#777] truncate">
                              Faculty: {course.faculty?.name} ({course.faculty?.qualification})
                            </p>
                            {course.syllabusPdfUrl && (
                              <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                                <FileText className="w-3 h-3" />
                                Syllabus PDF Attached
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={startingCourseLiveId === course.id}
                            onClick={() => void handleGoLiveForCourse(course)}
                            className="px-3 py-1.5 rounded-lg bg-[#181818] hover:bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                          >
                            <Radio className="w-3.5 h-3.5 text-red-400" />
                            {startingCourseLiveId === course.id ? 'Starting...' : 'Go Live'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const nextOpen = isAddingLesson ? null : course.id;
                              setLessonCourseId(nextOpen);
                              if (nextOpen) {
                                setLDayNum(String(totalLessons + 1));
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#F9E4EF] text-[#A50050] text-xs font-semibold"
                          >
                            + Add Day Video
                          </button>
                          <button
                            type="button"
                            onClick={() => openCourseEditor(course)}
                            className="px-3 py-1.5 rounded-lg border border-black/15 text-xs font-semibold"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCourse(course.id)}
                            aria-label="Delete course"
                            className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {isAddingLesson && (
                        <div className="px-4 pb-4 pt-3 border-t border-black/[0.06] bg-[#FAF7F9] space-y-3">
                          {/* Existing Day-by-Day Video Classes List */}
                          {totalLessons > 0 && (
                            <div className="space-y-1.5">
                              <p className="text-[11px] font-bold text-[#555]">
                                Existing Day-by-Day Classes ({totalLessons})
                              </p>
                              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                                {course.modules.flatMap((m) => m.lessons).map((les, idx) => (
                                  <div
                                    key={les.id}
                                    className="bg-white px-3 py-2 rounded-lg border border-black/[0.08] flex items-center justify-between gap-2 text-xs"
                                  >
                                    <div className="min-w-0">
                                      <span className="font-bold text-[#A50050] mr-1.5 tabular-nums">
                                        Day {les.dayNumber || idx + 1}:
                                      </span>
                                      <span className="font-semibold text-[#181818]">
                                        {les.title}
                                      </span>
                                      <span className="text-[#777] ml-1.5">({les.duration})</span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => void handleDeleteLessonFromCourse(course, les.id)}
                                      className="text-red-600 hover:bg-red-50 p-1 rounded"
                                      aria-label="Remove day class"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          <form onSubmit={handleAddLessonToCourse} className="space-y-2.5">
                            <p className="text-xs font-bold text-[#A50050]">
                              Add Day-by-Day Video Class to {course.shortCode}
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                              <input
                                type="number"
                                min={1}
                                value={lDayNum}
                                onChange={(e) => setLDayNum(e.target.value)}
                                placeholder="Day #"
                                required
                                className="px-3 py-2 rounded-xl bg-white border border-black/15 text-xs tabular-nums"
                              />
                              <input
                                value={lTitle}
                                onChange={(e) => setLTitle(e.target.value)}
                                placeholder={`Day ${lDayNum || totalLessons + 1} Class Title`}
                                required
                                className="sm:col-span-2 px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                              />
                              <input
                                value={lDuration}
                                onChange={(e) => setLDuration(e.target.value)}
                                placeholder="Duration (e.g. 35 min)"
                                className="px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                              />
                            </div>
                            <DirectVideoUploader
                              value={lVideoUrl}
                              onChange={setLVideoUrl}
                              title="Day Video (Direct Gallery / PC Upload or Link)"
                              placeholder="Or paste Cloudinary MP4 / YouTube / Zoom Link"
                            />
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                value={lNotesUrl}
                                onChange={(e) => setLNotesUrl(e.target.value)}
                                placeholder="Cloudinary PDF Notes Link (Optional)"
                                className="flex-1 px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                              />
                              <CloudinaryUploadBtn
                                accept=".pdf,application/pdf"
                                resourceType="auto"
                                label="Upload PDF"
                                onUploaded={setLNotesUrl}
                              />
                            </div>
                            <input
                              value={lDesc}
                              onChange={(e) => setLDesc(e.target.value)}
                              placeholder="Short summary of what students learn on this day"
                              className="w-full px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                            />
                            <div className="flex gap-2">
                              <button
                                type="submit"
                                className="px-4 py-2 rounded-xl bg-[#A50050] text-white text-xs font-semibold"
                              >
                                Save Day {lDayNum || totalLessons + 1} Class
                              </button>
                              <button
                                type="button"
                                onClick={() => setLessonCourseId(null)}
                                className="px-4 py-2 rounded-xl bg-white border border-black/10 text-xs font-semibold"
                              >
                                Close
                              </button>
                            </div>
                          </form>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= SECTION: LIVE CLASSES (WEBRTC + ZOOM + RECORDINGS) ================= */}
          {section === 'live' && (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-bold text-[#181818]">
                  Live &amp; Recorded Classes (WebRTC, Zoom, Fees &amp; Thumbnails)
                </h1>
                <p className="text-xs text-[#666]">
                  Host WebRTC live classes, share Zoom or Cloudinary recordings, upload custom
                  thumbnails, and set Free or Paid class fees.
                </p>
              </div>

              <form
                onSubmit={handleCreateLiveClass}
                className="bg-white rounded-xl p-5 border border-black/[0.08] space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[#181818]">
                    {editingLiveClass
                      ? `Edit Class: ${editingLiveClass.title}`
                      : 'Schedule / Add Live or Recorded Class'}
                  </h2>
                  {editingLiveClass && (
                    <button
                      type="button"
                      onClick={resetLiveClassForm}
                      className="text-xs font-semibold text-[#666] hover:text-[#181818] inline-flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={lcTitle}
                    onChange={(e) => setLcTitle(e.target.value)}
                    placeholder="Session Title (e.g. Bridal Draping Live Studio)"
                    required
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <input
                    value={lcCourse}
                    onChange={(e) => setLcCourse(e.target.value)}
                    placeholder="Course Name"
                    required
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <input
                    value={lcFaculty}
                    onChange={(e) => setLcFaculty(e.target.value)}
                    placeholder="Faculty Name"
                    required
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={lcDate}
                      onChange={(e) => setLcDate(e.target.value)}
                      placeholder="Date (Today / 05 Dec)"
                      className="px-3 py-2.5 rounded-xl border border-black/15 text-sm"
                    />
                    <input
                      value={lcTime}
                      onChange={(e) => setLcTime(e.target.value)}
                      placeholder="Time (04:00 PM)"
                      className="px-3 py-2.5 rounded-xl border border-black/15 text-sm"
                    />
                  </div>
                  <select
                    value={lcDelivery}
                    onChange={(e) =>
                      setLcDelivery(e.target.value as 'webrtc' | 'zoom' | 'recording')
                    }
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm bg-white"
                  >
                    <option value="webrtc">WebRTC Built-in Live Studio (Firebase Signaling)</option>
                    <option value="zoom">Zoom Meeting Link</option>
                    <option value="recording">Recorded Lecture (Cloudinary / Zoom Recording Link)</option>
                  </select>
                  <select
                    value={lcStatus}
                    onChange={(e) => {
                      const nextStatus = e.target.value as LiveClassItem['status'];
                      setLcStatus(nextStatus);
                      if (nextStatus === 'recorded' && lcDelivery === 'webrtc') {
                        setLcDelivery('recording');
                      } else if (nextStatus === 'live' && lcDelivery === 'recording') {
                        setLcDelivery('webrtc');
                      }
                    }}
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm bg-white"
                  >
                    <option value="live">Live Now</option>
                    <option value="upcoming">Upcoming</option>
                    <option value="recorded">Recorded</option>
                  </select>
                </div>

                {/* Custom Class / Recording Thumbnail Upload */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F9] border border-black/[0.07] space-y-2">
                  <label className="block text-xs font-bold text-[#181818]">
                    Class / Recording Thumbnail Image
                  </label>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5">
                    {lcThumb && (
                      <img
                        src={lcThumb}
                        alt="Class thumbnail preview"
                        className="w-24 h-14 rounded-lg object-cover border border-black/15 shrink-0 bg-black"
                      />
                    )}
                    <input
                      value={lcThumb}
                      onChange={(e) => setLcThumb(e.target.value)}
                      placeholder="Thumbnail Image URL or click Upload Thumbnail"
                      className="flex-1 w-full px-3.5 py-2.5 rounded-xl bg-white border border-black/15 text-xs"
                    />
                    <CloudinaryUploadBtn
                      accept="image/*"
                      resourceType="image"
                      label="Upload Thumbnail"
                      onUploaded={setLcThumb}
                    />
                  </div>
                </div>

                {/* Free vs Paid Payment Option */}
                <div className="p-3.5 rounded-xl bg-[#FFF6FA] border border-[#A50050]/20 space-y-2.5">
                  <label className="block text-xs font-bold text-[#A50050]">
                    Payment &amp; Access Option
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white border border-black/10">
                      <button
                        type="button"
                        onClick={() => setLcIsPaid(false)}
                        className={`py-2 rounded-lg text-xs font-semibold transition ${
                          !lcIsPaid ? 'bg-emerald-600 text-white' : 'text-[#555]'
                        }`}
                      >
                        Free Class
                      </button>
                      <button
                        type="button"
                        onClick={() => setLcIsPaid(true)}
                        className={`py-2 rounded-lg text-xs font-semibold transition ${
                          lcIsPaid ? 'bg-[#A50050] text-white' : 'text-[#555]'
                        }`}
                      >
                        Paid Class (Fee)
                      </button>
                    </div>

                    {lcIsPaid && (
                      <div>
                        <input
                          type="number"
                          min="1"
                          value={lcPrice}
                          onChange={(e) => setLcPrice(e.target.value)}
                          placeholder="Enter Fee Amount in ₹ (e.g. 499)"
                          required={lcIsPaid}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#A50050]/35 text-sm font-semibold"
                        />
                      </div>
                    )}
                  </div>
                  {lcIsPaid && (
                    <p className="text-[11px] text-[#666]">
                      Students can pay directly via <strong>Chrome (Razorpay / UPI)</strong> for
                      instant unlock, or submit UPI QR / UTR for verification in{' '}
                      <strong>Admissions &amp; Fees → Fee Payments Queue</strong>.
                    </p>
                  )}
                </div>

                <input
                  value={lcZoomLink}
                  onChange={(e) => setLcZoomLink(e.target.value)}
                  placeholder="Zoom Meeting Link (https://zoom.us/j/...) — Optional"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                />

                <DirectVideoUploader
                  value={lcRecordingUrl}
                  onChange={setLcRecordingUrl}
                  title="Recorded Lecture Video (Direct Upload or Recording URL)"
                  placeholder="Or paste Cloudinary MP4 / YouTube / Zoom Recording Link"
                  onPosterReady={(posterUrl) => {
                    if (!lcThumb.trim() || lcThumb === ASSETS.HERO_2) {
                      setLcThumb(posterUrl);
                    }
                  }}
                />

                <input
                  value={lcSummary}
                  onChange={(e) => setLcSummary(e.target.value)}
                  placeholder="Topic summary for students..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                />

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    {editingLiveClass ? 'Update Class Changes' : 'Save Live / Recorded Class'}
                  </button>
                  {editingLiveClass && (
                    <button
                      type="button"
                      onClick={resetLiveClassForm}
                      className="px-4 py-2.5 rounded-xl border border-black/15 text-xs font-semibold text-[#444]"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="space-y-3">
                {liveClasses.map((cls) => (
                  <div
                    key={cls.id}
                    className="bg-white rounded-xl p-4 border border-black/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={cls.thumbnail || ASSETS.HERO_2}
                        alt={cls.title}
                        className="w-20 h-14 rounded-lg object-cover border border-black/10 shrink-0 bg-black"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-[#A50050] uppercase">
                            {cls.status} · {cls.deliveryMode || 'webrtc'}
                          </span>
                          {cls.isPaid && (cls.price || 0) > 0 ? (
                            <span className="px-2 py-0.5 rounded bg-[#D4A017]/20 text-[#8A6500] text-[10px] font-bold">
                              PAID ₹{(cls.price || 0).toLocaleString('en-IN')}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                              FREE
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-[#181818] truncate mt-0.5">
                          {cls.title}
                        </h3>
                        <p className="text-xs text-[#666] truncate">
                          {cls.faculty} · {cls.courseName} · {cls.date} {cls.time}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openLiveClassEditor(cls)}
                        className="px-3 py-2 rounded-xl bg-[#F9E4EF] text-[#A50050] text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => setBroadcastingClass(cls)}
                        className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Radio className="w-3.5 h-3.5" />
                        Go Live
                      </button>

                      {cls.zoomLink && (
                        <a
                          href={cls.zoomLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Zoom
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          saveLiveClass({
                            ...cls,
                            status: cls.status === 'live' ? 'recorded' : 'live',
                          })
                        }
                        className="px-3 py-2 rounded-xl border border-black/15 text-xs font-semibold"
                      >
                        Mark {cls.status === 'live' ? 'Recorded' : 'Live'}
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteLiveClass(cls.id)}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= SECTION: STUDY MATERIALS (CLOUDINARY PDF) ================= */}
          {section === 'materials' && (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-bold text-[#181818]">Study Materials (Cloudinary PDFs)</h1>
                <p className="text-xs text-[#666]">
                  Paste Cloudinary PDF URLs or upload directly to distribute study guides instantly.
                </p>
              </div>

              <form
                onSubmit={handleCreateMaterial}
                className="bg-white rounded-xl p-5 border border-black/[0.08] space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={mTitle}
                    onChange={(e) => setMTitle(e.target.value)}
                    placeholder="Handbook / PDF Title"
                    required
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <select
                    value={mCategory}
                    onChange={(e) =>
                      setMCategory(e.target.value as StudyMaterialItem['category'])
                    }
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm bg-white"
                  >
                    <option>Fashion Design</option>
                    <option>Textile Design</option>
                    <option>Pattern Making</option>
                    <option>Garment Construction</option>
                    <option>Fashion Illustration</option>
                  </select>
                  <input
                    value={mAuthor}
                    onChange={(e) => setMAuthor(e.target.value)}
                    placeholder="Author / Faculty"
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      value={mPages}
                      onChange={(e) => setMPages(e.target.value)}
                      placeholder="Pages"
                      className="px-3 py-2.5 rounded-xl border border-black/15 text-sm"
                    />
                    <input
                      value={mSize}
                      onChange={(e) => setMSize(e.target.value)}
                      placeholder="Size (e.g. 3.2 MB)"
                      className="px-3 py-2.5 rounded-xl border border-black/15 text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    value={mPdfUrl}
                    onChange={(e) => setMPdfUrl(e.target.value)}
                    placeholder="Cloudinary PDF URL (https://res.cloudinary.com/.../notes.pdf)"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <CloudinaryUploadBtn
                    accept=".pdf,application/pdf"
                    resourceType="auto"
                    label="Upload PDF"
                    onUploaded={setMPdfUrl}
                  />
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#A50050] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Publish Study Material
                </button>
              </form>

              <div className="space-y-2.5">
                {studyMaterials.map((m) => (
                  <div
                    key={m.id}
                    className="bg-white rounded-xl p-4 border border-black/[0.08] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#181818] truncate">{m.title}</p>
                      <p className="text-xs text-[#666] truncate">
                        {m.category} · {m.pages} Pages · {m.pdfUrl ? 'Cloudinary Linked' : 'Built-in Notes'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {m.pdfUrl && (
                        <a
                          href={m.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-[#F9E4EF] text-[#A50050] text-xs font-semibold"
                        >
                          Open PDF
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteStudyMaterial(m.id)}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= SECTION: CHALKBOARD 9:16 VERTICAL VIDEOS ================= */}
          {section === 'chalkboard' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-xl font-bold text-[#181818]">
                    Chalkboard — Vertical 9:16 Drafting Videos
                  </h1>
                  <p className="text-xs text-[#666] mt-0.5">
                    Upload 9:16 vertical chalkboard pattern tutorials (MP4/MOV or YouTube Shorts). Appears live in the Home Chalkboard tab.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('chalkboard')}
                  className="px-3.5 py-2 rounded-xl bg-[#183B2B] text-[#F5D372] text-xs font-bold hover:opacity-95 transition"
                >
                  Preview Student Chalkboard →
                </button>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!chTitle.trim() || !chVideoUrl.trim()) {
                    showToast('Please enter a title and upload or paste a 9:16 video URL.');
                    return;
                  }
                  const item: ChalkboardVideoItem = {
                    id: editingChalkId || makeSafeDocId('chalk', chTitle),
                    title: chTitle.trim(),
                    category: chCategory,
                    duration: chDuration.trim() || '02:00',
                    instructor: chInstructor.trim() || 'IFDA Pattern Studio',
                    description: chDesc.trim(),
                    videoUrl: chVideoUrl.trim(),
                    posterUrl: chPosterUrl.trim() || undefined,
                    stepsSummary: chStepsText
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean),
                    isPublished: true,
                  };
                  await saveChalkboardVideo(item, !editingChalkId);
                  setEditingChalkId(null);
                  setChTitle('');
                  setChDuration('02:30');
                  setChDesc('');
                  setChVideoUrl('');
                  setChPosterUrl('');
                  setChStepsText('');
                }}
                className="bg-white rounded-xl p-5 border border-black/[0.08] space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#183B2B] uppercase tracking-wider">
                    {editingChalkId ? 'Edit Chalkboard Video' : 'Publish New 9:16 Chalkboard Video'}
                  </p>
                  {editingChalkId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingChalkId(null);
                        setChTitle('');
                        setChDesc('');
                        setChVideoUrl('');
                        setChPosterUrl('');
                        setChStepsText('');
                      }}
                      className="text-xs font-semibold text-[#A50050] hover:underline"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={chTitle}
                    onChange={(e) => setChTitle(e.target.value)}
                    placeholder="Video Title (e.g., Princess Cut Blouse Drafting — Size 36)"
                    required
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <select
                    value={chCategory}
                    onChange={(e) => setChCategory(e.target.value as ChalkboardCategory)}
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm bg-white"
                  >
                    <option value="Kurti Drafting">Kurti Drafting</option>
                    <option value="Blouse & Choli">Blouse &amp; Choli</option>
                    <option value="Sleeve & Collar">Sleeve &amp; Collar</option>
                    <option value="Salwar & Bottom">Salwar &amp; Bottom</option>
                    <option value="Lehenga & Gown">Lehenga &amp; Gown</option>
                    <option value="Pattern Basics">Pattern Basics</option>
                  </select>
                  <input
                    value={chDuration}
                    onChange={(e) => setChDuration(e.target.value)}
                    placeholder="Duration (e.g., 02:32)"
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <input
                    value={chInstructor}
                    onChange={(e) => setChInstructor(e.target.value)}
                    placeholder="Faculty / Studio Name"
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                </div>

                <DirectVideoUploader
                  value={chVideoUrl}
                  onChange={setChVideoUrl}
                  onPosterReady={(poster) => setChPosterUrl(poster)}
                  title="Upload 9:16 Vertical Chalkboard Video (MP4 / MOV) or Paste YouTube Shorts URL"
                  placeholder="Cloudinary MP4 URL or YouTube Shorts link"
                />

                <textarea
                  value={chDesc}
                  onChange={(e) => setChDesc(e.target.value)}
                  rows={2}
                  placeholder="Short description / measurements summary..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                />

                <textarea
                  value={chStepsText}
                  onChange={(e) => setChStepsText(e.target.value)}
                  rows={3}
                  placeholder="Optional Drafting Steps (1 step per line — shown below the 9:16 chalkboard video)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                />

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#183B2B] hover:bg-[#10291E] text-[#F5D372] text-xs font-bold shadow-sm transition"
                >
                  {editingChalkId ? 'Update Chalkboard Video' : 'Publish 9:16 Chalkboard Video'}
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {chalkboardVideos.map((vid) => (
                  <div
                    key={vid.id}
                    className="bg-white rounded-xl p-3.5 border border-black/[0.08] flex gap-3 items-start"
                  >
                    <div className="w-16 aspect-[9/16] rounded-lg bg-[#183B2B] border-2 border-[#8A613B] overflow-hidden shrink-0 flex items-center justify-center relative">
                      {vid.posterUrl ? (
                        <img
                          src={vid.posterUrl}
                          alt={vid.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Film className="w-5 h-5 text-[#F5D372]" />
                      )}
                      <span className="absolute bottom-1 inset-x-1 text-center bg-black/65 text-[#F5D372] text-[8px] font-bold rounded">
                        9:16
                      </span>
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#183B2B]">
                        {vid.category} · {vid.duration}
                      </p>
                      <p className="text-xs font-bold text-[#181818] line-clamp-2">{vid.title}</p>
                      <p className="text-[11px] text-[#666] line-clamp-2">{vid.description}</p>
                      <div className="flex items-center gap-2 pt-1">
                        {vid.isBuiltIn ? (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                            Built-in Starter Video
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingChalkId(vid.id);
                                setChTitle(vid.title);
                                setChCategory(vid.category);
                                setChDuration(vid.duration);
                                setChInstructor(vid.instructor);
                                setChDesc(vid.description);
                                setChVideoUrl(vid.videoUrl);
                                setChPosterUrl(vid.posterUrl || '');
                                setChStepsText((vid.stepsSummary || []).join('\n'));
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="text-[11px] font-semibold text-[#A50050] hover:underline"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteChalkboardVideo(vid.id)}
                              className="text-[11px] font-semibold text-red-600 hover:underline"
                            >
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= SECTION: ONLINE TESTS ================= */}
          {section === 'tests' && (
            <div className="space-y-5">
              <h1 className="text-xl font-bold text-[#181818]">Online MCQ Exams Builder</h1>

              <form
                onSubmit={handleCreateTest}
                className="bg-white rounded-xl p-5 border border-black/[0.08] space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={tTitle}
                    onChange={(e) => setTTitle(e.target.value)}
                    placeholder="Exam Title"
                    required
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <input
                    value={tCourse}
                    onChange={(e) => setTCourse(e.target.value)}
                    placeholder="Course Name"
                    required
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <input
                    type="number"
                    value={tDuration}
                    onChange={(e) => setTDuration(e.target.value)}
                    placeholder="Duration (Minutes)"
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <input
                    type="number"
                    value={tPassing}
                    onChange={(e) => setTPassing(e.target.value)}
                    placeholder="Passing %"
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                </div>

                {/* Add Question Box */}
                <div className="p-4 rounded-xl bg-[#FAF7F9] border border-black/[0.06] space-y-2.5">
                  <p className="text-xs font-bold text-[#A50050]">
                    Add MCQ Question ({tQuestions.length} added)
                  </p>
                  <input
                    value={qPrompt}
                    onChange={(e) => setQPrompt(e.target.value)}
                    placeholder="Question prompt..."
                    className="w-full px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[0, 1, 2, 3].map((idx) => (
                      <input
                        key={idx}
                        value={qOpts[idx]}
                        onChange={(e) => {
                          const next: [string, string, string, string] = [...qOpts] as [
                            string,
                            string,
                            string,
                            string
                          ];
                          next[idx] = e.target.value;
                          setQOpts(next);
                        }}
                        placeholder={`Option ${['A', 'B', 'C', 'D'][idx]}`}
                        className="px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={qCorrect}
                      onChange={(e) => setQCorrect(Number(e.target.value))}
                      className="px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                    >
                      <option value={0}>Correct: Option A</option>
                      <option value={1}>Correct: Option B</option>
                      <option value={2}>Correct: Option C</option>
                      <option value={3}>Correct: Option D</option>
                    </select>
                    <button
                      type="button"
                      onClick={handleAddQuestionDraft}
                      className="px-4 py-2 rounded-xl bg-[#181818] text-white text-xs font-semibold"
                    >
                      + Add Question
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#A50050] text-white text-xs font-semibold"
                >
                  Publish Online Test ({tQuestions.length} Questions)
                </button>
              </form>

              <div className="space-y-2.5">
                {onlineTests.map((t) => (
                  <div
                    key={t.id}
                    className="bg-white rounded-xl p-4 border border-black/[0.08] flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#181818]">{t.title}</p>
                      <p className="text-xs text-[#666] tabular-nums">
                        {t.courseName} · {t.questions.length} MCQs · {t.durationMinutes} min · Pass {t.passingPercent}%
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteOnlineTest(t.id)}
                      className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= SECTION: EVENTS & GALLERY ================= */}
          {section === 'events' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-[#181818]">
                    Fashion Events &amp; Event Photo Gallery
                  </h1>
                  <p className="text-xs text-[#666]">
                    Upload only actual photos of each event into its Event Gallery.
                  </p>
                </div>
                {editingEvent && (
                  <button
                    type="button"
                    onClick={() => openEventEditor()}
                    className="px-3.5 py-2 rounded-xl border border-black/15 bg-white text-xs font-semibold"
                  >
                    + Create New Event
                  </button>
                )}
              </div>

              <form
                onSubmit={handleSaveEvent}
                className="bg-white rounded-xl p-5 border border-black/[0.08] space-y-3.5"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#181818]">
                    {editingEvent ? `Editing Event: ${editingEvent.name}` : 'Create New Event'}
                  </h2>
                  {editingEvent && (
                    <button
                      type="button"
                      onClick={() => openEventEditor()}
                      className="text-xs text-[#666] hover:text-[#181818]"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={eName}
                    onChange={(e) => setEName(e.target.value)}
                    placeholder="Event Name *"
                    required
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <input
                    value={eSubtitle}
                    onChange={(e) => setESubtitle(e.target.value)}
                    placeholder="Subtitle / Tagline"
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <input
                    value={eDate}
                    onChange={(e) => setEDate(e.target.value)}
                    placeholder="Date *"
                    required
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <input
                    value={eTime}
                    onChange={(e) => setETime(e.target.value)}
                    placeholder="Time (e.g. 5:00 PM)"
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <input
                    value={eLocation}
                    onChange={(e) => setELocation(e.target.value)}
                    placeholder="City / Location *"
                    required
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <input
                    value={eVenue}
                    onChange={(e) => setEVenue(e.target.value)}
                    placeholder="Venue"
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <input
                    type="number"
                    min={0}
                    value={eFee}
                    onChange={(e) => setEFee(e.target.value)}
                    placeholder="Fee (0 for Free)"
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    value={eBanner}
                    onChange={(e) => setEBanner(e.target.value)}
                    placeholder="Event Cover Banner URL"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <CloudinaryUploadBtn
                    accept="image/*"
                    resourceType="image"
                    label="Upload Banner"
                    onUploaded={setEBanner}
                  />
                </div>

                {/* Event-only Gallery Photo Manager */}
                <div className="p-3.5 rounded-xl bg-[#FAF7F9] border border-black/[0.06] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#A50050] flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5" />
                      Event Gallery Photos ({eGallery.length})
                    </p>
                    <CloudinaryUploadBtn
                      accept="image/*"
                      resourceType="image"
                      label="Upload Event Photo"
                      onUploaded={(url) => setEGallery((prev) => [...prev, url])}
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={eGalleryUrlInput}
                      onChange={(e) => setEGalleryUrlInput(e.target.value)}
                      placeholder="Or paste an event photo URL and tap Add..."
                      className="flex-1 px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!eGalleryUrlInput.trim()) return;
                        setEGallery((prev) => [...prev, eGalleryUrlInput.trim()]);
                        setEGalleryUrlInput('');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#181818] text-white text-xs font-semibold shrink-0"
                    >
                      Add
                    </button>
                  </div>
                  {eGallery.length === 0 ? (
                    <p className="text-[11px] text-[#666]">
                      No gallery photos uploaded yet. Only photos added here will show in this
                      event&rsquo;s Gallery.
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 pt-1">
                      {eGallery.map((photoUrl, idx) => (
                        <div
                          key={`${photoUrl}-${idx}`}
                          className="relative h-20 rounded-lg overflow-hidden bg-black border border-black/10"
                        >
                          <img
                            src={photoUrl}
                            alt={`Event photo ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setEGallery((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label="Remove event photo"
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/80 text-white flex items-center justify-center"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <textarea
                  rows={2}
                  value={eDesc}
                  onChange={(e) => setEDesc(e.target.value)}
                  placeholder="Event description..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                />

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#A50050] text-white text-xs font-semibold"
                >
                  {editingEvent ? 'Update Event & Gallery' : 'Publish Event'}
                </button>
              </form>

              <div className="space-y-2.5">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="bg-white rounded-xl p-4 border border-black/[0.08] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{ev.name}</p>
                      <p className="text-xs text-[#666]">
                        {ev.date} · {ev.location} · {(ev.gallery || []).length} Gallery Photos ·{' '}
                        {allEventRegistrations.filter((r) => r.eventId === ev.id).length} Registered
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEventEditor(ev)}
                        className="px-3 py-1.5 rounded-lg border border-black/15 text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteEvent(ev.id)}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= SECTION: ADMISSIONS, FEES & CERTIFICATES ================= */}
          {section === 'admissions' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-bold text-[#181818]">
                  Admissions, Fee Installments &amp; Certificates
                </h1>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSection('settings')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F9E4EF] text-[#A50050] text-xs font-semibold hover:bg-[#F5D3E5]"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    Edit Payment Gateway
                  </button>
                  <button
                    type="button"
                    onClick={() => void loadGatewayAndTransactions()}
                    disabled={rzpLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-black/15 bg-white text-xs font-semibold text-[#181818] hover:bg-black/[0.03] disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${rzpLoading ? 'animate-spin' : ''}`} />
                    Refresh Status
                  </button>
                </div>
              </div>

              {/* Dynamic Payment Gateway Card (Razorpay / UPI-only) */}
              <div className="bg-white rounded-xl p-5 border border-black/[0.08] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-[#F9E4EF] text-[#A50050] flex items-center justify-center shrink-0">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-[#181818]">
                        IFDA Payment Gateway ({getGatewayProviderLabel(instituteConfig.paymentGatewayProvider)})
                      </h2>
                      <p className="text-xs text-[#666]">
                        Active Server:{' '}
                        <span className="font-mono text-[#181818]">
                          {instituteConfig.paymentServerUrl || DEFAULT_IFDA_PAYMENT_SERVER}
                        </span>{' '}
                        · Editable anytime in Settings
                      </p>
                    </div>
                  </div>
                  {rzpGateway.checked ? (
                    instituteConfig.paymentGatewayProvider === 'upi-only' ||
                    instituteConfig.paymentOnlineEnabled === false ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 text-blue-800 text-xs font-semibold border border-blue-200">
                        Manual UPI QR Mode Active
                      </span>
                    ) : rzpGateway.reachable && rzpGateway.razorpayConfigured ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Connected &amp; Ready
                      </span>
                    ) : rzpGateway.reachable ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 text-xs font-semibold border border-amber-200">
                        Server Online · Add Gateway Keys on Render Env
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-red-50 text-red-700 text-xs font-semibold border border-red-200">
                        Payment Server Offline · Using UPI QR Fallback
                      </span>
                    )
                  ) : (
                    <span className="text-xs text-[#666]">Checking gateway...</span>
                  )}
                </div>

                {adminRole === 'main-admin' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div className="rounded-lg bg-[#FAF7F9] border border-black/[0.06] px-3.5 py-2.5">
                      <p className="text-[11px] text-[#666] font-medium">IFDA Razorpay Revenue</p>
                      <p className="text-base font-bold text-[#181818] tabular-nums">
                        ₹{rzpTotalRevenue.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div className="rounded-lg bg-[#FAF7F9] border border-black/[0.06] px-3.5 py-2.5">
                      <p className="text-[11px] text-[#666] font-medium">Captured IFDA Orders</p>
                      <p className="text-base font-bold text-[#A50050] tabular-nums">
                        {rzpTransactions.length}
                      </p>
                    </div>
                    <div className="rounded-lg bg-[#FAF7F9] border border-black/[0.06] px-3.5 py-2.5">
                      <p className="text-[11px] text-[#666] font-medium">Isolation Filter</p>
                      <p className="text-xs font-semibold text-[#181818] mt-1">
                        notes.app = &quot;IFDA&quot; only
                      </p>
                    </div>
                  </div>
                )}

                {adminRole === 'main-admin' && rzpTransactions.length > 0 && (
                  <div className="pt-2 border-t border-black/[0.06] space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#666]">
                      Recent Captured IFDA Razorpay Payments
                    </p>
                    <div className="divide-y divide-black/[0.05] rounded-lg border border-black/[0.06] bg-[#FCFAFB]">
                      {rzpTransactions.slice(0, 5).map((tx) => (
                        <div
                          key={tx.paymentId}
                          className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold text-[#181818]">
                              {tx.studentName || tx.itemTitle || 'IFDA Payment'}
                            </span>{' '}
                            <span className="text-[#666]">
                              · {tx.paymentType} ·{' '}
                              <span className="font-mono">{tx.paymentId}</span>
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-bold text-[#A50050] tabular-nums">
                              ₹{Number(tx.amount || 0).toLocaleString('en-IN')}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                              Captured
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Issue Certificate Form */}
              <form
                onSubmit={handleIssueCertificate}
                className="bg-white rounded-xl p-5 border border-black/[0.08] space-y-3"
              >
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#A50050]" />
                  Issue Verified Digital Certificate
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {allStudents.length > 0 && (
                    <select
                      value={certStudentUid}
                      onChange={(e) => {
                        const uid = e.target.value;
                        setCertStudentUid(uid);
                        const st = allStudents.find((s) => s.uid === uid);
                        if (st) setCertStudentName(st.name);
                      }}
                      className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm bg-white"
                    >
                      <option value="">Select Registered Student (Optional)</option>
                      {allStudents.map((s) => (
                        <option key={s.uid} value={s.uid}>
                          {s.name} ({s.email})
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    value={certStudentName}
                    onChange={(e) => setCertStudentName(e.target.value)}
                    placeholder="Student Full Name *"
                    required
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <input
                    value={certCourseName}
                    onChange={(e) => setCertCourseName(e.target.value)}
                    placeholder="Completed Course Name *"
                    required
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <input
                    value={certGrade}
                    onChange={(e) => setCertGrade(e.target.value)}
                    placeholder="Grade (e.g. Distinction A+)"
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <input
                    value={certDirectorName}
                    onChange={(e) => setCertDirectorName(e.target.value)}
                    placeholder="Director Name on Certificate *"
                    required
                    className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#A50050] text-white text-xs font-semibold"
                >
                  Issue Certificate ({allCertificates.length} Issued)
                </button>
              </form>

              {/* Admissions List */}
              <div className="bg-white rounded-xl border border-black/[0.08] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-black/[0.06]">
                  <h2 className="text-sm font-bold">
                    Admission Applications ({allAdmissions.length})
                  </h2>
                </div>
                {allAdmissions.length === 0 ? (
                  <p className="p-6 text-xs text-[#666] text-center">
                    No student admission forms submitted to Firebase yet.
                  </p>
                ) : (
                  <div className="divide-y divide-black/[0.06]">
                    {allAdmissions.map((adm) => (
                      <div
                        key={adm.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <p className="text-sm font-bold">
                            {adm.fullName} · <span className="text-[#A50050]">{adm.courseName}</span>
                          </p>
                          <p className="text-xs text-[#666]">
                            {adm.mobile} · {adm.email} · {adm.city} · Status:{' '}
                            <span className="font-bold text-[#181818]">{adm.status}</span>
                          </p>
                          {(adm.paymentPlan || adm.utrNumber || adm.amountPaidNow) && (
                            <div className="flex flex-wrap items-center gap-2 text-[11px] pt-0.5">
                              <span className="px-2 py-0.5 rounded-md bg-[#F9E4EF] text-[#A50050] font-semibold">
                                {adm.paymentPlan === 'full' ? 'Full Fee' : 'Installment Plan'}
                                {adm.amountPaidNow
                                  ? ` · ₹${adm.amountPaidNow.toLocaleString('en-IN')}`
                                  : ''}
                              </span>
                              {adm.utrNumber && (
                                <>
                                  <span className="font-mono text-[#333] bg-[#F4EEF1] px-2 py-0.5 rounded-md">
                                    UTR: {adm.utrNumber}
                                  </span>
                                  {(adm.utrNumber.startsWith('pay_') ||
                                    rzpTransactions.some((t) => t.paymentId === adm.utrNumber)) && (
                                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                                      Razorpay Captured ✓
                                    </span>
                                  )}
                                </>
                              )}
                              {adm.paymentScreenshotUrl && (
                                <a
                                  href={adm.paymentScreenshotUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[#A50050] font-semibold underline"
                                >
                                  View Payment Proof
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateAdmissionStatus(adm.id, 'Approved')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                          >
                            Approve &amp; Verify 1st Payment
                          </button>
                          <button
                            type="button"
                            onClick={() => updateAdmissionStatus(adm.id, 'Rejected')}
                            className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-semibold"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Fee & Installment Verification Queue */}
              <div className="bg-white rounded-xl border border-black/[0.08] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-black/[0.06]">
                  <h2 className="text-sm font-bold">
                    Fee &amp; Installment Payments ({allPayments.length})
                  </h2>
                </div>
                {allPayments.length === 0 ? (
                  <p className="p-6 text-xs text-[#666] text-center">
                    No fee or installment payments recorded yet.
                  </p>
                ) : (
                  <div className="divide-y divide-black/[0.06]">
                    {allPayments.map((pay) => (
                      <div
                        key={pay.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <p className="text-sm font-bold text-[#181818]">
                            {pay.title}{' '}
                            <span className="text-[#A50050] tabular-nums">
                              · ₹{pay.amount.toLocaleString('en-IN')}
                            </span>
                          </p>
                          <p className="text-xs text-[#666]">
                            {pay.studentName || 'Student'} · {pay.date}
                            {pay.installmentNumber && pay.installmentsTotal
                              ? ` · Installment ${pay.installmentNumber}/${pay.installmentsTotal}`
                              : ''}{' '}
                            ·{' '}
                            <span
                              className={`font-bold ${
                                pay.status === 'Paid' ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              {pay.status}
                            </span>
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            {pay.utrNumber && (
                              <>
                                <span className="font-mono bg-[#F4EEF1] px-2 py-0.5 rounded-md">
                                  UTR: {pay.utrNumber}
                                </span>
                                {(pay.utrNumber.startsWith('pay_') ||
                                  rzpTransactions.some((t) => t.paymentId === pay.utrNumber)) && (
                                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                                    Razorpay Captured ✓
                                  </span>
                                )}
                              </>
                            )}
                            {pay.paymentScreenshotUrl && (
                              <a
                                href={pay.paymentScreenshotUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#A50050] font-semibold underline"
                              >
                                View Receipt Screenshot
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {pay.status !== 'Paid' ? (
                            <button
                              type="button"
                              onClick={() => updatePaymentStatus(pay.id, 'Paid')}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                            >
                              Verify &amp; Mark Paid
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => updatePaymentStatus(pay.id, 'Pending')}
                              className="px-3 py-1.5 rounded-lg border border-black/15 text-xs font-semibold text-[#444]"
                            >
                              Mark Pending
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= SECTION: IFDA SHOP & ORDERS ================= */}
          {section === 'shop' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-[#181818]">IFDA Shop &amp; Orders</h1>
                  <p className="text-xs text-[#666]">
                    Publish fashion kits, pattern tools, books &amp; apparel for students and track
                    their orders.
                  </p>
                </div>
                {editingProduct && (
                  <button
                    type="button"
                    onClick={() => openProductEditor()}
                    className="px-3.5 py-2 rounded-xl border border-black/15 bg-white text-xs font-semibold"
                  >
                    + Add New Product
                  </button>
                )}
              </div>

              <form
                onSubmit={handleSaveShopProduct}
                className="bg-white rounded-xl p-5 border border-black/[0.08] space-y-3.5"
              >
                <h2 className="text-sm font-bold text-[#181818] flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-[#A50050]" />
                  {editingProduct ? `Edit Product: ${editingProduct.name}` : 'Add Shop Product'}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={pName}
                    onChange={(e) => setPName(e.target.value)}
                    placeholder="Product Name (e.g. Professional Pattern Drafting Kit) *"
                    required
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <select
                    value={pCategory}
                    onChange={(e) => setPCategory(e.target.value as ShopProduct['category'])}
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm bg-white"
                  >
                    <option value="Design Kits">Design Kits</option>
                    <option value="Fabrics & Tools">Fabrics &amp; Tools</option>
                    <option value="Books & Guides">Books &amp; Guides</option>
                    <option value="Apparel & Merch">Apparel &amp; Merch</option>
                    <option value="Accessories">Accessories</option>
                  </select>
                  <input
                    type="number"
                    min={0}
                    value={pPrice}
                    onChange={(e) => setPPrice(e.target.value)}
                    placeholder="Selling Price (₹) *"
                    required
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <input
                    type="number"
                    min={0}
                    value={pOriginalPrice}
                    onChange={(e) => setPOriginalPrice(e.target.value)}
                    placeholder="Original MRP (₹) — Optional"
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    value={pImage}
                    onChange={(e) => setPImage(e.target.value)}
                    placeholder="Product Image URL"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                  <CloudinaryUploadBtn
                    accept="image/*"
                    resourceType="image"
                    label="Upload Product Photo"
                    onUploaded={setPImage}
                  />
                </div>

                <textarea
                  rows={2}
                  value={pDesc}
                  onChange={(e) => setPDesc(e.target.value)}
                  placeholder="Product details, contents, sizes..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                />

                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={pInStock}
                      onChange={(e) => setPInStock(e.target.checked)}
                    />
                    In Stock &amp; Available
                  </label>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#A50050] text-white text-xs font-semibold"
                  >
                    {editingProduct ? 'Update Product' : 'Publish Product'}
                  </button>
                </div>
              </form>

              {/* Shop Products List */}
              <div className="space-y-2.5">
                <h2 className="text-sm font-bold text-[#181818]">
                  Published Products ({shopProducts.length})
                </h2>
                {shopProducts.length === 0 ? (
                  <div className="bg-white rounded-xl p-6 border border-black/[0.08] text-center text-xs text-[#666]">
                    No products added to IFDA Shop yet.
                  </div>
                ) : (
                  shopProducts.map((prod) => (
                    <div
                      key={prod.id}
                      className="bg-white rounded-xl p-4 border border-black/[0.08] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#FAF7F9] shrink-0">
                          <SafeImage
                            src={prod.image}
                            alt={prod.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#181818] truncate">{prod.name}</p>
                          <p className="text-xs text-[#666] tabular-nums">
                            {prod.category} · ₹{prod.price.toLocaleString('en-IN')}
                            {prod.mrp ? ` (MRP ₹${prod.mrp})` : ''} ·{' '}
                            <span
                              className={
                                prod.inStock ? 'text-emerald-700 font-semibold' : 'text-red-600'
                              }
                            >
                              {prod.inStock ? 'In Stock' : 'Out of Stock'}
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openProductEditor(prod)}
                          className="px-3 py-1.5 rounded-lg border border-black/15 text-xs font-semibold"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteShopProduct(prod.id)}
                          className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Student Shop Orders */}
              <div className="bg-white rounded-xl border border-black/[0.08] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-black/[0.06]">
                  <h2 className="text-sm font-bold">Student Shop Orders ({allShopOrders.length})</h2>
                </div>
                {allShopOrders.length === 0 ? (
                  <p className="p-6 text-xs text-[#666] text-center">No shop orders placed yet.</p>
                ) : (
                  <div className="divide-y divide-black/[0.06]">
                    {allShopOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <p className="text-sm font-bold text-[#181818]">
                            {ord.productName} × {ord.quantity}{' '}
                            <span className="text-[#A50050] tabular-nums">
                              · ₹{ord.totalAmount.toLocaleString('en-IN')}
                            </span>
                          </p>
                          <p className="text-xs text-[#666]">
                            {ord.studentName} · {ord.phone} · {ord.paymentMethod}
                          </p>
                          <p className="text-[11px] text-[#555]">Address: {ord.shippingAddress}</p>
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            {ord.utrNumber && (
                              <span className="font-mono bg-[#F4EEF1] px-2 py-0.5 rounded-md">
                                UTR: {ord.utrNumber}
                              </span>
                            )}
                            {ord.paymentScreenshotUrl && (
                              <a
                                href={ord.paymentScreenshotUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#A50050] font-semibold underline"
                              >
                                Payment Proof <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>

                        <select
                          value={ord.status}
                          onChange={(e) =>
                            updateShopOrderStatus(ord.id, e.target.value as ShopOrder['status'])
                          }
                          className="px-3 py-2 rounded-xl border border-black/15 text-xs font-semibold bg-white shrink-0"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Shipped">Shipped</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= SECTION: SUPPORT & BROADCASTS ================= */}
          {section === 'support' && (
            <div className="space-y-6">
              <h1 className="text-xl font-bold text-[#181818]">
                Support Desk &amp; Student Broadcasts
              </h1>

              {/* Broadcast Alert */}
              <form
                onSubmit={handleBroadcast}
                className="bg-white rounded-xl p-5 border border-black/[0.08] space-y-3"
              >
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#A50050]" />
                  Send Broadcast Notification to All Students
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={bCategory}
                    onChange={(e) =>
                      setBCategory(e.target.value as NotificationItem['category'])
                    }
                    className="px-3.5 py-2.5 rounded-xl border border-black/15 text-sm bg-white"
                  >
                    <option value="Courses">Courses</option>
                    <option value="Events">Events</option>
                    <option value="Exams">Exams</option>
                    <option value="Payments">Payments</option>
                  </select>
                  <input
                    value={bTitle}
                    onChange={(e) => setBTitle(e.target.value)}
                    placeholder="Notification Headline"
                    required
                    className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                  />
                </div>
                <textarea
                  rows={2}
                  value={bDesc}
                  onChange={(e) => setBDesc(e.target.value)}
                  placeholder="Write announcement message..."
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#A50050] text-white text-xs font-semibold"
                >
                  Send to All Students
                </button>
              </form>

              {/* Course Classroom Discussions Inbox (Answers Student Discussion Questions!) */}
              <div className="bg-white rounded-xl border border-[#A50050]/20 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-black/[0.06] flex flex-wrap items-center justify-between gap-2 bg-[#FFF6FA]">
                  <div>
                    <h2 className="text-sm font-bold text-[#181818]">
                      Course Classroom Discussions ({courseDiscussions.length})
                    </h2>
                    <p className="text-[11px] text-[#666]">
                      Student messages posted inside any course&rsquo;s Discussion tab appear here
                      live. Your reply displays immediately inside their Classroom.
                    </p>
                  </div>
                </div>
                {courseDiscussions.length === 0 ? (
                  <p className="p-6 text-xs text-[#666] text-center">
                    No student course discussion questions yet.
                  </p>
                ) : (
                  <div className="divide-y divide-black/[0.06]">
                    {courseDiscussions.map((post) => (
                      <div key={post.id} className="p-4 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-[#181818]">{post.studentName}</span>
                            <span className="text-[11px] font-semibold text-[#A50050]">
                              {post.courseName}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-[#777]">{post.createdAtLabel}</span>
                            <button
                              type="button"
                              onClick={() => void deleteCourseDiscussion(post.id)}
                              aria-label="Delete discussion"
                              className="p-1 rounded text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs sm:text-sm text-[#333] bg-[#FAF7F9] p-3 rounded-xl">
                          {post.text}
                        </p>
                        {post.reply && (
                          <p className="text-[11px] text-emerald-700 font-semibold">
                            Replied by {post.repliedBy || 'IFDA Faculty'}: {post.reply}
                          </p>
                        )}
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            value={discReplyMap[post.id] ?? post.reply ?? ''}
                            onChange={(e) =>
                              setDiscReplyMap((prev) => ({ ...prev, [post.id]: e.target.value }))
                            }
                            placeholder="Write faculty reply (shown directly in student's course Discussion)..."
                            className="flex-1 px-3 py-2 rounded-xl border border-black/15 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const txt = (discReplyMap[post.id] ?? post.reply ?? '').trim();
                              if (txt) void replyCourseDiscussion(post.id, txt);
                            }}
                            className="px-4 py-2 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold shrink-0"
                          >
                            {post.reply ? 'Update Reply' : 'Post Faculty Reply'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Tickets Queue */}
              <div className="bg-white rounded-xl border border-black/[0.08] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-black/[0.06]">
                  <h2 className="text-sm font-bold">Student Support Tickets ({allTickets.length})</h2>
                </div>
                {allTickets.length === 0 ? (
                  <p className="p-6 text-xs text-[#666] text-center">No student tickets yet.</p>
                ) : (
                  <div className="divide-y divide-black/[0.06]">
                    {allTickets.map((tkt) => (
                      <div key={tkt.id} className="p-4 space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-bold text-[#A50050]">
                            {tkt.id} · {tkt.studentName || 'Student'}
                          </span>
                          <span className="font-bold">{tkt.status}</span>
                        </div>
                        <p className="text-sm font-bold">{tkt.subject}</p>
                        <p className="text-xs text-[#555]">{tkt.description}</p>
                        {tkt.attachmentName && /^https?:\/\//i.test(tkt.attachmentName) && (
                          <a
                            href={tkt.attachmentName}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#A50050] underline"
                          >
                            View Attached Screenshot
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          <input
                            value={replyMap[tkt.id] ?? tkt.reply ?? ''}
                            onChange={(e) =>
                              setReplyMap((prev) => ({ ...prev, [tkt.id]: e.target.value }))
                            }
                            placeholder="Write official IFDA reply..."
                            className="flex-1 px-3 py-2 rounded-xl border border-black/15 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              replySupportTicket(
                                tkt.id,
                                replyMap[tkt.id] || tkt.reply || 'Resolved by IFDA Admin.',
                                'Resolved'
                              )
                            }
                            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                          >
                            Reply &amp; Resolve
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= SECTION: STUDENTS & ANTI-LEAK DEVICE LOCKS ================= */}
          {section === 'students' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl font-bold text-[#181818]">
                    Students &amp; Active Device Locks
                  </h1>
                  <p className="text-xs text-[#666] mt-0.5">
                    Every student is locked to 1 active device at a time to stop account sharing &amp;
                    video leaks. Reset a student&rsquo;s lock here if they switch phones.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>4-Layer Anti-Leak Active</span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 tabular-nums">
                <div className="bg-white rounded-xl p-4 border border-black/[0.08]">
                  <p className="text-xs text-[#666]">Registered Students</p>
                  <p className="text-2xl font-bold text-[#181818] mt-1">{allStudents.length}</p>
                </div>
                <div className="bg-white rounded-xl p-4 border border-black/[0.08]">
                  <p className="text-xs text-[#666]">Active Device Locks</p>
                  <p className="text-2xl font-bold text-[#A50050] mt-1">
                    {allStudents.filter((s) => Boolean(s.activeSessionId)).length}
                  </p>
                </div>
                <div className="bg-white rounded-xl p-4 border border-black/[0.08] col-span-2 sm:col-span-1">
                  <p className="text-xs text-[#666]">Protection Policy</p>
                  <p className="text-sm font-bold text-emerald-700 mt-1.5">
                    1 Device · Forensic Watermark
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-black/[0.08] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[#181818] flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4 text-[#A50050]" />
                      <span>Send Student Password Reset Link</span>
                    </h2>
                    <p className="text-[11px] text-[#666] mt-0.5">
                      Send a direct password reset email to any registered student account — or use
                      the button next to any student below.
                    </p>
                  </div>
                  <a
                    href={FIREBASE_AUTH_USERS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#A50050] hover:underline"
                  >
                    <span>Verify Users in Firebase Auth</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setManualResetStatus(null);
                    const target = manualResetEmail.trim().toLowerCase();
                    if (!target || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
                      setManualResetStatus({
                        ok: false,
                        text: 'Please enter a valid student email address.',
                      });
                      return;
                    }
                    setManualResetBusy(true);
                    const res = await resetPasswordByEmail(target);
                    setManualResetBusy(false);
                    if (res.ok) {
                      setSentResetEmails((prev) => ({ ...prev, [target]: true }));
                      setManualResetStatus({
                        ok: true,
                        text: `Reset link sent to ${target}. Ask the student to check both Inbox AND Spam/Junk folder (from noreply@gen-lang-client-0723952664.firebaseapp.com).`,
                      });
                      setManualResetEmail('');
                    } else {
                      setManualResetStatus({
                        ok: false,
                        text: res.error || 'Could not send reset email.',
                      });
                    }
                  }}
                  className="flex flex-col sm:flex-row gap-2"
                >
                  <div className="relative flex-1">
                    <Mail className="w-4 h-4 text-[#A50050] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={manualResetEmail}
                      onChange={(e) => setManualResetEmail(e.target.value)}
                      placeholder="Enter student registered email (e.g. student@gmail.com)"
                      required
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={manualResetBusy}
                    className="px-4 py-2.5 rounded-xl bg-[#A50050] hover:bg-[#840040] disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 transition"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>{manualResetBusy ? 'Sending...' : 'Send Reset Link'}</span>
                  </button>
                </form>

                {manualResetStatus && (
                  <div
                    className={`p-3 rounded-xl text-xs font-medium border ${
                      manualResetStatus.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-red-50 border-red-200 text-red-700'
                    }`}
                  >
                    {manualResetStatus.text}
                  </div>
                )}
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-[#777] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Search student by name, email, phone, or IFDA Student ID..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                />
              </div>

              <div className="bg-white rounded-xl border border-black/[0.08] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-black/[0.06]">
                  <h2 className="text-sm font-bold">Student Accounts, Password Reset &amp; Active Sessions</h2>
                </div>
                {(() => {
                  const q = studentSearch.trim().toLowerCase();
                  const filtered = allStudents.filter((s) => {
                    if (!q) return true;
                    return (
                      (s.name || '').toLowerCase().includes(q) ||
                      (s.email || '').toLowerCase().includes(q) ||
                      (s.phone || '').toLowerCase().includes(q) ||
                      (s.studentId || '').toLowerCase().includes(q)
                    );
                  });

                  if (filtered.length === 0) {
                    return (
                      <p className="p-6 text-xs text-[#666] text-center">
                        No matching student profiles found.
                      </p>
                    );
                  }

                  return (
                    <div className="divide-y divide-black/[0.06]">
                      {filtered.map((stu) => {
                        const isLocked = Boolean(stu.activeSessionId);
                        const isResetting = resettingStudentUid === stu.uid;
                        const stuEmailKey = (stu.email || '').trim().toLowerCase();
                        const isSendingReset = Boolean(
                          stuEmailKey && sendingResetEmailKey === stuEmailKey
                        );
                        const hasSentReset = Boolean(stuEmailKey && sentResetEmails[stuEmailKey]);
                        return (
                          <div
                            key={stu.uid || stu.email}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-bold text-[#181818] truncate">
                                  {stu.name || 'IFDA Student'}
                                </p>
                                {stu.studentId && (
                                  <span className="font-mono text-[11px] font-bold text-[#A50050] bg-[#F9E4EF] px-2 py-0.5 rounded-md">
                                    {stu.studentId}
                                  </span>
                                )}
                                <span
                                  className={`text-[11px] font-bold ${
                                    isLocked ? 'text-emerald-700' : 'text-[#777]'
                                  }`}
                                >
                                  · {isLocked ? 'Device Locked' : 'Unlocked'}
                                </span>
                              </div>
                              <p className="text-xs text-[#666] truncate">
                                {stu.email || 'No email'}
                                {stu.phone ? ` · ${stu.phone}` : ''}
                                {stu.batch ? ` · ${stu.batch}` : ''}
                              </p>
                              <p className="text-[11px] text-[#555] flex items-center gap-1.5">
                                <Smartphone className="w-3.5 h-3.5 text-[#A50050] shrink-0" />
                                <span className="truncate">
                                  Active Device:{' '}
                                  <strong>
                                    {isLocked
                                      ? stu.activeDeviceLabel || 'Verified Student Device'
                                      : 'None (Ready for Login)'}
                                  </strong>
                                </span>
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              {stuEmailKey && (
                                <button
                                  type="button"
                                  disabled={isSendingReset}
                                  onClick={async () => {
                                    setSendingResetEmailKey(stuEmailKey);
                                    try {
                                      const res = await resetPasswordByEmail(stuEmailKey);
                                      if (res.ok) {
                                        setSentResetEmails((prev) => ({
                                          ...prev,
                                          [stuEmailKey]: true,
                                        }));
                                      } else {
                                        showToast(res.error || 'Could not send reset email.');
                                      }
                                    } finally {
                                      setSendingResetEmailKey(null);
                                    }
                                  }}
                                  className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                                    hasSentReset
                                      ? 'bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                                      : 'bg-[#FFF6FA] border border-[#A50050]/25 text-[#A50050] hover:bg-[#F9E4EF]'
                                  }`}
                                >
                                  <KeyRound className="w-3.5 h-3.5" />
                                  <span>
                                    {isSendingReset
                                      ? 'Sending...'
                                      : hasSentReset
                                      ? 'Reset Link Sent (Resend)'
                                      : 'Reset Password'}
                                  </span>
                                </button>
                              )}

                              {stu.uid && isLocked ? (
                                <button
                                  type="button"
                                  disabled={isResetting}
                                  onClick={async () => {
                                    if (!stu.uid) return;
                                    setResettingStudentUid(stu.uid);
                                    try {
                                      await resetStudentDeviceSession(stu.uid);
                                    } finally {
                                      setResettingStudentUid(null);
                                    }
                                  }}
                                  className="px-3.5 py-2 rounded-xl bg-[#181818] hover:bg-black disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                                >
                                  <RefreshCw
                                    className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`}
                                  />
                                  <span>{isResetting ? 'Resetting...' : 'Reset Device Lock'}</span>
                                </button>
                              ) : (
                                <span className="px-3 py-1.5 rounded-lg bg-[#F5F2F4] text-[#666] text-[11px] font-semibold">
                                  No Active Lock
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {/* ================= SECTION: SETTINGS, SUPPORT, UPI & HEADER SLIDESHOW ================= */}
          {section === 'settings' && (
            <div className="space-y-6 max-w-3xl">
              <div>
                <h1 className="text-xl font-bold text-[#181818]">
                  Institute Settings, Support, UPI &amp; Header Slideshow
                </h1>
                <p className="text-xs text-[#666] mt-0.5">
                  Edit Support contact details, Certificate Director name, UPI Payment QR/ID,
                  Cloudinary config, and the Home Header Slideshow banners — updates go live
                  immediately.
                </p>
              </div>

              {/* Form 1: Support, Director, UPI & Cloudinary */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await saveInstituteConfig({
                    cloudinaryCloudName: cloudName.trim() || DEFAULT_CLOUDINARY_CLOUD_NAME,
                    cloudinaryUploadPreset: uploadPreset.trim() || DEFAULT_CLOUDINARY_UPLOAD_PRESET,
                    institutePhone: instPhone.trim(),
                    instituteWhatsApp: instWhatsApp.trim(),
                    instituteEmail: instEmail.trim(),
                    supportHours: supportHours.trim(),
                    instituteAddress: instAddress.trim(),
                    directorName: directorName.trim(),
                    upiId: upiId.trim(),
                    paymentQrUrl: paymentQrUrl.trim(),
                    paymentNote: paymentNote.trim(),
                    paymentGatewayProvider: gatewayProvider,
                    paymentServerUrl:
                      sanitizePaymentServerUrl(gatewayServerUrl) || DEFAULT_IFDA_PAYMENT_SERVER,
                    paymentDisplayName:
                      gatewayDisplayName.trim() || DEFAULT_IFDA_PAYMENT_DISPLAY_NAME,
                    paymentOnlineEnabled: gatewayOnlineEnabled,
                  });
                }}
                className="bg-white rounded-xl p-5 border border-black/[0.08] space-y-4"
              >
                <h2 className="text-sm font-bold text-[#A50050]">
                  1. Support Contact &amp; Certificate Director
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Support Helpline Phone</label>
                    <input
                      value={instPhone}
                      onChange={(e) => setInstPhone(e.target.value)}
                      placeholder="+91 97206 90868"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">WhatsApp Number</label>
                    <input
                      value={instWhatsApp}
                      onChange={(e) => setInstWhatsApp(e.target.value)}
                      placeholder="919720690868"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Support Email</label>
                    <input
                      value={instEmail}
                      onChange={(e) => setInstEmail(e.target.value)}
                      placeholder="help@ifda.in"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Support Hours</label>
                    <input
                      value={supportHours}
                      onChange={(e) => setSupportHours(e.target.value)}
                      placeholder="Mon–Sat, 9 AM – 7 PM"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1">Institute Address</label>
                    <input
                      value={instAddress}
                      onChange={(e) => setInstAddress(e.target.value)}
                      placeholder="Campus address shown on Support page (optional)"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold mb-1">
                      Default Certificate Director Name
                    </label>
                    <input
                      value={directorName}
                      onChange={(e) => setDirectorName(e.target.value)}
                      placeholder="e.g. Mr. Saim Khan"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-black/[0.06] space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-bold text-[#A50050]">
                        2. Payment Gateway (Editable Anytime) &amp; UPI Details
                      </h2>
                      <p className="text-[11px] text-[#666]">
                        Switch between Razorpay (Chrome) or UPI QR anytime &amp; update Server URL
                        or Business Display Name without rebuilding the app.
                      </p>
                    </div>
                  </div>

                  {/* Active Gateway Provider Switcher */}
                  <div className="p-3.5 rounded-xl bg-[#FFF6FA] border border-[#A50050]/20 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-bold text-[#181818]">
                        Active Payment Gateway
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#181818] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={gatewayOnlineEnabled}
                          onChange={(e) => setGatewayOnlineEnabled(e.target.checked)}
                          className="accent-[#A50050] w-4 h-4"
                        />
                        <span>Online Chrome Checkout Enabled</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white border border-black/10">
                      {[
                        { id: 'razorpay' as const, label: 'Razorpay (Chrome)' },
                        { id: 'upi-only' as const, label: 'UPI QR Only' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setGatewayProvider(opt.id)}
                          className={`py-2 px-2 rounded-lg text-[11px] sm:text-xs font-semibold transition ${
                            gatewayProvider === opt.id
                              ? 'bg-[#A50050] text-white shadow-xs'
                              : 'text-[#555] hover:bg-black/[0.03]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Payment Server URL (Render / Domain)
                        </label>
                        <input
                          value={gatewayServerUrl}
                          onChange={(e) => setGatewayServerUrl(e.target.value)}
                          placeholder="https://jaiambey.shop"
                          className="w-full px-3.5 py-2 rounded-xl bg-white border border-black/15 text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Checkout Display / Business Name
                        </label>
                        <input
                          value={gatewayDisplayName}
                          onChange={(e) => setGatewayDisplayName(e.target.value)}
                          placeholder="IFDA – Institute of Fashion Design & Art"
                          className="w-full px-3.5 py-2 rounded-xl bg-white border border-black/15 text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={gatewayTesting}
                        onClick={async () => {
                          setGatewayTesting(true);
                          setGatewayTestResult('');
                          const res = await checkIfdaPaymentGateway(gatewayServerUrl);
                          setGatewayTesting(false);
                          if (!res.reachable) {
                            setGatewayTestResult(
                              `Offline / Unreachable: ${res.serverUrl}/api/ifda/health`
                            );
                          } else {
                            setGatewayTestResult(
                              `Connected (${res.serverUrl}) · Razorpay: ${
                                res.razorpayConfigured ? 'Ready ✓' : 'Add Keys on Render'
                              }`
                            );
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#181818] text-white text-[11px] font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                      >
                        <RefreshCw className={`w-3 h-3 ${gatewayTesting ? 'animate-spin' : ''}`} />
                        {gatewayTesting ? 'Testing...' : 'Test Gateway Connection'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setGatewayServerUrl(DEFAULT_IFDA_PAYMENT_SERVER);
                          setGatewayDisplayName(DEFAULT_IFDA_PAYMENT_DISPLAY_NAME);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-white border border-black/15 text-[11px] font-semibold text-[#555]"
                      >
                        Reset Server URL
                      </button>
                    </div>

                    {gatewayTestResult && (
                      <p className="text-[11px] font-semibold text-[#181818] bg-white px-3 py-2 rounded-lg border border-black/10">
                        {gatewayTestResult}
                      </p>
                    )}

                    <p className="text-[10.5px] text-[#666] leading-relaxed">
                      Security note: Razorpay Secret API keys always stay safely inside Render
                      Environment Variables — never in the app. Jab aap naya IFDA Razorpay account
                      connect karein, bas Render Env keys update karein ya upar naya Server URL
                      daal kar Save kar dein.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Institute UPI ID</label>
                      <input
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="e.g. ifda@okicici"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Payment Note</label>
                      <input
                        value={paymentNote}
                        onChange={(e) => setPaymentNote(e.target.value)}
                        placeholder="Pay via UPI & enter UTR number"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">UPI QR Code Image</label>
                    <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
                      {paymentQrUrl && (
                        <img
                          src={paymentQrUrl}
                          alt="UPI QR preview"
                          className="w-12 h-12 rounded-lg object-contain border border-black/10 bg-white shrink-0"
                        />
                      )}
                      <input
                        value={paymentQrUrl}
                        onChange={(e) => setPaymentQrUrl(e.target.value)}
                        placeholder="UPI QR Image URL (or Upload QR)"
                        className="flex-1 w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                      />
                      <CloudinaryUploadBtn
                        accept="image/*"
                        resourceType="image"
                        label="Upload QR"
                        onUploaded={setPaymentQrUrl}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-black/[0.06] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-[#A50050]">
                      3. Cloudinary Direct Upload (Pre-configured)
                    </h2>
                    <button
                      type="button"
                      onClick={async () => {
                        setCloudName(DEFAULT_CLOUDINARY_CLOUD_NAME);
                        setUploadPreset(DEFAULT_CLOUDINARY_UPLOAD_PRESET);
                        await saveInstituteConfig({
                          cloudinaryCloudName: DEFAULT_CLOUDINARY_CLOUD_NAME,
                          cloudinaryUploadPreset: DEFAULT_CLOUDINARY_UPLOAD_PRESET,
                        });
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#F9E4EF] hover:bg-[#F5D3E5] text-[#A50050] text-[11px] font-semibold"
                    >
                      Reset Default ({DEFAULT_CLOUDINARY_CLOUD_NAME} / {DEFAULT_CLOUDINARY_UPLOAD_PRESET})
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Cloud Name</label>
                      <input
                        value={cloudName}
                        onChange={(e) => setCloudName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Unsigned Upload Preset
                      </label>
                      <input
                        value={uploadPreset}
                        onChange={(e) => setUploadPreset(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-[#666]">
                    Free Cloudinary plan supports direct videos up to <strong>100 MB</strong> per file (auto-chunked in 6 MB parts with retry). For larger HD lectures, paste a YouTube or Google Drive link.
                  </p>
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#A50050] text-white text-xs font-semibold"
                >
                  Save Support, UPI &amp; Cloudinary Settings
                </button>
              </form>

              {/* Form 2: Shortcut + Home Header Slideshow Manager */}
              <div className="bg-white rounded-xl p-5 border border-black/[0.08] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[#A50050]">
                      4. Home Top Offer Banners &amp; Slideshow ({slidesDraft.length})
                    </h2>
                    <p className="text-xs text-[#666]">
                      Also accessible directly from the <strong>Home Banners / Offers</strong> tab.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSection('banners')}
                      className="px-3.5 py-2 rounded-xl border border-[#A50050]/30 text-[#A50050] text-xs font-semibold"
                    >
                      Open Full Banner Editor
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSlidesDraft((prev) => [
                          ...prev,
                          {
                            id: makeSafeDocId('slide'),
                            badge: 'Special Offer',
                            headingPrefix: '',
                            headingBrand: '',
                            subheading: '',
                            ctaLabel: 'View Offer',
                            targetScreen: 'all-courses',
                            image: ASSETS.HERO_1,
                            imageOnly: true,
                          },
                        ])
                      }
                      className="px-3.5 py-2 rounded-xl bg-[#F9E4EF] text-[#A50050] text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Slide
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  {slidesDraft.map((slide, idx) => (
                    <div
                      key={slide.id}
                      className="p-4 rounded-xl bg-[#FAF7F9] border border-black/[0.08] space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-[#181818]">Slide #{idx + 1}</p>
                        {slidesDraft.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setSlidesDraft((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-xs font-semibold text-red-600 inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          value={slide.badge}
                          onChange={(e) =>
                            setSlidesDraft((prev) =>
                              prev.map((s, i) => (i === idx ? { ...s, badge: e.target.value } : s))
                            )
                          }
                          placeholder="Top Badge (e.g. Admissions Open 2026)"
                          className="px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                        />
                        <input
                          value={slide.headingPrefix}
                          onChange={(e) =>
                            setSlidesDraft((prev) =>
                              prev.map((s, i) =>
                                i === idx ? { ...s, headingPrefix: e.target.value } : s
                              )
                            )
                          }
                          placeholder="Heading Text"
                          className="px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                        />
                        <input
                          value={slide.headingBrand}
                          onChange={(e) =>
                            setSlidesDraft((prev) =>
                              prev.map((s, i) =>
                                i === idx ? { ...s, headingBrand: e.target.value } : s
                              )
                            )
                          }
                          placeholder="Gold Accent Text (e.g. IFDA)"
                          className="px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                        />
                        <input
                          value={slide.ctaLabel}
                          onChange={(e) =>
                            setSlidesDraft((prev) =>
                              prev.map((s, i) =>
                                i === idx ? { ...s, ctaLabel: e.target.value } : s
                              )
                            )
                          }
                          placeholder="Button Label (e.g. Explore Courses)"
                          className="px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                        />
                        <input
                          value={slide.subheading}
                          onChange={(e) =>
                            setSlidesDraft((prev) =>
                              prev.map((s, i) =>
                                i === idx ? { ...s, subheading: e.target.value } : s
                              )
                            )
                          }
                          placeholder="Short subheading"
                          className="sm:col-span-2 px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                        />
                        <select
                          value={slide.targetScreen}
                          onChange={(e) =>
                            setSlidesDraft((prev) =>
                              prev.map((s, i) =>
                                i === idx ? { ...s, targetScreen: e.target.value as ScreenId } : s
                              )
                            )
                          }
                          className="px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                        >
                          <option value="all-courses">Target: All Courses</option>
                          <option value="live-classes">Target: Live Classes</option>
                          <option value="events">Target: Events</option>
                          <option value="shop">Target: IFDA Shop</option>
                          <option value="study-materials">Target: Study Materials</option>
                        </select>
                      </div>

                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                        {slide.image && (
                          <img
                            src={slide.image}
                            alt={`Slide ${idx + 1}`}
                            className="w-20 h-11 rounded-lg object-cover border border-black/15 shrink-0"
                          />
                        )}
                        <input
                          value={slide.image}
                          onChange={(e) =>
                            setSlidesDraft((prev) =>
                              prev.map((s, i) => (i === idx ? { ...s, image: e.target.value } : s))
                            )
                          }
                          placeholder="Slide Banner Image URL"
                          className="flex-1 w-full px-3 py-2 rounded-xl bg-white border border-black/15 text-xs"
                        />
                        <CloudinaryUploadBtn
                          accept="image/*"
                          resourceType="image"
                          label="Upload Banner"
                          onUploaded={(url) =>
                            setSlidesDraft((prev) =>
                              prev.map((s, i) => (i === idx ? { ...s, image: url } : s))
                            )
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => void saveInstituteConfig({ heroSlides: slidesDraft })}
                  className="px-5 py-2.5 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold"
                >
                  Save Header Slideshow
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
