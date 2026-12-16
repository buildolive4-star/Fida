import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { OfferRegistrationRecord, PromoOfferConfig } from '../types/app';
import { SafeImage } from './AppChrome';

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Other',
];

function computeCountdown(isoString: string): CountdownParts {
  const target = isoString ? new Date(isoString).getTime() : NaN;
  if (!Number.isFinite(target)) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: false };
  }
  const diff = Math.max(0, target - Date.now());
  if (diff === 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, expired: false };
}

export const HomeOfferPopup: React.FC<{
  offer: PromoOfferConfig;
  open: boolean;
  onClose: () => void;
}> = ({ offer, open, onClose }) => {
  const { profile, instituteConfig, submitOfferRegistration, myOfferRegistrations } = useApp();
  const [step, setStep] = useState<'overview' | 'form' | 'success'>('overview');
  const [rulesOpen, setRulesOpen] = useState(false);
  const [countdown, setCountdown] = useState<CountdownParts>(() =>
    computeCountdown(offer.registrationCloseIso)
  );

  // Registration form fields
  const [fullName, setFullName] = useState(profile.name !== 'Guest Student' ? profile.name : '');
  const [mobile, setMobile] = useState(profile.phone || '');
  const [stateVal, setStateVal] = useState(profile.state || 'Uttar Pradesh');
  const [email, setEmail] = useState(profile.email || '');
  const [note, setNote] = useState('');
  const [utrNumber, setUtrNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRec, setSubmittedRec] = useState<OfferRegistrationRecord | null>(null);
  const [formError, setFormError] = useState('');

  const alreadyRegistered = useMemo(
    () =>
      myOfferRegistrations.find(
        (r) => r.offerTitle.toLowerCase() === (offer.title || '').toLowerCase()
      ),
    [myOfferRegistrations, offer.title]
  );

  useEffect(() => {
    if (!open) return;
    setCountdown(computeCountdown(offer.registrationCloseIso));
    const id = window.setInterval(() => {
      setCountdown(computeCountdown(offer.registrationCloseIso));
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, offer.registrationCloseIso]);

  useEffect(() => {
    if (profile.name && profile.name !== 'Guest Student' && !fullName) {
      setFullName(profile.name);
    }
    if (profile.phone && !mobile) setMobile(profile.phone);
    if (profile.email && !email) setEmail(profile.email);
    if (profile.state) setStateVal(profile.state);
  }, [profile.name, profile.phone, profile.email, profile.state]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!fullName.trim() || fullName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    const cleanDigits = mobile.replace(/\D/g, '');
    if (cleanDigits.length < 10) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!stateVal.trim()) {
      setFormError('Please select your state.');
      return;
    }

    setSubmitting(true);
    const rec = await submitOfferRegistration({
      offerTitle: offer.title,
      offerType: offer.offerType,
      fullName: fullName.trim(),
      mobile: mobile.trim(),
      state: stateVal.trim(),
      email: email.trim(),
      note: note.trim(),
      feeAmount: Math.max(0, Number(offer.feeAmount) || 0),
      utrNumber: utrNumber.trim(),
    });
    setSubmitting(false);

    if (rec) {
      setSubmittedRec(rec);
      setStep('success');
    }
  };

  const hasTimerTarget = Boolean(
    offer.registrationCloseIso && Number.isFinite(new Date(offer.registrationCloseIso).getTime())
  );

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={offer.title}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-[3px]"
          />

          {/* Modal Sheet */}
          <motion.div
            initial={{ opacity: 0, y: 36, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-lg max-h-[92dvh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col border border-[#D4A017]/30"
          >
            {/* Top Poster Hero */}
            <div className="relative h-44 sm:h-48 shrink-0 bg-[#140B10]">
              <SafeImage
                src={offer.bannerImage}
                alt={offer.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#120A0E] via-[#120A0E]/55 to-black/25" />

              {/* Close Button */}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close offer popup"
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 text-white flex items-center justify-center backdrop-blur-xs transition"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Top Tag */}
              <div className="absolute top-3 left-3.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#D4A017] text-[#140E05] text-[10px] font-extrabold uppercase tracking-wider shadow-sm">
                  <Sparkles className="w-3 h-3" />
                  {offer.badge || offer.offerType}
                </span>
              </div>

              {/* Bottom Hero Headline */}
              <div className="absolute bottom-3 left-4 right-4 text-white">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#F5D372]">
                  IFDA {offer.offerType}
                </p>
                <h2 className="font-serif text-lg sm:text-xl font-bold leading-snug text-white mt-0.5 line-clamp-2">
                  {offer.title}
                </h2>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
              {step === 'overview' && (
                <>
                  {offer.subtitle && (
                    <p className="text-xs sm:text-sm text-[#444] leading-relaxed">
                      {offer.subtitle}
                    </p>
                  )}

                  {/* Live Tabular Countdown Timer */}
                  {hasTimerTarget && (
                    <div className="rounded-2xl bg-[#181216] text-white p-3.5 border border-[#D4A017]/30">
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#F5D372] flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          {countdown.expired ? 'Registration Closed' : 'Registrations Close In'}
                        </span>
                        {offer.registrationCloseLabel && (
                          <span className="text-[11px] font-medium text-white/80 flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-[#D4A017]" />
                            {offer.registrationCloseLabel}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
                        {[
                          { label: 'Days', val: countdown.days },
                          { label: 'Hours', val: countdown.hours },
                          { label: 'Mins', val: countdown.minutes },
                          { label: 'Secs', val: countdown.seconds },
                        ].map((unit) => (
                          <div
                            key={unit.label}
                            className="rounded-xl bg-white/[0.08] py-2 border border-white/10"
                          >
                            <p className="text-lg sm:text-xl font-extrabold text-white leading-none">
                              {String(unit.val).padStart(2, '0')}
                            </p>
                            <p className="text-[9.5px] uppercase tracking-wider text-white/65 mt-1">
                              {unit.label}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Prizes & Scholarship Highlight */}
                  {(offer.prizesHeadline || offer.prizesSummary) && (
                    <div className="rounded-2xl bg-gradient-to-br from-[#FFF6FA] via-white to-[#FDF6E3] border border-[#D4A017]/35 p-3.5 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-[#A50050] text-white flex items-center justify-center shrink-0">
                          <Trophy className="w-4 h-4" />
                        </div>
                        <p className="text-xs sm:text-sm font-bold text-[#181818]">
                          {offer.prizesHeadline || 'Exciting Prizes & Scholarships'}
                        </p>
                      </div>
                      {offer.prizesSummary && (
                        <p className="text-xs text-[#4A4A4A] leading-relaxed">
                          {offer.prizesSummary}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Competition / Entrance Test Timeline */}
                  {Array.isArray(offer.timeline) && offer.timeline.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#A50050]">
                        {offer.offerType} Schedule
                      </p>
                      <div className="space-y-2">
                        {offer.timeline.map((item, idx) => (
                          <div
                            key={`${item.label}-${idx}`}
                            className="flex items-start gap-3 p-2.5 rounded-xl bg-[#FAF7F9] border border-black/[0.05]"
                          >
                            <span className="w-6 h-6 rounded-full bg-[#A50050] text-white text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2">
                                <p className="text-xs font-bold text-[#181818]">{item.label}</p>
                                {item.date && (
                                  <span className="text-[11px] font-semibold text-[#A50050]">
                                    · {item.date}
                                  </span>
                                )}
                              </div>
                              {item.detail && (
                                <p className="text-[11px] text-[#555] mt-0.5 leading-snug">
                                  {item.detail}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* About & Rules Expandable Accordion */}
                  {(offer.aboutText || offer.rulesText) && (
                    <div className="rounded-xl border border-black/[0.08] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setRulesOpen((v) => !v)}
                        className="w-full px-3.5 py-2.5 bg-[#FAF7F9] flex items-center justify-between text-xs font-bold text-[#181818]"
                      >
                        <span>About &amp; Rules / Eligibility</span>
                        {rulesOpen ? (
                          <ChevronUp className="w-4 h-4 text-[#A50050]" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[#666]" />
                        )}
                      </button>
                      {rulesOpen && (
                        <div className="p-3.5 space-y-2 text-xs text-[#444] bg-white leading-relaxed">
                          {offer.aboutText && <p>{offer.aboutText}</p>}
                          {offer.rulesText && (
                            <p className="pt-2 border-t border-black/[0.06] text-[#555]">
                              <strong className="text-[#181818]">Rules:</strong> {offer.rulesText}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {alreadyRegistered && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-800">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        You have already registered (ID:{' '}
                        <strong className="font-mono">{alreadyRegistered.id}</strong>).
                      </span>
                    </div>
                  )}
                </>
              )}

              {step === 'form' && (
                <form id="ifda-offer-reg-form" onSubmit={handleSubmit} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-[#181818]">
                      Quick Registration Form
                    </p>
                    <button
                      type="button"
                      onClick={() => setStep('overview')}
                      className="text-xs font-semibold text-[#A50050] hover:underline"
                    >
                      Back to Details
                    </button>
                  </div>

                  {formError && (
                    <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                      {formError}
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-semibold text-[#555] mb-1">
                      Full Name *
                    </label>
                    <input
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#A50050]/30"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#555] mb-1">
                        Mobile / WhatsApp Number *
                      </label>
                      <input
                        type="tel"
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        placeholder="10-digit mobile number"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#A50050]/30"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#555] mb-1">
                        State *
                      </label>
                      <select
                        value={stateVal}
                        onChange={(e) => setStateVal(e.target.value)}
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#A50050]/30"
                      >
                        {INDIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#555] mb-1">
                      Email Address (Optional)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#555] mb-1">
                      Category / Experience Note (Optional)
                    </label>
                    <input
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g. Beginner / Boutique Owner / Student"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm"
                    />
                  </div>

                  {offer.feeAmount > 0 && (
                    <div className="p-3.5 rounded-xl bg-[#FFF6FA] border border-[#A50050]/20 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#A50050]">Registration Fee</span>
                        <span className="font-extrabold text-[#181818] tabular-nums">
                          ₹{offer.feeAmount}/-
                        </span>
                      </div>
                      {instituteConfig.upiId && (
                        <p className="text-[11px] text-[#555]">
                          Pay via UPI ID:{' '}
                          <strong className="font-mono text-[#181818]">
                            {instituteConfig.upiId}
                          </strong>
                        </p>
                      )}
                      <input
                        value={utrNumber}
                        onChange={(e) => setUtrNumber(e.target.value)}
                        placeholder="UPI Transaction / UTR Number (Optional if paying later)"
                        className="w-full px-3 py-2 rounded-lg bg-white border border-black/15 text-xs"
                      />
                    </div>
                  )}
                </form>
              )}

              {step === 'success' && submittedRec && (
                <div className="py-4 text-center space-y-3">
                  <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                    <Award className="w-7 h-7" />
                  </div>
                  <h3 className="font-serif text-xl font-bold text-[#181818]">
                    Registration Confirmed!
                  </h3>
                  <p className="text-xs sm:text-sm text-[#555] max-w-sm mx-auto">
                    Thank you, <strong>{submittedRec.fullName}</strong>! Your entry for{' '}
                    <strong>{submittedRec.offerTitle}</strong> has been received by IFDA.
                  </p>
                  <div className="inline-block px-4 py-2 rounded-xl bg-[#FAF7F9] border border-black/10 text-xs font-mono text-[#A50050] font-bold">
                    Entry ID: {submittedRec.id}
                  </div>
                  <p className="text-[11px] text-[#666]">
                    Our team will share further test/competition instructions on WhatsApp ({submittedRec.mobile}).
                  </p>
                </div>
              )}
            </div>

            {/* Sticky Bottom CTA */}
            <div className="p-3.5 sm:p-4 bg-white border-t border-black/[0.08] shrink-0">
              {step === 'overview' && (
                <div className="flex items-center gap-2.5">
                  <div className="shrink-0">
                    <p className="text-[10px] font-semibold text-[#666] uppercase">Entry Fee</p>
                    <p className="text-base font-extrabold text-[#A50050] tabular-nums leading-tight">
                      {offer.feeAmount > 0 ? `₹${offer.feeAmount}/-` : 'FREE'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep('form')}
                    className="flex-1 h-11 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-sm font-bold flex items-center justify-center gap-1.5 shadow-md shadow-[#A50050]/25 active:scale-[0.98] transition"
                  >
                    <span>{offer.ctaLabel || 'Register Now'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {step === 'form' && (
                <button
                  type="submit"
                  form="ifda-offer-reg-form"
                  disabled={submitting}
                  className="w-full h-11 rounded-xl bg-[#A50050] hover:bg-[#840040] disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-1.5 shadow-md active:scale-[0.98] transition"
                >
                  <span>
                    {submitting
                      ? 'Submitting Registration...'
                      : offer.feeAmount > 0
                        ? `Confirm Registration (₹${offer.feeAmount})`
                        : 'Submit Free Registration'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              {step === 'success' && (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full h-11 rounded-xl bg-[#181818] hover:bg-black text-white text-sm font-bold"
                >
                  Back to IFDA Home
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
