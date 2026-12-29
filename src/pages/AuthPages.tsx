import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { ASSETS } from '../data/mockData';
import { FIREBASE_AUTH_PROVIDERS_URL } from '../firebase';
import { IfdaLogoMark, SafeImage } from '../components/AppChrome';
import { PWAInstallButton } from '../components/PWAInstallButton';

/* ============================================================
   SCREEN 1: ANIMATED WELCOME INTERFACE (SPLASH SCREEN)
============================================================ */
export const SplashScreen: React.FC = () => {
  const { navigate, firebaseUser, adminRole, authReady } = useApp();
  const [autoSkipped, setAutoSkipped] = useState(false);
  const tapTimesRef = useRef<number[]>([]);

  const isSignedIn = Boolean(firebaseUser) || adminRole !== 'none';
  const defaultTarget: 'home' | 'login' = isSignedIn ? 'home' : 'login';

  useEffect(() => {
    if (autoSkipped || !authReady) return;
    const t = window.setTimeout(() => {
      navigate(defaultTarget);
    }, 3800);
    return () => window.clearTimeout(t);
  }, [navigate, autoSkipped, authReady, defaultTarget]);

  const handleLogoTap = () => {
    const now = Date.now();
    const recent = [...tapTimesRef.current.filter((t) => now - t < 4000), now];
    tapTimesRef.current = recent;
    if (recent.length >= 5) {
      tapTimesRef.current = [];
      setAutoSkipped(true);
      navigate(adminRole !== 'none' ? 'admin-dashboard' : 'admin-gate');
    }
  };

  const enterApp = (target: 'home' | 'login' | 'register') => {
    setAutoSkipped(true);
    navigate(target);
  };

  return (
    <div className="relative min-h-[100dvh] flex flex-col justify-between overflow-hidden bg-[#0B090C] text-white px-6 py-7 sm:px-10 sm:py-9 select-none">
      {/* Subtle Atelier Studio Photography Backdrop */}
      <SafeImage
        src={ASSETS.HERO_3}
        alt="IFDA Couture Atelier"
        className="absolute inset-0 w-full h-full object-cover opacity-20 scale-105"
      />

      {/* Deep Obsidian & Gold Vignette Scrim */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 34%, rgba(212, 160, 23, 0.20) 0%, rgba(165, 0, 80, 0.16) 36%, rgba(11, 9, 12, 0.96) 76%)',
        }}
      />

      {/* Delicate Couture Corner Hairlines */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-4 sm:inset-6 border border-[#D4A017]/20 rounded-[26px]"
      />

      {/* Top Row: Skip (Right-aligned — removed New Delhi label) */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full flex items-center justify-end"
      >
        <button
          type="button"
          onClick={() => enterApp(defaultTarget)}
          className="min-h-[40px] px-3.5 text-xs font-semibold text-white/80 hover:text-white transition-colors"
        >
          Skip →
        </button>
      </motion.div>

      {/* Center Focal Anchor: Official Gold & Black IFDA Emblem + Editorial Welcome */}
      <div className="relative z-10 flex flex-col items-center text-center my-auto py-6 max-w-md mx-auto">
        {/* Animated Halo Ring */}
        <div className="relative mb-7">
          <motion.div
            initial={{ opacity: 0, scale: 0.72 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            aria-hidden="true"
            className="absolute -inset-4 rounded-[36px] border border-[#D4A017]/25"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.84 }}
            animate={{ opacity: 0.65, scale: 1.06 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            aria-hidden="true"
            className="absolute -inset-6 rounded-[44px] bg-[#D4A017]/15 blur-2xl"
          />

          <motion.button
            type="button"
            onClick={handleLogoTap}
            aria-label="IFDA Official Emblem"
            initial={{ opacity: 0, scale: 0.8, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-[28px] overflow-hidden bg-black border-2 border-[#D4A017]/80 shadow-[0_20px_60px_rgba(212,160,23,0.28)] focus:outline-none active:scale-[0.98] transition-transform touch-manipulation"
          >
            <img
              src={ASSETS.APP_LOGO}
              alt="IFDA – Institute of Fashion Design & Art"
              draggable={false}
              className="w-full h-full object-cover"
            />
            {/* Metallic Diagonal Sheen */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/35 to-transparent animate-ifda-sheen"
            />
          </motion.button>
        </div>

        {/* Welcome Headline */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="text-xs font-semibold tracking-[0.26em] uppercase text-[#E6C873]"
        >
          Welcome to
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className="font-serif text-4xl sm:text-5xl font-bold tracking-[0.12em] text-white mt-1.5"
        >
          IFDA
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.48, ease: [0.16, 1, 0.3, 1] }}
          className="text-[11px] sm:text-xs font-medium tracking-[0.18em] uppercase text-white/75 mt-2"
        >
          Institute of Fashion Design &amp; Art
        </motion.p>

        {/* Animated Gold Rule */}
        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.65, delay: 0.58, ease: [0.16, 1, 0.3, 1] }}
          className="h-[1px] w-24 bg-gradient-to-r from-transparent via-[#D4A017] to-transparent my-5 origin-center"
        />

        {/* Clean Unboxed Discipline Motto */}
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.68, ease: [0.16, 1, 0.3, 1] }}
          className="text-sm font-medium text-white/90 tracking-wide"
        >
          Learn · Create · Design · Inspire
        </motion.p>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.55, delay: 0.82 }}
          className="text-xs text-white/60 mt-2.5 flex items-center justify-center gap-2 flex-wrap"
        >
          <span>Live Courses</span>
          <span aria-hidden="true">·</span>
          <span>WebRTC Studio</span>
          <span aria-hidden="true">·</span>
          <span>Verified Certificates</span>
        </motion.p>
      </div>

      {/* Bottom Thumb-Zone Action Bar + Sleek Auto-Progress */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.72, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-sm mx-auto space-y-3 pb-2"
      >
        {isSignedIn ? (
          <button
            type="button"
            onClick={() => enterApp('home')}
            className="w-full min-h-[48px] py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#A50050] via-[#B80A5E] to-[#A50050] hover:brightness-110 text-white text-sm font-semibold shadow-[0_12px_32px_rgba(165,0,80,0.4)] border border-[#D4A017]/35 flex items-center justify-center gap-2 active:scale-[0.98] transition"
          >
            <span>Enter IFDA Portal</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => enterApp('register')}
              className="w-full min-h-[48px] py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#A50050] via-[#B80A5E] to-[#A50050] hover:brightness-110 text-white text-sm font-semibold shadow-[0_12px_32px_rgba(165,0,80,0.4)] border border-[#D4A017]/35 flex items-center justify-center gap-2 active:scale-[0.98] transition"
            >
              <span>Create Student Account</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => enterApp('login')}
              className="w-full min-h-[46px] py-3 px-6 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] text-white/90 text-xs sm:text-sm font-semibold border border-white/15 transition active:scale-[0.98]"
            >
              Already Registered? Sign In
            </button>
          </>
        )}

        {/* Slim Gold Progress Bar */}
        <div className="pt-2 space-y-2">
          <div className="w-full h-[2px] rounded-full bg-white/15 overflow-hidden">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 4.0, ease: 'linear' }}
              className="h-full w-full origin-left bg-gradient-to-r from-[#D4A017] via-[#F7DF99] to-white"
            />
          </div>
          <p className="text-[10.5px] text-white/55 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#D4A017]" />
            <span>Protected Official IFDA Student Portal</span>
          </p>
        </div>
      </motion.div>
    </div>
  );
};

/* ============================================================
   SCREEN 2: IN-APP STUDENT LOGIN SCREEN (ZERO CHROME REDIRECT)
============================================================ */
export const LoginPage: React.FC = () => {
  const { loginWithEmail, resetPasswordByEmail, adminRole, navigate } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [needsEnable, setNeedsEnable] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSentTo, setResetSentTo] = useState('');
  const tapTimesRef = useRef<number[]>([]);

  const handleBrandTap = () => {
    const now = Date.now();
    const recent = [...tapTimesRef.current.filter((t) => now - t < 4000), now];
    tapTimesRef.current = recent;
    if (recent.length >= 5) {
      tapTimesRef.current = [];
      navigate(adminRole !== 'none' ? 'admin-dashboard' : 'admin-gate');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNeedsEnable(false);
    setResetSentTo('');
    setBusy(true);
    const res = await loginWithEmail(email, password);
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Invalid email or password.');
      if (res.needsProviderEnable) setNeedsEnable(true);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNeedsEnable(false);
    setResetSentTo('');
    const target = resetEmail.trim().toLowerCase();
    if (!target || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      setError('Please enter your registered student email address.');
      return;
    }
    setBusy(true);
    const res = await resetPasswordByEmail(target);
    setBusy(false);
    if (res.ok) {
      setResetSentTo(target);
      setEmail(target);
    } else {
      setError(res.error || 'Could not send reset link.');
      if (res.needsProviderEnable) setNeedsEnable(true);
    }
  };

  return (
    <div className="min-h-[82vh] bg-white flex flex-col">
      <div className="relative h-44 bg-[#F9E4EF] overflow-hidden rounded-b-[28px]">
        <SafeImage
          src={ASSETS.HERO_1}
          alt="IFDA Studio"
          className="w-full h-full object-cover object-right opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/80 to-transparent flex items-center px-6">
          <button
            type="button"
            onClick={handleBrandTap}
            className="text-left focus:outline-none select-none touch-manipulation"
          >
            <IfdaLogoMark />
            <p className="text-xs text-[#555] mt-2 font-medium">Student Learning Portal</p>
          </button>
        </div>
      </div>

      <div className="flex-1 px-5 py-6 max-w-md mx-auto w-full">
        {forgotMode ? (
          <div>
            <h1 className="text-2xl font-bold text-[#181818]">Reset Student Password</h1>
            <p className="text-sm text-[#666] mt-1">
              Enter your registered email address and we&rsquo;ll send a secure password reset link.
            </p>

            <form onSubmit={handleForgotPasswordSubmit} className="mt-5 space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {resetSentTo && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1.5">
                  <p className="font-bold">Password reset link sent to {resetSentTo}</p>
                  <p className="leading-relaxed">
                    Check both your <strong>Inbox</strong> and <strong>Spam / Junk</strong> folder
                    (look for an email from{' '}
                    <span className="font-mono text-[11px]">noreply@gen-lang-client-0723952664.firebaseapp.com</span>
                    ). Open the link, set a new password (min 6 characters), then return here to sign
                    in.
                  </p>
                  <p className="text-[11px] text-emerald-800/90">
                    Didn&rsquo;t receive it within 2 minutes? Verify your registered email spelling
                    with IFDA Admin or try resending below.
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#181818] mb-1.5">
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#A50050] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="Enter your registered email"
                    required
                    autoComplete="email"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050] focus:ring-2 focus:ring-[#A50050]/15"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3.5 rounded-xl bg-[#A50050] hover:bg-[#840040] disabled:opacity-60 text-white text-sm font-semibold shadow-md shadow-[#A50050]/20 flex items-center justify-center gap-2 active:scale-[0.98] transition"
              >
                <span>{busy ? 'Sending Reset Link...' : 'Send Password Reset Link'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setError('');
                  setResetSentTo('');
                }}
                className="w-full py-2.5 rounded-xl border border-black/10 text-xs font-semibold text-[#444] hover:bg-[#FAF7F9] transition"
              >
                Back to Student Sign In
              </button>
            </form>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-[#181818]">Student Sign In</h1>
            <p className="text-sm text-[#666] mt-1">
              Sign in directly inside the app with your email &amp; password — no external browser
              required.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {needsEnable && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                  <p className="font-bold">One-Time Firebase Admin Setup Needed</p>
                  <p>
                    Open Firebase Console → Authentication → Sign-in method → enable{' '}
                    <span className="font-semibold">Email/Password</span> → Save.
                  </p>
                  <a
                    href={FIREBASE_AUTH_PROVIDERS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#A50050] font-semibold underline"
                  >
                    Open Firebase Sign-in Providers
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#181818] mb-1.5">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#A50050] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    required
                    autoComplete="email"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050] focus:ring-2 focus:ring-[#A50050]/15"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181818] mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#A50050] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    required
                    minLength={6}
                    autoComplete="current-password"
                    className="w-full pl-10 pr-11 py-3 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050] focus:ring-2 focus:ring-[#A50050]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#666] p-1"
                    aria-label="Toggle password visibility"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setResetEmail(email.trim());
                    setError('');
                    setResetSentTo('');
                    setForgotMode(true);
                  }}
                  className="text-xs font-semibold text-[#A50050] hover:underline"
                >
                  Forgot Password?
                </button>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3.5 rounded-xl bg-[#A50050] hover:bg-[#840040] disabled:opacity-60 text-white text-sm font-semibold shadow-md shadow-[#A50050]/20 flex items-center justify-center gap-2 active:scale-[0.98] transition"
              >
                <span>{busy ? 'Signing in...' : 'Sign In to Student App'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 text-center text-sm text-[#555]">
              New to IFDA?{' '}
              <button
                type="button"
                onClick={() => navigate('register')}
                className="font-semibold text-[#A50050] hover:underline"
              >
                Create Student Account
              </button>
            </div>

            <div className="mt-6 pt-5 border-t border-black/[0.06] text-center">
              <PWAInstallButton variant="drawer" />
            </div>
          </>
        )}
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 3: IN-APP STUDENT REGISTER SCREEN
============================================================ */
export const RegisterPage: React.FC = () => {
  const { registerWithEmail, adminRole, navigate } = useApp();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [needsEnable, setNeedsEnable] = useState(false);
  const tapTimesRef = useRef<number[]>([]);

  const handleBrandTap = () => {
    const now = Date.now();
    const recent = [...tapTimesRef.current.filter((t) => now - t < 4000), now];
    tapTimesRef.current = recent;
    if (recent.length >= 5) {
      tapTimesRef.current = [];
      navigate(adminRole !== 'none' ? 'admin-dashboard' : 'admin-gate');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNeedsEnable(false);
    if (!fullName.trim() || !phone.trim() || !email.trim()) {
      setError('Please fill in your full name, mobile number, and email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    const res = await registerWithEmail(fullName, phone, email, password);
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Registration failed.');
      if (res.needsProviderEnable) setNeedsEnable(true);
    }
  };

  return (
    <div className="min-h-[82vh] bg-white px-5 py-6 max-w-md mx-auto w-full">
      <div className="mb-5">
        <button
          type="button"
          onClick={handleBrandTap}
          className="text-left focus:outline-none select-none touch-manipulation"
        >
          <IfdaLogoMark />
        </button>
      </div>

      <h1 className="text-2xl font-bold text-[#181818]">Create Student Account</h1>
      <p className="text-sm text-[#666] mt-1">
        Register inside the app to enroll in courses, attend live classes, and receive certificates.
      </p>

      <form onSubmit={handleRegister} className="mt-5 space-y-3.5">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {needsEnable && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
            <p className="font-bold">Enable Email/Password in Firebase Console</p>
            <p>
              Go to Authentication → Sign-in method → Email/Password → Enable → Save.
            </p>
            <a
              href={FIREBASE_AUTH_PROVIDERS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[#A50050] font-semibold underline"
            >
              Open Firebase Sign-in Providers
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#181818] mb-1">Full Name *</label>
          <div className="relative">
            <User className="w-4 h-4 text-[#A50050] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter your full name"
              required
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#181818] mb-1">Mobile Number *</label>
          <div className="relative">
            <Phone className="w-4 h-4 text-[#A50050] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98XXX XXXXX"
              required
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#181818] mb-1">Email Address *</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#A50050] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="yourname@email.com"
              required
              autoComplete="email"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#181818] mb-1">Password *</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 6 chars"
              required
              minLength={6}
              autoComplete="new-password"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#181818] mb-1">
              Confirm Password *
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter"
              required
              minLength={6}
              autoComplete="new-password"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full mt-2 py-3.5 rounded-xl bg-[#A50050] hover:bg-[#840040] disabled:opacity-60 text-white text-sm font-semibold shadow-md shadow-[#A50050]/20 active:scale-[0.98] transition"
        >
          {busy ? 'Creating Account...' : 'Create Account & Enter App'}
        </button>
      </form>

      <div className="mt-5 text-center text-sm text-[#555]">
        Already have an account?{' '}
        <button
          type="button"
          onClick={() => navigate('login')}
          className="font-semibold text-[#A50050] hover:underline"
        >
          Sign In
        </button>
      </div>
    </div>
  );
};
