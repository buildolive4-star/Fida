import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  HelpCircle,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Printer,
  QrCode,
  Share2,
  ShieldCheck,
  Ticket,
  Upload,
} from 'lucide-react';
import { SUPPORT_FAQS } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { SafeImage, SubPageHeader } from '../components/AppChrome';
import { SupportTicket } from '../types/app';
import { uploadToCloudinary } from '../utils/cloudinary';

/* ============================================================
   SCREEN 17: EVENTS & WORKSHOPS PAGE
============================================================ */
export const EventsPage: React.FC = () => {
  const { events, navigate, registeredEvents } = useApp();
  const [tab, setTab] = useState<'upcoming' | 'registered' | 'past'>('upcoming');

  const registeredIds = registeredEvents.map((r) => r.eventId);
  const filtered = events.filter((ev) => {
    if (tab === 'registered') return registeredIds.includes(ev.id);
    if (tab === 'past') return ev.status === 'past';
    return ev.status === 'upcoming';
  });

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-8">
      <div className="bg-white border-b border-black/[0.06] px-4 pt-4 pb-3 sticky top-0 z-20">
        <h1 className="text-lg font-bold text-[#181818]">Events &amp; Workshops</h1>
        <div className="mt-3 grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F4EEF1]">
          {[
            { id: 'upcoming' as const, label: 'Upcoming' },
            { id: 'registered' as const, label: `Registered (${registeredIds.length})` },
            { id: 'past' as const, label: 'Past Events' },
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
            <Calendar className="w-10 h-10 text-[#A50050]/40 mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#181818]">No events in this section</p>
            <p className="text-xs text-[#666] mt-1">
              Explore Upcoming runway shows and workshops to register.
            </p>
          </div>
        ) : (
          filtered.map((ev) => {
            const reg = registeredEvents.find((r) => r.eventId === ev.id);
            return (
              <article
                key={ev.id}
                onClick={() => navigate('event-details', { eventId: ev.id })}
                className="cursor-pointer bg-white rounded-2xl overflow-hidden border border-black/[0.06] shadow-xs hover:shadow-md transition"
              >
                <div className="relative h-44 bg-[#0A0809]">
                  <SafeImage
                    src={ev.banner}
                    alt={ev.name}
                    className="w-full h-full object-cover object-right"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#0A0809] via-[#0A0809]/85 via-[48%] to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
                      {ev.status === 'upcoming' ? 'Featured Event' : 'Archive'}
                    </p>
                    <h2 className="font-serif text-xl font-bold leading-tight mt-0.5">{ev.name}</h2>
                    <p className="text-xs text-white/85 mt-1 flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#D4A017]" /> {ev.date}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#D4A017]" /> {ev.location}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#181818] truncate">{ev.venue}</p>
                    <p className="text-[11px] text-[#666] mt-0.5">{ev.feeLabel}</p>
                  </div>
                  {reg ? (
                    <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold shrink-0">
                      Registered · {reg.passId}
                    </span>
                  ) : ev.status === 'upcoming' ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate('event-registration', { eventId: ev.id });
                      }}
                      className="px-4 py-2 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold shrink-0"
                    >
                      Register Now
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-[#666] shrink-0">View Gallery →</span>
                  )}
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
   SCREEN 18: EVENT DETAILS PAGE
============================================================ */
export const EventDetailsPage: React.FC = () => {
  const { route, events, navigate, registeredEvents, showToast } = useApp();
  const event = events.find((e) => e.id === route.params?.eventId) || events[0];

  if (!event) {
    return (
      <div className="min-h-full bg-[#FAF7F9]">
        <SubPageHeader title="Event Details" />
        <div className="p-8 text-center text-sm text-[#666]">No event details found.</div>
      </div>
    );
  }

  const reg = registeredEvents.find((r) => r.eventId === event.id);
  const galleryPhotos = (event.gallery || []).filter((g) => Boolean(g && g.trim()));

  return (
    <div className="flex-1 flex flex-col bg-[#FAF7F9]">
      <SubPageHeader
        title="Event Details"
        rightAction={
          <button
            type="button"
            onClick={() => showToast(`Event invite for "${event.name}" copied!`)}
            aria-label="Share event"
            className="w-10 h-10 flex items-center justify-center rounded-xl text-[#181818] hover:bg-[#F9E4EF]"
          >
            <Share2 className="w-5 h-5" />
          </button>
        }
      />

      {/* Event Banner */}
      <div className="relative h-56 sm:h-64 bg-[#0A0809] overflow-hidden">
        <SafeImage
          src={event.banner}
          alt={event.name}
          className="w-full h-full object-cover object-right"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A0809] via-[#0A0809]/90 via-[48%] to-black/20" />
        <div className="absolute bottom-5 left-5 right-5 text-white max-w-lg">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D4A017]">
            {event.organizer}
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold mt-1">{event.name}</h1>
          <p className="text-xs sm:text-sm text-white/85 mt-1">{event.subtitle}</p>
        </div>
      </div>

      <div className="flex-1 px-4 py-5 space-y-5">
        {/* Details Grid */}
        <div className="bg-white rounded-2xl p-4 border border-black/[0.06] space-y-3 text-sm">
          <div className="flex items-start gap-3">
            <Calendar className="w-4 h-4 text-[#A50050] mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-[#666]">Date &amp; Time</p>
              <p className="font-semibold text-[#181818]">
                {event.date} · {event.time}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="w-4 h-4 text-[#A50050] mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-[#666]">Venue</p>
              <p className="font-semibold text-[#181818]">{event.venue}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Ticket className="w-4 h-4 text-[#A50050] mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-[#666]">Registration Fee</p>
              <p className="font-bold text-[#A50050]">{event.feeLabel}</p>
            </div>
          </div>
        </div>

        {/* Description & Highlights */}
        <div className="bg-white rounded-2xl p-4 border border-black/[0.06] space-y-3">
          <h2 className="text-base font-bold text-[#181818]">About the Event</h2>
          <p className="text-sm text-[#444] leading-relaxed">{event.description}</p>
          <ul className="space-y-2 pt-1">
            {event.highlights.map((h) => (
              <li key={h} className="flex items-start gap-2 text-xs sm:text-sm text-[#222]">
                <CheckCircle2 className="w-4 h-4 text-[#D4A017] shrink-0 mt-0.5" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Event Gallery (only displays photos actually uploaded for this event) */}
        {galleryPhotos.length > 0 && (
          <div className="bg-white rounded-2xl p-4 border border-black/[0.06]">
            <h2 className="text-base font-bold text-[#181818] mb-3">
              Event Gallery ({galleryPhotos.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {galleryPhotos.map((img, i) => (
                <a
                  key={`${img}-${i}`}
                  href={img}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block h-28 rounded-xl overflow-hidden bg-[#181818]"
                >
                  <SafeImage
                    src={img}
                    alt={`${event.name} gallery ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Sticky Register CTA - sits flush above BottomNavBar */}
      {event.status === 'upcoming' && (
        <div className="sticky bottom-[62px] mt-auto z-20 bg-white/95 backdrop-blur-md border-t border-black/[0.08] shadow-[0_-4px_14px_rgba(0,0,0,0.05)] px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-[#666] leading-tight">Student Entry</p>
            <p className="text-sm font-bold text-[#A50050] truncate mt-0.5">
              {event.fee > 0 ? `₹${event.fee} (Waived for IFDA)` : 'Complimentary'}
            </p>
          </div>
          {reg ? (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold whitespace-nowrap shrink-0">
              Confirmed: {reg.passId}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigate('event-registration', { eventId: event.id })}
              className="px-5 py-3 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs sm:text-sm font-semibold shadow-md flex items-center gap-1.5 whitespace-nowrap shrink-0 active:scale-[0.98] transition"
            >
              <span>Register Now</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};

/* ============================================================
   SCREEN 19: EVENT REGISTRATION PAGE
============================================================ */
export const EventRegistrationPage: React.FC = () => {
  const { route, events, profile, firebaseUser, registerForEvent, navigate, showToast } = useApp();
  const event = events.find((e) => e.id === route.params?.eventId) || events[0];

  const [participantName, setParticipantName] = useState(firebaseUser ? profile.name : '');
  const [phone, setPhone] = useState(firebaseUser ? profile.phone : '');
  const [category, setCategory] = useState('Couture Runway Designer');
  const [passId, setPassId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!event) {
    return (
      <div className="min-h-full bg-[#FAF7F9]">
        <SubPageHeader title="Event Registration" />
        <div className="p-8 text-center text-sm text-[#666]">Event not found.</div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!participantName.trim() || !phone.trim()) return;
    setSubmitting(true);
    try {
      const rec = await registerForEvent(event.id, participantName, category, phone);
      if (rec) {
        setPassId(rec.passId);
        showToast('Registration Successful! Digital pass generated.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (passId) {
    return (
      <div className="min-h-full bg-white pb-10">
        <SubPageHeader title="Registration Successful" onBack={() => navigate('events')} />
        <div className="px-5 py-8 max-w-md mx-auto text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-bold text-[#181818]">Registration Successful!</h1>
          <p className="text-sm text-[#555] mt-1.5">
            You are officially registered for <span className="font-semibold">{event.name}</span>.
          </p>

          <div className="mt-6 rounded-2xl bg-[#120D10] text-white p-5 text-left border border-[#D4A017]/50 space-y-3">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#D4A017] font-bold">
                  IFDA Official Entry Pass
                </p>
                <p className="font-serif text-lg font-bold mt-0.5">{event.name}</p>
              </div>
              <QrCode className="w-10 h-10 text-[#D4A017]" />
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <p className="text-white/60">Participant</p>
                <p className="font-semibold">{participantName}</p>
              </div>
              <div>
                <p className="text-white/60">Pass ID</p>
                <p className="font-mono font-bold text-[#D4A017]">{passId}</p>
              </div>
              <div>
                <p className="text-white/60">Date</p>
                <p className="font-semibold">{event.date}</p>
              </div>
              <div>
                <p className="text-white/60">Category</p>
                <p className="font-semibold">{category}</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('events')}
            className="mt-6 w-full py-3.5 rounded-xl bg-[#A50050] text-white text-sm font-semibold"
          >
            View My Registered Events
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-10">
      <SubPageHeader title="Event Registration" />
      <div className="px-4 py-5 max-w-lg mx-auto">
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl p-5 border border-black/[0.06] space-y-4"
        >
          <div className="pb-3 border-b border-black/[0.06]">
            <p className="text-xs font-semibold text-[#A50050]">{event.date} · {event.location}</p>
            <h1 className="text-lg font-bold text-[#181818] mt-0.5">{event.name}</h1>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Participant Full Name</label>
            <input
              value={participantName}
              onChange={(e) => setParticipantName(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Student ID</label>
            <input
              value={profile.studentId}
              readOnly
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F9] border border-black/10 text-sm font-mono text-[#555]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Contact Mobile</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Participation Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm bg-white focus:outline-none focus:border-[#A50050]"
            >
              <option>Couture Runway Designer</option>
              <option>Bridal Ensemble Showcase</option>
              <option>Fashion Styling &amp; Draping</option>
              <option>Front-Row Student Guest</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-sm font-semibold shadow-md disabled:opacity-60"
          >
            {submitting ? 'Confirming...' : 'Confirm Registration'}
          </button>
        </form>
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 20: CERTIFICATES PAGE
============================================================ */
export const CertificatesPage: React.FC = () => {
  const { certificates, navigate, showToast } = useApp();

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-8">
      <div className="bg-white border-b border-black/[0.06] px-4 py-4 sticky top-0 z-20">
        <h1 className="text-lg font-bold text-[#181818]">My Certificates</h1>
        <p className="text-xs text-[#666] mt-0.5">
          QR-verified digital credentials issued by IFDA – Institute of Fashion Design &amp; Art
        </p>
      </div>

      <div className="px-4 py-4 space-y-4">
        {certificates.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-black/5">
            <Award className="w-10 h-10 text-[#A50050]/40 mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#181818]">No certificates issued yet</p>
            <p className="text-xs text-[#666] mt-1">
              Verified digital certificates issued by IFDA Admin will appear here automatically.
            </p>
          </div>
        ) : (
          certificates.map((cert) => (
          <article
            key={cert.id}
            className="bg-white rounded-2xl p-4 sm:p-5 border border-[#D4A017]/35 shadow-xs space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#F9E4EF] text-[#A50050] flex items-center justify-center shrink-0">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-[15px] font-bold text-[#181818] leading-snug">
                    {cert.courseName}
                  </h2>
                  <p className="text-xs font-mono text-[#666] mt-0.5">ID: {cert.certificateNo}</p>
                  <p className="text-xs text-[#555] mt-1">
                    Completed: {cert.completionDate} · Grade: {cert.grade}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0">
                <ShieldCheck className="w-4 h-4" />
                {cert.status}
              </span>
            </div>

            <div className="pt-3 border-t border-black/[0.06] grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => navigate('certificate-preview', { certificateId: cert.id })}
                className="py-2.5 px-2 rounded-xl bg-[#A50050] text-white text-xs font-semibold hover:bg-[#840040] transition"
              >
                View Certificate
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate('certificate-preview', { certificateId: cert.id });
                  showToast(`Opening printable PDF for ${cert.certificateNo}`);
                }}
                className="py-2.5 px-2 rounded-xl bg-[#F9E4EF] text-[#A50050] text-xs font-semibold flex items-center justify-center gap-1"
              >
                <Download className="w-3.5 h-3.5" />
                Download PDF
              </button>
              <button
                type="button"
                onClick={() =>
                  showToast(`Verification link for ${cert.certificateNo} copied to clipboard!`)
                }
                className="py-2.5 px-2 rounded-xl border border-black/10 text-[#181818] text-xs font-semibold flex items-center justify-center gap-1"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share
              </button>
            </div>
          </article>
        ))
        )}
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 21: CERTIFICATE PREVIEW PAGE (PRINTABLE LUXURY DESIGN)
============================================================ */
export const CertificatePreviewPage: React.FC = () => {
  const { route, certificates, instituteConfig, showToast } = useApp();
  const cert =
    certificates.find((c) => c.id === route.params?.certificateId) || certificates[0];

  if (!cert) {
    return (
      <div className="min-h-full bg-[#EFEAED]">
        <SubPageHeader title="Certificate Preview" />
        <div className="p-8 text-center text-sm text-[#666]">
          No certificates have been issued to this account yet.
        </div>
      </div>
    );
  }

  const rawDirector = (cert.directorName || '').trim();
  const displayDirector =
    !rawDirector || rawDirector.toLowerCase() === 'dr. kavita malhotra'
      ? instituteConfig.directorName &&
        instituteConfig.directorName.trim().toLowerCase() !== 'dr. kavita malhotra' &&
        instituteConfig.directorName.trim().toLowerCase() !== 'director, ifda'
        ? instituteConfig.directorName.trim()
        : 'Mr. Saim Khan'
      : rawDirector;

  return (
    <div className="min-h-full bg-[#EFEAED] pb-10">
      <SubPageHeader
        title="Certificate Preview"
        rightAction={
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-xl bg-[#A50050] text-white text-xs font-semibold flex items-center gap-1.5 mr-2"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / PDF
          </button>
        }
      />

      <div className="px-4 py-6 max-w-2xl mx-auto space-y-4">
        {/* Premium Gold & Magenta Framed Certificate */}
        <div className="printable-certificate bg-white rounded-2xl p-3 sm:p-5 shadow-xl border-2 border-[#D4A017]/60">
          <div className="border-[3px] border-double border-[#A50050]/70 rounded-xl p-5 sm:p-8 text-center relative bg-gradient-to-b from-[#FFFDF9] via-white to-[#FFF7FB]">
            {/* Official 3-Logo Header: Skill India | IFDA Crest | NSDC */}
            <div className="grid grid-cols-3 items-center gap-2 sm:gap-4 mb-3">
              <div className="flex items-center justify-start">
                <img
                  src={`${import.meta.env.BASE_URL}assets/aistudio/logo_skill_india.png`}
                  alt="Skill India"
                  className="h-11 sm:h-14 w-auto max-w-full object-contain rounded bg-white p-0.5"
                />
              </div>

              <div className="flex items-center justify-center">
                <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-2xl overflow-hidden bg-black border-2 border-[#D4A017]/75 shadow-md shrink-0">
                  <img
                    src={`${import.meta.env.BASE_URL}assets/aistudio/IMG-20261127-WA0040_79d5f9af.jpg`}
                    alt="IFDA Crest"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end">
                <img
                  src={`${import.meta.env.BASE_URL}assets/aistudio/logo_nsdc.png`}
                  alt="NSDC - National Skill Development Corporation"
                  className="h-10 sm:h-13 w-auto max-w-full object-contain rounded bg-white p-0.5"
                />
              </div>
            </div>

            <p className="text-xl font-extrabold tracking-tight text-[#A50050]">IFDA</p>
            <p className="text-[10px] font-bold tracking-[0.22em] uppercase text-[#181818]">
              Institute of Fashion Design &amp; Art
            </p>

            <div className="my-4 h-[1px] w-32 bg-gradient-to-r from-transparent via-[#D4A017] to-transparent mx-auto" />

            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#D4A017]">
              Certificate of Achievement
            </p>
            <p className="text-xs text-[#666] mt-3">This is proudly presented to</p>

            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#181818] mt-1.5 italic">
              {cert.studentName}
            </h1>

            <p className="text-xs sm:text-sm text-[#444] mt-3 max-w-md mx-auto leading-relaxed">
              for successfully completing all studio assessments, practical draping juries, and
              examinations for the program
            </p>

            <p className="text-base sm:text-lg font-bold text-[#A50050] mt-2">{cert.courseName}</p>
            <p className="text-xs font-semibold text-[#555] mt-1">
              Awarded with {cert.grade} on {cert.completionDate}
            </p>

            {/* Footer: Signature + QR */}
            <div className="mt-7 pt-5 border-t border-[#D4A017]/30 flex items-end justify-between gap-4 text-left">
              <div>
                <p className="font-serif italic text-lg text-[#181818] leading-none">
                  {displayDirector}
                </p>
                <div className="h-[1px] w-32 bg-[#181818]/40 my-1.5" />
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#666]">
                  Academic Director, IFDA
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="text-right">
                  <p className="text-[10px] font-bold text-emerald-700">QR VERIFIED</p>
                  <p className="text-[10px] font-mono text-[#555]">{cert.certificateNo}</p>
                </div>
                <div className="p-1.5 rounded-lg bg-white border border-black/15">
                  <QrCode className="w-10 h-10 text-[#181818]" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="py-3 rounded-xl bg-[#A50050] text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            Download PDF
          </button>
          <button
            type="button"
            onClick={() => showToast(`Shared verified credential ${cert.certificateNo}!`)}
            className="py-3 rounded-xl bg-white border border-black/15 text-[#181818] text-sm font-semibold flex items-center justify-center gap-2"
          >
            <Share2 className="w-4 h-4" />
            Share Certificate
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 22: HELP & SUPPORT PAGE
============================================================ */
export const SupportPage: React.FC = () => {
  const { tickets, instituteConfig, navigate } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const phoneDisplay = instituteConfig.institutePhone || '+91 97206 90868';
  const phoneDial = phoneDisplay.replace(/[^+\d]/g, '');
  const whatsappDigits = (
    instituteConfig.instituteWhatsApp ||
    instituteConfig.institutePhone ||
    '919720690868'
  ).replace(/\D/g, '');
  const emailDisplay = instituteConfig.instituteEmail || 'help@ifda.in';
  const supportHours = instituteConfig.supportHours || 'Mon–Sat, 9 AM – 7 PM';
  const addressDisplay = instituteConfig.instituteAddress?.trim();

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-8">
      <div className="bg-white border-b border-black/[0.06] px-4 py-4 flex items-center justify-between sticky top-0 z-20">
        <div>
          <h1 className="text-lg font-bold text-[#181818]">Help &amp; Support</h1>
          <p className="text-xs text-[#666]">IFDA Student Care Desk • {supportHours}</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('support-ticket')}
          className="px-3.5 py-2 rounded-xl bg-[#A50050] text-white text-xs font-semibold flex items-center gap-1 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          New Ticket
        </button>
      </div>

      <div className="px-4 py-4 space-y-5">
        {/* Direct Contact Cards (Live from Admin Settings) */}
        <div className="grid grid-cols-3 gap-2.5">
          <a
            href={`tel:${phoneDial}`}
            className="bg-white rounded-2xl p-3.5 border border-black/[0.06] text-center hover:border-[#A50050]/40 transition active:scale-95 block"
          >
            <div className="w-10 h-10 rounded-full bg-[#F9E4EF] text-[#A50050] flex items-center justify-center mx-auto mb-2">
              <Phone className="w-5 h-5" />
            </div>
            <p className="text-xs font-bold text-[#181818]">Call Support</p>
            <p className="text-[10.5px] text-[#666] mt-0.5 truncate">{phoneDisplay}</p>
          </a>

          <a
            href={`https://wa.me/${whatsappDigits}`}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white rounded-2xl p-3.5 border border-black/[0.06] text-center hover:border-[#A50050]/40 transition active:scale-95 block"
          >
            <div className="w-10 h-10 rounded-full bg-[#F9E4EF] text-[#A50050] flex items-center justify-center mx-auto mb-2">
              <MessageCircle className="w-5 h-5" />
            </div>
            <p className="text-xs font-bold text-[#181818]">WhatsApp</p>
            <p className="text-[10.5px] text-[#666] mt-0.5 truncate">Instant Chat</p>
          </a>

          <a
            href={`mailto:${emailDisplay}`}
            className="bg-white rounded-2xl p-3.5 border border-black/[0.06] text-center hover:border-[#A50050]/40 transition active:scale-95 block"
          >
            <div className="w-10 h-10 rounded-full bg-[#F9E4EF] text-[#A50050] flex items-center justify-center mx-auto mb-2">
              <Mail className="w-5 h-5" />
            </div>
            <p className="text-xs font-bold text-[#181818]">Email Desk</p>
            <p className="text-[10.5px] text-[#666] mt-0.5 truncate">{emailDisplay}</p>
          </a>
        </div>

        {addressDisplay && (
          <div className="bg-white rounded-2xl px-4 py-3 border border-black/[0.06] flex items-start gap-2.5 text-xs text-[#444]">
            <MapPin className="w-4 h-4 text-[#A50050] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-[#181818]">IFDA Campus Address</p>
              <p className="mt-0.5 leading-relaxed">{addressDisplay}</p>
            </div>
          </div>
        )}

        {/* My Tickets */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#181818]">My Support Tickets</h2>
            <button
              type="button"
              onClick={() => navigate('support-ticket')}
              className="text-xs font-semibold text-[#A50050] hover:underline"
            >
              Raise a Ticket →
            </button>
          </div>

          {tickets.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 text-center border border-black/[0.06]">
              <p className="text-sm font-semibold text-[#181818]">No support tickets yet</p>
              <p className="text-xs text-[#666] mt-1">
                Tap New Ticket above whenever you need help from IFDA faculty or student care.
              </p>
            </div>
          ) : (
            tickets.map((tkt) => (
              <div
                key={tkt.id}
                className="bg-white rounded-2xl p-4 border border-black/[0.06] space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-[#A50050]">{tkt.id}</span>
                  <span
                    className={`font-bold ${
                      tkt.status === 'Resolved'
                        ? 'text-emerald-700'
                        : tkt.status === 'In Progress'
                        ? 'text-amber-700'
                        : 'text-[#A50050]'
                    }`}
                  >
                    {tkt.status}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[#181818]">{tkt.subject}</h3>
                <p className="text-xs text-[#555]">{tkt.description}</p>
                {tkt.reply && (
                  <div className="p-3 rounded-xl bg-[#F9E4EF]/65 text-xs text-[#181818]">
                    <span className="font-semibold text-[#A50050]">Reply: </span>
                    {tkt.reply}
                  </div>
                )}
                <p className="text-[11px] text-[#777] flex items-center gap-1.5">
                  <Clock className="w-3 h-3" /> {tkt.createdAt} · {tkt.category}
                </p>
              </div>
            ))
          )}
        </section>

        {/* FAQs */}
        <section className="bg-white rounded-2xl p-4 border border-black/[0.06]">
          <h2 className="text-base font-bold text-[#181818] mb-3 flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#A50050]" />
            Frequently Asked Questions
          </h2>
          <div className="divide-y divide-black/[0.06]">
            {SUPPORT_FAQS.map((f, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={f.q} className="py-2.5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-2 text-left text-xs sm:text-sm font-semibold text-[#181818]"
                  >
                    <span>{f.q}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#A50050] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#666] shrink-0" />
                    )}
                  </button>
                  {isOpen && <p className="text-xs text-[#555] mt-2 leading-relaxed">{f.a}</p>}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 23: CREATE SUPPORT TICKET PAGE
============================================================ */
export const SupportTicketPage: React.FC = () => {
  const { createTicket, instituteConfig, navigate, showToast } = useApp();
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<SupportTicket['category']>('Academics');
  const [description, setDescription] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const [error, setError] = useState('');

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) {
      setError('Please enter both a subject and issue description.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await createTicket({
        subject,
        category,
        description,
        attachmentName: attachmentName || undefined,
      });
      if (created) {
        navigate('support');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-10">
      <SubPageHeader title="Create Support Ticket" />

      <div className="px-4 py-5 max-w-lg mx-auto">
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl p-5 border border-black/[0.06] space-y-4"
        >
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1">Subject *</label>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Doubt regarding Pattern Making assignment"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as SupportTicket['category'])}
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm bg-white focus:outline-none focus:border-[#A50050]"
            >
              <option value="Academics">Academics</option>
              <option value="Admissions & Fees">Admissions &amp; Fees</option>
              <option value="Live Classes">Live Classes</option>
              <option value="Certificates">Certificates</option>
              <option value="Technical">Technical</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Description *</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe how IFDA faculty or student care can help you..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
            />
          </div>

          <label className="flex items-center justify-between gap-2 p-3.5 rounded-xl border border-dashed border-[#A50050]/35 bg-[#FAF7F9] cursor-pointer">
            <div className="flex items-center gap-2.5 min-w-0">
              <Upload className="w-4 h-4 text-[#A50050] shrink-0" />
              <span className="text-xs font-medium text-[#333] truncate">
                {uploadingAttachment
                  ? 'Uploading screenshot...'
                  : attachmentName
                  ? 'Screenshot uploaded ✓'
                  : 'Attach Screenshot / Image (Optional)'}
              </span>
            </div>
            <span className="text-xs font-semibold text-[#A50050] shrink-0">
              {uploadingAttachment ? 'Wait...' : 'Upload'}
            </span>
            <input
              type="file"
              accept="image/*"
              disabled={uploadingAttachment}
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setUploadingAttachment(true);
                try {
                  const url = await uploadToCloudinary(
                    f,
                    instituteConfig.cloudinaryCloudName,
                    instituteConfig.cloudinaryUploadPreset,
                    'image'
                  );
                  setAttachmentName(url);
                  showToast('Screenshot uploaded successfully!');
                } catch (err) {
                  showToast(err instanceof Error ? err.message : 'Screenshot upload failed.');
                } finally {
                  setUploadingAttachment(false);
                  e.target.value = '';
                }
              }}
            />
          </label>

          <button
            type="submit"
            disabled={submitting || uploadingAttachment}
            className="w-full py-3.5 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-sm font-semibold shadow-md disabled:opacity-60"
          >
            {submitting ? 'Submitting Ticket...' : 'Submit Ticket'}
          </button>
        </form>
      </div>
    </div>
  );
};
