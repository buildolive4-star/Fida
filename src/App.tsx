import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ScreenGuard } from './components/ScreenGuard';
import { ChromePaymentModal } from './components/ChromePaymentModal';
import { AutoInstallPromptModal, OfflineIndicator } from './components/PWAInstallButton';
import {
  BottomNavBar,
  MainHeader,
  NavigationDrawer,
  ToastBanner,
} from './components/AppChrome';
import { HomePage } from './pages/HomePage';
import { LoginPage, RegisterPage, SplashScreen } from './pages/AuthPages';
import { AdmissionFormPage, AllCoursesPage, CourseDetailsPage } from './pages/CoursesPages';
import {
  CourseLearningPage,
  LessonVideoPlayerPage,
  LiveClassesPage,
  MyCoursesPage,
} from './pages/LearningPages';
import {
  ExamInterfacePage,
  ExamResultPage,
  OnlineTestsPage,
  PdfViewerPage,
  StudyMaterialsPage,
} from './pages/ResourcesExamPages';
import {
  CertificatePreviewPage,
  CertificatesPage,
  EventDetailsPage,
  EventRegistrationPage,
  EventsPage,
  SupportPage,
  SupportTicketPage,
} from './pages/EventsCertSupportPages';
import {
  AttendancePage,
  EditProfilePage,
  FashionPortfolioPage,
  MyPaymentsPage,
  MyProfilePage,
  NotificationsPage,
  SettingsPage,
} from './pages/ProfileAccountPages';
import { AdminDashboardPage, AdminGatePage } from './pages/AdminPages';
import { ShopPage } from './pages/ShopPage';
import { SloperPage } from './pages/SloperPage';
import { ChalkboardPage } from './pages/ChalkboardPage';

const AppRouter: React.FC = () => {
  const { route, settings, authReady, firebaseUser, adminRole } = useApp();

  const isAuthenticated = Boolean(firebaseUser) || adminRole !== 'none';
  const isAuthScreen =
    route.screen === 'splash' || route.screen === 'login' || route.screen === 'register';
  const isAdminScreen =
    route.screen === 'admin-gate' || route.screen === 'admin-dashboard';

  // Enforce mandatory sign-in/sign-up before accessing any student portal content
  const blockedByAuth = authReady && !isAuthenticated && !isAuthScreen && !isAdminScreen;
  const effectiveAuthView = isAuthScreen || blockedByAuth;

  const showMainHeader =
    !isAdminScreen &&
    !blockedByAuth &&
    (route.screen === 'home' ||
      route.screen === 'my-courses' ||
      route.screen === 'events' ||
      route.screen === 'certificates' ||
      route.screen === 'support' ||
      route.screen === 'my-profile');

  const renderScreen = () => {
    if (blockedByAuth) {
      return <LoginPage />;
    }
    switch (route.screen) {
      case 'splash':
        return <SplashScreen />;
      case 'login':
        return <LoginPage />;
      case 'register':
        return <RegisterPage />;
      case 'home':
        return <HomePage />;
      case 'all-courses':
        return <AllCoursesPage />;
      case 'course-details':
        return <CourseDetailsPage />;
      case 'admission-form':
        return <AdmissionFormPage />;
      case 'my-courses':
        return <MyCoursesPage />;
      case 'course-learning':
        return <CourseLearningPage />;
      case 'lesson-player':
        return <LessonVideoPlayerPage />;
      case 'live-classes':
        return <LiveClassesPage />;
      case 'study-materials':
        return <StudyMaterialsPage />;
      case 'pdf-viewer':
        return <PdfViewerPage />;
      case 'online-tests':
        return <OnlineTestsPage />;
      case 'exam-interface':
        return <ExamInterfacePage />;
      case 'exam-result':
        return <ExamResultPage />;
      case 'events':
        return <EventsPage />;
      case 'event-details':
        return <EventDetailsPage />;
      case 'event-registration':
        return <EventRegistrationPage />;
      case 'certificates':
        return <CertificatesPage />;
      case 'certificate-preview':
        return <CertificatePreviewPage />;
      case 'support':
        return <SupportPage />;
      case 'support-ticket':
        return <SupportTicketPage />;
      case 'notifications':
        return <NotificationsPage />;
      case 'my-profile':
        return <MyProfilePage />;
      case 'edit-profile':
        return <EditProfilePage />;
      case 'my-payments':
        return <MyPaymentsPage />;
      case 'attendance':
        return <AttendancePage />;
      case 'fashion-portfolio':
        return <FashionPortfolioPage />;
      case 'shop':
        return <ShopPage />;
      case 'sloper':
        return <SloperPage />;
      case 'chalkboard':
        return <ChalkboardPage />;
      case 'settings':
        return <SettingsPage />;
      case 'admin-gate':
        return <AdminGatePage />;
      case 'admin-dashboard':
        return <AdminDashboardPage />;
      default:
        return <HomePage />;
    }
  };

  if (isAdminScreen) {
    return (
      <div className="min-h-[100dvh] w-full bg-[#F6F1F4] ifda-protected-surface">
        <main className="min-h-[100dvh] w-full flex flex-col">{renderScreen()}</main>
        <ToastBanner />
        <OfflineIndicator />
        <ScreenGuard />
      </div>
    );
  }

  return (
    <div
      className={`min-h-[100dvh] w-full transition-all duration-300 ifda-protected-surface ${
        settings.mobileFrameMode
          ? 'bg-[#ECE5EA] lg:py-6 lg:px-4 flex justify-center items-start'
          : 'bg-[#F6F1F4]'
      }`}
    >
      <div
        className={`w-full bg-white flex flex-col relative transition-all duration-300 ${
          settings.mobileFrameMode
            ? 'max-w-[396px] min-h-[100dvh] lg:min-h-[844px] lg:rounded-[34px] lg:shadow-[0_24px_60px_rgba(24,24,24,0.22)] lg:border-[8px] lg:border-[#181818] overflow-x-clip'
            : 'max-w-5xl mx-auto min-h-[100dvh] shadow-[0_0_40px_rgba(165,0,80,0.06)]'
        }`}
      >
        {/* Sticky Main Header on Top-Level Tab Screens */}
        {showMainHeader && <MainHeader />}

        {/* Active Screen Content */}
        <main className="flex-1 flex flex-col">{renderScreen()}</main>

        {/* Section 7: Fixed/Sticky Bottom Navigation Bar (6 Exact Tabs) */}
        {!effectiveAuthView && <BottomNavBar />}

        {/* Slide-Out Left Hamburger Navigation Drawer */}
        <NavigationDrawer />

        {/* Non-blocking Toast Feedback */}
        <ToastBanner />

        {/* Screenshot & Screen Recording Protection Layer */}
        <ScreenGuard />

        {/* External Chrome Payment Waiting Overlay */}
        <ChromePaymentModal />

        {/* PWA Offline Connectivity Indicator */}
        <OfflineIndicator />

        {/* Zero-Warning 1-Tap Install Prompt when arriving from /download/?install=1 */}
        <AutoInstallPromptModal />
      </div>
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
