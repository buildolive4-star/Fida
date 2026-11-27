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
  Sparkles,
  User,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { ASSETS } from '../data/mockData';
import { FIREBASE_AUTH_PROVIDERS_URL } from '../firebase';
import { IfdaLogoMark, SafeImage } from '../components/AppChrome';

/* ============================================================
   SCREEN 1: SPLASH SCREEN
============================================================ */
export const SplashScreen: React.FC = () => {
  const { navigate } = useApp();

  useEffect(() => {
    const t = window.setTimeout(() => {
      navigate('home');
    }, 2200);
    return () => window.clearTimeout(t);
  }, [navigate]);

  return (
    <div className="relative min-h-[82vh] flex flex-col items-center justify-between overflow-hidden bg-[#181818] text-white p-6">
      <SafeImage
        src={ASSETS.HERO_3}
        alt="IFDA Fashion Studio"
        className="absolute inset-0 w-full h-full object-cover opacity-35"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#A50050]/85 via-[#4A0024]/85 to-[#12040B]/95" />

      <div className="relative z-10 w-full flex justify-end">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="text-xs font-medium text-white/80 hover:text-white px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-sm"
        >
          Skip →
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.55 }}
        className="relative z-10 flex flex-col items-center text-center"
      >
        <div className="w-20 h-20 rounded-2xl bg-white shadow-2xl flex items-center justify-center mb-5 border-2 border-[#D4A017]/50">
          <svg viewBox="0 0 36 36" className="w-12 h-12" fill="none">
            <path
              d="M18 5C14.5 5 12 7.5 12 10.5C12 13 14 14.5 16 15.8L11 29H25L20 15.8C22 14.5 24 13 24 10.5C24 7.5 21.5 5 18 5Z"
              stroke="#A50050"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path d="M13.5 19.5H22.5" stroke="#D4A017" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="18" cy="10" r="2" fill="#D4A017" />
          </svg>
        </div>

        <h1 className="text-4xl font-extrabold tracking-tight text-white">IFDA</h1>
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#F8DDEB] uppercase mt-1.5">
          INSTITUTE OF FASHION DESIGN &amp; ART
        </p>
        <div className="h-[1px] w-16 bg-[#D4A017] my-4" />
        <p className="text-sm font-medium text-white/90 tracking-wide">
          Learn • Create • Design • Inspire
        </p>
      </motion.div>

      <div className="relative z-10 w-full max-w-xs flex flex-col items-center gap-3 pb-4">
        <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '0%' }}
            transition={{ duration: 2.0, ease: 'easeInOut' }}
            className="h-full w-full bg-gradient-to-r from-[#D4A017] via-[#F8DDEB] to-white rounded-full"
          />
        </div>
        <p className="text-[11px] text-white/75 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#D4A017]" />
          Loading IFDA Student Portal...
        </p>
      </div>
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
  const [resetSent, setResetSent] = useState(false);
  const tapTimesRef = useRef<number[]>([]);

  const handleBrandTap = () => {
    const now = Date.now();
    const recent = [...tapTimesRef.current.filter((t) => now - t < 3000), now];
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
    setResetSent(false);
    setBusy(true);
    const res = await loginWithEmail(email, password);
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Invalid email or password.');
      if (res.needsProviderEnable) setNeedsEnable(true);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setResetSent(false);
    if (!email.trim() || !email.includes('@')) {
      setError('Enter your registered email address above, then tap Forgot Password.');
      return;
    }
    setBusy(true);
    const res = await resetPasswordByEmail(email);
    setBusy(false);
    if (res.ok) {
      setResetSent(true);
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
            className="text-left focus:outline-none select-none"
          >
            <IfdaLogoMark />
            <p className="text-xs text-[#555] mt-2 font-medium">Student Learning Portal</p>
          </button>
        </div>
      </div>

      <div className="flex-1 px-5 py-6 max-w-md mx-auto w-full">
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

          {resetSent && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
              Password reset link sent to {email}. Check your inbox.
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
              onClick={() => void handleForgotPassword()}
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

        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="text-xs font-medium text-[#666] hover:text-[#181818]"
          >
            Browse Courses without Signing In →
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 3: IN-APP STUDENT REGISTER SCREEN
============================================================ */
export const RegisterPage: React.FC = () => {
  const { registerWithEmail, navigate } = useApp();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [needsEnable, setNeedsEnable] = useState(false);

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
        <IfdaLogoMark />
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
