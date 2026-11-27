import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileUp,
  GraduationCap,
  IndianRupee,
  Monitor,
  Search,
  Share2,
  Star,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SafeImage, SubPageHeader } from '../components/AppChrome';
import { uploadToCloudinary } from '../utils/cloudinary';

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
    navigate,
    showToast,
  } = useApp();
  const initialCourseId = route.params?.courseId || courses[0]?.id || '';
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [applicationRef, setApplicationRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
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
  });

  const selectedCourse = courses.find((c) => c.id === form.selectedCourseId) || courses[0];

  const handleDocFileChange = async (
    key: 'photoFile' | 'idProofFile' | 'eduCertFile',
    file?: File
  ) => {
    if (!file) return;
    if (instituteConfig.cloudinaryCloudName && instituteConfig.cloudinaryUploadPreset) {
      setUploadingKey(key);
      try {
        const secureUrl = await uploadToCloudinary(
          file,
          instituteConfig.cloudinaryCloudName,
          instituteConfig.cloudinaryUploadPreset,
          'auto'
        );
        setForm((prev) => ({ ...prev, [key]: secureUrl }));
        showToast(`${file.name} uploaded to Cloudinary.`);
      } catch (err) {
        setForm((prev) => ({ ...prev, [key]: file.name }));
        showToast(err instanceof Error ? err.message : 'Saved filename locally.');
      } finally {
        setUploadingKey(null);
      }
    } else {
      setForm((prev) => ({ ...prev, [key]: file.name }));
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
      });
      if (ok) {
        setApplicationRef(
          `IFDA-ADM-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`
        );
        setSubmitted(true);
        showToast('Admission Form submitted successfully!');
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
        <SubPageHeader title="Admission Confirmed" onBack={() => navigate('my-courses')} />
        <div className="px-5 py-10 max-w-md mx-auto text-center">
          <div className="w-16 h-16 rounded-full bg-[#F9E4EF] text-[#A50050] flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-bold text-[#181818]">Admission Submitted!</h1>
          <p className="text-sm text-[#555] mt-2 leading-relaxed">
            Congratulations <span className="font-semibold text-[#181818]">{form.fullName}</span>!
            Your enrollment for{' '}
            <span className="font-semibold text-[#A50050]">{selectedCourse.name}</span> has been
            confirmed and added to your learning dashboard.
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
              <span className="text-[#666]">Duration</span>
              <span className="font-semibold text-[#181818]">{selectedCourse.duration}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#666]">Admission Registration</span>
              <span className="font-bold text-[#A50050] tabular-nums">
                ₹{selectedCourse.admissionFee.toLocaleString()}/- (Paid)
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => navigate('my-courses')}
              className="w-full py-3.5 rounded-xl bg-[#A50050] text-white text-sm font-semibold shadow-md"
            >
              Open My Courses
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="w-full py-3 rounded-xl bg-[#F9E4EF] text-[#A50050] text-sm font-semibold"
            >
              Back to Home Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const stepLabels = ['Personal', 'Contact', 'Education', 'Documents', 'Course'];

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
              <h2 className="text-base font-bold text-[#181818]">Step 5: Course &amp; Fee Summary</h2>
              <div>
                <label className="block text-xs font-semibold mb-1">Selected Course</label>
                <select
                  value={form.selectedCourseId}
                  onChange={(e) => setForm({ ...form, selectedCourseId: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm bg-white focus:outline-none focus:border-[#A50050]"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.duration})
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-2xl bg-[#F9E4EF]/65 border border-[#A50050]/20 p-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#555]">Course Duration</span>
                  <span className="font-semibold text-[#181818]">{selectedCourse.duration}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#555]">Total Course Fees</span>
                  <span className="font-semibold text-[#181818] tabular-nums">
                    {selectedCourse.feesFormatted}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#A50050]/15">
                  <span className="font-semibold text-[#181818]">Admission Registration Fee</span>
                  <span className="font-extrabold text-[#A50050] tabular-nums">
                    ₹{selectedCourse.admissionFee.toLocaleString()}/-
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs text-[#555] bg-[#FAF7F9] p-3 rounded-xl border border-black/[0.06]">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#A50050] shrink-0" />
                  <span>
                    {firebaseUser
                      ? 'Signed in: Your admission will sync directly with IFDA Admin.'
                      : 'Sign in inside the app to submit your admission directly to IFDA Admin.'}
                  </span>
                </div>
                {!firebaseUser && (
                  <button
                    type="button"
                    onClick={() => navigate('login')}
                    className="px-3 py-1.5 rounded-lg bg-[#181818] text-white font-semibold whitespace-nowrap shrink-0"
                  >
                    Sign In
                  </button>
                )}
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
