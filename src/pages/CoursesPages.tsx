import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  CreditCard,
  Download,
  FileText,
  FileUp,
  GraduationCap,
  IndianRupee,
  Monitor,
  Search,
  Share2,
  ShieldCheck,
  Star,
  Upload,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SafeImage, SubPageHeader } from '../components/AppChrome';
import { SIX_MONTH_SYLLABUS_ID, SIX_MONTH_SYLLABUS_PDF_PATH } from '../data/sixMonthCurriculum';
import { uploadToCloudinary } from '../utils/cloudinary';
import { getGatewayProviderLabel, openIfdaRazorpayCheckout } from '../utils/paymentApi';

const CATEGORIES = [
  'All',
  'Fashion Design',
  'Boutique Management',
  'Dress Making',
  'Textile Design',
  'Interior Design',
] as const;

/* ============================================================
   SCREEN 5: ALL COURSES PAGE
============================================================ */
export const AllCoursesPage: React.FC = () => {
  const { navigate, courses } = useApp();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<(typeof CATEGORIES)[number]>('All');

  const filtered = useMemo(() => {
    return courses.filter((course) => {
      const matchCat = selectedCategory === 'All' || course.category === selectedCategory;
      const q = search.trim().toLowerCase();
      const matchQuery =
        !q ||
        course.name.toLowerCase().includes(q) ||
        course.category.toLowerCase().includes(q) ||
        course.shortCode.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [courses, search, selectedCategory]);

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-8">
      <SubPageHeader title="All Courses" />

      <div className="px-4 pt-4 space-y-4">
        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#A50050] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search courses, CFD, B.Sc., boutique..."
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-white border border-black/10 text-sm focus:outline-none focus:border-[#A50050] shadow-xs"
          />
        </div>

        {/* Category Filter Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                  active
                    ? 'bg-[#A50050] text-white shadow-sm'
                    : 'bg-white text-[#444] border border-black/10 hover:border-[#A50050]/40'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Official 6-Month Course Syllabus PDF Strip */}
        <div className="bg-gradient-to-r from-[#181016] to-[#3B0A23] text-white rounded-2xl p-4 border border-[#D4A017]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#D4A017]/15 border border-[#D4A017]/40 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-[#F2CA52]" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#F2CA52]">
                Official Course Brochure
              </p>
              <p className="text-sm font-bold leading-snug">
                6-Month Fashion Design Course Syllabus (Month 1–6 + Assessment)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('pdf-viewer', { materialId: SIX_MONTH_SYLLABUS_ID })}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition"
            >
              View Syllabus
            </button>
            <a
              href={SIX_MONTH_SYLLABUS_PDF_PATH}
              download="IFDA-6-Month-Fashion-Design-Course-Syllabus.pdf"
              className="px-3.5 py-2 rounded-xl bg-[#D4A017] hover:bg-[#c18f0f] text-[#140F08] text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>PDF</span>
            </a>
          </div>
        </div>

        <p className="text-xs text-[#666] font-medium">
          Showing {filtered.length} IFDA program{filtered.length === 1 ? '' : 's'}
        </p>

        {/* Course Cards Grid */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-black/5">
            <GraduationCap className="w-10 h-10 text-[#A50050]/40 mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#181818]">No matching courses found</p>
            <p className="text-xs text-[#666] mt-1">Try another search keyword or choose All categories.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((course) => (
              <article
                key={course.id}
                onClick={() => navigate('course-details', { courseId: course.id })}
                className="cursor-pointer bg-white rounded-2xl overflow-hidden border border-black/[0.06] shadow-xs hover:shadow-md transition flex flex-col"
              >
                <div className="h-40 w-full overflow-hidden bg-[#F9E4EF]">
                  <SafeImage
                    src={course.image}
                    alt={course.name}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#666]">
                      <span className="font-medium text-[#A50050]">{course.category}</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#181818] tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#D4A017] text-[#D4A017]" />
                        {course.rating.toFixed(1)}
                      </span>
                    </div>
                    <h2 className="text-[15px] font-bold text-[#181818] mt-1.5 leading-snug">
                      {course.name}
                    </h2>
                    <p className="text-xs text-[#555] mt-1.5 line-clamp-2">{course.description}</p>
                    {course.syllabusPdfUrl && (
                      <p className="inline-flex items-center gap-1 mt-2 text-[10.5px] font-semibold text-[#A50050] bg-[#FFF6FA] border border-[#A50050]/15 px-2 py-0.5 rounded-md">
                        <FileText className="w-3 h-3 shrink-0" />
                        <span>Syllabus PDF Included</span>
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-black/[0.06] flex items-center justify-between gap-2">
                    <div className="tabular-nums">
                      <p className="text-[11px] text-[#666]">{course.duration}</p>
                      <p className="text-sm font-bold text-[#A50050]">{course.feesFormatted}</p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate('course-details', { courseId: course.id });
                      }}
                      className="px-4 py-2 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold flex items-center gap-1 active:scale-95 transition whitespace-nowrap"
                    >
                      <span>View Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 6: COURSE DETAILS PAGE
============================================================ */
export const CourseDetailsPage: React.FC = () => {
  const { route, courses, navigate, enrolledCourses, showToast } = useApp();
  const courseId = route.params?.courseId || courses[0]?.id || 'acfd';
  const course = courses.find((c) => c.id === courseId) || courses[0];
  const isEnrolled = course ? enrolledCourses.some((e) => e.courseId === course.id) : false;
  const [openModuleId, setOpenModuleId] = useState<string>(course?.modules[0]?.id || '');

  if (!course) {
    return (
      <div className="min-h-full bg-[#FAF7F9]">
        <SubPageHeader title="Course Details" />
        <div className="p-8 text-center text-sm text-[#666]">Course not found.</div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#FAF7F9]">
      <SubPageHeader
        title={course.shortCode + ' Course Details'}
        rightAction={
          <button
            type="button"
            onClick={() => showToast(`Course link for "${course.name}" copied!`)}
            aria-label="Share course"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#181818] hover:bg-[#F9E4EF]/70"
          >
            <Share2 className="w-5 h-5" />
          </button>
        }
      />

      {/* Course Banner */}
      <div className="relative h-52 sm:h-64 w-full bg-[#181818] overflow-hidden">
        <SafeImage src={course.image} alt={course.name} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
        <div className="absolute bottom-4 left-4 right-4 text-white">
          <p className="text-xs font-medium text-[#F8DDEB]">
            {course.category} · {course.rating.toFixed(1)} ★ ({course.studentsCount.toLocaleString()} Students)
          </p>
          <h1 className="text-xl sm:text-2xl font-bold leading-snug mt-0.5">{course.name}</h1>
        </div>
      </div>

      <div className="flex-1 px-4 py-5 space-y-5">
        {/* Key Course Information Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-white rounded-xl p-3 border border-black/[0.06]">
            <div className="flex items-center gap-1.5 text-[11px] text-[#666]">
              <Clock className="w-3.5 h-3.5 text-[#A50050]" />
              Duration
            </div>
            <p className="text-sm font-bold text-[#181818] mt-1">{course.duration}</p>
          </div>
          <div className="bg-white rounded-xl p-3 border border-black/[0.06]">
            <div className="flex items-center gap-1.5 text-[11px] text-[#666]">
              <IndianRupee className="w-3.5 h-3.5 text-[#A50050]" />
              Total Fees
            </div>
            <p className="text-sm font-bold text-[#A50050] mt-1 tabular-nums">
              {course.feesFormatted}
            </p>
          </div>
          <div className="bg-white rounded-xl p-3 border border-black/[0.06]">
            <div className="flex items-center gap-1.5 text-[11px] text-[#666]">
              <Monitor className="w-3.5 h-3.5 text-[#A50050]" />
              Mode
            </div>
            <p className="text-xs font-semibold text-[#181818] mt-1">{course.mode}</p>
          </div>
          <div className="bg-white rounded-xl p-3 border border-black/[0.06]">
            <div className="flex items-center gap-1.5 text-[11px] text-[#666]">
              <Award className="w-3.5 h-3.5 text-[#A50050]" />
              Credential
            </div>
            <p className="text-xs font-semibold text-[#181818] mt-1 line-clamp-1">
              Verified Certificate
            </p>
          </div>
        </div>

        {/* Course Description */}
        <section className="bg-white rounded-2xl p-4 border border-black/[0.06]">
          <h2 className="text-base font-bold text-[#181818]">About This Program</h2>
          <p className="text-sm text-[#4A4A4A] leading-relaxed mt-2">{course.description}</p>
          <ul className="mt-3.5 space-y-2">
            {course.highlights.map((item) => (
              <li key={item} className="flex items-start gap-2 text-xs sm:text-sm text-[#2A2A2A]">
                <CheckCircle2 className="w-4 h-4 text-[#A50050] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Accordion Curriculum */}
        <section className="bg-white rounded-2xl p-4 border border-black/[0.06]">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-[#181818]">Course Curriculum</h2>
            <span className="text-xs text-[#666] font-medium">
              {course.modules.length} Modules
            </span>
          </div>

          <div className="divide-y divide-black/[0.06]">
            {course.modules.map((mod) => {
              const isOpen = openModuleId === mod.id;
              return (
                <div key={mod.id} className="py-2.5">
                  <button
                    type="button"
                    onClick={() => setOpenModuleId(isOpen ? '' : mod.id)}
                    className="w-full flex items-center justify-between gap-2 text-left py-1"
                  >
                    <div>
                      <p className="text-[11px] font-semibold text-[#A50050]">
                        Module {mod.number}
                      </p>
                      <p className="text-sm font-semibold text-[#181818]">{mod.title}</p>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#A50050] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#666] shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="mt-2 pl-2 space-y-2">
                      {mod.lessons.map((lesson, idx) => (
                        <div
                          key={lesson.id}
                          className="flex items-center justify-between gap-2 py-1.5 px-3 rounded-lg bg-[#FAF7F9] text-xs"
                        >
                          <span className="text-[#222] font-medium">
                            {idx + 1}. {lesson.title}
                          </span>
                          <span className="text-[#666] whitespace-nowrap tabular-nums">
                            {lesson.duration}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Faculty Section */}
        <section className="bg-white rounded-2xl p-4 border border-black/[0.06]">
          <h2 className="text-base font-bold text-[#181818] mb-3">Lead Faculty</h2>
          <div className="flex items-center gap-3.5">
            <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 border border-[#A50050]/20">
              <SafeImage
                src={course.faculty.photo}
                alt={course.faculty.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#181818]">{course.faculty.name}</p>
              <p className="text-xs font-medium text-[#A50050]">{course.faculty.role}</p>
              <p className="text-xs text-[#555] mt-1">{course.faculty.experience}</p>
              <p className="text-[11px] text-[#777]">{course.faculty.qualification}</p>
            </div>
          </div>
        </section>

        {/* Course-Specific Syllabus PDF Download (Uploaded by Admin for 1-Year, 6-Month, or any course) */}
        {(() => {
          const customPdfUrl = course.syllabusPdfUrl?.trim() || '';
          const isSixMonthCourse =
            !customPdfUrl &&
            course.duration.toLowerCase().includes('6') &&
            course.category === 'Fashion Design';
          const resolvedPdfUrl = customPdfUrl || (isSixMonthCourse ? SIX_MONTH_SYLLABUS_PDF_PATH : '');
          if (!resolvedPdfUrl) return null;

          const resolvedTitle =
            course.syllabusPdfTitle?.trim() ||
            (customPdfUrl
              ? `${course.name} — Official Syllabus PDF`
              : 'Official 6-Month Fashion Design Syllabus PDF');
          const isExternalUrl = /^https?:\/\//i.test(resolvedPdfUrl);
          const downloadName = `${course.name.replace(/[^a-zA-Z0-9]+/g, '-')}-Syllabus.pdf`;

          return (
            <section className="bg-[#FFF6FA] rounded-2xl p-4 border border-[#A50050]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#A50050]/10 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4 text-[#A50050]" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#181818] truncate">{resolvedTitle}</p>
                  <p className="text-[11px] text-[#555] mt-0.5">
                    {course.duration} · Official IFDA Course Curriculum &amp; Brochure PDF
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      'pdf-viewer',
                      customPdfUrl
                        ? { courseId: course.id }
                        : { materialId: SIX_MONTH_SYLLABUS_ID }
                    )
                  }
                  className="px-3 py-2 rounded-xl bg-white border border-black/15 text-xs font-semibold text-[#181818]"
                >
                  Preview
                </button>
                <a
                  href={resolvedPdfUrl}
                  download={isExternalUrl ? undefined : downloadName}
                  target={isExternalUrl ? '_blank' : undefined}
                  rel={isExternalUrl ? 'noopener noreferrer' : undefined}
                  className="px-3.5 py-2 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </a>
              </div>
            </section>
          );
        })()}
      </div>

      {/* Bottom Sticky CTA - sits flush above BottomNavBar with zero gap */}
      <div className="sticky bottom-[62px] mt-auto z-20 bg-white/95 backdrop-blur-md border-t border-black/[0.08] shadow-[0_-4px_14px_rgba(0,0,0,0.05)] px-4 py-3 flex items-center justify-between gap-3">
        <div className="tabular-nums shrink-0">
          <p className="text-[11px] text-[#666] leading-tight">Course Fee ({course.duration})</p>
          <p className="text-base font-extrabold text-[#A50050] leading-tight mt-0.5">
            {course.feesFormatted}
          </p>
        </div>

        {isEnrolled ? (
          <button
            type="button"
            onClick={() => navigate('course-learning', { courseId: course.id })}
            className="px-5 py-3 rounded-xl bg-[#181818] hover:bg-black text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 active:scale-[0.98] transition"
          >
            <span>Go to Classroom</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigate('admission-form', { courseId: course.id })}
            className="px-6 py-3 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs sm:text-sm font-semibold shadow-md shadow-[#A50050]/25 flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 active:scale-[0.98] transition"
          >
            <span>Enroll Now</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        )}
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 7: ADMISSION FORM (5-STEP INTERACTIVE WIZARD)
============================================================ */
export const AdmissionFormPage: React.FC = () => {
  const {
    route,
    courses,
    profile,
    instituteConfig,
    firebaseUser,
    enrollInCourse,
    registerVerifiedServerPayment,
    navigate,
    showToast,
  } = useApp();
  const initialCourseId = route.params?.courseId || courses[0]?.id || '';
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [applicationRef, setApplicationRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [payingOnline, setPayingOnline] = useState(false);
  const [razorpayPaidId, setRazorpayPaidId] = useState('');
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    fullName: firebaseUser ? profile.name : '',
    fatherName: profile.fatherName || '',
    motherName: profile.motherName || '',
    dob: profile.dob || '',
    gender: profile.gender || 'Female',
    mobile: profile.phone || '',
    email: profile.email || '',
    address: profile.address || '',
    city: profile.city || '',
    state: profile.state || '',
    pincode: profile.pincode || '',
    qualification: profile.qualification || '',
    schoolCollege: '',
    passingYear: '',
    percentage: '',
    photoFile: '',
    idProofFile: '',
    eduCertFile: '',
    selectedCourseId: initialCourseId,
    paymentPlan: 'installment' as 'full' | 'installment',
    paymentMethod: 'UPI / QR Transfer',
    utrNumber: '',
    paymentScreenshotUrl: '',
  });

  const selectedCourse = courses.find((c) => c.id === form.selectedCourseId) || courses[0];

  const installmentsAvailable = selectedCourse
    ? selectedCourse.installmentsCount && selectedCourse.installmentsCount > 1
      ? selectedCourse.installmentsCount
      : selectedCourse.fees > selectedCourse.admissionFee && selectedCourse.admissionFee > 0
      ? 3
      : 1
    : 1;

  const effectivePlan: 'full' | 'installment' =
    installmentsAvailable > 1 ? form.paymentPlan : 'full';
  const amountDueNow = selectedCourse
    ? effectivePlan === 'full'
      ? selectedCourse.fees
      : selectedCourse.admissionFee > 0
      ? selectedCourse.admissionFee
      : Math.ceil(selectedCourse.fees / installmentsAvailable)
    : 0;
  const remainingBalance = selectedCourse ? Math.max(0, selectedCourse.fees - amountDueNow) : 0;
  const remainingCount = effectivePlan === 'installment' ? Math.max(0, installmentsAvailable - 1) : 0;
  const perInstallmentAmt =
    remainingCount > 0 ? Math.ceil(remainingBalance / remainingCount) : 0;

  const handleDocFileChange = async (
    key: 'photoFile' | 'idProofFile' | 'eduCertFile' | 'paymentScreenshotUrl',
    file?: File
  ) => {
    if (!file) return;
    setUploadingKey(key);
    try {
      const secureUrl = await uploadToCloudinary(
        file,
        instituteConfig.cloudinaryCloudName,
        instituteConfig.cloudinaryUploadPreset,
        key === 'paymentScreenshotUrl' ? 'image' : 'auto'
      );
      setForm((prev) => ({ ...prev, [key]: secureUrl }));
      showToast(`${file.name} uploaded to Cloudinary!`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed. Please retry.');
    } finally {
      setUploadingKey(null);
    }
  };

  const validateCurrentStep = () => {
    if (step === 1 && (!form.fullName.trim() || !form.fatherName.trim() || !form.dob)) {
      setError('Please complete Full Name, Father Name, and Date of Birth.');
      return false;
    }
    if (step === 2 && (!form.mobile.trim() || !form.email.trim() || !form.city.trim())) {
      setError('Please enter Mobile Number, Email, and City.');
      return false;
    }
    if (step === 3 && (!form.qualification.trim() || !form.schoolCollege.trim())) {
      setError('Please enter your Highest Qualification and School/College.');
      return false;
    }
    if (step === 5 && amountDueNow > 0 && form.utrNumber.trim().length < 6) {
      setError(
        'Fee payment is mandatory for admission. Please pay via UPI/QR and enter your 12-digit UTR / Transaction ID (min 6 characters).'
      );
      return false;
    }
    setError('');
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(5, s + 1));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCurrentStep() || !selectedCourse) return;
    setSubmitting(true);
    try {
      const ok = await enrollInCourse(selectedCourse.id, form.fullName, {
        fullName: form.fullName,
        fatherName: form.fatherName,
        motherName: form.motherName,
        dob: form.dob,
        gender: form.gender,
        mobile: form.mobile,
        email: form.email,
        address: form.address,
        city: form.city,
        state: form.state,
        pincode: form.pincode,
        qualification: form.qualification,
        schoolCollege: form.schoolCollege,
        passingYear: form.passingYear,
        percentage: form.percentage,
        photoFile: form.photoFile,
        idProofFile: form.idProofFile,
        eduCertFile: form.eduCertFile,
        paymentPlan: effectivePlan,
        installmentsTotal: effectivePlan === 'full' ? 1 : installmentsAvailable,
        amountPaidNow: amountDueNow,
        paymentMethod: form.paymentMethod,
        utrNumber: form.utrNumber.trim(),
        paymentScreenshotUrl: form.paymentScreenshotUrl,
      });
      if (ok) {
        setApplicationRef(
          `IFDA-ADM-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`
        );
        setSubmitted(true);
        showToast('Admission & fee payment submitted for Admin verification!');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!selectedCourse) {
    return (
      <div className="min-h-full bg-[#FAF7F9]">
        <SubPageHeader title="Online Admission Form" />
        <div className="p-8 text-center text-sm text-[#666]">No courses available right now.</div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-full bg-white pb-10">
        <SubPageHeader title="Admission Submitted" onBack={() => navigate('my-courses')} />
        <div className="px-5 py-10 max-w-md mx-auto text-center">
          <div className="w-16 h-16 rounded-full bg-[#F9E4EF] text-[#A50050] flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-bold text-[#181818]">Admission Submitted!</h1>
          <p className="text-sm text-[#555] mt-2 leading-relaxed">
            Thank you <span className="font-semibold text-[#181818]">{form.fullName}</span>! Your
            admission and fee payment for{' '}
            <span className="font-semibold text-[#A50050]">{selectedCourse.name}</span> have been
            received and sent to IFDA Admin for verification.
          </p>

          <div className="mt-6 bg-[#FAF7F9] rounded-2xl p-4 text-left border border-black/[0.06] space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[#666]">Application Reference</span>
              <span className="font-mono font-semibold text-[#181818]">{applicationRef}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#666]">Selected Course</span>
              <span className="font-semibold text-[#181818]">{selectedCourse.shortCode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#666]">Payment Plan</span>
              <span className="font-semibold text-[#181818]">
                {effectivePlan === 'full'
                  ? 'Full Course Fee'
                  : `${installmentsAvailable} Installments`}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#666]">Amount Paid Now</span>
              <span className="font-bold text-[#A50050] tabular-nums">
                ₹{amountDueNow.toLocaleString('en-IN')}/-
              </span>
            </div>
            {form.utrNumber && (
              <div className="flex justify-between">
                <span className="text-[#666]">UTR Reference</span>
                <span className="font-mono font-semibold text-[#181818]">{form.utrNumber}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[#666]">Payment Status</span>
              <span className="font-bold text-amber-700">Pending Admin Verification</span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => navigate('my-payments')}
              className="w-full py-3.5 rounded-xl bg-[#A50050] text-white text-sm font-semibold shadow-md"
            >
              View Installments &amp; Payments
            </button>
            <button
              type="button"
              onClick={() => navigate('my-courses')}
              className="w-full py-3 rounded-xl bg-[#F9E4EF] text-[#A50050] text-sm font-semibold"
            >
              Open My Courses
            </button>
          </div>
        </div>
      </div>
    );
  }

  const stepLabels = ['Personal', 'Contact', 'Education', 'Documents', 'Fee Pay'];
  const onlineGatewayActive =
    instituteConfig.paymentOnlineEnabled !== false &&
    instituteConfig.paymentGatewayProvider !== 'upi-only';
  const gatewayLabel = getGatewayProviderLabel(instituteConfig.paymentGatewayProvider);

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-10">
      <SubPageHeader title="Online Admission Form" />

      <div className="px-4 py-5 max-w-2xl mx-auto">
        {/* Stepper */}
        <div className="grid grid-cols-5 gap-1.5 mb-5">
          {stepLabels.map((lbl, idx) => {
            const num = idx + 1;
            const active = num === step;
            const done = num < step;
            return (
              <button
                key={lbl}
                type="button"
                onClick={() => num <= step && setStep(num)}
                className="flex flex-col items-center gap-1"
              >
                <div
                  className={`w-full h-1.5 rounded-full transition-colors ${
                    done || active ? 'bg-[#A50050]' : 'bg-[#A50050]/15'
                  }`}
                />
                <span
                  className={`text-[10px] sm:text-xs font-semibold ${
                    active ? 'text-[#A50050]' : done ? 'text-[#181818]' : 'text-[#888]'
                  }`}
                >
                  {num}. {lbl}
                </span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-4 sm:p-6 border border-black/[0.06] space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3.5">
              <h2 className="text-base font-bold text-[#181818]">Step 1: Personal Details</h2>
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name *</label>
                <input
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Father Name *</label>
                  <input
                    value={form.fatherName}
                    onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Mother Name</label>
                  <input
                    value={form.motherName}
                    onChange={(e) => setForm({ ...form, motherName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Date of Birth *</label>
                  <input
                    type="date"
                    value={form.dob}
                    onChange={(e) => setForm({ ...form, dob: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Gender</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-black/15 text-sm bg-white focus:outline-none focus:border-[#A50050]"
                  >
                    <option>Female</option>
                    <option>Male</option>
                    <option>Other</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3.5">
              <h2 className="text-base font-bold text-[#181818]">Step 2: Contact Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Mobile Number *</label>
                  <input
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Email *</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Street Address</label>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold mb-1">City *</label>
                  <input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">State</label>
                  <input
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Pincode</label>
                  <input
                    value={form.pincode}
                    onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3.5">
              <h2 className="text-base font-bold text-[#181818]">Step 3: Education Details</h2>
              <div>
                <label className="block text-xs font-semibold mb-1">Highest Qualification *</label>
                <input
                  value={form.qualification}
                  onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">School / College *</label>
                <input
                  value={form.schoolCollege}
                  onChange={(e) => setForm({ ...form, schoolCollege: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Passing Year</label>
                  <input
                    value={form.passingYear}
                    onChange={(e) => setForm({ ...form, passingYear: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Percentage / CGPA</label>
                  <input
                    value={form.percentage}
                    onChange={(e) => setForm({ ...form, percentage: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3.5">
              <h2 className="text-base font-bold text-[#181818]">Step 4: Upload Documents</h2>
              <p className="text-xs text-[#666]">
                Select files to attach or use your verified student profile documents.
              </p>

              {[
                { label: 'Profile Photo', key: 'photoFile' as const },
                { label: 'Aadhaar / Government ID Proof', key: 'idProofFile' as const },
                { label: 'Educational Certificate / Marksheet', key: 'eduCertFile' as const },
              ].map((doc) => (
                <label
                  key={doc.key}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-dashed border-[#A50050]/35 bg-[#FAF7F9] cursor-pointer hover:bg-[#F9E4EF]/50 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[#F9E4EF] text-[#A50050] flex items-center justify-center shrink-0">
                      <FileUp className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#181818]">{doc.label}</p>
                      <p className="text-[11px] text-[#A50050] truncate">
                        {form[doc.key] || 'No file selected yet'}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[#A50050] shrink-0">
                    {uploadingKey === doc.key ? 'Uploading...' : form[doc.key] ? 'Change' : 'Upload'}
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      void handleDocFileChange(doc.key, file);
                    }}
                  />
                </label>
              ))}
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-[#181818]">
                Step 5: Fee Payment &amp; Installment Plan
              </h2>
              <div>
                <label className="block text-xs font-semibold mb-1">Selected Course</label>
                <select
                  value={form.selectedCourseId}
                  onChange={(e) => setForm({ ...form, selectedCourseId: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm bg-white focus:outline-none focus:border-[#A50050]"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.duration}) — {c.feesFormatted}
                    </option>
                  ))}
                </select>
              </div>

              {/* Payment Plan Selector */}
              <div>
                <label className="block text-xs font-semibold mb-1.5">Choose Payment Plan *</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, paymentPlan: 'full' })}
                    className={`p-3 rounded-xl border text-left transition ${
                      effectivePlan === 'full'
                        ? 'bg-[#F9E4EF] border-[#A50050] ring-1 ring-[#A50050]'
                        : 'bg-white border-black/15'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#181818]">Full Course Fee</p>
                    <p className="text-sm font-extrabold text-[#A50050] mt-0.5 tabular-nums">
                      ₹{selectedCourse.fees.toLocaleString('en-IN')}/-
                    </p>
                    <p className="text-[11px] text-[#666] mt-0.5">One-time complete payment</p>
                  </button>

                  {installmentsAvailable > 1 && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, paymentPlan: 'installment' })}
                      className={`p-3 rounded-xl border text-left transition ${
                        effectivePlan === 'installment'
                          ? 'bg-[#F9E4EF] border-[#A50050] ring-1 ring-[#A50050]'
                          : 'bg-white border-black/15'
                      }`}
                    >
                      <p className="text-xs font-bold text-[#181818]">
                        Installment Plan ({installmentsAvailable} Parts)
                      </p>
                      <p className="text-sm font-extrabold text-[#A50050] mt-0.5 tabular-nums">
                        Pay ₹{amountDueNow.toLocaleString('en-IN')}/- Now
                      </p>
                      <p className="text-[11px] text-[#666] mt-0.5">
                        +{remainingCount} monthly × ₹{perInstallmentAmt.toLocaleString('en-IN')}
                      </p>
                    </button>
                  )}
                </div>
              </div>

              {/* Breakdown Summary */}
              <div className="rounded-2xl bg-[#FAF7F9] border border-black/[0.08] p-4 space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between">
                  <span className="text-[#555]">Total Course Fees</span>
                  <span className="font-semibold text-[#181818] tabular-nums">
                    {selectedCourse.feesFormatted}
                  </span>
                </div>
                {effectivePlan === 'installment' && remainingCount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#555]">
                      Remaining ({remainingCount} Installments)
                    </span>
                    <span className="font-semibold text-[#181818] tabular-nums">
                      ₹{remainingBalance.toLocaleString('en-IN')}/-
                    </span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-black/[0.08]">
                  <span className="font-bold text-[#181818]">
                    {effectivePlan === 'full' ? 'Payable Now (Full Fee)' : 'Installment 1 Payable Now'}
                  </span>
                  <span className="font-extrabold text-[#A50050] tabular-nums">
                    ₹{amountDueNow.toLocaleString('en-IN')}/-
                  </span>
                </div>
              </div>

              {/* Mandatory Online Razorpay OR UPI / QR Fee Payment */}
              {amountDueNow > 0 && (
                <div className="rounded-2xl bg-[#FFF6FA] border border-[#A50050]/25 p-4 space-y-3">
                  <p className="text-xs font-bold text-[#A50050] uppercase tracking-wider">
                    Step A: Pay ₹{amountDueNow.toLocaleString('en-IN')}/- Fee
                  </p>

                  {razorpayPaidId ? (
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-emerald-900">
                      <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                      <div className="text-xs">
                        <p className="font-bold">Online Payment Verified ✓</p>
                        <p className="font-mono text-[11px] mt-0.5">ID: {razorpayPaidId}</p>
                      </div>
                    </div>
                  ) : onlineGatewayActive ? (
                    <>
                      <button
                        type="button"
                        disabled={payingOnline}
                        onClick={async () => {
                          setError('');
                          setPayingOnline(true);
                          try {
                            const verified = await openIfdaRazorpayCheckout({
                              amount: amountDueNow,
                              paymentType: 'ADMISSION',
                              itemId: selectedCourse.id,
                              courseId: selectedCourse.id,
                              installmentNumber: 1,
                              itemTitle: `${selectedCourse.shortCode} ${
                                effectivePlan === 'full' ? 'Full Fee' : 'Admission Installment 1'
                              }`,
                              studentName: form.fullName || profile.name,
                              studentEmail: form.email || profile.email,
                              studentPhone: form.mobile || profile.phone,
                              userId: firebaseUser?.uid || '',
                            });
                            registerVerifiedServerPayment(verified);
                            setRazorpayPaidId(verified.paymentId);
                            setForm((prev) => ({
                              ...prev,
                              paymentMethod: `${gatewayLabel} (${verified.method})`,
                              utrNumber: verified.paymentId,
                            }));
                            showToast('Payment verified! Tap Submit Admission Form below.');
                          } catch (err) {
                            const msg = err instanceof Error ? err.message : 'Online payment failed.';
                            if (msg !== 'Payment cancelled.') {
                              showToast(msg);
                            }
                          } finally {
                            setPayingOnline(false);
                          }
                        }}
                        className="w-full py-3 rounded-xl bg-gradient-to-r from-[#A50050] to-[#7C003C] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-md disabled:opacity-60"
                      >
                        <CreditCard className="w-4 h-4" />
                        <span>
                          {payingOnline
                            ? 'Waiting for Chrome Payment...'
                            : `Pay ₹${amountDueNow.toLocaleString('en-IN')} in Chrome (${gatewayLabel})`}
                        </span>
                      </button>
                      <p className="text-[11px] text-center text-[#666] font-semibold">
                        — OR pay manually via Institute UPI / QR below —
                      </p>
                    </>
                  ) : null}

                  {instituteConfig.paymentQrUrl && (
                    <div className="w-40 h-40 mx-auto rounded-xl overflow-hidden bg-white p-2 border border-black/10">
                      <SafeImage
                        src={instituteConfig.paymentQrUrl}
                        alt="IFDA Fee Payment QR"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}

                  {instituteConfig.upiId ? (
                    <div className="flex items-center justify-between gap-2 bg-white px-3 py-2.5 rounded-xl border border-black/10">
                      <span className="text-xs font-mono font-bold text-[#181818] truncate">
                        UPI ID: {instituteConfig.upiId}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(instituteConfig.upiId || '').catch(() => {});
                          showToast('IFDA UPI ID copied!');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#F9E4EF] text-[#A50050] text-xs font-semibold inline-flex items-center gap-1 shrink-0"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Copy
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-[#555]">
                      Pay directly to IFDA official UPI / Bank account (Contact:{' '}
                      {instituteConfig.institutePhone}) and enter your UTR number below.
                    </p>
                  )}

                  {instituteConfig.paymentNote && (
                    <p className="text-[11px] text-[#555] leading-relaxed">
                      {instituteConfig.paymentNote}
                    </p>
                  )}

                  <div className="space-y-2.5 pt-1">
                    <div>
                      <label className="block text-xs font-semibold text-[#181818] mb-1">
                        Payment Method *
                      </label>
                      <select
                        value={form.paymentMethod}
                        onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl bg-white border border-black/15 text-xs focus:outline-none focus:border-[#A50050]"
                      >
                        <option value="UPI / QR Transfer">UPI / QR Transfer (GPay / PhonePe / Paytm)</option>
                        <option value="Bank Transfer (IMPS/NEFT)">Bank Transfer (IMPS / NEFT)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#181818] mb-1">
                        UTR / Transaction Reference ID * (Required to Submit)
                      </label>
                      <input
                        value={form.utrNumber}
                        onChange={(e) => setForm({ ...form, utrNumber: e.target.value })}
                        placeholder="e.g. 432198765432"
                        required
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-black/15 text-sm font-mono focus:outline-none focus:border-[#A50050]"
                      />
                    </div>

                    <label className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white border border-dashed border-[#A50050]/40 cursor-pointer">
                      <div className="flex items-center gap-2 min-w-0">
                        <Upload className="w-4 h-4 text-[#A50050] shrink-0" />
                        <span className="text-xs font-medium text-[#333] truncate">
                          {form.paymentScreenshotUrl
                            ? 'Payment screenshot uploaded ✓'
                            : 'Upload Payment Screenshot (Recommended)'}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-[#A50050] shrink-0">
                        {uploadingKey === 'paymentScreenshotUrl' ? 'Uploading...' : 'Upload'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          void handleDocFileChange('paymentScreenshotUrl', e.target.files?.[0])
                        }
                      />
                    </label>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 text-xs text-[#555] bg-[#FAF7F9] p-3 rounded-xl border border-black/[0.06]">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#A50050] shrink-0" />
                  <span>
                    {firebaseUser
                      ? 'Your admission & payment proof will sync directly with IFDA Admin.'
                      : 'Sign in inside the app to submit your admission directly to IFDA Admin.'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Wizard Navigation Buttons */}
          <div className="pt-3 flex items-center justify-between gap-3 border-t border-black/[0.06]">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="px-4 py-2.5 rounded-xl border border-black/15 text-sm font-semibold text-[#333] hover:bg-black/5"
              >
                Previous
              </button>
            ) : (
              <div />
            )}

            {step < 5 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-2.5 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-sm font-semibold flex items-center gap-1.5"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-sm font-semibold shadow-md shadow-[#A50050]/25 disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit Admission Form'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
