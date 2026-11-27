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
  | 'settings';

export type BottomTabId =
  | 'home'
  | 'my-courses'
  | 'events'
  | 'certificates'
  | 'support'
  | 'my-profile';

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
}

export interface CourseLesson {
  id: string;
  title: string;
  duration: string;
  description: string;
  videoTopics: string[];
  notesFilename: string;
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
}

export interface EnrolledCourse {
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
  updatedAt: string;
  author: string;
  previewSections: { heading: string; body: string }[];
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
}

export interface ExamResultRecord {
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
  selectedAnswers: Record<string, number>;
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
}

export interface EventRegistrationRecord {
  eventId: string;
  passId: string;
  participantName: string;
  category: string;
  registeredAt: string;
}

export interface CertificateRecord {
  id: string;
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
  category: 'Courses' | 'Payments' | 'Events' | 'Exams';
  title: string;
  description: string;
  date: string;
  read: boolean;
  targetScreen?: ScreenId;
}

export interface StudentProfile {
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
}

export interface PaymentRecord {
  id: string;
  receiptNo: string;
  title: string;
  amount: number;
  date: string;
  method: string;
  status: 'Paid' | 'Pending';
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
