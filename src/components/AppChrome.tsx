import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BatteryCharging,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileText,
  Film,
  GraduationCap,
  Headphones,
  Home,
  Image as ImageIcon,
  LogIn,
  LogOut,
  Menu,
  PlayCircle,
  Scissors,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Signal,
  Smartphone,
  Sparkles,
  User,
  Wifi,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { ASSETS } from '../data/mockData';
import { BottomTabId, ScreenId } from '../types/app';
import { PWAInstallButton } from './PWAInstallButton';

export const SafeImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}> = ({ src, alt, className = '', fallbackLabel }) => {
  const [errored, setErrored] = useState(false);

  if (errored || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F9E4EF] via-[#F8DDEB] to-[#EAD0DF] text-[#A50050] p-3 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sparkles className="w-6 h-6 opacity-70 mb-1" />
        <span className="text-[10px] font-semibold leading-tight line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setErrored(true)}
      className={className}
    />
  );
};

export const IfdaLogoMark: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <div className="flex items-center gap-2.5 shrink-0">
    <div className="relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl overflow-hidden bg-[#0B090C] border border-[#D4A017]/55 shadow-sm shrink-0">
      <img
        src={ASSETS.APP_LOGO}
        alt="IFDA Logo"
        draggable={false}
        className="w-full h-full object-cover"
      />
    </div>
    <div className="leading-none">
      <div className="flex items-baseline gap-1.5">
        <span
          className={`font-extrabold tracking-tight text-[#A50050] ${
            compact ? 'text-lg' : 'text-xl sm:text-2xl'
          }`}
        >
          IFDA
        </span>
        {!compact && (
          <span className="hidden xs:inline-block text-[9px] sm:text-[11px] font-medium text-[#525252] border-l border-[#A50050]/30 pl-1.5 whitespace-nowrap">
            Learn • Create • Design • Inspire
          </span>
        )}
      </div>
      <p className="text-[7px] sm:text-[8.5px] font-bold tracking-[0.09em] text-[#181818] uppercase mt-0.5 whitespace-nowrap">
        INSTITUTE OF FASHION DESIGN &amp; ART
      </p>
    </div>
  </div>
);

export const AndroidStatusBar: React.FC = () => {
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

  return (
    <div className="bg-white text-[#181818] px-4 h-7 flex items-center justify-between text-[11px] font-semibold select-none border-b border-black/[0.03] no-print">
      <span className="tabular-nums tracking-tight">{timeStr || '09:41'}</span>
      <div className="flex items-center gap-2 text-[#181818]">
        <span className="text-[10px] font-semibold tracking-tight">5G</span>
        <Signal className="w-3.5 h-3.5" strokeWidth={2.2} />
        <Wifi className="w-3.5 h-3.5" strokeWidth={2.2} />
        <div className="flex items-center gap-1">
          <span className="text-[10px] tabular-nums">92%</span>
          <BatteryCharging className="w-4 h-4 text-[#181818]" strokeWidth={2.2} />
        </div>
      </div>
    </div>
  );
};

export const MainHeader: React.FC = () => {
  const { setDrawerOpen, unreadCount, navigate, route, profile, settings, updateSettings, adminRole } =
    useApp();
  const tapTimesRef = useRef<number[]>([]);

  const handleBrandTap = () => {
    const now = Date.now();
    const recent = [...tapTimesRef.current.filter((t) => now - t < 4000), now];
    tapTimesRef.current = recent;

    if (recent.length >= 5) {
      tapTimesRef.current = [];
      navigate(adminRole !== 'none' ? 'admin-dashboard' : 'admin-gate');
      return;
    }

    if (recent.length === 1 && route.screen !== 'home') {
      navigate('home');
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-black/[0.06] shadow-[0_2px_10px_rgba(165,0,80,0.04)] no-print pt-[var(--ifda-safe-top)]">
      <div className="px-3 sm:px-5 h-[68px] sm:h-[76px] flex items-center justify-between gap-2">
        {/* Left: Hamburger + Brand (5-tap IFDA opens Admin Panel) */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation drawer"
            className="min-w-[42px] min-h-[42px] -ml-1 flex items-center justify-center rounded-xl text-[#181818] hover:bg-[#F9E4EF]/60 active:scale-95 transition"
          >
            <Menu className="w-6 h-6" strokeWidth={2.2} />
          </button>

          <button
            type="button"
            onClick={handleBrandTap}
            className="text-left focus:outline-none min-w-0 select-none touch-manipulation"
          >
            <IfdaLogoMark />
            <p className="xs:hidden text-[8.5px] font-medium text-[#666666] mt-0.5 truncate">
              Learn • Create • Design • Inspire
            </p>
          </button>
        </div>

        {/* Right: Optional Desktop Preview Mode + Notification Bell + Profile */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => updateSettings({ mobileFrameMode: !settings.mobileFrameMode })}
            title={settings.mobileFrameMode ? 'Switch to Full Responsive View' : 'Switch to 390px Android Frame'}
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-black/10 text-[11px] font-medium text-[#444] hover:border-[#A50050] hover:text-[#A50050] transition whitespace-nowrap"
          >
            <Smartphone className="w-3.5 h-3.5" />
            {settings.mobileFrameMode ? 'Full View' : '390px Mobile'}
          </button>

          <PWAInstallButton variant="compact" />

          <button
            type="button"
            onClick={() => navigate('notifications')}
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative min-w-[42px] min-h-[42px] flex items-center justify-center rounded-xl text-[#181818] hover:bg-[#F9E4EF]/60 active:scale-95 transition"
          >
            <Bell className="w-[22px] h-[22px]" strokeWidth={2.1} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#A50050] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate('my-profile')}
            aria-label="Open Student Profile"
            className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-full hover:ring-2 hover:ring-[#A50050]/30 active:scale-95 transition"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden border-2 border-[#A50050]/25 bg-[#F9E4EF] flex items-center justify-center">
              <SafeImage
                src={profile.photo}
                alt={profile.name}
                className="w-full h-full object-cover"
                fallbackLabel={profile.name[0]}
              />
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};

export const SubPageHeader: React.FC<{
  title: string;
  rightAction?: React.ReactNode;
  onBack?: () => void;
}> = ({ title, rightAction, onBack }) => {
  const { goBack } = useApp();

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-black/[0.06] shadow-[0_2px_8px_rgba(0,0,0,0.03)] no-print">
      <div className="px-2 sm:px-4 h-14 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={onBack || goBack}
            aria-label="Go back"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#181818] hover:bg-[#F9E4EF]/70 active:scale-95 transition shrink-0"
          >
            <ArrowLeft className="w-5 h-5" strokeWidth={2.3} />
          </button>
          <h1 className="text-[16px] sm:text-lg font-semibold text-[#181818] truncate">
            {title}
          </h1>
        </div>
        {rightAction && <div className="shrink-0 flex items-center">{rightAction}</div>}
      </div>
    </header>
  );
};

const BOTTOM_TABS: { id: BottomTabId; label: string; screen: ScreenId }[] = [
  { id: 'home', label: 'Home', screen: 'home' },
  { id: 'my-courses', label: 'My Courses', screen: 'my-courses' },
  { id: 'events', label: 'Event', screen: 'events' },
  { id: 'certificates', label: 'Certificates', screen: 'certificates' },
  { id: 'support', label: 'Support', screen: 'support' },
  { id: 'my-profile', label: 'My Profile', screen: 'my-profile' },
];

export const BottomNavBar: React.FC = () => {
  const { activeTab, navigate } = useApp();

  const renderIcon = (id: BottomTabId, isActive: boolean) => {
    const cls = `w-[20px] h-[20px] transition-colors ${isActive ? 'text-[#A50050]' : 'text-[#181818]'}`;
    switch (id) {
      case 'home':
        return (
          <Home
            className={cls}
            strokeWidth={isActive ? 2.2 : 1.9}
            fill={isActive ? '#A50050' : 'none'}
          />
        );
      case 'my-courses':
        return <BookOpen className={cls} strokeWidth={isActive ? 2.3 : 1.9} />;
      case 'events':
        return <Calendar className={cls} strokeWidth={isActive ? 2.3 : 1.9} />;
      case 'certificates':
        return <Award className={cls} strokeWidth={isActive ? 2.3 : 1.9} />;
      case 'support':
        return <Headphones className={cls} strokeWidth={isActive ? 2.3 : 1.9} />;
      case 'my-profile':
        return <User className={cls} strokeWidth={isActive ? 2.3 : 1.9} />;
    }
  };

  return (
    <nav
      aria-label="Bottom Navigation"
      className="sticky bottom-0 left-0 right-0 z-30 bg-white border-t border-black/[0.08] shadow-[0_-4px_16px_rgba(24,24,24,0.06)] no-print pb-[var(--ifda-safe-bottom)]"
    >
      <div className="grid grid-cols-6 h-[62px]">
        {BOTTOM_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigate(tab.screen)}
              className="relative flex flex-col items-center justify-center gap-1 min-h-[48px] px-0.5 active:scale-95 transition-transform focus-visible:outline-none focus-visible:bg-[#F9E4EF]/50"
            >
              {renderIcon(tab.id, isActive)}
              <span
                className={`text-[9.5px] sm:text-[11px] leading-none whitespace-nowrap tracking-tight ${
                  isActive ? 'font-bold text-[#A50050]' : 'font-medium text-[#181818]'
                }`}
              >
                {tab.label}
              </span>
              {isActive && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-[3px] rounded-t-full bg-[#A50050]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export const NavigationDrawer: React.FC = () => {
  const {
    drawerOpen,
    setDrawerOpen,
    route,
    navigate,
    profile,
    logout,
    firebaseUser,
    adminRole,
  } = useApp();
  const drawerTapTimesRef = useRef<number[]>([]);

  const handleDrawerBrandTap = () => {
    const now = Date.now();
    const recent = [...drawerTapTimesRef.current.filter((t) => now - t < 4000), now];
    drawerTapTimesRef.current = recent;
    if (recent.length >= 5) {
      drawerTapTimesRef.current = [];
      setDrawerOpen(false);
      navigate(adminRole !== 'none' ? 'admin-dashboard' : 'admin-gate');
    }
  };

  const items: { label: string; screen: ScreenId; icon: React.ReactNode }[] = [
    { label: 'Home', screen: 'home', icon: <Home className="w-[18px] h-[18px]" /> },
    { label: 'All Courses', screen: 'all-courses', icon: <GraduationCap className="w-[18px] h-[18px]" /> },
    { label: 'My Courses', screen: 'my-courses', icon: <BookOpen className="w-[18px] h-[18px]" /> },
    { label: 'Live Classes', screen: 'live-classes', icon: <PlayCircle className="w-[18px] h-[18px]" /> },
    { label: 'Chalkboard (9:16)', screen: 'chalkboard', icon: <Film className="w-[18px] h-[18px]" /> },
    { label: 'Sloper (Pattern Studio)', screen: 'sloper', icon: <Scissors className="w-[18px] h-[18px]" /> },
    { label: 'Study Materials', screen: 'study-materials', icon: <FileText className="w-[18px] h-[18px]" /> },
    { label: 'Online Tests', screen: 'online-tests', icon: <ClipboardCheck className="w-[18px] h-[18px]" /> },
    { label: 'Events', screen: 'events', icon: <Calendar className="w-[18px] h-[18px]" /> },
    { label: 'IFDA Shop', screen: 'shop', icon: <ShoppingBag className="w-[18px] h-[18px]" /> },
    { label: 'Certificates', screen: 'certificates', icon: <Award className="w-[18px] h-[18px]" /> },
    { label: 'Fashion Portfolio', screen: 'fashion-portfolio', icon: <ImageIcon className="w-[18px] h-[18px]" /> },
    { label: 'Payments', screen: 'my-payments', icon: <CreditCard className="w-[18px] h-[18px]" /> },
    { label: 'Support', screen: 'support', icon: <Headphones className="w-[18px] h-[18px]" /> },
    { label: 'Settings', screen: 'settings', icon: <Settings className="w-[18px] h-[18px]" /> },
  ];

  return (
    <AnimatePresence>
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-[290px] max-w-[84vw] bg-white h-full flex flex-col shadow-2xl"
          >
            {/* Drawer Header */}
            <div className="p-4 bg-gradient-to-br from-[#F9E4EF] via-white to-[#F8DDEB]/40 border-b border-[#A50050]/10">
              <div className="flex items-center justify-between mb-4">
                <button
                  type="button"
                  onClick={handleDrawerBrandTap}
                  className="text-left focus:outline-none select-none touch-manipulation"
                >
                  <IfdaLogoMark compact />
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close drawer"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[#181818] hover:bg-black/5"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => navigate('my-profile')}
                className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-white border border-[#A50050]/15 text-left hover:border-[#A50050]/40 transition"
              >
                <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-[#A50050]/30 shrink-0">
                  <SafeImage
                    src={profile.photo}
                    alt={profile.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#181818] truncate">{profile.name}</p>
                  <p className="text-[11px] font-mono text-[#A50050] font-medium">
                    ID: {profile.studentId}
                  </p>
                </div>
              </button>
            </div>

            {/* Menu Items */}
            <div className="flex-1 overflow-y-auto py-2 px-2.5 space-y-0.5">
              {items.map((item) => {
                const active = route.screen === item.screen;
                return (
                  <button
                    key={item.screen}
                    type="button"
                    onClick={() => navigate(item.screen)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition ${
                      active
                        ? 'bg-[#A50050] text-white shadow-sm'
                        : 'text-[#181818] hover:bg-[#F9E4EF]/70 hover:text-[#A50050]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Footer Actions */}
            <div className="p-3 border-t border-black/[0.06] space-y-1.5">
              <PWAInstallButton variant="drawer" />
              {adminRole !== 'none' && (
                <button
                  type="button"
                  onClick={() => navigate('admin-dashboard')}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#181818] hover:bg-black transition"
                >
                  <ShieldCheck className="w-4 h-4 text-[#D4A017]" />
                  Open Admin Panel
                </button>
              )}
              {!firebaseUser ? (
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-white bg-[#A50050] hover:bg-[#840040] transition"
                >
                  <LogIn className="w-4 h-4" />
                  Sign In / Create Account
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-[#A50050] bg-[#F9E4EF] hover:bg-[#F8DDEB] transition"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};

export const ToastBanner: React.FC = () => {
  const { toastMessage } = useApp();

  return (
    <AnimatePresence>
      {toastMessage && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] sm:max-w-md bg-[#181818] text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2.5 text-xs sm:text-sm font-medium border border-white/10"
        >
          <CheckCircle2 className="w-4 h-4 text-[#D4A017] shrink-0" />
          <span>{toastMessage}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
