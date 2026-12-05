import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  ClipboardCheck,
  Download,
  FileText,
  GraduationCap,
  Headphones,
  MapPin,
  Play,
  ShoppingBag,
  Trophy,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { HERO_SLIDES } from '../data/mockData';
import {
  SIX_MONTH_CURRICULUM,
  SIX_MONTH_SYLLABUS_ID,
  SIX_MONTH_SYLLABUS_PDF_PATH,
} from '../data/sixMonthCurriculum';
import { useApp } from '../context/AppContext';
import { SafeImage } from '../components/AppChrome';
import { ScreenId } from '../types/app';

export const HomePage: React.FC = () => {
  const { navigate, courses, events, instituteConfig } = useApp();
  const [slideIndex, setSlideIndex] = useState(0);

  const slides =
    instituteConfig.heroSlides && instituteConfig.heroSlides.length > 0
      ? instituteConfig.heroSlides
      : HERO_SLIDES;

  // Automatic 3-second infinite loop carousel across live slides
  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % slides.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [slides.length]);

  const safeIndex = slides.length > 0 ? slideIndex % slides.length : 0;
  const activeSlide = slides[safeIndex] || HERO_SLIDES[0];
  const featuredList = courses.filter((c) => c.featuredOnHome);
  const homeCourses = (featuredList.length > 0 ? featuredList : courses).slice(0, 6);
  const featuredEvent = events.find((e) => e.featuredOnHome) || events[0];

  const quickFeatures: {
    label: string;
    screen: ScreenId;
    icon: React.ReactNode;
  }[] = [
    {
      label: 'Live Classes',
      screen: 'live-classes',
      icon: <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-[#A50050] text-[#A50050]" />,
    },
    {
      label: 'Study Materials',
      screen: 'study-materials',
      icon: <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 text-[#A50050]" strokeWidth={2.1} />,
    },
    {
      label: 'Online Tests',
      screen: 'online-tests',
      icon: <ClipboardCheck className="w-5 h-5 sm:w-6 sm:h-6 text-[#A50050]" strokeWidth={2.1} />,
    },
    {
      label: 'IFDA Shop',
      screen: 'shop',
      icon: <ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6 text-[#A50050]" strokeWidth={2.1} />,
    },
    {
      label: 'Certificates',
      screen: 'certificates',
      icon: <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-[#A50050]" strokeWidth={2.1} />,
    },
    {
      label: 'Expert Support',
      screen: 'support',
      icon: <Headphones className="w-5 h-5 sm:w-6 sm:h-6 text-[#A50050]" strokeWidth={2.1} />,
    },
  ];

  return (
    <div className="bg-white pb-6">
      {/* SECTION 3: ADMISSION / OFFER HERO BANNER (3-SECOND INFINITE AUTO-SLIDER) */}
      <section className="relative overflow-hidden rounded-b-[26px] bg-[#FCEEF5] shadow-[0_6px_22px_rgba(165,0,80,0.09)]">
        {(() => {
          const isPosterOnly =
            Boolean(activeSlide.imageOnly) ||
            (!activeSlide.headingPrefix?.trim() && !activeSlide.headingBrand?.trim());

          return (
            <div
              onClick={
                isPosterOnly ? () => navigate(activeSlide.targetScreen || 'all-courses') : undefined
              }
              className={`relative min-h-[218px] sm:min-h-[290px] md:min-h-[340px] w-full flex items-center ${
                isPosterOnly ? 'cursor-pointer' : ''
              }`}
            >
              {/* Background Rotating Offer / Studio Photography */}
              <AnimatePresence mode="sync">
                <motion.div
                  key={activeSlide.id}
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.65, ease: 'easeOut' }}
                  className="absolute inset-0"
                >
                  <SafeImage
                    src={activeSlide.image}
                    alt={activeSlide.headingPrefix || 'IFDA Offer Banner'}
                    className={`w-full h-full object-cover ${
                      isPosterOnly ? 'object-center' : 'object-right'
                    }`}
                  />
                  {!isPosterOnly && (
                    <>
                      {/* Soft blush-white left scrim ensuring sharp contrast while image shines on right */}
                      <div className="absolute inset-0 bg-gradient-to-r from-[#FFF7FB] via-[#FFF4F9]/92 via-[46%] to-transparent" />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#A50050]/10 via-transparent to-transparent" />
                    </>
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Left Content Overlay (Hidden in Full Offer Poster Mode) */}
              {!isPosterOnly ? (
                <div className="relative z-10 w-[63%] sm:w-[56%] pl-4 pr-2 sm:pl-8 py-5 sm:py-8">
                  {activeSlide.badge?.trim() && (
                    <div className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#A50050] text-white text-[9.5px] sm:text-xs font-semibold tracking-wide shadow-sm mb-2.5">
                      {activeSlide.badge}
                    </div>
                  )}

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeSlide.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.3 }}
                    >
                      <h1 className="text-[16px] sm:text-[26px] md:text-[32px] font-bold text-[#181818] leading-[1.18] tracking-tight text-balance">
                        {activeSlide.headingPrefix}{' '}
                        {activeSlide.headingBrand?.trim() && (
                          <span className="block text-[26px] sm:text-[40px] md:text-[48px] font-extrabold text-[#A50050] leading-[1.04] mt-0.5 tracking-tight">
                            {activeSlide.headingBrand}
                          </span>
                        )}
                      </h1>

                      {activeSlide.subheading?.trim() && (
                        <p className="text-[11px] sm:text-sm md:text-[15px] text-[#3E353A] font-medium mt-1.5 sm:mt-2.5 max-w-[260px] sm:max-w-sm leading-snug">
                          {activeSlide.subheading}
                        </p>
                      )}
                    </motion.div>
                  </AnimatePresence>

                  {activeSlide.ctaLabel?.trim() && (
                    <button
                      type="button"
                      onClick={() => navigate(activeSlide.targetScreen)}
                      className="mt-3 sm:mt-5 inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-full bg-[#A50050] hover:bg-[#840040] text-white text-[11.5px] sm:text-sm font-semibold shadow-md shadow-[#A50050]/25 active:scale-[0.97] transition whitespace-nowrap"
                    >
                      <span>{activeSlide.ctaLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                  )}
                </div>
              ) : (
                activeSlide.ctaLabel?.trim() && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(activeSlide.targetScreen || 'all-courses');
                    }}
                    className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#A50050]/95 hover:bg-[#840040] text-white text-[11px] sm:text-xs font-semibold shadow-lg transition"
                  >
                    <span>{activeSlide.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )
              )}

              {/* Carousel Dots Indicator */}
              {slides.length > 1 && (
                <div
                  className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 bg-white/80 backdrop-blur-sm px-2.5 py-1 rounded-full shadow-sm"
                  aria-label="Hero banner slide controls"
                >
                  {slides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Show banner slide ${idx + 1}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSlideIndex(idx);
                      }}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        idx === safeIndex ? 'w-5 bg-[#A50050]' : 'w-1.5 bg-[#A50050]/30 hover:bg-[#A50050]/60'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })()}
      </section>

      {/* SECTION 4: OUR COURSES (EXACT 3-COLUMN GRID OF 6 COURSES) */}
      <section className="px-3 sm:px-5 pt-5 pb-4">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <GraduationCap className="w-5 h-5 sm:w-6 sm:h-6 text-[#A50050] shrink-0" />
            <h2 className="text-[16px] sm:text-xl font-bold text-[#A50050] tracking-tight">
              Our Courses
            </h2>
          </div>

          <button
            type="button"
            onClick={() => navigate('all-courses')}
            className="inline-flex items-center gap-1 text-[11.5px] sm:text-sm font-semibold text-[#A50050] hover:underline whitespace-nowrap shrink-0 py-1"
          >
            <span>View All Courses</span>
            <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>

        {/* Strict 3-Column Course Grid or Empty State */}
        {homeCourses.length === 0 ? (
          <div className="bg-[#FAF7F9] rounded-2xl p-6 text-center border border-[#A50050]/10">
            <GraduationCap className="w-9 h-9 text-[#A50050]/45 mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#181818]">No courses published yet</p>
            <p className="text-xs text-[#666] mt-1 max-w-xs mx-auto">
              Courses added from the IFDA Admin Panel will appear here live automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {homeCourses.map((course) => (
              <article
                key={course.id}
                onClick={() => navigate('course-details', { courseId: course.id })}
                className="group cursor-pointer bg-white rounded-xl sm:rounded-2xl border border-[#A50050]/10 shadow-[0_3px_12px_rgba(24,24,24,0.06)] hover:shadow-[0_8px_20px_rgba(165,0,80,0.12)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col overflow-hidden"
              >
                {/* Top Course Image (~100px mobile, taller desktop) */}
                <div className="relative h-[86px] sm:h-[136px] md:h-[160px] w-full overflow-hidden bg-[#F9E4EF]">
                  <SafeImage
                    src={course.image}
                    alt={course.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>

                {/* Card Body */}
                <div className="p-1.5 sm:p-3 flex-1 flex flex-col justify-between text-center">
                  <h3 className="text-[10px] sm:text-[13px] md:text-sm font-semibold text-[#181818] leading-[1.25] line-clamp-2 min-h-[26px] sm:min-h-[36px] flex items-center justify-center">
                    {course.homeDisplayName}
                  </h3>

                  {/* Duration & Fees in one row */}
                  <div className="mt-1.5 mb-2 pt-1.5 border-t border-black/[0.06] flex items-center justify-between gap-1 text-[8.5px] sm:text-[11.5px] tabular-nums">
                    <span className="text-[#5A5A5A] font-medium truncate">{course.duration}</span>
                    <span className="text-[#A50050] font-bold whitespace-nowrap">
                      {course.feesFormatted}
                    </span>
                  </div>

                  {/* Bottom Magenta Enroll Now Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate('course-details', { courseId: course.id });
                    }}
                    className="w-full py-1.5 sm:py-2 px-1.5 sm:px-3 rounded-full bg-[#A50050] hover:bg-[#840040] text-white text-[9px] sm:text-xs font-semibold flex items-center justify-center gap-0.5 sm:gap-1 active:scale-95 transition whitespace-nowrap"
                  >
                    <span>Enroll Now</span>
                    <ArrowRight className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 shrink-0" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 5: QUICK ACCESS FEATURES STRIP (#F9E4EF) */}
      <section className="px-3 sm:px-5 py-2">
        <div className="bg-[#F9E4EF] rounded-2xl border border-[#A50050]/15 p-2 sm:p-3">
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {quickFeatures.map((feat) => (
              <button
                key={feat.label}
                type="button"
                onClick={() => navigate(feat.screen)}
                className="flex flex-col items-center justify-center gap-1.5 px-1.5 py-2 min-h-[64px] hover:bg-white/55 rounded-xl transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A50050]"
              >
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/90 flex items-center justify-center shadow-xs">
                  {feat.icon}
                </div>
                <span className="text-[10px] sm:text-xs font-semibold text-[#181818] leading-tight text-center">
                  {feat.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 5B: OFFICIAL 6-MONTH FASHION DESIGN COURSE SYLLABUS & PDF */}
      <section className="px-3 sm:px-5 pt-3 pb-1">
        <div className="rounded-2xl bg-[#FAF7F9] border border-[#A50050]/15 overflow-hidden shadow-[0_4px_16px_rgba(165,0,80,0.06)]">
          <div className="bg-gradient-to-r from-[#A50050] to-[#6E0035] px-4 py-3 flex items-center justify-between gap-2 text-white">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-[#F0D27A] shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#F0D27A] font-semibold">
                  Official Course PDF
                </p>
                <h2 className="text-sm sm:text-base font-bold leading-tight truncate">
                  6-Month Fashion Design Curriculum
                </h2>
              </div>
            </div>
            <a
              href={SIX_MONTH_SYLLABUS_PDF_PATH}
              download="IFDA-6-Month-Fashion-Design-Course-Syllabus.pdf"
              className="px-3 py-1.5 rounded-full bg-[#D4A017] hover:bg-[#C19112] text-[#141008] text-[11px] sm:text-xs font-bold inline-flex items-center gap-1 shrink-0 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PDF</span>
            </a>
          </div>

          <div className="p-3.5 sm:p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SIX_MONTH_CURRICULUM.map((mod) => (
                <div
                  key={mod.id}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left ${
                    mod.id === 'practical-assessment'
                      ? 'bg-[#FFFBF0] border-[#D4A017]/35 sm:col-span-2'
                      : 'bg-white border-black/[0.06]'
                  }`}
                >
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide shrink-0 ${
                      mod.id === 'practical-assessment'
                        ? 'bg-[#181418] text-[#F0D27A]'
                        : 'bg-[#F9E4EF] text-[#A50050]'
                    }`}
                  >
                    {mod.tag}
                  </span>
                  <span className="text-xs sm:text-[13px] font-semibold text-[#181818] truncate">
                    {mod.title}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-black/[0.06]">
              <span className="text-[11px] text-[#5A5A5A] font-medium">
                Includes full syllabus breakdown &amp; practical assessment guide
              </span>
              <button
                type="button"
                onClick={() => navigate('pdf-viewer', { materialId: SIX_MONTH_SYLLABUS_ID })}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#A50050] hover:underline whitespace-nowrap"
              >
                <span>View Full Course PDF</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: UPCOMING EVENT BANNER (BLACK & GOLD FASHION RUNWAY) */}
      {featuredEvent && (
        <section className="px-3 sm:px-5 pt-3">
          <div
            onClick={() => navigate('event-details', { eventId: featuredEvent.id })}
            className="relative cursor-pointer group overflow-hidden rounded-2xl bg-[#0A0809] border border-[#D4A017]/35 shadow-[0_8px_24px_rgba(0,0,0,0.22)] min-h-[168px] sm:min-h-[225px] flex items-center"
          >
            {/* Runway Photo Positioned Right */}
            <SafeImage
              src={featuredEvent.banner}
              alt={featuredEvent.name}
              className="absolute inset-0 w-full h-full object-cover object-right group-hover:scale-[1.03] transition-transform duration-500"
            />

            {/* Solid velvet black scrim across left half to cleanly showcase golden text without image clash */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#090708] via-[#090708]/95 via-[48%] to-black/15" />
            <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-[#D4A017] via-[#F7D774] to-[#A50050]" />

            {/* Left Event Details */}
            <div className="relative z-10 p-4 sm:p-7 max-w-[62%] sm:max-w-[56%]">
              <p className="text-[10.5px] sm:text-xs font-semibold uppercase tracking-[0.16em] text-[#D4A017]">
                Upcoming Event
              </p>
              <h2 className="font-serif text-[21px] sm:text-[32px] font-bold text-white leading-tight mt-0.5 tracking-wide">
                {featuredEvent.name}
              </h2>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] sm:text-sm text-white/90 font-medium">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-[#D4A017]" />
                  {featuredEvent.date}
                </span>
                <span className="text-[#D4A017]/60" aria-hidden="true">
                  •
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#D4A017]" />
                  {featuredEvent.location}
                </span>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate('event-details', { eventId: featuredEvent.id });
                }}
                className="mt-3.5 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#D4A017] to-[#E6B83A] hover:from-[#C19112] hover:to-[#D4A017] text-[#141008] text-xs sm:text-sm font-bold shadow-md active:scale-95 transition whitespace-nowrap"
              >
                <span>View Event</span>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
