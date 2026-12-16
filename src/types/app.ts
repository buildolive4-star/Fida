export type ScreenId =
  | 'splash'
  | 'login'
  | 'register'
  | 'home'
  | 'all-courses'
  | 'course-details'
  | 'admission-form'
  | 'my-courses'
  | 'course-learning'
  | 'lesson-player'
  | 'live-classes'
  | 'study-materials'
  | 'pdf-viewer'
  | 'online-tests'
  | 'exam-interface'
  | 'exam-result'
  | 'events'
  | 'event-details'
  | 'event-registration'
  | 'certificates'
  | 'certificate-preview'
  | 'support'
  | 'support-ticket'
  | 'notifications'
  | 'my-profile'
  | 'edit-profile'
  | 'my-payments'
  | 'attendance'
  | 'fashion-portfolio'
  | 'shop'
  | 'sloper'
  | 'chalkboard'
  | 'settings'
  | 'admin-gate'
  | 'admin-dashboard';

export type BottomTabId =
  | 'home'
  | 'my-courses'
  | 'events'
  | 'certificates'
  | 'support'
  | 'my-profile';

export type AdminRole = 'none' | 'main-admin' | 'co-admin';

export type CoAdminPermission =
  | 'courses'
  | 'live-classes'
  | 'materials'
  | 'exams'
  | 'events'
  | 'admissions'
  | 'shop'
  | 'support';

export interface RouteState {
  screen: ScreenId;
  params?: Record<string, string>;
}

export interface HeroSlide {
  id: string;
  badge: string;
  headingPrefix: string;
  headingBrand: string;
  subheading: string;
  ctaLabel: string;
  image: string;
  targetScreen: ScreenId;
  imageOnly?: boolean;
}

export interface CourseLesson {
  id: string;
  dayNumber?: number;
  title: string;
  duration: string;
  description: string;
  videoTopics: string[];
  notesFilename: string;
  videoUrl?: string;
  notesUrl?: string;
}

export interface CourseDiscussionPost {
  id: string;
  courseId: string;
  courseName: string;
  userId: string;
  studentName: string;
  text: string;
  reply?: string;
  repliedBy?: string;
  createdAtLabel: string;
}

export interface CourseModule {
  id: string;
  number: number;
  title: string;
  lessons: CourseLesson[];
}

export interface FacultyInfo {
  name: string;
  role: string;
  experience: string;
  qualification: string;
  photo: string;
}

export interface CourseItem {
  id: string;
  shortCode: string;
  name: string;
  homeDisplayName: string;
  category:
    | 'Fashion Design'
    | 'Boutique Management'
    | 'Dress Making'
    | 'Textile Design'
    | 'Interior Design';
  duration: string;
  fees: number;
  feesFormatted: string;
  admissionFee: number;
  installmentsCount?: number;
  rating: number;
  studentsCount: number;
  mode: 'Online / Offline / Hybrid' | 'Offline / Hybrid' | 'Online / Hybrid';
  certificateType: string;
  image: string;
  featuredOnHome: boolean;
  description: string;
  highlights: string[];
  faculty: FacultyInfo;
  modules: CourseModule[];
  syllabusPdfUrl?: string;
  syllabusPdfTitle?: string;
  isPublished?: boolean;
}

export interface EnrolledCourse {
  id?: string;
  userId?: string;
  studentName?: string;
  courseId: string;
  enrolledDate: string;
  status: 'ongoing' | 'completed';
  completedLessonIds: string[];
  totalLessons: number;
  batchCode: string;
  nextClassText: string;
}

export interface LiveClassItem {
  id: string;
  title: string;
  courseName: string;
  faculty: string;
  facultyPhoto: string;
  date: string;
  time: string;
  duration: string;
  status: 'upcoming' | 'live' | 'recorded';
  attendees: number;
  thumbnail: string;
  topicSummary: string;
  deliveryMode?: 'webrtc' | 'zoom' | 'recording';
  zoomLink?: string;
  recordingUrl?: string;
  webrtcRoomId?: string;
  isPaid?: boolean;
  price?: number;
  isPublished?: boolean;
}

export interface StudyMaterialItem {
  id: string;
  title: string;
  category:
    | 'Fashion Design'
    | 'Textile Design'
    | 'Pattern Making'
    | 'Garment Construction'
    | 'Fashion Illustration';
  fileType: 'PDF';
  pages: number;
  fileSize: string;
  fileName: string;
  pdfUrl?: string;
  updatedAt: string;
  author: string;
  previewSections: { heading: string; body: string }[];
  isPublished?: boolean;
}

export interface ExamQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface OnlineTestItem {
  id: string;
  title: string;
  courseName: string;
  status: 'available' | 'upcoming' | 'completed';
  questionsCount: number;
  durationMinutes: number;
  passingPercent: number;
  scheduledDate?: string;
  questions: ExamQuestion[];
  isPublished?: boolean;
}

export interface ExamResultRecord {
  id?: string;
  userId?: string;
  studentName?: string;
  testId: string;
  testTitle: string;
  totalQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  unanswered: number;
  marksObtained: number;
  totalMarks: number;
  percentage: number;
  passed: boolean;
  submittedAt: string;
  selectedAnswers?: Record<string, number>;
}

export interface FashionEvent {
  id: string;
  name: string;
  subtitle: string;
  date: string;
  time: string;
  location: string;
  venue: string;
  fee: number;
  feeLabel: string;
  organizer: string;
  status: 'upcoming' | 'past';
  featuredOnHome?: boolean;
  banner: string;
  description: string;
  highlights: string[];
  gallery: string[];
  isPublished?: boolean;
}

export interface EventRegistrationRecord {
  id?: string;
  userId?: string;
  eventId: string;
  passId: string;
  participantName: string;
  phone?: string;
  category: string;
  registeredAt: string;
}

export interface CertificateRecord {
  id: string;
  userId?: string;
  certificateNo: string;
  courseName: string;
  studentName: string;
  completionDate: string;
  grade: string;
  status: 'Verified';
  directorName: string;
  credentialHash: string;
}

export interface SupportTicket {
  id: string;
  userId?: string;
  studentName?: string;
  studentEmail?: string;
  subject: string;
  category: 'Academics' | 'Admissions & Fees' | 'Live Classes' | 'Certificates' | 'Technical';
  description: string;
  status: 'Open' | 'In Progress' | 'Resolved';
  createdAt: string;
  reply?: string;
  attachmentName?: string;
}

export interface NotificationItem {
  id: string;
  userId?: string;
  audience?: 'all' | 'user';
  category: 'Courses' | 'Payments' | 'Events' | 'Exams';
  title: string;
  description: string;
  date: string;
  read: boolean;
  targetScreen?: ScreenId;
}

export interface StudentProfile {
  uid?: string;
  name: string;
  studentId: string;
  email: string;
  phone: string;
  dob: string;
  gender: string;
  fatherName: string;
  motherName: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  qualification: string;
  batch: string;
  photo: string;
  activeSessionId?: string;
  activeDeviceLabel?: string;
}

export interface PaymentRecord {
  id: string;
  userId?: string;
  studentName?: string;
  courseId?: string;
  receiptNo: string;
  title: string;
  amount: number;
  date: string;
  method: string;
  status: 'Paid' | 'Pending';
  installmentNumber?: number;
  installmentsTotal?: number;
  utrNumber?: string;
  paymentScreenshotUrl?: string;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  subject: string;
  mode: 'Studio' | 'Live Online';
  status: 'Present' | 'Absent' | 'Late';
}

export interface PortfolioWork {
  id: string;
  userId?: string;
  title: string;
  category: string;
  season: string;
  fabricNote: string;
  image: string;
  createdAt: string;
}

export interface AppSettings {
  pushNotifications: boolean;
  classReminders: boolean;
  wifiOnlyDownloads: boolean;
  videoQuality: 'Auto (HD)' | '1080p Full HD' | '720p Data Saver';
  mobileFrameMode: boolean;
}

export interface CoAdminRecord {
  id: string;
  name: string;
  usernameKey: string;
  passHash: string;
  active: boolean;
  permissions: CoAdminPermission[];
  createdBy: string;
  createdAtLabel?: string;
}

export interface AdminSessionInfo {
  role: AdminRole;
  name: string;
  email: string;
  coAdminId?: string;
  permissions: CoAdminPermission[];
}

export type PaymentGatewayProvider = 'razorpay' | 'upi-only';

export interface PromoOfferTimelineStep {
  label: string;
  date: string;
  detail: string;
}

export interface PromoOfferConfig {
  enabled: boolean;
  offerType: 'Competition' | 'Entrance Test' | 'Special Offer';
  badge: string;
  title: string;
  subtitle: string;
  bannerImage: string;
  feeAmount: number;
  ctaLabel: string;
  registrationCloseIso: string;
  registrationCloseLabel: string;
  timeline: PromoOfferTimelineStep[];
  prizesHeadline: string;
  prizesSummary: string;
  aboutText: string;
  rulesText: string;
  targetScreen?: ScreenId;
}

export interface OfferRegistrationRecord {
  id: string;
  userId: string;
  offerTitle: string;
  offerType: string;
  fullName: string;
  mobile: string;
  state: string;
  email?: string;
  note?: string;
  feeAmount: number;
  utrNumber?: string;
  status: 'Submitted' | 'Confirmed' | 'Contacted';
  createdAtLabel: string;
}

export interface InstituteConfig {
  id: string;
  cloudinaryCloudName: string;
  cloudinaryUploadPreset: string;
  institutePhone: string;
  instituteWhatsApp: string;
  instituteEmail: string;
  supportHours: string;
  instituteAddress: string;
  directorName: string;
  upiId: string;
  paymentQrUrl: string;
  paymentNote: string;
  paymentGatewayProvider?: PaymentGatewayProvider;
  paymentServerUrl?: string;
  paymentDisplayName?: string;
  paymentOnlineEnabled?: boolean;
  heroSlides: HeroSlide[];
  promoOffer?: PromoOfferConfig;
  isPublic: boolean;
}

export interface AdmissionRecord {
  id: string;
  userId: string;
  courseId: string;
  courseName: string;
  fullName: string;
  fatherName: string;
  motherName: string;
  dob: string;
  gender: string;
  mobile: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  qualification: string;
  schoolCollege: string;
  passingYear: string;
  percentage: string;
  photoFile: string;
  idProofFile: string;
  eduCertFile: string;
  admissionFee: number;
  paymentPlan?: 'full' | 'installment';
  installmentsTotal?: number;
  amountPaidNow?: number;
  paymentMethod?: string;
  utrNumber?: string;
  paymentScreenshotUrl?: string;
  status: 'Submitted' | 'Approved' | 'Rejected';
  createdAtLabel?: string;
}

export interface ShopProduct {
  id: string;
  name: string;
  category: 'Design Kits' | 'Fabrics & Tools' | 'Books & Guides' | 'Apparel & Merch' | 'Accessories';
  price: number;
  mrp?: number;
  description: string;
  image: string;
  inStock: boolean;
  isPublished?: boolean;
}

export interface ShopOrder {
  id: string;
  userId: string;
  studentName: string;
  productId: string;
  productName: string;
  productImage: string;
  quantity: number;
  totalAmount: number;
  shippingAddress: string;
  phone: string;
  paymentMethod: 'UPI' | 'Cash on Delivery';
  utrNumber?: string;
  paymentScreenshotUrl?: string;
  status: 'Pending' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Cancelled';
  orderedAtLabel: string;
}

export type ChalkboardCategory =
  | 'Kurti Drafting'
  | 'Blouse & Choli'
  | 'Sleeve & Collar'
  | 'Salwar & Bottom'
  | 'Lehenga & Gown'
  | 'Pattern Basics';

export interface ChalkboardVideoItem {
  id: string;
  title: string;
  category: ChalkboardCategory;
  duration: string;
  instructor: string;
  description: string;
  videoUrl: string;
  posterUrl?: string;
  stepsSummary?: string[];
  isPublished?: boolean;
  createdAtLabel?: string;
  isBuiltIn?: boolean;
}
