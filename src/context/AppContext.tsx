import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AppSettings,
  AttendanceRecord,
  BottomTabId,
  CertificateRecord,
  EnrolledCourse,
  EventRegistrationRecord,
  ExamResultRecord,
  NotificationItem,
  PaymentRecord,
  PortfolioWork,
  RouteState,
  ScreenId,
  StudentProfile,
  SupportTicket,
} from '../types/app';
import {
  COURSES,
  INITIAL_ATTENDANCE,
  INITIAL_CERTIFICATES,
  INITIAL_ENROLLED_COURSES,
  INITIAL_EXAM_RESULTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYMENTS,
  INITIAL_PORTFOLIO,
  INITIAL_STUDENT_PROFILE,
  INITIAL_TICKETS,
} from '../data/mockData';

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

  // Auth & Profile
  isLoggedIn: boolean;
  loginDemo: (phoneOrEmail: string) => void;
  registerDemo: (name: string, phone: string, email: string) => void;
  logoutDemo: () => void;
  profile: StudentProfile;
  updateProfile: (updated: Partial<StudentProfile>) => void;

  // Courses & Learning
  enrolledCourses: EnrolledCourse[];
  enrollInCourse: (courseId: string, applicantName?: string) => void;
  toggleLessonComplete: (courseId: string, lessonId: string) => void;

  // Live Classes & Study Materials
  remindedClassIds: string[];
  toggleClassReminder: (classId: string) => void;
  bookmarkedMaterialIds: string[];
  toggleMaterialBookmark: (materialId: string) => void;

  // Exams
  examResults: ExamResultRecord[];
  saveExamResult: (result: ExamResultRecord) => void;

  // Events
  registeredEvents: EventRegistrationRecord[];
  registerForEvent: (eventId: string, participantName: string, category: string) => EventRegistrationRecord;

  // Certificates
  certificates: CertificateRecord[];

  // Support
  tickets: SupportTicket[];
  createTicket: (ticket: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>) => SupportTicket;

  // Notifications
  notifications: NotificationItem[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Payments, Attendance, Portfolio, Settings
  payments: PaymentRecord[];
  attendance: AttendanceRecord[];
  portfolio: PortfolioWork[];
  addPortfolioWork: (work: Omit<PortfolioWork, 'id' | 'createdAt'>) => void;
  settings: AppSettings;
  updateSettings: (partial: Partial<AppSettings>) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const STORAGE_KEY = 'ifda_student_app_state_v1';

function loadPersisted<T>(key: string, fallback: T): T {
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

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [history, setHistory] = useState<RouteState[]>([{ screen: 'home' }]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => loadPersisted('isLoggedIn', true));
  const [profile, setProfile] = useState<StudentProfile>(() =>
    loadPersisted('profile', INITIAL_STUDENT_PROFILE)
  );
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>(() =>
    loadPersisted('enrolledCourses', INITIAL_ENROLLED_COURSES)
  );
  const [remindedClassIds, setRemindedClassIds] = useState<string[]>(() =>
    loadPersisted('remindedClassIds', ['live-2'])
  );
  const [bookmarkedMaterialIds, setBookmarkedMaterialIds] = useState<string[]>(() =>
    loadPersisted('bookmarkedMaterialIds', ['mat-1'])
  );
  const [examResults, setExamResults] = useState<ExamResultRecord[]>(() =>
    loadPersisted('examResults', INITIAL_EXAM_RESULTS)
  );
  const [registeredEvents, setRegisteredEvents] = useState<EventRegistrationRecord[]>(() =>
    loadPersisted('registeredEvents', [])
  );
  const [certificates, setCertificates] = useState<CertificateRecord[]>(() =>
    loadPersisted('certificates', INITIAL_CERTIFICATES)
  );
  const [tickets, setTickets] = useState<SupportTicket[]>(() =>
    loadPersisted('tickets', INITIAL_TICKETS)
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadPersisted('notifications', INITIAL_NOTIFICATIONS)
  );
  const [payments, setPayments] = useState<PaymentRecord[]>(() =>
    loadPersisted('payments', INITIAL_PAYMENTS)
  );
  const [attendance] = useState<AttendanceRecord[]>(INITIAL_ATTENDANCE);
  const [portfolio, setPortfolio] = useState<PortfolioWork[]>(() =>
    loadPersisted('portfolio', INITIAL_PORTFOLIO)
  );
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadPersisted('settings', {
      pushNotifications: true,
      classReminders: true,
      wifiOnlyDownloads: false,
      videoQuality: 'Auto (HD)',
      mobileFrameMode: false,
    })
  );

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          isLoggedIn,
          profile,
          enrolledCourses,
          remindedClassIds,
          bookmarkedMaterialIds,
          examResults,
          registeredEvents,
          certificates,
          tickets,
          notifications,
          payments,
          portfolio,
          settings,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [
    isLoggedIn,
    profile,
    enrolledCourses,
    remindedClassIds,
    bookmarkedMaterialIds,
    examResults,
    registeredEvents,
    certificates,
    tickets,
    notifications,
    payments,
    portfolio,
    settings,
  ]);

  const route = history[history.length - 1];
  const activeTab = getActiveTabForScreen(route.screen);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2800);
    return () => clearTimeout(t);
  }, [toastMessage]);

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
      return next.slice(-20);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBack = () => {
    setHistory((prev) => {
      if (prev.length <= 1) return [{ screen: 'home' }];
      return prev.slice(0, -1);
    });
  };

  const loginDemo = (phoneOrEmail: string) => {
    setIsLoggedIn(true);
    if (phoneOrEmail.includes('@')) {
      setProfile((p) => ({ ...p, email: phoneOrEmail }));
    }
    showToast(`Welcome back, ${profile.name.split(' ')[0]}!`);
    setHistory([{ screen: 'home' }]);
  };

  const registerDemo = (name: string, phone: string, email: string) => {
    setIsLoggedIn(true);
    setProfile((p) => ({
      ...p,
      name: name.trim() || p.name,
      phone: phone.trim() || p.phone,
      email: email.trim() || p.email,
      studentId: `IFDA-2026-${Math.floor(1000 + Math.random() * 8999)}`,
    }));
    showToast('Account created! Welcome to IFDA Student App.');
    setHistory([{ screen: 'home' }]);
  };

  const logoutDemo = () => {
    setIsLoggedIn(false);
    setDrawerOpen(false);
    showToast('Signed out safely.');
    setHistory([{ screen: 'login' }]);
  };

  const updateProfile = (updated: Partial<StudentProfile>) => {
    setProfile((p) => ({ ...p, ...updated }));
    showToast('Profile updated successfully.');
  };

  const enrollInCourse = (courseId: string, applicantName?: string) => {
    const course = COURSES.find((c) => c.id === courseId);
    if (!course) return;
    const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);

    setEnrolledCourses((prev) => {
      if (prev.some((e) => e.courseId === courseId)) return prev;
      return [
        {
          courseId,
          enrolledDate: '27 Nov 2026',
          status: 'ongoing',
          completedLessonIds: [],
          totalLessons,
          batchCode: `${course.shortCode}-2026-N1`,
          nextClassText: 'Orientation Live • Monday, 11:00 AM',
        },
        ...prev,
      ];
    });

    setPayments((prev) => [
      {
        id: `pay-${Date.now()}`,
        receiptNo: `IFDA-REC-${Math.floor(9100 + Math.random() * 899)}`,
        title: `${course.shortCode} – Admission Registration Fee`,
        amount: course.admissionFee,
        date: '27 Nov 2026',
        method: 'Online Admission Portal',
        status: 'Paid',
      },
      ...prev,
    ]);

    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        category: 'Courses',
        title: `Admission submitted for ${course.shortCode}!`,
        description: `Dear ${applicantName || profile.name}, your enrollment for ${course.name} is active under My Courses.`,
        date: 'Just now',
        read: false,
        targetScreen: 'my-courses',
      },
      ...prev,
    ]);
  };

  const toggleLessonComplete = (courseId: string, lessonId: string) => {
    setEnrolledCourses((prev) =>
      prev.map((ec) => {
        if (ec.courseId !== courseId) return ec;
        const exists = ec.completedLessonIds.includes(lessonId);
        const nextIds = exists
          ? ec.completedLessonIds.filter((id) => id !== lessonId)
          : [...ec.completedLessonIds, lessonId];
        const isDone = nextIds.length >= ec.totalLessons;
        if (isDone && ec.status !== 'completed') {
          const course = COURSES.find((c) => c.id === courseId);
          if (course) {
            setCertificates((certs) => {
              if (certs.some((c) => c.courseName === course.name)) return certs;
              return [
                {
                  id: `cert-${Date.now()}`,
                  certificateNo: `IFDA-${course.shortCode}-2026-${Math.floor(1000 + Math.random() * 8999)}`,
                  courseName: course.name,
                  studentName: profile.name,
                  completionDate: '27 Nov 2026',
                  grade: 'Distinction (A+)',
                  status: 'Verified',
                  directorName: 'Dr. Kavita Malhotra',
                  credentialHash: `VERIFIED-IFDA-${course.shortCode}`,
                },
                ...certs,
              ];
            });
          }
        }
        return {
          ...ec,
          completedLessonIds: nextIds,
          status: isDone ? 'completed' : 'ongoing',
        };
      })
    );
  };

  const toggleClassReminder = (classId: string) => {
    setRemindedClassIds((prev) => {
      const has = prev.includes(classId);
      showToast(has ? 'Class reminder removed.' : 'Reminder set! We will notify you 15 mins before.');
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

  const saveExamResult = (result: ExamResultRecord) => {
    setExamResults((prev) => [result, ...prev.filter((r) => r.testId !== result.testId)]);
    setNotifications((prev) => [
      {
        id: `notif-exam-${Date.now()}`,
        category: 'Exams',
        title: `Test Result: ${result.percentage}% (${result.passed ? 'Passed' : 'Needs Review'})`,
        description: `You scored ${result.marksObtained}/${result.totalMarks} in ${result.testTitle}.`,
        date: 'Just now',
        read: false,
        targetScreen: 'online-tests',
      },
      ...prev,
    ]);
  };

  const registerForEvent = (
    eventId: string,
    participantName: string,
    category: string
  ): EventRegistrationRecord => {
    const existing = registeredEvents.find((r) => r.eventId === eventId);
    if (existing) return existing;
    const rec: EventRegistrationRecord = {
      eventId,
      passId: `IFDA-EVT-${Math.floor(10000 + Math.random() * 89999)}`,
      participantName,
      category,
      registeredAt: '27 Nov 2026',
    };
    setRegisteredEvents((prev) => [rec, ...prev]);
    setNotifications((prev) => [
      {
        id: `notif-evt-${Date.now()}`,
        category: 'Events',
        title: 'Event Registration Confirmed!',
        description: `Your pass ${rec.passId} is confirmed. Show your digital pass at the venue gate.`,
        date: 'Just now',
        read: false,
        targetScreen: 'events',
      },
      ...prev,
    ]);
    return rec;
  };

  const createTicket = (
    ticketData: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>
  ): SupportTicket => {
    const newTicket: SupportTicket = {
      ...ticketData,
      id: `TKT-${Math.floor(2100 + Math.random() * 899)}`,
      status: 'Open',
      createdAt: '27 Nov 2026',
      reply: 'Your ticket has been received by IFDA Student Support. Expected response within 4 working hours.',
    };
    setTickets((prev) => [newTicket, ...prev]);
    showToast(`Support ticket ${newTicket.id} submitted.`);
    return newTicket;
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast('All notifications marked as read.');
  };

  const addPortfolioWork = (work: Omit<PortfolioWork, 'id' | 'createdAt'>) => {
    setPortfolio((prev) => [
      {
        ...work,
        id: `port-${Date.now()}`,
        createdAt: 'Nov 2026',
      },
      ...prev,
    ]);
    showToast('Design piece added to your Fashion Portfolio!');
  };

  const updateSettings = (partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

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
        isLoggedIn,
        loginDemo,
        registerDemo,
        logoutDemo,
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
