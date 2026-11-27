import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, Mail, Phone, Sparkles, User } from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { ASSETS } from '../data/mockData';
import { IfdaLogoMark, SafeImage } from '../components/AppChrome';

/* ============================================================
   SCREEN 1: SPLASH SCREEN
============================================================ */
export const SplashScreen: React.FC = () => {
  const { navigate } = useApp();

  useEffect(() => {
    const t = window.setTimeout(() => {
      navigate('home');
    }, 2600);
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
            transition={{ duration: 2.4, ease: 'easeInOut' }}
            className="h-full w-full bg-gradient-to-r from-[#D4A017] via-[#F8DDEB] to-white rounded-full"
          />
        </div>
        <p className="text-[11px] text-white/75 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#D4A017]" />
          Preparing your Student Atelier...
        </p>
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 2: LOGIN SCREEN
============================================================ */
export const LoginPage: React.FC = () => {
  const { loginDemo, signInWithGoogle, adminRole, navigate, showToast } = useApp();
  const [mobile, setMobile] = useState('9811452790');
  const [password, setPassword] = useState('ifda@2026');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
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

  const handleGoogleLogin = async () => {
    setGoogleBusy(true);
    const user = await signInWithGoogle();
    setGoogleBusy(false);
    if (user) {
      navigate('home');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mobile.trim().length < 6 || password.trim().length < 4) {
      setError('Please enter a valid mobile number and password (min 4 characters).');
      return;
    }
    setError('');
    loginDemo(mobile);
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
        <h1 className="text-2xl font-bold text-[#181818]">Welcome Back</h1>
        <p className="text-sm text-[#666] mt-1">
          Sign in with Google to sync your courses, WebRTC live classes, and certificates in real time.
        </p>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={googleBusy}
          className="mt-5 w-full py-3.5 px-4 rounded-xl bg-[#181818] hover:bg-black text-white text-sm font-semibold shadow-md flex items-center justify-center gap-2.5 active:scale-[0.98] transition disabled:opacity-60"
        >
          <span className="w-5 h-5 rounded-full bg-white text-[#181818] font-extrabold text-xs flex items-center justify-center">
            G
          </span>
          <span>{googleBusy ? 'Connecting Google Account...' : 'Continue with Google (Firebase)'}</span>
        </button>

        <div className="my-5 flex items-center gap-3 text-[11px] font-medium text-[#888]">
          <div className="flex-1 h-[1px] bg-black/10" />
          <span>OR CONTINUE WITH STUDENT ID</span>
          <div className="flex-1 h-[1px] bg-black/10" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#181818] mb-1.5">
              Mobile Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-[#A50050] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="Enter registered mobile number"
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
              onClick={() => setForgotOpen(true)}
              className="text-xs font-semibold text-[#A50050] hover:underline"
            >
              Forgot Password?
            </button>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-sm font-semibold shadow-md shadow-[#A50050]/20 flex items-center justify-center gap-2 active:scale-[0.98] transition"
          >
            <span>Login to Student App</span>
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
            Create Account
          </button>
        </div>

        {forgotOpen && (
          <div className="mt-5 p-4 rounded-2xl bg-[#F9E4EF] border border-[#A50050]/20">
            <p className="text-xs font-semibold text-[#181818]">Reset Password via OTP</p>
            <p className="text-xs text-[#555] mt-1">
              A 6-digit verification code can be sent to your registered IFDA mobile number.
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setForgotOpen(false);
                  showToast('Demo OTP sent to your registered mobile number.');
                }}
                className="px-3 py-1.5 rounded-lg bg-[#A50050] text-white text-xs font-semibold"
              >
                Send OTP
              </button>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="px-3 py-1.5 rounded-lg bg-white text-[#444] text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 3: REGISTER SCREEN
============================================================ */
export const RegisterPage: React.FC = () => {
  const { registerDemo, signInWithGoogle, navigate } = useApp();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);

  const handleGoogleSignup = async () => {
    setGoogleBusy(true);
    const user = await signInWithGoogle();
    setGoogleBusy(false);
    if (user) navigate('home');
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !email.trim()) {
      setError('Please fill in your full name, mobile number, and email.');
      return;
    }
    if (password.length < 4 || password !== confirmPassword) {
      setError('Passwords must match and be at least 4 characters long.');
      return;
    }
    setError('');
    registerDemo(fullName, phone, email);
  };

  return (
    <div className="min-h-[82vh] bg-white px-5 py-6 max-w-md mx-auto w-full">
      <div className="mb-5">
        <IfdaLogoMark />
      </div>

      <h1 className="text-2xl font-bold text-[#181818]">Create Student Account</h1>
      <p className="text-sm text-[#666] mt-1">
        Join IFDA to explore courses, apply online, and attend live design sessions.
      </p>

      <button
        type="button"
        onClick={handleGoogleSignup}
        disabled={googleBusy}
        className="mt-4 w-full py-3 px-4 rounded-xl bg-[#181818] hover:bg-black text-white text-sm font-semibold shadow-sm flex items-center justify-center gap-2.5 disabled:opacity-60"
      >
        <span className="w-5 h-5 rounded-full bg-white text-[#181818] font-extrabold text-xs flex items-center justify-center">
          G
        </span>
        <span>{googleBusy ? 'Connecting...' : 'Sign up instantly with Google'}</span>
      </button>

      <form onSubmit={handleRegister} className="mt-4 space-y-3.5">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#181818] mb-1">Full Name</label>
          <div className="relative">
            <User className="w-4 h-4 text-[#A50050] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Riya Malhotra"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#181818] mb-1">Mobile Number</label>
          <div className="relative">
            <Phone className="w-4 h-4 text-[#A50050] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98XXX XXXXX"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#181818] mb-1">Email Address</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#A50050] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@email.com"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#181818] mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#181818] mb-1">
              Confirm Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full mt-2 py-3.5 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-sm font-semibold shadow-md shadow-[#A50050]/20 active:scale-[0.98] transition"
        >
          Register &amp; Enter Student App
        </button>
      </form>

      <div className="mt-5 text-center text-sm text-[#555]">
        Already enrolled?{' '}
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
