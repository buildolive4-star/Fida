import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile as updateFirebaseProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AdminRole,
  AdminSessionInfo,
  AdmissionRecord,
  AppSettings,
  AttendanceRecord,
  BottomTabId,
  CertificateRecord,
  ChalkboardVideoItem,
  CoAdminPermission,
  CoAdminRecord,
  CourseDiscussionPost,
  CourseItem,
  EnrolledCourse,
  EventRegistrationRecord,
  ExamResultRecord,
  FashionEvent,
  HeroSlide,
  InstituteConfig,
  LiveClassItem,
  NotificationItem,
  OfferRegistrationRecord,
  OnlineTestItem,
  PaymentRecord,
  PortfolioWork,
  PromoOfferConfig,
  RouteState,
  ScreenId,
  ShopOrder,
  ShopProduct,
  StudentProfile,
  StudyMaterialItem,
  SupportTicket,
} from '../types/app';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  hashCoAdminPassword,
  MAIN_ADMIN_EMAIL,
  makeSafeDocId,
  normalizeCoAdminKey,
  OperationType,
} from '../firebase';
import {
  DEFAULT_CLOUDINARY_CLOUD_NAME,
  DEFAULT_CLOUDINARY_UPLOAD_PRESET,
} from '../utils/cloudinary';
import {
  DEFAULT_IFDA_PAYMENT_DISPLAY_NAME,
  DEFAULT_IFDA_PAYMENT_SERVER,
  fetchIfdaUserPayments,
  IfdaServerPaymentRecord,
  sanitizePaymentServerUrl,
  setRuntimePaymentGatewayConfig,
} from '../utils/paymentApi';

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  needsProviderEnable?: boolean;
}

interface AppContextValue {
  route: RouteState;
  history: RouteState[];
  navigate: (screen: ScreenId, params?: Record<string, string>) => void;
  goBack: () => void;
  activeTab: BottomTabId;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Firebase In-App Auth & Admin Session
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  isLoggedIn: boolean;
  loginWithEmail: (email: string, password: string) => Promise<AuthActionResult>;
  registerWithEmail: (
    name: string,
    phone: string,
    email: string,
    password: string
  ) => Promise<AuthActionResult>;
  resetPasswordByEmail: (email: string) => Promise<AuthActionResult>;
  changeOwnPassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<AuthActionResult>;
  signInWithGoogle: () => Promise<FirebaseUser | null>;
  logout: () => Promise<void>;

  adminRole: AdminRole;
  adminSession: AdminSessionInfo | null;
  loginMainAdminWithPassword: (
    password: string,
    isFirstTimeSetup?: boolean
  ) => Promise<AuthActionResult>;
  loginAsMainAdminWithGoogle: () => Promise<AuthActionResult>;
  loginAsCoAdmin: (name: string, password: string) => Promise<AuthActionResult>;
  exitAdminPanel: () => void;
  logoutAdminSession: () => Promise<void>;

  // 100% Live Firestore Catalog Data (Zero prototype/demo fallback)
  courses: CourseItem[];
  liveClasses: LiveClassItem[];
  studyMaterials: StudyMaterialItem[];
  onlineTests: OnlineTestItem[];
  events: FashionEvent[];
  shopProducts: ShopProduct[];
  chalkboardVideos: ChalkboardVideoItem[];
  instituteConfig: InstituteConfig;
  catalogLoaded: boolean;

  // Student Profile & Learning Data
  profile: StudentProfile;
  updateProfile: (updated: Partial<StudentProfile>) => Promise<void>;
  enrolledCourses: EnrolledCourse[];
  enrollInCourse: (
    courseId: string,
    applicantName?: string,
    admissionDetails?: Partial<AdmissionRecord>
  ) => Promise<boolean>;
  toggleLessonComplete: (courseId: string, lessonId: string) => Promise<void>;

  remindedClassIds: string[];
  toggleClassReminder: (classId: string) => void;
  bookmarkedMaterialIds: string[];
  toggleMaterialBookmark: (materialId: string) => void;

  examResults: ExamResultRecord[];
  saveExamResult: (result: ExamResultRecord) => Promise<void>;

  registeredEvents: EventRegistrationRecord[];
  registerForEvent: (
    eventId: string,
    participantName: string,
    category: string,
    phone?: string
  ) => Promise<EventRegistrationRecord | null>;

  certificates: CertificateRecord[];
  tickets: SupportTicket[];
  createTicket: (
    ticket: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>
  ) => Promise<SupportTicket | null>;

  notifications: NotificationItem[];
  unreadCount: number;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;

  payments: PaymentRecord[];
  verifiedServerPayments: IfdaServerPaymentRecord[];
  registerVerifiedServerPayment: (rec: IfdaServerPaymentRecord) => void;
  isServerPaymentVerified: (keyOrPaymentId?: string) => boolean;
  submitInstallmentPayment: (
    paymentId: string,
    method: string,
    utrNumber: string,
    screenshotUrl?: string
  ) => Promise<boolean>;
  submitLiveClassPayment: (
    liveClass: LiveClassItem,
    method: string,
    utrNumber: string,
    screenshotUrl?: string,
    options?: { silentSuccessToast?: boolean; serverPaymentVerified?: boolean }
  ) => Promise<boolean>;
  myShopOrders: ShopOrder[];
  placeShopOrder: (order: {
    product: ShopProduct;
    quantity: number;
    studentName: string;
    studentPhone: string;
    shippingAddress: string;
    paymentMethod: 'UPI' | 'Cash on Delivery';
    utrNumber?: string;
    paymentScreenshotUrl?: string;
  }) => Promise<ShopOrder | null>;
  attendance: AttendanceRecord[];
  portfolio: PortfolioWork[];
  addPortfolioWork: (work: Omit<PortfolioWork, 'id' | 'createdAt'>) => Promise<boolean>;
  courseDiscussions: CourseDiscussionPost[];
  addCourseDiscussion: (
    courseId: string,
    courseName: string,
    text: string
  ) => Promise<boolean>;
  replyCourseDiscussion: (postId: string, reply: string) => Promise<void>;
  deleteCourseDiscussion: (postId: string) => Promise<void>;
  myOfferRegistrations: OfferRegistrationRecord[];
  allOfferRegistrations: OfferRegistrationRecord[];
  submitOfferRegistration: (reg: {
    offerTitle: string;
    offerType: string;
    fullName: string;
    mobile: string;
    state: string;
    email?: string;
    note?: string;
    feeAmount: number;
    utrNumber?: string;
  }) => Promise<OfferRegistrationRecord | null>;
  updateOfferRegistrationStatus: (
    regId: string,
    status: OfferRegistrationRecord['status']
  ) => Promise<void>;
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => void;

  // Admin Collections & Actions
  coAdmins: CoAdminRecord[];
  allAdmissions: AdmissionRecord[];
  allPayments: PaymentRecord[];
  allShopOrders: ShopOrder[];
  allTickets: SupportTicket[];
  allStudents: StudentProfile[];
  allCertificates: CertificateRecord[];
  allEventRegistrations: EventRegistrationRecord[];

  createCoAdmin: (
    name: string,
    password: string,
    permissions: CoAdminPermission[]
  ) => Promise<{ ok: boolean; error?: string }>;
  toggleCoAdminActive: (coAdmin: CoAdminRecord) => Promise<void>;
  resetCoAdminPassword: (coAdmin: CoAdminRecord, newPassword: string) => Promise<void>;
  deleteCoAdmin: (coAdminId: string) => Promise<void>;

  saveCourse: (course: CourseItem, isNew?: boolean) => Promise<void>;
  deleteCourse: (courseId: string) => Promise<void>;

  saveLiveClass: (cls: LiveClassItem, isNew?: boolean) => Promise<LiveClassItem | null>;
  deleteLiveClass: (classId: string) => Promise<void>;

  saveStudyMaterial: (mat: StudyMaterialItem, isNew?: boolean) => Promise<void>;
  deleteStudyMaterial: (materialId: string) => Promise<void>;

  saveOnlineTest: (test: OnlineTestItem, isNew?: boolean) => Promise<void>;
  deleteOnlineTest: (testId: string) => Promise<void>;

  saveEvent: (ev: FashionEvent, isNew?: boolean) => Promise<void>;
  deleteEvent: (eventId: string) => Promise<void>;

  saveShopProduct: (prod: ShopProduct, isNew?: boolean) => Promise<void>;
  deleteShopProduct: (productId: string) => Promise<void>;
  saveChalkboardVideo: (video: ChalkboardVideoItem, isNew?: boolean) => Promise<void>;
  deleteChalkboardVideo: (videoId: string) => Promise<void>;
  updateShopOrderStatus: (orderId: string, status: ShopOrder['status']) => Promise<void>;
  updatePaymentStatus: (paymentId: string, status: PaymentRecord['status']) => Promise<void>;

  updateAdmissionStatus: (admissionId: string, status: AdmissionRecord['status']) => Promise<void>;
  replySupportTicket: (
    ticketId: string,
    reply: string,
    status: SupportTicket['status']
  ) => Promise<void>;
  issueCertificate: (cert: Omit<CertificateRecord, 'id' | 'status'>) => Promise<void>;
  sendBroadcastNotification: (notif: {
    category: NotificationItem['category'];
    title: string;
    description: string;
    targetScreen?: ScreenId;
  }) => Promise<void>;
  saveInstituteConfig: (cfg: Partial<InstituteConfig>) => Promise<void>;
  resetStudentDeviceSession: (studentUid: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const STORAGE_KEY = 'ifda_student_prefs_v3';

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed[key] !== undefined ? parsed[key] : fallback;
  } catch {
    return fallback;
  }
}

export function getActiveTabForScreen(screen: ScreenId): BottomTabId {
  switch (screen) {
    case 'home':
    case 'all-courses':
    case 'course-details':
    case 'admission-form':
    case 'live-classes':
    case 'study-materials':
    case 'pdf-viewer':
    case 'online-tests':
    case 'exam-interface':
    case 'exam-result':
    case 'notifications':
    case 'shop':
    case 'sloper':
      return 'home';
    case 'my-courses':
    case 'course-learning':
    case 'lesson-player':
      return 'my-courses';
    case 'events':
    case 'event-details':
    case 'event-registration':
      return 'events';
    case 'certificates':
    case 'certificate-preview':
      return 'certificates';
    case 'support':
    case 'support-ticket':
      return 'support';
    case 'my-profile':
    case 'edit-profile':
    case 'my-payments':
    case 'attendance':
    case 'fashion-portfolio':
    case 'settings':
      return 'my-profile';
    default:
      return 'home';
  }
}

const ALL_PERMISSIONS: CoAdminPermission[] = [
  'courses',
  'live-classes',
  'materials',
  'exams',
  'events',
  'admissions',
  'support',
  'shop',
];

const DEFAULT_CONFIG: InstituteConfig = {
  id: 'settings',
  cloudinaryCloudName: DEFAULT_CLOUDINARY_CLOUD_NAME,
  cloudinaryUploadPreset: DEFAULT_CLOUDINARY_UPLOAD_PRESET,
  institutePhone: '+91 97206 90868',
  instituteWhatsApp: '919720690868',
  instituteEmail: 'help@ifda.in',
  supportHours: 'Mon–Sat, 9 AM – 7 PM',
  instituteAddress: 'IFDA – Institute of Fashion Design & Art',
  directorName: 'Mr. Saim Khan',
  upiId: '',
  paymentQrUrl: '',
  paymentNote: 'Pay via UPI / QR Code and enter your 12-digit UTR / Transaction ID below.',
  paymentGatewayProvider: 'razorpay',
  paymentServerUrl: DEFAULT_IFDA_PAYMENT_SERVER,
  paymentDisplayName: DEFAULT_IFDA_PAYMENT_DISPLAY_NAME,
  paymentOnlineEnabled: true,
  heroSlides: [],
  isPublic: true,
};

const EMPTY_PROFILE: StudentProfile = {
  name: 'Guest Student',
  studentId: 'Not Signed In',
  email: '',
  phone: '',
  dob: '',
  gender: '',
  fatherName: '',
  motherName: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  qualification: '',
  batch: '',
  photo: '',
};

function getFirebaseErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err) {
    return String((err as { code?: unknown }).code || '');
  }
  return '';
}

function mapFirebaseAuthError(err: unknown, fallback: string): AuthActionResult {
  const code = getFirebaseErrorCode(err);
  if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
    return {
      ok: false,
      needsProviderEnable: true,
      error:
        'In-app Email/Password sign-in is not enabled yet in Firebase Console. Enable Email/Password in Firebase Authentication → Sign-in method.',
    };
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
    return { ok: false, error: 'Incorrect email or password. Please check and try again.' };
  }
  if (code === 'auth/user-not-found') {
    return { ok: false, error: 'No account found with this email address.' };
  }
  if (code === 'auth/email-already-in-use') {
    return { ok: false, error: 'An account already exists with this email. Please sign in instead.' };
  }
  if (code === 'auth/weak-password') {
    return { ok: false, error: 'Password is too weak. Please use at least 6 characters.' };
  }
  if (code === 'auth/invalid-email' || code === 'auth/missing-email') {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return {
      ok: false,
      error: `Google Sign-In is not enabled on "${host}". Use Email & Password login inside the app (or tap "Send Password Setup / Reset Link" to set a password for your email).`,
    };
  }
  if (code === 'auth/requires-recent-login') {
    return {
      ok: false,
      error: 'For security, please sign out and sign back in before changing your password.',
    };
  }
  if (code === 'auth/too-many-requests') {
    return { ok: false, error: 'Too many attempts. Please wait a minute and try again.' };
  }
  if (code === 'auth/network-request-failed') {
    return { ok: false, error: 'Network error. Check your internet connection and retry.' };
  }
  return {
    ok: false,
    error: err instanceof Error ? err.message : fallback,
  };
}

function isUserVerifiedInApp(user: FirebaseUser): boolean {
  if (user.isAnonymous) return false;
  if (user.emailVerified) return true;
  return user.providerData.some((p) => p.providerId === 'password');
}

const DEVICE_SESSION_STORAGE_KEY = 'ifda_active_session_id';

function createSessionToken(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `sess_${Date.now().toString(36)}_${rand}`;
}

function getDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'IFDA Device';
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua)) return 'Android App / Browser';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iPhone / iOS Device';
  if (/Mac/i.test(ua)) return 'Mac Browser';
  if (/Windows/i.test(ua)) return 'Windows Browser';
  return 'Web Browser';
}

function getStoredSessionToken(uid: string): string {
  try {
    return localStorage.getItem(`${DEVICE_SESSION_STORAGE_KEY}_${uid}`) || '';
  } catch {
    return '';
  }
}

function setStoredSessionToken(uid: string, token: string): void {
  try {
    if (token) {
      localStorage.setItem(`${DEVICE_SESSION_STORAGE_KEY}_${uid}`, token);
    } else {
      localStorage.removeItem(`${DEVICE_SESSION_STORAGE_KEY}_${uid}`);
    }
  } catch {
    // ignore storage errors
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [history, setHistory] = useState<RouteState[]>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const hash = window.location.hash.toLowerCase();
      if (params.get('admin') === '1' || hash === '#admin' || hash === '#/admin') {
        try {
          const cleanUrl = `${window.location.pathname}`;
          window.history.replaceState({}, '', cleanUrl);
        } catch {
          // ignore history errors
        }
        return [{ screen: 'admin-gate' }];
      }
    }
    return [{ screen: 'splash' }];
  });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [adminSession, setAdminSession] = useState<AdminSessionInfo | null>(null);

  // 100% Live Firestore Catalog State (Zero prototype fallback)
  const [fsCourses, setFsCourses] = useState<CourseItem[]>([]);
  const [fsLiveClasses, setFsLiveClasses] = useState<LiveClassItem[]>([]);
  const [fsMaterials, setFsMaterials] = useState<StudyMaterialItem[]>([]);
  const [fsTests, setFsTests] = useState<OnlineTestItem[]>([]);
  const [fsEvents, setFsEvents] = useState<FashionEvent[]>([]);
  const [fsShopProducts, setFsShopProducts] = useState<ShopProduct[]>([]);
  const [fsChalkboardVideos, setFsChalkboardVideos] = useState<ChalkboardVideoItem[]>([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [instituteConfig, setInstituteConfig] = useState<InstituteConfig>(DEFAULT_CONFIG);

  // Clean Empty User Data State (populated ONLY by real user actions & Firestore)
  const [profile, setProfile] = useState<StudentProfile>(EMPTY_PROFILE);
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([]);
  const [examResults, setExamResults] = useState<ExamResultRecord[]>([]);
  const [registeredEvents, setRegisteredEvents] = useState<EventRegistrationRecord[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [personalNotifs, setPersonalNotifs] = useState<NotificationItem[]>([]);
  const [broadcastNotifs, setBroadcastNotifs] = useState<NotificationItem[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [verifiedServerPayments, setVerifiedServerPayments] = useState<
    IfdaServerPaymentRecord[]
  >([]);
  const [myShopOrders, setMyShopOrders] = useState<ShopOrder[]>([]);
  const [attendance] = useState<AttendanceRecord[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioWork[]>([]);
  const [courseDiscussions, setCourseDiscussions] = useState<CourseDiscussionPost[]>([]);
  const [myOfferRegistrations, setMyOfferRegistrations] = useState<OfferRegistrationRecord[]>([]);

  // Admin datasets
  const [coAdmins, setCoAdmins] = useState<CoAdminRecord[]>([]);
  const [allAdmissions, setAllAdmissions] = useState<AdmissionRecord[]>([]);
  const [allPayments, setAllPayments] = useState<PaymentRecord[]>([]);
  const [allShopOrders, setAllShopOrders] = useState<ShopOrder[]>([]);
  const [allTickets, setAllTickets] = useState<SupportTicket[]>([]);
  const [allStudents, setAllStudents] = useState<StudentProfile[]>([]);
  const [allCertificates, setAllCertificates] = useState<CertificateRecord[]>([]);
  const [allEventRegistrations, setAllEventRegistrations] = useState<EventRegistrationRecord[]>([]);
  const [allOfferRegistrations, setAllOfferRegistrations] = useState<OfferRegistrationRecord[]>([]);

  // Local device preferences (clean defaults)
  const [remindedClassIds, setRemindedClassIds] = useState<string[]>(() =>
    loadLocal('remindedClassIds', [])
  );
  const [bookmarkedMaterialIds, setBookmarkedMaterialIds] = useState<string[]>(() =>
    loadLocal('bookmarkedMaterialIds', [])
  );
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadLocal('settings', {
      pushNotifications: true,
      classReminders: true,
      wifiOnlyDownloads: false,
      videoQuality: 'Auto (HD)',
      mobileFrameMode: false,
    })
  );

  const toastTimerRef = useRef<number | null>(null);
  const coAdminLoginInFlightRef = useRef<boolean>(false);
  const registrationInFlightRef = useRef<boolean>(false);
  const claimingSessionRef = useRef<boolean>(false);
  const showToast = (msg: string, durationMs = 3200) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), durationMs);
  };

  // Claim single-device session token on users/{uid} (exempts Main Admin & Co-Admin)
  const claimSingleDeviceSession = async (user: FirebaseUser): Promise<string | null> => {
    if (!isUserVerifiedInApp(user)) return null;
    const emailLower = (user.email || '').toLowerCase();
    if (
      emailLower === MAIN_ADMIN_EMAIL.toLowerCase() ||
      emailLower.endsWith('@coadmin.ifda.internal')
    ) {
      return null;
    }

    const token = createSessionToken();
    setStoredSessionToken(user.uid, token);
    claimingSessionRef.current = true;
    try {
      const userRef = doc(db, 'users', user.uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        await updateDoc(userRef, {
          activeSessionId: token,
          activeDeviceLabel: getDeviceLabel().slice(0, 120),
          updatedAt: serverTimestamp(),
        });
      } else {
        const fallbackName =
          user.displayName || (user.email ? user.email.split('@')[0] : 'IFDA Student');
        const newProfile: StudentProfile = {
          ...EMPTY_PROFILE,
          uid: user.uid,
          name: fallbackName.slice(0, 120),
          email: (user.email || '').slice(0, 160),
          studentId: `IFDA-${new Date().getFullYear()}-${user.uid.slice(0, 4).toUpperCase()}`,
          photo: (user.photoURL || '').slice(0, 500),
        };
        await setDoc(userRef, {
          ...newProfile,
          uid: user.uid,
          activeSessionId: token,
          activeDeviceLabel: getDeviceLabel().slice(0, 120),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return token;
    } catch (err) {
      console.warn('Single-device session claim note:', err);
      return null;
    } finally {
      window.setTimeout(() => {
        claimingSessionRef.current = false;
      }, 900);
    }
  };

  // Sync runtime payment gateway configuration whenever instituteConfig updates
  useEffect(() => {
    setRuntimePaymentGatewayConfig({
      serverUrl: instituteConfig.paymentServerUrl || DEFAULT_IFDA_PAYMENT_SERVER,
      provider: instituteConfig.paymentGatewayProvider || 'razorpay',
      displayName: instituteConfig.paymentDisplayName || DEFAULT_IFDA_PAYMENT_DISPLAY_NAME,
      onlineEnabled: instituteConfig.paymentOnlineEnabled !== false,
    });
  }, [
    instituteConfig.paymentServerUrl,
    instituteConfig.paymentGatewayProvider,
    instituteConfig.paymentDisplayName,
    instituteConfig.paymentOnlineEnabled,
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ remindedClassIds, bookmarkedMaterialIds, settings })
      );
    } catch {
      // ignore storage errors
    }
  }, [remindedClassIds, bookmarkedMaterialIds, settings]);

  // 1. Firebase Auth Listener + Automatic Main Admin / Co-Admin Session Detection
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setAdminSession(null);
        setProfile(EMPTY_PROFILE);
        setEnrolledCourses([]);
        setExamResults([]);
        setRegisteredEvents([]);
        setCertificates([]);
        setTickets([]);
        setPersonalNotifs([]);
        setBroadcastNotifs([]);
        setPayments([]);
        setMyShopOrders([]);
        setPortfolio([]);
        setAuthReady(true);
        return;
      }

      const verified = isUserVerifiedInApp(user);
      const isCoAdminInternalAccount = Boolean(user.email?.endsWith('@coadmin.ifda.internal'));

      // Check Main Admin (helpifda@gmail.com)
      const isMain =
        user.email?.toLowerCase() === MAIN_ADMIN_EMAIL.toLowerCase() && verified;

      if (isMain) {
        setAdminSession({
          role: 'main-admin',
          name: user.displayName || 'IFDA Main Admin',
          email: user.email || MAIN_ADMIN_EMAIL,
          permissions: ALL_PERMISSIONS,
        });
      } else if (!coAdminLoginInFlightRef.current) {
        // Check if this UID has an active verified Co-Admin session doc
        try {
          const adminDoc = await getDoc(doc(db, 'admins', user.uid));
          if (coAdminLoginInFlightRef.current) {
            // Co-admin login flow is actively establishing the session; do not clobber it
          } else if (adminDoc.exists()) {
            const d = adminDoc.data();
            setAdminSession({
              role: 'co-admin',
              name: String(d.name || 'Co-Admin'),
              email: String(d.email || user.email || ''),
              coAdminId: String(d.coAdminId || ''),
              permissions: ALL_PERMISSIONS,
            });
            if (isCoAdminInternalAccount) {
              setProfile({
                ...EMPTY_PROFILE,
                uid: user.uid,
                name: String(d.name || 'Co-Admin'),
                studentId: 'CO-ADMIN',
                email: String(d.email || ''),
                batch: 'IFDA Admin Team',
              });
            }
          } else {
            setAdminSession(null);
          }
        } catch {
          if (!coAdminLoginInFlightRef.current) {
            setAdminSession(null);
          }
        }
      }

      // Sync real student profile in users/{uid} (skip internal Co-Admin auth accounts
      // and skip while registerWithEmail is actively creating the new student profile)
      if (!isCoAdminInternalAccount && !registrationInFlightRef.current) {
        try {
          const userRef = doc(db, 'users', user.uid);
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            const d = userSnap.data();
            setProfile({
              uid: user.uid,
              name: String(d.name || user.displayName || 'IFDA Student'),
              studentId: String(d.studentId || `IFDA-2026-${user.uid.slice(0, 4).toUpperCase()}`),
              email: String(d.email || user.email || ''),
              phone: String(d.phone || ''),
              dob: String(d.dob || ''),
              gender: String(d.gender || ''),
              fatherName: String(d.fatherName || ''),
              motherName: String(d.motherName || ''),
              address: String(d.address || ''),
              city: String(d.city || ''),
              state: String(d.state || ''),
              pincode: String(d.pincode || ''),
              qualification: String(d.qualification || ''),
              batch: String(d.batch || ''),
              photo: String(d.photo || user.photoURL || ''),
            });

            // Initialize single-device lock token for existing signed-in students seamlessly
            if (!isMain && verified && !claimingSessionRef.current) {
              const remoteSessionId = String(d.activeSessionId || '');
              const localSessionId = getStoredSessionToken(user.uid);
              if (!remoteSessionId) {
                void claimSingleDeviceSession(user);
              } else if (!localSessionId) {
                setStoredSessionToken(user.uid, remoteSessionId);
              }
            }
          } else if (verified) {
            const fallbackName =
              user.displayName || (user.email ? user.email.split('@')[0] : 'IFDA Student');
            const newProfile: StudentProfile = {
              ...EMPTY_PROFILE,
              uid: user.uid,
              name: fallbackName.slice(0, 120),
              email: (user.email || '').slice(0, 160),
              studentId: `IFDA-${new Date().getFullYear()}-${user.uid.slice(0, 4).toUpperCase()}`,
              photo: (user.photoURL || '').slice(0, 500),
            };
            const initialToken = !isMain ? createSessionToken() : '';
            if (initialToken) setStoredSessionToken(user.uid, initialToken);
            setProfile(newProfile);
            await setDoc(userRef, {
              ...newProfile,
              uid: user.uid,
              ...(initialToken
                ? {
                    activeSessionId: initialToken,
                    activeDeviceLabel: getDeviceLabel().slice(0, 120),
                  }
                : {}),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          console.warn('Profile sync note:', err);
        }
      }

      setAuthReady(true);
    });

    return () => unsub();
  }, []);

  const adminRole: AdminRole = adminSession?.role || 'none';

  // 2. Public Published Catalog Listeners (100% Real Firestore — updates live as Admin saves!)
  useEffect(() => {
    const isAdmin = adminRole !== 'none';
    const unsubs: (() => void)[] = [];

    const coursesQ = isAdmin
      ? collection(db, 'courses')
      : query(collection(db, 'courses'), where('isPublished', '==', true));
    unsubs.push(
      onSnapshot(
        coursesQ,
        (snap) => {
          setFsCourses(snap.docs.map((d) => ({ ...(d.data() as CourseItem), id: d.id })));
          setCatalogLoaded(true);
        },
        (err) => {
          console.warn('Courses listener:', err.message);
          setCatalogLoaded(true);
        }
      )
    );

    const classesQ = isAdmin
      ? collection(db, 'liveClasses')
      : query(collection(db, 'liveClasses'), where('isPublished', '==', true));
    unsubs.push(
      onSnapshot(
        classesQ,
        (snap) => {
          setFsLiveClasses(snap.docs.map((d) => ({ ...(d.data() as LiveClassItem), id: d.id })));
        },
        (err) => console.warn('Live classes listener:', err.message)
      )
    );

    const matsQ = isAdmin
      ? collection(db, 'studyMaterials')
      : query(collection(db, 'studyMaterials'), where('isPublished', '==', true));
    unsubs.push(
      onSnapshot(
        matsQ,
        (snap) => {
          setFsMaterials(
            snap.docs.map((d) => {
              const raw = d.data();
              return {
                ...(raw as StudyMaterialItem),
                id: d.id,
                updatedAt: String(raw.updatedAtLabel || raw.updatedAt || 'Recent'),
              };
            })
          );
        },
        (err) => console.warn('Materials listener:', err.message)
      )
    );

    const testsQ = isAdmin
      ? collection(db, 'onlineTests')
      : query(collection(db, 'onlineTests'), where('isPublished', '==', true));
    unsubs.push(
      onSnapshot(
        testsQ,
        (snap) => {
          setFsTests(snap.docs.map((d) => ({ ...(d.data() as OnlineTestItem), id: d.id })));
        },
        (err) => console.warn('Tests listener:', err.message)
      )
    );

    const eventsQ = isAdmin
      ? collection(db, 'events')
      : query(collection(db, 'events'), where('isPublished', '==', true));
    unsubs.push(
      onSnapshot(
        eventsQ,
        (snap) => {
          setFsEvents(snap.docs.map((d) => ({ ...(d.data() as FashionEvent), id: d.id })));
        },
        (err) => console.warn('Events listener:', err.message)
      )
    );

    const shopQ = isAdmin
      ? collection(db, 'shopProducts')
      : query(collection(db, 'shopProducts'), where('isPublished', '==', true));
    unsubs.push(
      onSnapshot(
        shopQ,
        (snap) => {
          setFsShopProducts(snap.docs.map((d) => ({ ...(d.data() as ShopProduct), id: d.id })));
        },
        (err) => console.warn('Shop products listener:', err.message)
      )
    );

    const chalkboardQ = isAdmin
      ? collection(db, 'chalkboardVideos')
      : query(collection(db, 'chalkboardVideos'), where('isPublished', '==', true));
    unsubs.push(
      onSnapshot(
        chalkboardQ,
        (snap) => {
          const rows = snap.docs.map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              title: String(raw.title || 'Chalkboard Tutorial'),
              category: (raw.category || 'Kurti Drafting') as ChalkboardVideoItem['category'],
              duration: String(raw.duration || '02:00'),
              instructor: String(raw.instructor || 'IFDA Pattern Studio'),
              description: String(raw.description || ''),
              videoUrl: String(raw.videoUrl || ''),
              posterUrl: raw.posterUrl ? String(raw.posterUrl) : undefined,
              stepsSummary: Array.isArray(raw.stepsSummary)
                ? raw.stepsSummary.map((s) => String(s))
                : [],
              isPublished: raw.isPublished !== false,
              createdAtLabel: String(raw.createdAtLabel || 'Recent'),
              _ts: raw.createdAt?.toMillis ? raw.createdAt.toMillis() : 0,
            };
          });
          rows.sort((a, b) => b._ts - a._ts);
          setFsChalkboardVideos(rows.map(({ _ts: _, ...rest }) => rest));
        },
        (err) => console.warn('Chalkboard videos listener:', err.message)
      )
    );

    const configQ = isAdmin
      ? collection(db, 'instituteConfig')
      : query(collection(db, 'instituteConfig'), where('isPublic', '==', true));
    unsubs.push(
      onSnapshot(
        configQ,
        (snap) => {
          const settingsDoc = snap.docs.find((d) => d.id === 'settings') || snap.docs[0];
          if (settingsDoc) {
            const raw = settingsDoc.data();
            setInstituteConfig({
              id: settingsDoc.id,
              cloudinaryCloudName:
                String(raw.cloudinaryCloudName || '').trim() || DEFAULT_CLOUDINARY_CLOUD_NAME,
              cloudinaryUploadPreset:
                String(raw.cloudinaryUploadPreset || '').trim() || DEFAULT_CLOUDINARY_UPLOAD_PRESET,
              institutePhone: String(raw.institutePhone || DEFAULT_CONFIG.institutePhone),
              instituteWhatsApp: String(
                raw.instituteWhatsApp || DEFAULT_CONFIG.instituteWhatsApp || ''
              ),
              instituteEmail: String(raw.instituteEmail || DEFAULT_CONFIG.instituteEmail),
              supportHours: String(raw.supportHours || DEFAULT_CONFIG.supportHours || ''),
              instituteAddress: String(raw.instituteAddress || DEFAULT_CONFIG.instituteAddress || ''),
              directorName: String(raw.directorName || DEFAULT_CONFIG.directorName || 'Director, IFDA'),
              upiId: String(raw.upiId || ''),
              paymentQrUrl: String(raw.paymentQrUrl || ''),
              paymentNote: String(raw.paymentNote || DEFAULT_CONFIG.paymentNote || ''),
              paymentGatewayProvider:
                raw.paymentGatewayProvider === 'upi-only' ? 'upi-only' : 'razorpay',
              paymentServerUrl:
                sanitizePaymentServerUrl(String(raw.paymentServerUrl || '')) ||
                DEFAULT_IFDA_PAYMENT_SERVER,
              paymentDisplayName:
                String(raw.paymentDisplayName || '').trim() || DEFAULT_IFDA_PAYMENT_DISPLAY_NAME,
              paymentOnlineEnabled: raw.paymentOnlineEnabled !== false,
              heroSlides: Array.isArray(raw.heroSlides) ? (raw.heroSlides as HeroSlide[]) : [],
              promoOffer:
                raw.promoOffer && typeof raw.promoOffer === 'object'
                  ? (raw.promoOffer as PromoOfferConfig)
                  : undefined,
              isPublic: Boolean(raw.isPublic ?? true),
            });
          }
        },
        (err) => console.warn('Config listener:', err.message)
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [adminRole]);

  // 3. Student Private Data Listeners (Only when authenticated — sets exact Firestore state!)
  useEffect(() => {
    if (!authReady || !firebaseUser) {
      setVerifiedServerPayments([]);
      return;
    }
    const uid = firebaseUser.uid;
    const unsubs: (() => void)[] = [];

    // Hydrate cached & server-verified Razorpay payments (non-blocking)
    const cacheKey = `ifda_verified_payments_${uid}`;
    try {
      const cachedRaw = localStorage.getItem(cacheKey);
      if (cachedRaw) {
        const cachedList = JSON.parse(cachedRaw) as IfdaServerPaymentRecord[];
        if (Array.isArray(cachedList) && cachedList.length > 0) {
          setVerifiedServerPayments(cachedList);
        }
      }
    } catch {
      // ignore storage errors
    }

    let cancelled = false;
    firebaseUser
      .getIdToken()
      .then((tok) => fetchIfdaUserPayments(uid, tok))
      .then((list) => {
        if (!cancelled && list.length > 0) {
          setVerifiedServerPayments((prev) => {
            const byId = new Map<string, IfdaServerPaymentRecord>();
            for (const item of list) byId.set(item.paymentId, item);
            for (const item of prev) {
              if (!byId.has(item.paymentId)) byId.set(item.paymentId, item);
            }
            const merged = Array.from(byId.values()).sort(
              (a, b) => (b.verifiedAt || 0) - (a.verifiedAt || 0)
            );
            try {
              localStorage.setItem(cacheKey, JSON.stringify(merged.slice(0, 50)));
            } catch {
              // ignore storage errors
            }
            return merged;
          });
        }
      })
      .catch(() => {});
    unsubs.push(() => {
      cancelled = true;
    });

    unsubs.push(
      onSnapshot(
        query(collection(db, 'enrollments'), where('userId', '==', uid)),
        (snap) => {
          setEnrolledCourses(snap.docs.map((d) => ({ ...(d.data() as EnrolledCourse), id: d.id })));
        },
        (err) => console.warn('Enrollments listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'examResults'), where('userId', '==', uid)),
        (snap) => {
          setExamResults(snap.docs.map((d) => ({ ...(d.data() as ExamResultRecord), id: d.id })));
        },
        (err) => console.warn('Exam results listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'eventRegistrations'), where('userId', '==', uid)),
        (snap) => {
          setRegisteredEvents(
            snap.docs.map((d) => ({ ...(d.data() as EventRegistrationRecord), id: d.id }))
          );
        },
        (err) => console.warn('Event regs listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'certificates'), where('userId', '==', uid)),
        (snap) => {
          setCertificates(snap.docs.map((d) => ({ ...(d.data() as CertificateRecord), id: d.id })));
        },
        (err) => console.warn('Certs listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'tickets'), where('userId', '==', uid)),
        (snap) => {
          setTickets(
            snap.docs.map((d) => {
              const raw = d.data();
              return {
                ...(raw as SupportTicket),
                id: d.id,
                createdAt: String(raw.createdAtLabel || 'Recent'),
              };
            })
          );
        },
        (err) => console.warn('Tickets listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'notifications'), where('userId', '==', uid)),
        (snap) => {
          setPersonalNotifs(
            snap.docs.map((d) => ({ ...(d.data() as NotificationItem), id: d.id }))
          );
        },
        (err) => console.warn('User notifs listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'notifications'), where('audience', '==', 'all')),
        (snap) => {
          setBroadcastNotifs(
            snap.docs.map((d) => ({ ...(d.data() as NotificationItem), id: d.id }))
          );
        },
        (err) => console.warn('Broadcast notifs listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'payments'), where('userId', '==', uid)),
        (snap) => {
          setPayments(snap.docs.map((d) => ({ ...(d.data() as PaymentRecord), id: d.id })));
        },
        (err) => console.warn('Payments listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'shopOrders'), where('userId', '==', uid)),
        (snap) => {
          setMyShopOrders(
            snap.docs.map((d) => {
              const raw = d.data();
              return {
                ...(raw as ShopOrder),
                id: d.id,
                orderedAtLabel: String(raw.orderedAtLabel || raw.createdAtLabel || 'Recent'),
              };
            })
          );
        },
        (err) => console.warn('Student shop orders listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'portfolio'), where('userId', '==', uid)),
        (snap) => {
          setPortfolio(
            snap.docs.map((d) => {
              const raw = d.data();
              return {
                ...(raw as PortfolioWork),
                id: d.id,
                createdAt: String(raw.createdAtLabel || 'Recent'),
              };
            })
          );
        },
        (err) => console.warn('Portfolio listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'courseDiscussions'),
        (snap) => {
          const rows = snap.docs.map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              courseId: String(raw.courseId || ''),
              courseName: String(raw.courseName || ''),
              userId: String(raw.userId || ''),
              studentName: String(raw.studentName || 'Student'),
              text: String(raw.text || ''),
              reply: raw.reply ? String(raw.reply) : undefined,
              repliedBy: raw.repliedBy ? String(raw.repliedBy) : undefined,
              createdAtLabel: String(raw.createdAtLabel || 'Recent'),
              _ts: raw.createdAt?.toMillis ? raw.createdAt.toMillis() : 0,
            };
          });
          rows.sort((a, b) => b._ts - a._ts);
          setCourseDiscussions(rows.map(({ _ts: _, ...rest }) => rest));
        },
        (err) => console.warn('Course discussions listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'offerRegistrations'), where('userId', '==', uid)),
        (snap) => {
          setMyOfferRegistrations(
            snap.docs.map((d) => {
              const raw = d.data();
              return {
                ...(raw as OfferRegistrationRecord),
                id: d.id,
                createdAtLabel: String(raw.createdAtLabel || 'Recent'),
              };
            })
          );
        },
        (err) => console.warn('My offer registrations listener:', err.message)
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [authReady, firebaseUser]);

  // 3B. Single-Device Student Login Lock Listener (Real-time kickout if another device signs in)
  useEffect(() => {
    if (!authReady || !firebaseUser || adminRole !== 'none') return;
    const emailLower = (firebaseUser.email || '').toLowerCase();
    if (
      emailLower === MAIN_ADMIN_EMAIL.toLowerCase() ||
      emailLower.endsWith('@coadmin.ifda.internal')
    ) {
      return;
    }

    const uid = firebaseUser.uid;
    let kicked = false;
    const unsub = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (kicked || claimingSessionRef.current || !snap.exists()) return;
        const remoteSessionId = String(snap.data()?.activeSessionId || '');
        const localSessionId = getStoredSessionToken(uid);
        if (remoteSessionId && localSessionId && remoteSessionId !== localSessionId) {
          kicked = true;
          try {
            document.querySelectorAll('video').forEach((v) => {
              if (!v.paused) v.pause();
            });
          } catch {
            // ignore
          }
          window.dispatchEvent(new CustomEvent('ifda-security-pause'));
          setStoredSessionToken(uid, '');
          void signOut(auth).catch(() => {});
          setDrawerOpen(false);
          setHistory([{ screen: 'login' }]);
          showToast(
            'Logged out: This account was signed in on another device. Only 1 active device is allowed per student.',
            6000
          );
        }
      },
      (err) => {
        console.warn('Single-device session listener:', err.message);
      }
    );

    return () => unsub();
  }, [authReady, firebaseUser, adminRole]);

  // 4. Admin-Only Collections Listeners
  useEffect(() => {
    if (!authReady || !firebaseUser || adminRole === 'none') {
      setCoAdmins([]);
      setAllAdmissions([]);
      setAllPayments([]);
      setAllShopOrders([]);
      setAllTickets([]);
      setAllStudents([]);
      setAllCertificates([]);
      setAllEventRegistrations([]);
      setAllOfferRegistrations([]);
      return;
    }

    const unsubs: (() => void)[] = [];

    if (adminRole === 'main-admin') {
      unsubs.push(
        onSnapshot(
          collection(db, 'coAdmins'),
          (snap) => {
            setCoAdmins(
              snap.docs.map((d) => {
                const raw = d.data();
                return {
                  id: d.id,
                  name: String(raw.name || ''),
                  usernameKey: String(raw.usernameKey || d.id),
                  passHash: String(raw.passHash || ''),
                  active: Boolean(raw.active),
                  permissions: Array.isArray(raw.permissions)
                    ? (raw.permissions as CoAdminPermission[])
                    : ALL_PERMISSIONS,
                  createdBy: String(raw.createdBy || ''),
                };
              })
            );
          },
          (err) => console.warn('CoAdmins listener:', err.message)
        )
      );
    }

    unsubs.push(
      onSnapshot(
        collection(db, 'admissions'),
        (snap) => {
          setAllAdmissions(snap.docs.map((d) => ({ ...(d.data() as AdmissionRecord), id: d.id })));
        },
        (err) => console.warn('Admin admissions listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'tickets'),
        (snap) => {
          setAllTickets(
            snap.docs.map((d) => {
              const raw = d.data();
              return {
                ...(raw as SupportTicket),
                id: d.id,
                createdAt: String(raw.createdAtLabel || 'Recent'),
              };
            })
          );
        },
        (err) => console.warn('Admin tickets listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'users'),
        (snap) => {
          setAllStudents(snap.docs.map((d) => ({ ...(d.data() as StudentProfile), uid: d.id })));
        },
        (err) => console.warn('Admin students listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'certificates'),
        (snap) => {
          setAllCertificates(
            snap.docs.map((d) => ({ ...(d.data() as CertificateRecord), id: d.id }))
          );
        },
        (err) => console.warn('Admin certs listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'eventRegistrations'),
        (snap) => {
          setAllEventRegistrations(
            snap.docs.map((d) => ({ ...(d.data() as EventRegistrationRecord), id: d.id }))
          );
        },
        (err) => console.warn('Admin event regs listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'payments'),
        (snap) => {
          setAllPayments(snap.docs.map((d) => ({ ...(d.data() as PaymentRecord), id: d.id })));
        },
        (err) => console.warn('Admin payments listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'shopOrders'),
        (snap) => {
          setAllShopOrders(
            snap.docs.map((d) => {
              const raw = d.data();
              return {
                ...(raw as ShopOrder),
                id: d.id,
                orderedAtLabel: String(raw.orderedAtLabel || raw.createdAtLabel || 'Recent'),
              };
            })
          );
        },
        (err) => console.warn('Admin shop orders listener:', err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'offerRegistrations'),
        (snap) => {
          const rows = snap.docs.map((d) => {
            const raw = d.data();
            return {
              ...(raw as OfferRegistrationRecord),
              id: d.id,
              createdAtLabel: String(raw.createdAtLabel || 'Recent'),
              _ts: raw.createdAt?.toMillis ? raw.createdAt.toMillis() : 0,
            };
          });
          rows.sort((a, b) => b._ts - a._ts);
          setAllOfferRegistrations(rows.map(({ _ts: _, ...rest }) => rest));
        },
        (err) => console.warn('Admin offer registrations listener:', err.message)
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [authReady, firebaseUser, adminRole]);

  // 100% Real Firestore Catalog (NO prototype / starter fallback)
  const courses = fsCourses;
  const liveClasses = fsLiveClasses;
  const studyMaterials = fsMaterials;
  const onlineTests = fsTests;
  const events = fsEvents;
  const shopProducts = fsShopProducts;

  const builtInChalkboardVideos: ChalkboardVideoItem[] = [
    {
      id: 'builtin-kurti-drafting-m',
      title: 'A-Line Kurti Pattern Drafting (Size M — Complete 4-Part Guide)',
      category: 'Kurti Drafting',
      duration: '02:32',
      instructor: 'IFDA Pattern Studio',
      description:
        'Step-by-step 9:16 chalkboard drafting for Size M A-Line Kurti: Front Body (42" length, Bust 9.5", Waist 8.5", Hip 10.25", Hem 11.5"), Back Body, 3/4 Sleeve (17"), and Front & Back Neck Facing with cutting margin.',
      videoUrl: `${import.meta.env.BASE_URL}assets/aistudio/VID-20261216-WA0005_3eb3f573.mp4`,
      stepsSummary: [
        '1. Front Body: Fold line 42", Bust 9.5", Waist 8.5", Hip 10.25", Hem 11.5", Neck 3"x6.5", Shoulder 7.25" (slope 1")',
        '2. Back Body: Neck depth 3", Shoulder 7.25", French curve armhole, Side seam + red dashed cutting margin',
        '3. Sleeve (3/4): Length 17", Cap height 5.5", Bicep 6.75", Mohri 10.5" (5.25" half), Cut 2',
        '4. Neck Facing: Trace Front & Back neckline, 2" outer width, fold line + cutting margin',
      ],
      isPublished: true,
      createdAtLabel: 'Official IFDA Chalkboard',
      isBuiltIn: true,
    },
  ];
  const chalkboardVideos: ChalkboardVideoItem[] = [
    ...fsChalkboardVideos,
    ...builtInChalkboardVideos.filter(
      (b) => !fsChalkboardVideos.some((f) => f.id === b.id)
    ),
  ];

  const notifications = [...broadcastNotifs, ...personalNotifs].filter(
    (item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx
  );
  const unreadCount = notifications.filter((n) => !n.read).length;

  const route = history[history.length - 1];
  const activeTab = getActiveTabForScreen(route.screen);

  // Refs for bulletproof phone hardware Back button & browser Back navigation
  const historyRef = useRef<RouteState[]>(history);
  const drawerOpenRef = useRef<boolean>(drawerOpen);
  const isLoggedInRef = useRef<boolean>(Boolean(firebaseUser));
  const lastBackPressRef = useRef<number>(0);

  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  useEffect(() => {
    drawerOpenRef.current = drawerOpen;
  }, [drawerOpen]);

  useEffect(() => {
    isLoggedInRef.current = Boolean(firebaseUser);
  }, [firebaseUser]);

  const navigate = (screen: ScreenId, params?: Record<string, string>) => {
    setDrawerOpen(false);
    setHistory((prev) => {
      const topLevelTabs: ScreenId[] = [
        'home',
        'my-courses',
        'events',
        'certificates',
        'support',
        'my-profile',
      ];
      if (screen === 'home' && !params) {
        return [{ screen: 'home' }];
      }
      if (topLevelTabs.includes(screen) && !params) {
        // Keep 'home' at bottom of stack so pressing phone Back returns to Home before exiting
        return [{ screen: 'home' }, { screen }];
      }
      const next = [...prev, { screen, params }];
      return next.slice(-25);
    });
    try {
      window.history.pushState({ ifda: true, screen }, '');
    } catch {
      // ignore in restricted environments
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBack = () => {
    setHistory((prev) => {
      if (prev.length <= 1) {
        return [{ screen: isLoggedInRef.current ? 'home' : 'login' }];
      }
      return prev.slice(0, -1);
    });
  };

  // Register global Android Capacitor & browser Back button handler
  useEffect(() => {
    const handleHardwareOrBrowserBack = (): boolean => {
      if (drawerOpenRef.current) {
        setDrawerOpen(false);
        return true;
      }

      const currentStack = historyRef.current;
      if (currentStack.length > 1) {
        setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return true;
      }

      const currentScreen = currentStack[0]?.screen;
      const rootScreens: ScreenId[] = ['home', 'login', 'splash'];
      if (currentScreen && !rootScreens.includes(currentScreen)) {
        setHistory([{ screen: isLoggedInRef.current ? 'home' : 'login' }]);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return true;
      }

      // Already on root screen (Home / Login): double-back within 2.2s exits app
      const now = Date.now();
      if (now - lastBackPressRef.current < 2200) {
        return false;
      }
      lastBackPressRef.current = now;
      showToast('Press back again to exit IFDA');
      return true;
    };

    const win = window as Window & { __IFDA_HANDLE_BACK__?: () => boolean };
    win.__IFDA_HANDLE_BACK__ = handleHardwareOrBrowserBack;

    // Seed an initial state entry so browser Back triggers popstate instead of leaving the SPA
    try {
      if (!window.history.state || !window.history.state.ifda) {
        window.history.replaceState({ ifda: true, root: true }, '');
        window.history.pushState({ ifda: true, screen: 'app' }, '');
      }
    } catch {
      // ignore
    }

    const onPopState = () => {
      const handled = handleHardwareOrBrowserBack();
      if (handled) {
        try {
          window.history.pushState({ ifda: true, screen: 'app' }, '');
        } catch {
          // ignore
        }
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      if (win.__IFDA_HANDLE_BACK__ === handleHardwareOrBrowserBack) {
        delete win.__IFDA_HANDLE_BACK__;
      }
    };
  }, []);

  // =========================================================================
  // IN-APP FIREBASE AUTH ACTIONS (ZERO CHROME REDIRECT!)
  // =========================================================================
  const loginWithEmail = async (email: string, password: string): Promise<AuthActionResult> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }
    try {
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
      await cred.user.getIdToken(true);
      if (cred.user.email?.toLowerCase() === MAIN_ADMIN_EMAIL.toLowerCase()) {
        try {
          localStorage.setItem('ifda_main_admin_setup_done', '1');
        } catch {
          // ignore storage errors
        }
        setAdminSession({
          role: 'main-admin',
          name: cred.user.displayName || 'IFDA Main Admin',
          email: MAIN_ADMIN_EMAIL,
          permissions: ALL_PERMISSIONS,
        });
        showToast('Main Admin verified! Opening Admin Panel.');
        setHistory([{ screen: 'admin-dashboard' }]);
        return { ok: true };
      }
      await claimSingleDeviceSession(cred.user);
      showToast(`Signed in as ${cred.user.displayName || cred.user.email}`);
      setHistory([{ screen: 'home' }]);
      return { ok: true };
    } catch (err) {
      return mapFirebaseAuthError(err, 'Unable to sign in. Please verify your email and password.');
    }
  };

  const registerWithEmail = async (
    name: string,
    phone: string,
    email: string,
    password: string
  ): Promise<AuthActionResult> => {
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName || !cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, error: 'Please enter your full name and valid email address.' };
    }
    if (password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters long.' };
    }
    registrationInFlightRef.current = true;
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      await updateFirebaseProfile(cred.user, { displayName: cleanName });
      // Ensure fresh auth token is active on Firestore client before initial profile write
      await cred.user.getIdToken(true);

      const newProfile: StudentProfile = {
        ...EMPTY_PROFILE,
        uid: cred.user.uid,
        name: cleanName.slice(0, 120),
        phone: cleanPhone.slice(0, 30),
        email: cleanEmail.slice(0, 160),
        studentId: `IFDA-${new Date().getFullYear()}-${cred.user.uid.slice(0, 4).toUpperCase()}`,
      };
      const sessionToken = createSessionToken();
      const deviceLabel = getDeviceLabel().slice(0, 120);
      setStoredSessionToken(cred.user.uid, sessionToken);
      claimingSessionRef.current = true;
      setProfile(newProfile);

      try {
        const userRef = doc(db, 'users', cred.user.uid);
        const existingSnap = await getDoc(userRef);
        if (existingSnap.exists()) {
          // Only update owner-mutable keys permitted by firestore.rules
          await updateDoc(userRef, {
            name: newProfile.name,
            phone: newProfile.phone,
            activeSessionId: sessionToken,
            activeDeviceLabel: deviceLabel,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(userRef, {
            ...newProfile,
            uid: cred.user.uid,
            activeSessionId: sessionToken,
            activeDeviceLabel: deviceLabel,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } finally {
        window.setTimeout(() => {
          claimingSessionRef.current = false;
        }, 900);
      }

      showToast(`Welcome to IFDA, ${cleanName}!`);
      setHistory([{ screen: 'home' }]);
      return { ok: true };
    } catch (err) {
      return mapFirebaseAuthError(err, 'Could not create student account.');
    } finally {
      registrationInFlightRef.current = false;
    }
  };

  const resetPasswordByEmail = async (email: string): Promise<AuthActionResult> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: 'Please enter a valid registered email address.' };
    }
    try {
      auth.languageCode = 'en';
      await sendPasswordResetEmail(auth, cleanEmail);
      showToast(`Password reset link sent to ${cleanEmail}`);
      return { ok: true };
    } catch (err) {
      return mapFirebaseAuthError(err, 'Could not send password reset email.');
    }
  };

  const changeOwnPassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<AuthActionResult> => {
    const user = auth.currentUser;
    if (!user || !user.email) {
      return { ok: false, error: 'Please sign in first to change your password.' };
    }
    if (currentPassword.length < 6) {
      return { ok: false, error: 'Enter your current password (at least 6 characters).' };
    }
    if (newPassword.length < 6) {
      return { ok: false, error: 'New password must be at least 6 characters long.' };
    }
    if (currentPassword === newPassword) {
      return { ok: false, error: 'New password must be different from your current password.' };
    }
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);
      showToast('Password updated successfully!');
      return { ok: true };
    } catch (err) {
      const code = getFirebaseErrorCode(err);
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
        return {
          ok: false,
          error:
            'Current password is incorrect (or your account uses Google Sign-In). Use "Send Password Reset Link" below to set a new password via email.',
        };
      }
      return mapFirebaseAuthError(err, 'Could not update password.');
    }
  };

  const signInWithGoogle = async (): Promise<FirebaseUser | null> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await claimSingleDeviceSession(cred.user);
      showToast(`Signed in as ${cred.user.displayName || cred.user.email}`);
      return cred.user;
    } catch (err) {
      const code = getFirebaseErrorCode(err);
      if (code === 'auth/popup-blocked' || code === 'auth/popup-closed-by-user') {
        showToast('Google popup was blocked or closed. Use Email & Password inside the app.');
      } else if (code === 'auth/unauthorized-domain') {
        showToast('Google Sign-In is not authorized on this domain. Use Email & Password login.');
      } else {
        showToast('Use Email & Password login inside the app for mobile/APK reliability.');
      }
      return null;
    }
  };

  const logout = async () => {
    setDrawerOpen(false);
    if (firebaseUser) {
      setStoredSessionToken(firebaseUser.uid, '');
    }
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
    setAdminSession(null);
    setProfile(EMPTY_PROFILE);
    setEnrolledCourses([]);
    setExamResults([]);
    setRegisteredEvents([]);
    setCertificates([]);
    setTickets([]);
    setPersonalNotifs([]);
    setPayments([]);
    setMyShopOrders([]);
    setPortfolio([]);
    showToast('Signed out safely.');
    setHistory([{ screen: 'login' }]);
  };

  // =========================================================================
  // ADMIN GATE ACTIONS (100% IN-APP FOR MAIN ADMIN & CO-ADMIN!)
  // =========================================================================
  const loginMainAdminWithPassword = async (
    password: string,
    isFirstTimeSetup = false
  ): Promise<AuthActionResult> => {
    if (password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }
    try {
      const cred = isFirstTimeSetup
        ? await createUserWithEmailAndPassword(auth, MAIN_ADMIN_EMAIL, password)
        : await signInWithEmailAndPassword(auth, MAIN_ADMIN_EMAIL, password);

      if (cred.user.email?.toLowerCase() !== MAIN_ADMIN_EMAIL.toLowerCase()) {
        await signOut(auth);
        return { ok: false, error: `Only ${MAIN_ADMIN_EMAIL} is authorized as Main Admin.` };
      }

      if (isFirstTimeSetup) {
        await updateFirebaseProfile(cred.user, { displayName: 'IFDA Main Admin' }).catch(() => {});
      }
      await cred.user.getIdToken(true);

      try {
        localStorage.setItem('ifda_main_admin_setup_done', '1');
      } catch {
        // ignore storage errors
      }

      setAdminSession({
        role: 'main-admin',
        name: cred.user.displayName || 'IFDA Main Admin',
        email: MAIN_ADMIN_EMAIL,
        permissions: ALL_PERMISSIONS,
      });
      showToast(
        isFirstTimeSetup
          ? `Main Admin password created for ${MAIN_ADMIN_EMAIL}! Opening Admin Panel.`
          : 'Main Admin verified! Opening Admin Panel.'
      );
      setHistory([{ screen: 'admin-dashboard' }]);
      return { ok: true };
    } catch (err) {
      const code = getFirebaseErrorCode(err);
      if (
        !isFirstTimeSetup &&
        (code === 'auth/invalid-credential' ||
          code === 'auth/wrong-password' ||
          code === 'auth/user-not-found')
      ) {
        return {
          ok: false,
          error:
            'Password galat hai ya abhi set nahi hua hai. Niche "Send Password Setup / Reset Link" par tap karke helpifda@gmail.com ka password set/reset karein (Google-only account par bhi kaam karta hai).',
        };
      }
      if (isFirstTimeSetup && code === 'auth/email-already-in-use') {
        try {
          localStorage.setItem('ifda_main_admin_setup_done', '1');
        } catch {
          // ignore storage errors
        }
        return {
          ok: false,
          error:
            'helpifda@gmail.com account pehle se bana hua hai. "Sign In" tab par apna password daalein — ya agar password yaad nahi / pehle Google se login kiya tha, toh "Send Password Setup / Reset Link" tap karke naya password set karein.',
        };
      }
      return mapFirebaseAuthError(err, 'Main Admin sign-in failed.');
    }
  };

  const loginAsMainAdminWithGoogle = async (): Promise<AuthActionResult> => {
    let user = auth.currentUser;
    if (!user || user.email?.toLowerCase() !== MAIN_ADMIN_EMAIL.toLowerCase()) {
      try {
        const cred = await signInWithPopup(auth, googleProvider);
        user = cred.user;
      } catch (err) {
        const code = getFirebaseErrorCode(err);
        if (code === 'auth/unauthorized-domain') {
          const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
          return {
            ok: false,
            error: `Google Sign-In is blocked on "${host}" (not in Firebase Authorized Domains). Tap "Send Password Setup / Reset Link" below to set a password for ${MAIN_ADMIN_EMAIL} — password login works 100% in the app & APK!`,
          };
        }
        if (code === 'auth/popup-blocked' || code === 'auth/popup-closed-by-user') {
          return {
            ok: false,
            error: 'Google popup was closed or blocked. Use Password login or tap "Send Password Setup / Reset Link" below.',
          };
        }
        return mapFirebaseAuthError(err, 'Google Sign-In failed. Use Password login below.');
      }
    }
    if (!user) {
      return { ok: false, error: 'Google sign-in did not complete.' };
    }
    await user.getIdToken(true);
    if (user.email?.toLowerCase() !== MAIN_ADMIN_EMAIL.toLowerCase() || !isUserVerifiedInApp(user)) {
      showToast(`Access denied. Only ${MAIN_ADMIN_EMAIL} can sign in as Main Admin.`);
      return {
        ok: false,
        error: `Access denied. Signed in as ${user.email || 'unknown'} — only ${MAIN_ADMIN_EMAIL} is Main Admin.`,
      };
    }
    try {
      localStorage.setItem('ifda_main_admin_setup_done', '1');
    } catch {
      // ignore
    }
    setAdminSession({
      role: 'main-admin',
      name: user.displayName || 'IFDA Main Admin',
      email: user.email,
      permissions: ALL_PERMISSIONS,
    });
    showToast('Main Admin verified! Opening Admin Panel.');
    setHistory([{ screen: 'admin-dashboard' }]);
    return { ok: true };
  };

  const loginAsCoAdmin = async (
    name: string,
    password: string
  ): Promise<AuthActionResult> => {
    const usernameKey = normalizeCoAdminKey(name);
    if (!usernameKey || password.trim().length < 4) {
      return { ok: false, error: 'Enter valid Co-Admin Name and Password (min 4 characters).' };
    }

    const providedHash = await hashCoAdminPassword(usernameKey, password);
    // Deterministic in-app Firebase Email/Password session (zero Chrome redirect!)
    const authEmail = `${usernameKey}.${providedHash.slice(0, 8)}@coadmin.ifda.internal`;
    const authPassword = `IFDA#${providedHash.slice(8, 32)}`;

    coAdminLoginInFlightRef.current = true;
    try {
      let user: FirebaseUser | null = null;
      try {
        if (auth.currentUser && auth.currentUser.email?.toLowerCase() !== authEmail.toLowerCase()) {
          await signOut(auth);
        }
        if (auth.currentUser && auth.currentUser.email?.toLowerCase() === authEmail.toLowerCase()) {
          user = auth.currentUser;
        } else {
          try {
            const cred = await signInWithEmailAndPassword(auth, authEmail, authPassword);
            user = cred.user;
          } catch (signInErr) {
            const code = getFirebaseErrorCode(signInErr);
            if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
              return mapFirebaseAuthError(signInErr, 'Enable Email/Password in Firebase Console.');
            }
            if (code === 'auth/user-not-found' || code === 'auth/invalid-credential') {
              const created = await createUserWithEmailAndPassword(auth, authEmail, authPassword);
              user = created.user;
            } else {
              return mapFirebaseAuthError(signInErr, 'Co-Admin authentication failed.');
            }
          }
        }
      } catch (err) {
        return mapFirebaseAuthError(err, 'Co-Admin login failed.');
      }

      if (!user) {
        return { ok: false, error: 'Unable to start Co-Admin session.' };
      }

      // Refresh auth token before Firestore Security Rules verify coAdmins/{usernameKey}
      await user.getIdToken(true);

      // Firestore Security Rules strictly verify coAdmins/{usernameKey}.active == true && passHash == providedHash
      const adminDocRef = doc(db, 'admins', user.uid);
      try {
        const existingSnap = await getDoc(adminDocRef);
        if (existingSnap.exists()) {
          await updateDoc(adminDocRef, {
            coAdminId: usernameKey,
            name: name.trim().slice(0, 100),
            providedHash,
            email: authEmail.slice(0, 160),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(adminDocRef, {
            uid: user.uid,
            coAdminId: usernameKey,
            name: name.trim().slice(0, 100),
            role: 'co-admin',
            providedHash,
            email: authEmail.slice(0, 160),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        setProfile({
          ...EMPTY_PROFILE,
          uid: user.uid,
          name: name.trim(),
          studentId: 'CO-ADMIN',
          email: authEmail,
          batch: 'IFDA Admin Team',
        });
        setAdminSession({
          role: 'co-admin',
          name: name.trim(),
          email: authEmail,
          coAdminId: usernameKey,
          permissions: ALL_PERMISSIONS,
        });
        showToast(`Co-Admin "${name.trim()}" verified!`);
        setHistory([{ screen: 'admin-dashboard' }]);
        return { ok: true };
      } catch (verifyErr) {
        console.warn('Co-Admin verification error:', verifyErr);
        const code = getFirebaseErrorCode(verifyErr);
        try {
          await signOut(auth);
        } catch {
          // ignore
        }
        if (code === 'unavailable' || code === 'deadline-exceeded') {
          return {
            ok: false,
            error: 'Network timeout while verifying Co-Admin. Check internet and try again.',
          };
        }
        return {
          ok: false,
          error: 'Invalid Co-Admin Name or Password, or this Co-Admin account is disabled.',
        };
      }
    } finally {
      coAdminLoginInFlightRef.current = false;
    }
  };

  const exitAdminPanel = () => {
    setHistory([{ screen: 'home' }]);
    showToast('Switched to Student User Panel.');
  };

  const logoutAdminSession = async () => {
    const wasCoAdmin = adminRole === 'co-admin';
    if (wasCoAdmin && auth.currentUser) {
      try {
        await deleteDoc(doc(db, 'admins', auth.currentUser.uid));
      } catch {
        // ignore
      }
    }
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
    setAdminSession(null);
    setHistory([{ screen: 'login' }]);
    showToast('Admin session closed.');
  };

  // =========================================================================
  // STUDENT ACTIONS (REAL FIRESTORE ONLY — REQUIRES SIGN-IN)
  // =========================================================================
  const updateProfile = async (updated: Partial<StudentProfile>) => {
    if (!auth.currentUser) {
      showToast('Please sign in to save your student profile.');
      navigate('login');
      return;
    }
    const next = { ...profile, ...updated };
    setProfile(next);
    try {
      const uid = auth.currentUser.uid;
      const userRef = doc(db, 'users', uid);
      const snap = await getDoc(userRef);
      const payload = {
        uid,
        name: (next.name || 'IFDA Student').slice(0, 120),
        studentId: (next.studentId || `IFDA-2026-${uid.slice(0, 4).toUpperCase()}`).slice(0, 40),
        email: (next.email || auth.currentUser.email || '').slice(0, 160),
        phone: (next.phone || '').slice(0, 30),
        dob: (next.dob || '').slice(0, 30),
        gender: (next.gender || '').slice(0, 30),
        fatherName: (next.fatherName || '').slice(0, 120),
        motherName: (next.motherName || '').slice(0, 120),
        address: (next.address || '').slice(0, 300),
        city: (next.city || '').slice(0, 80),
        state: (next.state || '').slice(0, 80),
        pincode: (next.pincode || '').slice(0, 20),
        qualification: (next.qualification || '').slice(0, 160),
        batch: (next.batch || '').slice(0, 120),
        photo: (next.photo || '').slice(0, 500),
        updatedAt: serverTimestamp(),
      };
      if (snap.exists()) {
        await updateDoc(userRef, payload);
      } else {
        await setDoc(userRef, { ...payload, createdAt: serverTimestamp() });
      }
      showToast('Profile saved successfully.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${auth.currentUser.uid}`);
    }
  };

  const enrollInCourse = async (
    courseId: string,
    applicantName?: string,
    admissionDetails?: Partial<AdmissionRecord>
  ): Promise<boolean> => {
    if (!auth.currentUser) {
      showToast('Please sign in first to submit your admission form.');
      navigate('login');
      return false;
    }
    const course = courses.find((c) => c.id === courseId);
    if (!course) return false;
    const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);
    const todayLabel = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const uid = auth.currentUser.uid;
    const paymentPlan = admissionDetails?.paymentPlan || 'installment';
    const rawInstTotal =
      paymentPlan === 'full'
        ? 1
        : Math.max(1, Number(admissionDetails?.installmentsTotal || course.installmentsCount || 3));
    const amountPaidNow =
      Number(admissionDetails?.amountPaidNow) ||
      (paymentPlan === 'full' ? course.fees : course.admissionFee || course.fees);
    const utrNumber = (admissionDetails?.utrNumber || '').trim().slice(0, 80);
    const paymentMethod = (admissionDetails?.paymentMethod || 'UPI / QR Transfer').slice(0, 80);
    const paymentScreenshotUrl = (admissionDetails?.paymentScreenshotUrl || '').slice(0, 600);
    const studentName = (applicantName || profile.name || 'Student').slice(0, 120);

    try {
      const admId = makeSafeDocId('adm', course.shortCode);
      await setDoc(doc(db, 'admissions', admId), {
        id: admId,
        userId: uid,
        courseId: course.id,
        courseName: course.name.slice(0, 180),
        fullName: studentName,
        fatherName: (admissionDetails?.fatherName || profile.fatherName || '').slice(0, 120),
        motherName: (admissionDetails?.motherName || profile.motherName || '').slice(0, 120),
        dob: (admissionDetails?.dob || profile.dob || '').slice(0, 40),
        gender: (admissionDetails?.gender || profile.gender || '').slice(0, 30),
        mobile: (admissionDetails?.mobile || profile.phone || '0000000000').slice(0, 30),
        email: (admissionDetails?.email || profile.email || auth.currentUser.email || '').slice(
          0,
          160
        ),
        address: (admissionDetails?.address || profile.address || '').slice(0, 300),
        city: (admissionDetails?.city || profile.city || '').slice(0, 80),
        state: (admissionDetails?.state || profile.state || '').slice(0, 80),
        pincode: (admissionDetails?.pincode || profile.pincode || '').slice(0, 20),
        qualification: (admissionDetails?.qualification || profile.qualification || '').slice(
          0,
          160
        ),
        schoolCollege: (admissionDetails?.schoolCollege || '').slice(0, 180),
        passingYear: (admissionDetails?.passingYear || '').slice(0, 20),
        percentage: (admissionDetails?.percentage || '').slice(0, 30),
        photoFile: (admissionDetails?.photoFile || '').slice(0, 500),
        idProofFile: (admissionDetails?.idProofFile || '').slice(0, 500),
        eduCertFile: (admissionDetails?.eduCertFile || '').slice(0, 500),
        admissionFee: course.admissionFee,
        paymentPlan,
        installmentsTotal: rawInstTotal,
        amountPaidNow,
        paymentMethod,
        utrNumber,
        paymentScreenshotUrl,
        status: 'Submitted',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const enrId = `${uid}_${course.id}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
      await setDoc(doc(db, 'enrollments', enrId), {
        id: enrId,
        userId: uid,
        courseId: course.id,
        studentName,
        enrolledDate: todayLabel,
        status: 'ongoing',
        completedLessonIds: [],
        totalLessons,
        batchCode: `${course.shortCode}-${new Date().getFullYear()}`,
        nextClassText: 'Check Live Classes tab for schedule',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Installment 1 (or Full Fee) submitted for Admin verification
      const firstPayId = makeSafeDocId('pay', '1');
      const firstReceiptNo = `IFDA-REC-${Math.floor(1000 + Math.random() * 8999)}`;
      await setDoc(doc(db, 'payments', firstPayId), {
        id: firstPayId,
        userId: uid,
        studentName,
        courseId: course.id,
        receiptNo: firstReceiptNo,
        title: (
          paymentPlan === 'full'
            ? `${course.shortCode} – Full Course Fee`
            : `${course.shortCode} – Installment 1 of ${rawInstTotal} (Admission)`
        ).slice(0, 180),
        amount: amountPaidNow,
        date: todayLabel,
        method: paymentMethod,
        status: 'Pending',
        installmentNumber: 1,
        installmentsTotal: rawInstTotal,
        utrNumber,
        paymentScreenshotUrl,
        createdAt: serverTimestamp(),
      });

      // Remaining scheduled installments (2..N) if Installment Plan was chosen
      const remainingBalance = Math.max(0, course.fees - amountPaidNow);
      if (paymentPlan === 'installment' && rawInstTotal > 1 && remainingBalance > 0) {
        const remainingCount = rawInstTotal - 1;
        const baseInst = Math.floor(remainingBalance / remainingCount);
        for (let i = 2; i <= rawInstTotal; i++) {
          const isLast = i === rawInstTotal;
          const instAmt = isLast
            ? remainingBalance - baseInst * (remainingCount - 1)
            : baseInst;
          const dueDateObj = new Date();
          dueDateObj.setMonth(dueDateObj.getMonth() + (i - 1));
          const dueLabel = `Due ${dueDateObj.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}`;
          const instPayId = makeSafeDocId('pay', String(i));
          await setDoc(doc(db, 'payments', instPayId), {
            id: instPayId,
            userId: uid,
            studentName,
            courseId: course.id,
            receiptNo: `IFDA-INST-${i}-${Math.floor(1000 + Math.random() * 8999)}`,
            title: `${course.shortCode} – Installment ${i} of ${rawInstTotal}`.slice(0, 180),
            amount: instAmt,
            date: dueLabel,
            method: 'Upcoming Installment',
            status: 'Pending',
            installmentNumber: i,
            installmentsTotal: rawInstTotal,
            utrNumber: '',
            paymentScreenshotUrl: '',
            createdAt: serverTimestamp(),
          });
        }
      }

      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'admissions');
    }
  };

  const submitInstallmentPayment = async (
    paymentId: string,
    method: string,
    utrNumber: string,
    screenshotUrl?: string
  ): Promise<boolean> => {
    if (!auth.currentUser) {
      showToast('Please sign in first.');
      return false;
    }
    const cleanUtr = utrNumber.trim();
    if (cleanUtr.length < 6) {
      showToast('Please enter a valid UTR / Transaction ID (min 6 characters).');
      return false;
    }
    const todayLabel = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    try {
      await updateDoc(doc(db, 'payments', paymentId), {
        utrNumber: cleanUtr.slice(0, 80),
        paymentScreenshotUrl: (screenshotUrl || '').slice(0, 600),
        method: (method || 'UPI Transfer').slice(0, 80),
        date: `Submitted ${todayLabel}`,
      });
      showToast('Installment payment submitted for Admin verification!');
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `payments/${paymentId}`);
    }
  };

  const submitLiveClassPayment = async (
    liveClass: LiveClassItem,
    method: string,
    utrNumber: string,
    screenshotUrl?: string,
    options?: { silentSuccessToast?: boolean; serverPaymentVerified?: boolean }
  ): Promise<boolean> => {
    if (!auth.currentUser) {
      showToast('Please sign in first to unlock this class.');
      navigate('login');
      return false;
    }
    const cleanUtr = utrNumber.trim();
    if (cleanUtr.length < 6) {
      showToast('Please enter a valid UTR / Transaction ID (min 6 characters).');
      return false;
    }
    const todayLabel = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const existingPending = payments.find(
      (p) => p.courseId === liveClass.id && p.status === 'Pending'
    );
    try {
      if (existingPending) {
        await updateDoc(doc(db, 'payments', existingPending.id), {
          utrNumber: cleanUtr.slice(0, 80),
          paymentScreenshotUrl: (screenshotUrl || '').slice(0, 600),
          method: (method || 'UPI Transfer').slice(0, 80),
          date: `Submitted ${todayLabel}`,
        });
      } else {
        const payId = makeSafeDocId('pay', liveClass.id);
        await setDoc(doc(db, 'payments', payId), {
          id: payId,
          userId: auth.currentUser.uid,
          studentName: (profile.name || auth.currentUser.displayName || 'Student').slice(0, 120),
          courseId: liveClass.id,
          receiptNo: `IFDA-CLS-${Math.floor(10000 + Math.random() * 89999)}`,
          title: `Class Access: ${liveClass.title}`.slice(0, 180),
          amount: Math.max(0, Number(liveClass.price) || 0),
          date: `Submitted ${todayLabel}`,
          method: (method || 'UPI Transfer').slice(0, 80),
          status: 'Pending',
          utrNumber: cleanUtr.slice(0, 80),
          paymentScreenshotUrl: (screenshotUrl || '').slice(0, 600),
          createdAt: serverTimestamp(),
        });
      }
      if (!options?.silentSuccessToast) {
        showToast('Class payment submitted! Access unlocks once Admin verifies your UTR.');
      }
      return true;
    } catch (err) {
      if (options?.serverPaymentVerified) {
        console.warn('Firestore payment receipt log skipped after server verification:', err);
        return false;
      }
      handleFirestoreError(err, OperationType.CREATE, `payments/class-${liveClass.id}`);
    }
  };

  const registerVerifiedServerPayment = (rec: IfdaServerPaymentRecord) => {
    setVerifiedServerPayments((prev) => {
      if (prev.some((p) => p.paymentId === rec.paymentId)) return prev;
      const next = [rec, ...prev];
      const uid = auth.currentUser?.uid || rec.userId;
      if (uid) {
        try {
          localStorage.setItem(`ifda_verified_payments_${uid}`, JSON.stringify(next.slice(0, 50)));
        } catch {
          // ignore storage errors
        }
      }
      return next;
    });
  };

  const isServerPaymentVerified = (keyOrPaymentId?: string): boolean => {
    if (!keyOrPaymentId) return false;
    const clean = keyOrPaymentId.trim();
    if (!clean) return false;
    return verifiedServerPayments.some(
      (p) =>
        p.verified &&
        (p.status === 'CAPTURED' || p.status === 'AUTHORIZED') &&
        (p.itemId === clean || p.paymentId === clean || p.orderRef === clean || p.courseId === clean)
    );
  };

  const placeShopOrder = async (order: {
    product: ShopProduct;
    quantity: number;
    studentName: string;
    studentPhone: string;
    shippingAddress: string;
    paymentMethod: 'UPI' | 'Cash on Delivery';
    utrNumber?: string;
    paymentScreenshotUrl?: string;
  }): Promise<ShopOrder | null> => {
    if (!auth.currentUser) {
      showToast('Please sign in first to place an order.');
      navigate('login');
      return null;
    }
    const id = makeSafeDocId('ord');
    const qty = Math.max(1, Math.min(20, Number(order.quantity) || 1));
    const totalAmount = qty * (Number(order.product.price) || 0);
    const todayLabel = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const rec: ShopOrder = {
      id,
      userId: auth.currentUser.uid,
      studentName: order.studentName.trim().slice(0, 120),
      phone: order.studentPhone.trim().slice(0, 30),
      productId: order.product.id,
      productName: order.product.name.slice(0, 180),
      productImage: (order.product.image || '').slice(0, 600),
      quantity: qty,
      totalAmount,
      shippingAddress: order.shippingAddress.trim().slice(0, 400),
      paymentMethod: order.paymentMethod,
      utrNumber: (order.utrNumber || '').trim().slice(0, 80),
      paymentScreenshotUrl: (order.paymentScreenshotUrl || '').slice(0, 600),
      status: 'Pending',
      orderedAtLabel: todayLabel,
    };
    try {
      await setDoc(doc(db, 'shopOrders', id), {
        id: rec.id,
        userId: rec.userId,
        studentName: rec.studentName,
        phone: rec.phone,
        productId: rec.productId,
        productName: rec.productName,
        productImage: rec.productImage || '',
        quantity: rec.quantity,
        totalAmount: rec.totalAmount,
        shippingAddress: rec.shippingAddress,
        paymentMethod: rec.paymentMethod,
        utrNumber: rec.utrNumber || '',
        paymentScreenshotUrl: rec.paymentScreenshotUrl || '',
        status: 'Pending',
        orderedAtLabel: todayLabel,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Order placed! Track it in My Orders.');
      return rec;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `shopOrders/${id}`);
    }
  };

  const toggleLessonComplete = async (courseId: string, lessonId: string) => {
    if (!auth.currentUser) {
      showToast('Please sign in to save your lesson progress.');
      return;
    }
    const target = enrolledCourses.find((e) => e.courseId === courseId);
    if (!target?.id) return;

    const exists = target.completedLessonIds.includes(lessonId);
    const updatedIds = exists
      ? target.completedLessonIds.filter((id) => id !== lessonId)
      : [...target.completedLessonIds, lessonId];
    const isDone = updatedIds.length >= Math.max(1, target.totalLessons);

    try {
      await updateDoc(doc(db, 'enrollments', target.id), {
        completedLessonIds: updatedIds.slice(0, 200),
        status: isDone ? 'completed' : 'ongoing',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('Enrollment progress update:', err);
    }
  };

  const toggleClassReminder = (classId: string) => {
    setRemindedClassIds((prev) => {
      const has = prev.includes(classId);
      showToast(has ? 'Class reminder removed.' : 'Reminder set for this live session.');
      return has ? prev.filter((id) => id !== classId) : [...prev, classId];
    });
  };

  const toggleMaterialBookmark = (materialId: string) => {
    setBookmarkedMaterialIds((prev) => {
      const has = prev.includes(materialId);
      showToast(has ? 'Removed from bookmarks.' : 'Saved to your study bookmarks.');
      return has ? prev.filter((id) => id !== materialId) : [...prev, materialId];
    });
  };

  const saveExamResult = async (result: ExamResultRecord) => {
    setExamResults((prev) => [result, ...prev.filter((r) => r.testId !== result.testId)]);
    if (!auth.currentUser) return;

    const uid = auth.currentUser.uid;
    const docId = `${uid}_${result.testId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
    try {
      const ref = doc(db, 'examResults', docId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          totalQuestions: result.totalQuestions,
          correctAnswers: result.correctAnswers,
          wrongAnswers: result.wrongAnswers,
          unanswered: result.unanswered,
          marksObtained: result.marksObtained,
          totalMarks: result.totalMarks,
          percentage: result.percentage,
          passed: result.passed,
          submittedAt: result.submittedAt,
        });
      } else {
        await setDoc(ref, {
          id: docId,
          userId: uid,
          studentName: (profile.name || 'Student').slice(0, 120),
          testId: result.testId,
          testTitle: result.testTitle.slice(0, 180),
          totalQuestions: result.totalQuestions,
          correctAnswers: result.correctAnswers,
          wrongAnswers: result.wrongAnswers,
          unanswered: result.unanswered,
          marksObtained: result.marksObtained,
          totalMarks: result.totalMarks,
          percentage: result.percentage,
          passed: result.passed,
          submittedAt: result.submittedAt,
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `examResults/${docId}`);
    }
  };

  const registerForEvent = async (
    eventId: string,
    participantName: string,
    category: string,
    phone?: string
  ): Promise<EventRegistrationRecord | null> => {
    if (!auth.currentUser) {
      showToast('Please sign in first to register for events.');
      navigate('login');
      return null;
    }
    const existing = registeredEvents.find((r) => r.eventId === eventId);
    if (existing) return existing;
    const todayLabel = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const rec: EventRegistrationRecord = {
      id: makeSafeDocId('evreg'),
      eventId,
      passId: `IFDA-EVT-${Math.floor(10000 + Math.random() * 89999)}`,
      participantName: participantName.slice(0, 120),
      phone: (phone || profile.phone || '').slice(0, 30),
      category: category.slice(0, 100),
      registeredAt: todayLabel,
    };

    try {
      await setDoc(doc(db, 'eventRegistrations', rec.id!), {
        id: rec.id,
        userId: auth.currentUser.uid,
        eventId,
        passId: rec.passId,
        participantName: rec.participantName,
        phone: rec.phone || '',
        category: rec.category,
        registeredAt: todayLabel,
        createdAt: serverTimestamp(),
      });
      return rec;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `eventRegistrations/${rec.id}`);
    }
  };

  const createTicket = async (
    ticketData: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>
  ): Promise<SupportTicket | null> => {
    if (!auth.currentUser) {
      showToast('Please sign in first to submit a support ticket.');
      navigate('login');
      return null;
    }
    const todayLabel = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const id = `TKT-${Math.floor(2100 + Math.random() * 7899)}`;
    const newTicket: SupportTicket = {
      ...ticketData,
      id,
      status: 'Open',
      createdAt: todayLabel,
      reply: 'Your ticket has been received by IFDA Student Support.',
    };

    try {
      await setDoc(doc(db, 'tickets', id), {
        id,
        userId: auth.currentUser.uid,
        studentName: (profile.name || 'Student').slice(0, 120),
        studentEmail: (auth.currentUser.email || profile.email || '').slice(0, 160),
        subject: ticketData.subject.slice(0, 180),
        category: ticketData.category,
        description: ticketData.description.slice(0, 2000),
        status: 'Open',
        reply: 'Your ticket has been received by IFDA Student Support.',
        attachmentName: (ticketData.attachmentName || '').slice(0, 300),
        createdAtLabel: todayLabel,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`Support ticket ${id} submitted.`);
      return newTicket;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `tickets/${id}`);
    }
  };

  const markNotificationRead = async (id: string) => {
    setPersonalNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setBroadcastNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    if (auth.currentUser) {
      const target = personalNotifs.find((n) => n.id === id);
      if (target?.userId === auth.currentUser.uid) {
        updateDoc(doc(db, 'notifications', id), { read: true }).catch(() => {});
      }
    }
  };

  const markAllNotificationsRead = async () => {
    setPersonalNotifs((prev) => prev.map((n) => ({ ...n, read: true })));
    setBroadcastNotifs((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast('All notifications marked as read.');
  };

  const addPortfolioWork = async (
    work: Omit<PortfolioWork, 'id' | 'createdAt'>
  ): Promise<boolean> => {
    if (!auth.currentUser) {
      showToast('Please sign in first to add work to your portfolio.');
      navigate('login');
      return false;
    }
    const id = makeSafeDocId('port');
    const createdAtLabel = new Date().toLocaleDateString('en-IN', {
      month: 'short',
      year: 'numeric',
    });

    try {
      await setDoc(doc(db, 'portfolio', id), {
        id,
        userId: auth.currentUser.uid,
        title: work.title.slice(0, 160),
        category: work.category.slice(0, 80),
        season: work.season.slice(0, 80),
        fabricNote: work.fabricNote.slice(0, 500),
        image: work.image.slice(0, 600),
        createdAtLabel,
        createdAt: serverTimestamp(),
      });
      showToast('Design piece added to your Fashion Portfolio!');
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `portfolio/${id}`);
    }
  };

  const updateSettings = (partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  };

  // =========================================================================
  // ADMIN PANEL FIRESTORE CRUD ACTIONS (LIVE SYNC TO USER PANEL)
  // =========================================================================
  const createCoAdmin = async (
    name: string,
    password: string,
    permissions: CoAdminPermission[]
  ): Promise<{ ok: boolean; error?: string }> => {
    if (adminRole !== 'main-admin' || !auth.currentUser) {
      return { ok: false, error: `Only Main Admin (${MAIN_ADMIN_EMAIL}) can create Co-Admins.` };
    }
    const usernameKey = normalizeCoAdminKey(name);
    if (!usernameKey) return { ok: false, error: 'Please enter a valid Co-Admin name.' };
    if (password.trim().length < 4) {
      return { ok: false, error: 'Password must be at least 4 characters long.' };
    }

    const passHash = await hashCoAdminPassword(usernameKey, password);
    try {
      await setDoc(doc(db, 'coAdmins', usernameKey), {
        id: usernameKey,
        name: name.trim().slice(0, 100),
        usernameKey,
        passHash,
        active: true,
        permissions: permissions.length > 0 ? permissions.slice(0, 12) : ALL_PERMISSIONS,
        createdBy: auth.currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`Co-Admin "${name.trim()}" created!`);
      return { ok: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `coAdmins/${usernameKey}`);
    }
  };

  const toggleCoAdminActive = async (coAdmin: CoAdminRecord) => {
    if (adminRole !== 'main-admin') return;
    try {
      await updateDoc(doc(db, 'coAdmins', coAdmin.id), {
        active: !coAdmin.active,
        updatedAt: serverTimestamp(),
      });
      showToast(
        coAdmin.active ? `${coAdmin.name} disabled immediately.` : `${coAdmin.name} reactivated.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `coAdmins/${coAdmin.id}`);
    }
  };

  const resetCoAdminPassword = async (coAdmin: CoAdminRecord, newPassword: string) => {
    if (adminRole !== 'main-admin' || newPassword.trim().length < 4) return;
    const passHash = await hashCoAdminPassword(coAdmin.usernameKey, newPassword);
    try {
      await updateDoc(doc(db, 'coAdmins', coAdmin.id), {
        passHash,
        updatedAt: serverTimestamp(),
      });
      showToast(`Password updated for ${coAdmin.name}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `coAdmins/${coAdmin.id}`);
    }
  };

  const deleteCoAdmin = async (coAdminId: string) => {
    if (adminRole !== 'main-admin') return;
    try {
      await deleteDoc(doc(db, 'coAdmins', coAdminId));
      showToast('Co-Admin removed permanently.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `coAdmins/${coAdminId}`);
    }
  };

  const saveCourse = async (course: CourseItem, isNew = false) => {
    const id = isNew ? makeSafeDocId('course', course.shortCode || course.name) : course.id;
    const ref = doc(db, 'courses', id);
    const payload = {
      id,
      shortCode: course.shortCode.slice(0, 30),
      name: course.name.slice(0, 180),
      homeDisplayName: (course.homeDisplayName || course.name).slice(0, 120),
      category: course.category,
      duration: course.duration.slice(0, 40),
      fees: Number(course.fees) || 0,
      feesFormatted: course.feesFormatted.slice(0, 40),
      admissionFee: Number(course.admissionFee) || 0,
      installmentsCount: Math.max(1, Math.min(12, Number(course.installmentsCount) || 1)),
      rating: Number(course.rating) || 4.8,
      studentsCount: Number(course.studentsCount) || 0,
      mode: course.mode || 'Online / Offline / Hybrid',
      certificateType: (course.certificateType || 'Verified IFDA Certificate').slice(0, 120),
      image: (course.image || '').slice(0, 600),
      featuredOnHome: Boolean(course.featuredOnHome),
      description: (course.description || '').slice(0, 2000),
      highlights: (course.highlights || []).slice(0, 20),
      faculty: course.faculty,
      modules: (course.modules || []).slice(0, 30),
      syllabusPdfUrl: (course.syllabusPdfUrl || '').trim().slice(0, 600),
      syllabusPdfTitle: (course.syllabusPdfTitle || '').trim().slice(0, 180),
      isPublished: course.isPublished !== false,
      updatedAt: serverTimestamp(),
    };
    try {
      const snap = await getDoc(ref);
      if (snap.exists() && !isNew) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
      showToast(`Course "${course.shortCode}" published to User Panel!`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `courses/${id}`);
    }
  };

  const deleteCourse = async (courseId: string) => {
    try {
      await deleteDoc(doc(db, 'courses', courseId));
      showToast('Course deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `courses/${courseId}`);
    }
  };

  const saveLiveClass = async (
    cls: LiveClassItem,
    isNew = false
  ): Promise<LiveClassItem | null> => {
    const id = isNew ? makeSafeDocId('live', cls.title) : cls.id;
    const ref = doc(db, 'liveClasses', id);
    const webrtcRoomId = (cls.webrtcRoomId || `room-${id}`).slice(0, 128);
    const payload = {
      id,
      title: cls.title.slice(0, 180),
      courseName: cls.courseName.slice(0, 160),
      faculty: cls.faculty.slice(0, 120),
      facultyPhoto: (cls.facultyPhoto || '').slice(0, 600),
      date: (cls.date || 'Today').slice(0, 60),
      time: (cls.time || 'Live').slice(0, 60),
      duration: (cls.duration || '60 min').slice(0, 40),
      status: cls.status,
      attendees: Number(cls.attendees) || 0,
      thumbnail: (cls.thumbnail || '').slice(0, 600),
      topicSummary: (cls.topicSummary || '').slice(0, 1000),
      deliveryMode: cls.deliveryMode || 'webrtc',
      zoomLink: (cls.zoomLink || '').slice(0, 600),
      recordingUrl: (cls.recordingUrl || '').slice(0, 600),
      webrtcRoomId,
      isPaid: Boolean(cls.isPaid),
      price: Math.max(0, Number(cls.price) || 0),
      isPublished: cls.isPublished !== false,
      updatedAt: serverTimestamp(),
    };
    try {
      const snap = await getDoc(ref);
      if (snap.exists() && !isNew) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
      showToast(`Live Class "${cls.title}" saved.`);
      return { ...cls, id, webrtcRoomId };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `liveClasses/${id}`);
      return null;
    }
  };

  const deleteLiveClass = async (classId: string) => {
    try {
      await deleteDoc(doc(db, 'liveClasses', classId));
      showToast('Live class deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `liveClasses/${classId}`);
    }
  };

  const saveStudyMaterial = async (mat: StudyMaterialItem, isNew = false) => {
    const id = isNew ? makeSafeDocId('mat', mat.title) : mat.id;
    const ref = doc(db, 'studyMaterials', id);
    const payload = {
      id,
      title: mat.title.slice(0, 180),
      category: mat.category,
      fileType: 'PDF' as const,
      pages: Number(mat.pages) || 12,
      fileSize: (mat.fileSize || '2.4 MB').slice(0, 30),
      fileName: (mat.fileName || `${id}.pdf`).slice(0, 180),
      pdfUrl: (mat.pdfUrl || '').slice(0, 600),
      updatedAtLabel: new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      author: (mat.author || 'IFDA Faculty').slice(0, 120),
      previewSections: (mat.previewSections || []).slice(0, 20),
      isPublished: mat.isPublished !== false,
      updatedAt: serverTimestamp(),
    };
    try {
      const snap = await getDoc(ref);
      if (snap.exists() && !isNew) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
      showToast(`Study material "${mat.title}" published.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `studyMaterials/${id}`);
    }
  };

  const deleteStudyMaterial = async (materialId: string) => {
    try {
      await deleteDoc(doc(db, 'studyMaterials', materialId));
      showToast('Study material deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `studyMaterials/${materialId}`);
    }
  };

  const saveChalkboardVideo = async (video: ChalkboardVideoItem, isNew = false) => {
    const id = isNew ? makeSafeDocId('chalk', video.title) : video.id;
    const ref = doc(db, 'chalkboardVideos', id);
    const payload = {
      id,
      title: video.title.trim().slice(0, 180),
      category: video.category,
      duration: (video.duration || '02:00').trim().slice(0, 30),
      instructor: (video.instructor || 'IFDA Pattern Studio').trim().slice(0, 120),
      description: (video.description || '').trim().slice(0, 1200),
      videoUrl: video.videoUrl.trim().slice(0, 800),
      posterUrl: (video.posterUrl || '').trim().slice(0, 600),
      stepsSummary: (video.stepsSummary || [])
        .map((s) => s.trim().slice(0, 220))
        .filter(Boolean)
        .slice(0, 20),
      isPublished: video.isPublished !== false,
      createdAtLabel:
        video.createdAtLabel ||
        new Date().toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
      updatedAt: serverTimestamp(),
    };
    try {
      const snap = await getDoc(ref);
      if (snap.exists() && !isNew) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
      showToast(`Chalkboard video "${video.title}" saved!`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `chalkboardVideos/${id}`);
    }
  };

  const deleteChalkboardVideo = async (videoId: string) => {
    try {
      await deleteDoc(doc(db, 'chalkboardVideos', videoId));
      showToast('Chalkboard video deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `chalkboardVideos/${videoId}`);
    }
  };

  const saveOnlineTest = async (test: OnlineTestItem, isNew = false) => {
    const id = isNew ? makeSafeDocId('test', test.title) : test.id;
    const ref = doc(db, 'onlineTests', id);
    const payload = {
      id,
      title: test.title.slice(0, 180),
      courseName: test.courseName.slice(0, 160),
      status: test.status,
      questionsCount: test.questions.length,
      durationMinutes: Number(test.durationMinutes) || 15,
      passingPercent: Number(test.passingPercent) || 60,
      scheduledDate: (test.scheduledDate || '').slice(0, 80),
      questions: test.questions.slice(0, 60),
      isPublished: test.isPublished !== false,
      updatedAt: serverTimestamp(),
    };
    try {
      const snap = await getDoc(ref);
      if (snap.exists() && !isNew) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
      showToast(`Online Test "${test.title}" published.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `onlineTests/${id}`);
    }
  };

  const deleteOnlineTest = async (testId: string) => {
    try {
      await deleteDoc(doc(db, 'onlineTests', testId));
      showToast('Online test deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `onlineTests/${testId}`);
    }
  };

  const saveEvent = async (ev: FashionEvent, isNew = false) => {
    const id = isNew ? makeSafeDocId('evt', ev.name) : ev.id;
    const ref = doc(db, 'events', id);
    const payload = {
      id,
      name: ev.name.slice(0, 180),
      subtitle: (ev.subtitle || '').slice(0, 240),
      date: ev.date.slice(0, 60),
      time: (ev.time || '5:00 PM').slice(0, 60),
      location: ev.location.slice(0, 120),
      venue: (ev.venue || ev.location).slice(0, 200),
      fee: Number(ev.fee) || 0,
      feeLabel: (ev.feeLabel || 'Free for IFDA Students').slice(0, 120),
      organizer: (ev.organizer || 'IFDA Institute').slice(0, 160),
      status: ev.status,
      featuredOnHome: Boolean(ev.featuredOnHome),
      banner: (ev.banner || '').slice(0, 600),
      description: (ev.description || '').slice(0, 2000),
      highlights: (ev.highlights || []).slice(0, 20),
      gallery: (ev.gallery || []).slice(0, 20),
      isPublished: ev.isPublished !== false,
      updatedAt: serverTimestamp(),
    };
    try {
      const snap = await getDoc(ref);
      if (snap.exists() && !isNew) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
      showToast(`Event "${ev.name}" published.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `events/${id}`);
    }
  };

  const deleteEvent = async (eventId: string) => {
    try {
      await deleteDoc(doc(db, 'events', eventId));
      showToast('Event deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `events/${eventId}`);
    }
  };

  const saveShopProduct = async (prod: ShopProduct, isNew = false) => {
    const id = isNew ? makeSafeDocId('prod', prod.name) : prod.id;
    const ref = doc(db, 'shopProducts', id);
    const payload = {
      id,
      name: prod.name.slice(0, 180),
      category: prod.category,
      price: Number(prod.price) || 0,
      mrp: Number(prod.mrp) || Number(prod.price) || 0,
      description: (prod.description || '').slice(0, 1500),
      image: (prod.image || '').slice(0, 600),
      inStock: prod.inStock !== false,
      isPublished: prod.isPublished !== false,
      updatedAt: serverTimestamp(),
    };
    try {
      const snap = await getDoc(ref);
      if (snap.exists() && !isNew) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, { ...payload, createdAt: serverTimestamp() });
      }
      showToast(`Product "${prod.name}" saved to IFDA Shop!`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `shopProducts/${id}`);
    }
  };

  const deleteShopProduct = async (productId: string) => {
    try {
      await deleteDoc(doc(db, 'shopProducts', productId));
      showToast('Shop product deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `shopProducts/${productId}`);
    }
  };

  const updateShopOrderStatus = async (orderId: string, status: ShopOrder['status']) => {
    try {
      await updateDoc(doc(db, 'shopOrders', orderId), {
        status,
        updatedAt: serverTimestamp(),
      });
      showToast(`Order marked as ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shopOrders/${orderId}`);
    }
  };

  const updatePaymentStatus = async (paymentId: string, status: PaymentRecord['status']) => {
    try {
      await updateDoc(doc(db, 'payments', paymentId), {
        status,
      });
      showToast(`Payment marked as ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `payments/${paymentId}`);
    }
  };

  const updateAdmissionStatus = async (
    admissionId: string,
    status: AdmissionRecord['status']
  ) => {
    try {
      await updateDoc(doc(db, 'admissions', admissionId), {
        status,
        updatedAt: serverTimestamp(),
      });
      if (status === 'Approved') {
        const adm = allAdmissions.find((a) => a.id === admissionId);
        if (adm) {
          const firstPay = allPayments.find(
            (p) =>
              p.userId === adm.userId &&
              p.courseId === adm.courseId &&
              (p.installmentNumber === 1 || p.utrNumber === adm.utrNumber) &&
              p.status !== 'Paid'
          );
          if (firstPay) {
            await updateDoc(doc(db, 'payments', firstPay.id), { status: 'Paid' }).catch(() => {});
          }
        }
      }
      showToast(`Admission marked as ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `admissions/${admissionId}`);
    }
  };

  const replySupportTicket = async (
    ticketId: string,
    reply: string,
    status: SupportTicket['status']
  ) => {
    try {
      await updateDoc(doc(db, 'tickets', ticketId), {
        reply: reply.slice(0, 2000),
        status,
        updatedAt: serverTimestamp(),
      });
      showToast(`Reply sent to ticket ${ticketId}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `tickets/${ticketId}`);
    }
  };

  const issueCertificate = async (cert: Omit<CertificateRecord, 'id' | 'status'>) => {
    const id = makeSafeDocId('cert', cert.certificateNo);
    try {
      await setDoc(doc(db, 'certificates', id), {
        id,
        userId: (cert.userId || auth.currentUser?.uid || 'student').slice(0, 128),
        certificateNo: cert.certificateNo.slice(0, 80),
        courseName: cert.courseName.slice(0, 180),
        studentName: cert.studentName.slice(0, 120),
        completionDate: cert.completionDate.slice(0, 60),
        grade: cert.grade.slice(0, 60),
        status: 'Verified',
        directorName: cert.directorName.slice(0, 120),
        credentialHash: cert.credentialHash.slice(0, 120),
        createdAt: serverTimestamp(),
      });
      showToast(`Verified certificate issued to ${cert.studentName}!`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `certificates/${id}`);
    }
  };

  const sendBroadcastNotification = async (notif: {
    category: NotificationItem['category'];
    title: string;
    description: string;
    targetScreen?: ScreenId;
  }) => {
    const id = makeSafeDocId('notif');
    const dateLabel = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    try {
      await setDoc(doc(db, 'notifications', id), {
        id,
        userId: '',
        audience: 'all',
        category: notif.category,
        title: notif.title.slice(0, 180),
        description: notif.description.slice(0, 800),
        date: dateLabel,
        read: false,
        targetScreen: notif.targetScreen || 'home',
        createdAt: serverTimestamp(),
      });
      showToast('Broadcast notification sent to all students!');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `notifications/${id}`);
    }
  };

  const saveInstituteConfig = async (cfg: Partial<InstituteConfig>) => {
    const merged: InstituteConfig = { ...instituteConfig, ...cfg, id: 'settings', isPublic: true };
    setInstituteConfig(merged);
    try {
      const cleanSlides = Array.isArray(merged.heroSlides)
        ? merged.heroSlides.slice(0, 8).map((s, idx) => ({
            id: String(s.id || `slide-${idx + 1}`).slice(0, 40),
            badge: String(s.badge || '').slice(0, 80),
            headingPrefix: String(s.headingPrefix || '').slice(0, 100),
            headingBrand: String(s.headingBrand || '').slice(0, 80),
            subheading: String(s.subheading || '').slice(0, 200),
            ctaLabel: String(s.ctaLabel || '').slice(0, 50),
            targetScreen: s.targetScreen || 'all-courses',
            image: String(s.image || '').slice(0, 600),
            imageOnly: Boolean(s.imageOnly),
          }))
        : [];
      await setDoc(doc(db, 'instituteConfig', 'settings'), {
        id: 'settings',
        cloudinaryCloudName: (merged.cloudinaryCloudName || DEFAULT_CLOUDINARY_CLOUD_NAME).slice(
          0,
          120
        ),
        cloudinaryUploadPreset: (
          merged.cloudinaryUploadPreset || DEFAULT_CLOUDINARY_UPLOAD_PRESET
        ).slice(0, 120),
        institutePhone: (merged.institutePhone || '').slice(0, 40),
        instituteWhatsApp: (merged.instituteWhatsApp || '').slice(0, 40),
        instituteEmail: (merged.instituteEmail || '').slice(0, 160),
        supportHours: (merged.supportHours || '').slice(0, 120),
        instituteAddress: (merged.instituteAddress || '').slice(0, 300),
        directorName: (merged.directorName || 'Mr. Saim Khan').slice(0, 120),
        upiId: (merged.upiId || '').slice(0, 120),
        paymentQrUrl: (merged.paymentQrUrl || '').slice(0, 600),
        paymentNote: (merged.paymentNote || '').slice(0, 300),
        paymentGatewayProvider:
          merged.paymentGatewayProvider === 'upi-only' ? 'upi-only' : 'razorpay',
        paymentServerUrl: (
          sanitizePaymentServerUrl(merged.paymentServerUrl) || DEFAULT_IFDA_PAYMENT_SERVER
        ).slice(0, 300),
        paymentDisplayName: (
          merged.paymentDisplayName || DEFAULT_IFDA_PAYMENT_DISPLAY_NAME
        ).slice(0, 120),
        paymentOnlineEnabled: merged.paymentOnlineEnabled !== false,
        heroSlides: cleanSlides,
        ...(merged.promoOffer
          ? {
              promoOffer: {
                enabled: Boolean(merged.promoOffer.enabled),
                offerType: merged.promoOffer.offerType || 'Competition',
                badge: String(merged.promoOffer.badge || '').slice(0, 80),
                title: String(merged.promoOffer.title || '').slice(0, 180),
                subtitle: String(merged.promoOffer.subtitle || '').slice(0, 300),
                bannerImage: String(merged.promoOffer.bannerImage || '').slice(0, 600),
                feeAmount: Math.max(0, Number(merged.promoOffer.feeAmount) || 0),
                ctaLabel: String(merged.promoOffer.ctaLabel || 'Register Now').slice(0, 60),
                registrationCloseIso: String(merged.promoOffer.registrationCloseIso || '').slice(
                  0,
                  40
                ),
                registrationCloseLabel: String(
                  merged.promoOffer.registrationCloseLabel || ''
                ).slice(0, 100),
                timeline: Array.isArray(merged.promoOffer.timeline)
                  ? merged.promoOffer.timeline.slice(0, 6).map((step) => ({
                      label: String(step.label || '').slice(0, 80),
                      date: String(step.date || '').slice(0, 80),
                      detail: String(step.detail || '').slice(0, 220),
                    }))
                  : [],
                prizesHeadline: String(merged.promoOffer.prizesHeadline || '').slice(0, 160),
                prizesSummary: String(merged.promoOffer.prizesSummary || '').slice(0, 600),
                aboutText: String(merged.promoOffer.aboutText || '').slice(0, 1500),
                rulesText: String(merged.promoOffer.rulesText || '').slice(0, 1500),
              },
            }
          : {}),
        isPublic: true,
        updatedAt: serverTimestamp(),
      });
      showToast('Institute settings saved live to Firebase!');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'instituteConfig/settings');
    }
  };

  const addCourseDiscussion = async (
    courseId: string,
    courseName: string,
    text: string
  ): Promise<boolean> => {
    const uid = auth.currentUser?.uid;
    const cleanText = text.trim();
    if (!uid || !cleanText) {
      showToast('Please sign in and type a question first.');
      return false;
    }
    const id = makeSafeDocId('disc', courseId);
    const createdAtLabel = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
    try {
      await setDoc(doc(db, 'courseDiscussions', id), {
        id,
        courseId: courseId.slice(0, 128),
        courseName: courseName.slice(0, 180),
        userId: uid,
        studentName: (profile.name || auth.currentUser?.displayName || 'IFDA Student').slice(
          0,
          120
        ),
        text: cleanText.slice(0, 2000),
        reply: '',
        repliedBy: '',
        createdAtLabel,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Question sent to IFDA Faculty! You will see their reply here.');
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `courseDiscussions/${id}`);
      return false;
    }
  };

  const replyCourseDiscussion = async (postId: string, reply: string) => {
    const cleanReply = reply.trim();
    if (!postId || !cleanReply) return;
    try {
      await updateDoc(doc(db, 'courseDiscussions', postId), {
        reply: cleanReply.slice(0, 2000),
        repliedBy: (adminSession?.name || instituteConfig.directorName || 'IFDA Faculty').slice(
          0,
          120
        ),
        updatedAt: serverTimestamp(),
      });
      showToast('Faculty reply posted live to student classroom!');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `courseDiscussions/${postId}`);
    }
  };

  const deleteCourseDiscussion = async (postId: string) => {
    if (!postId) return;
    try {
      await deleteDoc(doc(db, 'courseDiscussions', postId));
      showToast('Discussion post deleted.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `courseDiscussions/${postId}`);
    }
  };

  const submitOfferRegistration = async (reg: {
    offerTitle: string;
    offerType: string;
    fullName: string;
    mobile: string;
    state: string;
    email?: string;
    note?: string;
    feeAmount: number;
    utrNumber?: string;
  }): Promise<OfferRegistrationRecord | null> => {
    const uid = auth.currentUser?.uid;
    if (!uid) {
      showToast('Please sign in first to submit registration.');
      return null;
    }
    const id = makeSafeDocId('offer');
    const createdAtLabel = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const record: OfferRegistrationRecord = {
      id,
      userId: uid,
      offerTitle: reg.offerTitle.slice(0, 200),
      offerType: reg.offerType.slice(0, 60),
      fullName: reg.fullName.trim().slice(0, 120),
      mobile: reg.mobile.trim().slice(0, 30),
      state: reg.state.trim().slice(0, 80),
      email: (reg.email || profile.email || '').trim().slice(0, 160),
      note: (reg.note || '').trim().slice(0, 500),
      feeAmount: Math.max(0, Number(reg.feeAmount) || 0),
      utrNumber: (reg.utrNumber || '').trim().slice(0, 100),
      status: 'Submitted',
      createdAtLabel,
    };
    try {
      await setDoc(doc(db, 'offerRegistrations', id), {
        ...record,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('Registration submitted! IFDA team has received your entry.');
      return record;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `offerRegistrations/${id}`);
      return null;
    }
  };

  const updateOfferRegistrationStatus = async (
    regId: string,
    status: OfferRegistrationRecord['status']
  ) => {
    if (!regId) return;
    try {
      await updateDoc(doc(db, 'offerRegistrations', regId), {
        status,
        updatedAt: serverTimestamp(),
      });
      showToast(`Offer registration marked as ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `offerRegistrations/${regId}`);
    }
  };

  const resetStudentDeviceSession = async (studentUid: string) => {
    if (!studentUid) return;
    try {
      await updateDoc(doc(db, 'users', studentUid), {
        activeSessionId: '',
        activeDeviceLabel: '',
        updatedAt: serverTimestamp(),
      });
      showToast('Student device lock cleared! They can now sign in on a new device.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${studentUid}`);
    }
  };

  return (
    <AppContext.Provider
      value={{
        route,
        history,
        navigate,
        goBack,
        activeTab,
        drawerOpen,
        setDrawerOpen,
        toastMessage,
        showToast,

        firebaseUser,
        authReady,
        isLoggedIn: Boolean(firebaseUser),
        loginWithEmail,
        registerWithEmail,
        resetPasswordByEmail,
        changeOwnPassword,
        signInWithGoogle,
        logout,

        adminRole,
        adminSession,
        loginMainAdminWithPassword,
        loginAsMainAdminWithGoogle,
        loginAsCoAdmin,
        exitAdminPanel,
        logoutAdminSession,

        courses,
        liveClasses,
        studyMaterials,
        onlineTests,
        events,
        shopProducts,
        chalkboardVideos,
        instituteConfig,
        catalogLoaded,

        profile,
        updateProfile,
        enrolledCourses,
        enrollInCourse,
        toggleLessonComplete,
        remindedClassIds,
        toggleClassReminder,
        bookmarkedMaterialIds,
        toggleMaterialBookmark,
        examResults,
        saveExamResult,
        registeredEvents,
        registerForEvent,
        certificates,
        tickets,
        createTicket,
        notifications,
        unreadCount,
        markNotificationRead,
        markAllNotificationsRead,
        payments,
        verifiedServerPayments,
        registerVerifiedServerPayment,
        isServerPaymentVerified,
        submitInstallmentPayment,
        submitLiveClassPayment,
        myShopOrders,
        placeShopOrder,
        attendance,
        portfolio,
        addPortfolioWork,
        courseDiscussions,
        addCourseDiscussion,
        replyCourseDiscussion,
        deleteCourseDiscussion,
        myOfferRegistrations,
        allOfferRegistrations,
        submitOfferRegistration,
        updateOfferRegistrationStatus,
        settings,
        updateSettings,

        coAdmins,
        allAdmissions,
        allPayments,
        allShopOrders,
        allTickets,
        allStudents,
        allCertificates,
        allEventRegistrations,

        createCoAdmin,
        toggleCoAdminActive,
        resetCoAdminPassword,
        deleteCoAdmin,
        saveCourse,
        deleteCourse,
        saveLiveClass,
        deleteLiveClass,
        saveStudyMaterial,
        deleteStudyMaterial,
        saveOnlineTest,
        deleteOnlineTest,
        saveEvent,
        deleteEvent,
        saveShopProduct,
        deleteShopProduct,
        saveChalkboardVideo,
        deleteChalkboardVideo,
        updateShopOrderStatus,
        updatePaymentStatus,
        updateAdmissionStatus,
        replySupportTicket,
        issueCertificate,
        sendBroadcastNotification,
        saveInstituteConfig,
        resetStudentDeviceSession,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};
