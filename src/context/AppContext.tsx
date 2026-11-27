import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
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
  CoAdminPermission,
  CoAdminRecord,
  CourseItem,
  EnrolledCourse,
  EventRegistrationRecord,
  ExamResultRecord,
  FashionEvent,
  InstituteConfig,
  LiveClassItem,
  NotificationItem,
  OnlineTestItem,
  PaymentRecord,
  PortfolioWork,
  RouteState,
  ScreenId,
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
  signInWithGoogle: () => Promise<FirebaseUser | null>;
  logout: () => Promise<void>;

  adminRole: AdminRole;
  adminSession: AdminSessionInfo | null;
  loginMainAdminWithPassword: (
    password: string,
    isFirstTimeSetup?: boolean
  ) => Promise<AuthActionResult>;
  loginAsMainAdminWithGoogle: () => Promise<boolean>;
  loginAsCoAdmin: (name: string, password: string) => Promise<AuthActionResult>;
  exitAdminPanel: () => void;
  logoutAdminSession: () => Promise<void>;

  // 100% Live Firestore Catalog Data (Zero prototype/demo fallback)
  courses: CourseItem[];
  liveClasses: LiveClassItem[];
  studyMaterials: StudyMaterialItem[];
  onlineTests: OnlineTestItem[];
  events: FashionEvent[];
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
  attendance: AttendanceRecord[];
  portfolio: PortfolioWork[];
  addPortfolioWork: (work: Omit<PortfolioWork, 'id' | 'createdAt'>) => Promise<boolean>;
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => void;

  // Admin Collections & Actions
  coAdmins: CoAdminRecord[];
  allAdmissions: AdmissionRecord[];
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

  saveLiveClass: (cls: LiveClassItem, isNew?: boolean) => Promise<void>;
  deleteLiveClass: (classId: string) => Promise<void>;

  saveStudyMaterial: (mat: StudyMaterialItem, isNew?: boolean) => Promise<void>;
  deleteStudyMaterial: (materialId: string) => Promise<void>;

  saveOnlineTest: (test: OnlineTestItem, isNew?: boolean) => Promise<void>;
  deleteOnlineTest: (testId: string) => Promise<void>;

  saveEvent: (ev: FashionEvent, isNew?: boolean) => Promise<void>;
  deleteEvent: (eventId: string) => Promise<void>;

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
];

const DEFAULT_CONFIG: InstituteConfig = {
  id: 'settings',
  cloudinaryCloudName: '',
  cloudinaryUploadPreset: '',
  institutePhone: '+91 11 4582 9900',
  instituteEmail: 'help@ifda.in',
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
  if (code === 'auth/invalid-email') {
    return { ok: false, error: 'Please enter a valid email address.' };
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

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [history, setHistory] = useState<RouteState[]>([{ screen: 'splash' }]);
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
  const [attendance] = useState<AttendanceRecord[]>([]);
  const [portfolio, setPortfolio] = useState<PortfolioWork[]>([]);

  // Admin datasets
  const [coAdmins, setCoAdmins] = useState<CoAdminRecord[]>([]);
  const [allAdmissions, setAllAdmissions] = useState<AdmissionRecord[]>([]);
  const [allTickets, setAllTickets] = useState<SupportTicket[]>([]);
  const [allStudents, setAllStudents] = useState<StudentProfile[]>([]);
  const [allCertificates, setAllCertificates] = useState<CertificateRecord[]>([]);
  const [allEventRegistrations, setAllEventRegistrations] = useState<EventRegistrationRecord[]>([]);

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
  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3200);
  };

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
        setPortfolio([]);
        setAuthReady(true);
        return;
      }

      const verified = isUserVerifiedInApp(user);
      const isCoAdminInternalAccount = Boolean(user.email?.endsWith('@coadmin.ifda.internal'));

      // Check Main Admin (buildolive4@gmail.com)
      const isMain =
        user.email?.toLowerCase() === MAIN_ADMIN_EMAIL.toLowerCase() && verified;

      if (isMain) {
        setAdminSession({
          role: 'main-admin',
          name: user.displayName || 'IFDA Main Admin',
          email: user.email || MAIN_ADMIN_EMAIL,
          permissions: ALL_PERMISSIONS,
        });
      } else {
        // Check if this UID has an active verified Co-Admin session doc
        try {
          const adminDoc = await getDoc(doc(db, 'admins', user.uid));
          if (adminDoc.exists()) {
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
          setAdminSession(null);
        }
      }

      // Sync real student profile in users/{uid} (skip internal Co-Admin auth accounts)
      if (!isCoAdminInternalAccount) {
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
            setProfile(newProfile);
            await setDoc(userRef, {
              ...newProfile,
              uid: user.uid,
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
              cloudinaryCloudName: String(raw.cloudinaryCloudName || ''),
              cloudinaryUploadPreset: String(raw.cloudinaryUploadPreset || ''),
              institutePhone: String(raw.institutePhone || DEFAULT_CONFIG.institutePhone),
              instituteEmail: String(raw.instituteEmail || DEFAULT_CONFIG.instituteEmail),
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
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;
    const unsubs: (() => void)[] = [];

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

    return () => unsubs.forEach((u) => u());
  }, [authReady, firebaseUser]);

  // 4. Admin-Only Collections Listeners
  useEffect(() => {
    if (!authReady || !firebaseUser || adminRole === 'none') {
      setCoAdmins([]);
      setAllAdmissions([]);
      setAllTickets([]);
      setAllStudents([]);
      setAllCertificates([]);
      setAllEventRegistrations([]);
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

    return () => unsubs.forEach((u) => u());
  }, [authReady, firebaseUser, adminRole]);

  // 100% Real Firestore Catalog (NO prototype / starter fallback)
  const courses = fsCourses;
  const liveClasses = fsLiveClasses;
  const studyMaterials = fsMaterials;
  const onlineTests = fsTests;
  const events = fsEvents;

  const notifications = [...broadcastNotifs, ...personalNotifs].filter(
    (item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx
  );
  const unreadCount = notifications.filter((n) => !n.read).length;

  const route = history[history.length - 1];
  const activeTab = getActiveTabForScreen(route.screen);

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
      if (topLevelTabs.includes(screen) && !params) {
        return [{ screen }];
      }
      const next = [...prev, { screen, params }];
      return next.slice(-25);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBack = () => {
    setHistory((prev) => {
      if (prev.length <= 1) return [{ screen: 'home' }];
      return prev.slice(0, -1);
    });
  };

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
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      await updateFirebaseProfile(cred.user, { displayName: cleanName });

      const newProfile: StudentProfile = {
        ...EMPTY_PROFILE,
        uid: cred.user.uid,
        name: cleanName.slice(0, 120),
        phone: cleanPhone.slice(0, 30),
        email: cleanEmail.slice(0, 160),
        studentId: `IFDA-${new Date().getFullYear()}-${cred.user.uid.slice(0, 4).toUpperCase()}`,
      };
      setProfile(newProfile);

      await setDoc(doc(db, 'users', cred.user.uid), {
        ...newProfile,
        uid: cred.user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      showToast(`Welcome to IFDA, ${cleanName}!`);
      setHistory([{ screen: 'home' }]);
      return { ok: true };
    } catch (err) {
      return mapFirebaseAuthError(err, 'Could not create student account.');
    }
  };

  const resetPasswordByEmail = async (email: string): Promise<AuthActionResult> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return { ok: false, error: 'Enter your registered email address first.' };
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      showToast(`Password reset link sent to ${cleanEmail}`);
      return { ok: true };
    } catch (err) {
      return mapFirebaseAuthError(err, 'Could not send password reset email.');
    }
  };

  const signInWithGoogle = async (): Promise<FirebaseUser | null> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      showToast(`Signed in as ${cred.user.displayName || cred.user.email}`);
      return cred.user;
    } catch (err) {
      const code = getFirebaseErrorCode(err);
      if (code === 'auth/popup-blocked' || code === 'auth/popup-closed-by-user') {
        showToast('Google popup was blocked or closed. Use Email & Password inside the app.');
      } else {
        showToast('Use Email & Password login inside the app for mobile/APK reliability.');
      }
      return null;
    }
  };

  const logout = async () => {
    setDrawerOpen(false);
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

      setAdminSession({
        role: 'main-admin',
        name: cred.user.displayName || 'IFDA Main Admin',
        email: MAIN_ADMIN_EMAIL,
        permissions: ALL_PERMISSIONS,
      });
      showToast('Main Admin verified! Opening Admin Panel.');
      setHistory([{ screen: 'admin-dashboard' }]);
      return { ok: true };
    } catch (err) {
      return mapFirebaseAuthError(err, 'Main Admin sign-in failed.');
    }
  };

  const loginAsMainAdminWithGoogle = async (): Promise<boolean> => {
    let user = auth.currentUser;
    if (!user || user.email?.toLowerCase() !== MAIN_ADMIN_EMAIL.toLowerCase()) {
      user = await signInWithGoogle();
    }
    if (!user) return false;
    if (user.email?.toLowerCase() !== MAIN_ADMIN_EMAIL.toLowerCase() || !isUserVerifiedInApp(user)) {
      showToast(`Access denied. Only ${MAIN_ADMIN_EMAIL} can sign in as Main Admin.`);
      return false;
    }
    setAdminSession({
      role: 'main-admin',
      name: user.displayName || 'IFDA Main Admin',
      email: user.email,
      permissions: ALL_PERMISSIONS,
    });
    showToast('Main Admin verified! Opening Admin Panel.');
    setHistory([{ screen: 'admin-dashboard' }]);
    return true;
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
    } catch {
      // Invalid Co-Admin name/password or disabled account — sign out immediately!
      try {
        await signOut(auth);
      } catch {
        // ignore
      }
      return {
        ok: false,
        error: 'Invalid Co-Admin Name or Password, or this Co-Admin account is disabled.',
      };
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
    setHistory([{ screen: 'home' }]);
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
    const receiptNo = `IFDA-REC-${Math.floor(1000 + Math.random() * 8999)}`;
    const paymentId = makeSafeDocId('pay');

    try {
      const admId = makeSafeDocId('adm', course.shortCode);
      await setDoc(doc(db, 'admissions', admId), {
        id: admId,
        userId: uid,
        courseId: course.id,
        courseName: course.name.slice(0, 180),
        fullName: (applicantName || profile.name || 'Student').slice(0, 120),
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
        status: 'Submitted',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const enrId = `${uid}_${course.id}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
      await setDoc(doc(db, 'enrollments', enrId), {
        id: enrId,
        userId: uid,
        courseId: course.id,
        studentName: (applicantName || profile.name || 'Student').slice(0, 120),
        enrolledDate: todayLabel,
        status: 'ongoing',
        completedLessonIds: [],
        totalLessons,
        batchCode: `${course.shortCode}-${new Date().getFullYear()}`,
        nextClassText: 'Check Live Classes tab for schedule',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'payments', paymentId), {
        id: paymentId,
        userId: uid,
        studentName: (applicantName || profile.name || 'Student').slice(0, 120),
        receiptNo,
        title: `${course.shortCode} – Admission Registration Fee`.slice(0, 180),
        amount: course.admissionFee,
        date: todayLabel,
        method: 'Online Admission Portal',
        status: 'Paid',
        createdAt: serverTimestamp(),
      });

      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'admissions');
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
      return { ok: false, error: 'Only Main Admin (buildolive4@gmail.com) can create Co-Admins.' };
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

  const saveLiveClass = async (cls: LiveClassItem, isNew = false) => {
    const id = isNew ? makeSafeDocId('live', cls.title) : cls.id;
    const ref = doc(db, 'liveClasses', id);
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
      webrtcRoomId: (cls.webrtcRoomId || `room-${id}`).slice(0, 128),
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
      showToast(`Live Class "${cls.title}" published.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `liveClasses/${id}`);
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

  const updateAdmissionStatus = async (
    admissionId: string,
    status: AdmissionRecord['status']
  ) => {
    try {
      await updateDoc(doc(db, 'admissions', admissionId), {
        status,
        updatedAt: serverTimestamp(),
      });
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
      await setDoc(doc(db, 'instituteConfig', 'settings'), {
        id: 'settings',
        cloudinaryCloudName: merged.cloudinaryCloudName.slice(0, 120),
        cloudinaryUploadPreset: merged.cloudinaryUploadPreset.slice(0, 120),
        institutePhone: merged.institutePhone.slice(0, 40),
        instituteEmail: merged.instituteEmail.slice(0, 160),
        isPublic: true,
        updatedAt: serverTimestamp(),
      });
      showToast('Cloudinary & Institute settings saved to Firebase.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'instituteConfig/settings');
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
        attendance,
        portfolio,
        addPortfolioWork,
        settings,
        updateSettings,

        coAdmins,
        allAdmissions,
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
        updateAdmissionStatus,
        replySupportTicket,
        issueCertificate,
        sendBroadcastNotification,
        saveInstituteConfig,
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
