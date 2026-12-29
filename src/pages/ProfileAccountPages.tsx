import React, { useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  CalendarCheck2,
  CheckCheck,
  ChevronRight,
  Copy,
  CreditCard,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileCheck,
  Headphones,
  Image as ImageIcon,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Plus,
  Settings,
  ShieldCheck,
  Upload,
  User,
} from 'lucide-react';
import { ASSETS } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { SafeImage, SubPageHeader } from '../components/AppChrome';
import { ScreenId } from '../types/app';
import { uploadToCloudinary } from '../utils/cloudinary';
import { getGatewayProviderLabel, openIfdaRazorpayCheckout } from '../utils/paymentApi';

/* ============================================================
   SCREEN 24: STUDENT NOTIFICATIONS PAGE
============================================================ */
export const NotificationsPage: React.FC = () => {
  const { notifications, markNotificationRead, markAllNotificationsRead, navigate } = useApp();
  const [filter, setFilter] = useState<'All' | 'Courses' | 'Payments' | 'Events' | 'Exams'>('All');

  const filtered = notifications.filter((n) => (filter === 'All' ? true : n.category === filter));

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-8">
      <SubPageHeader
        title="Notifications"
        rightAction={
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="px-3 py-1.5 mr-2 rounded-lg text-xs font-semibold text-[#A50050] hover:bg-[#F9E4EF] flex items-center gap-1"
          >
            <CheckCheck className="w-4 h-4" />
            Mark All Read
          </button>
        }
      />

      <div className="px-4 py-3 bg-white border-b border-black/[0.06] flex items-center gap-2 overflow-x-auto no-scrollbar">
        {(['All', 'Courses', 'Payments', 'Events', 'Exams'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition ${
              filter === cat
                ? 'bg-[#A50050] text-white'
                : 'bg-[#FAF7F9] text-[#555] border border-black/10'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="px-4 py-4 space-y-2.5">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-black/[0.06]">
            <Bell className="w-9 h-9 text-[#A50050]/40 mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#181818]">No notifications yet</p>
            <p className="text-xs text-[#666] mt-1">
              Announcements and updates from IFDA Admin will appear here.
            </p>
          </div>
        ) : (
          filtered.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                markNotificationRead(n.id);
                if (n.targetScreen) navigate(n.targetScreen);
              }}
              className={`w-full text-left p-4 rounded-2xl border transition flex items-start gap-3 ${
                n.read
                  ? 'bg-white border-black/[0.06]'
                  : 'bg-[#FFF5FA] border-[#A50050]/25 shadow-xs'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  n.read ? 'bg-[#F4EEF1] text-[#666]' : 'bg-[#A50050] text-white'
                }`}
              >
                <Bell className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#A50050]">{n.category}</span>
                  <span className="text-[#777]">{n.date}</span>
                </div>
                <p className="text-sm font-bold text-[#181818] mt-0.5">{n.title}</p>
                <p className="text-xs text-[#555] mt-1 leading-relaxed">{n.description}</p>
              </div>
              {!n.read && (
                <span className="text-[10px] font-bold text-[#A50050] shrink-0">NEW</span>
              )}
            </button>
          ))
        )}
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 25: MY PROFILE PAGE
============================================================ */
export const MyProfilePage: React.FC = () => {
  const {
    profile,
    enrolledCourses,
    certificates,
    attendance,
    navigate,
    logout,
    firebaseUser,
    adminRole,
  } = useApp();

  const attendancePct =
    attendance.length > 0
      ? Math.round(
          (attendance.filter((a) => a.status === 'Present' || a.status === 'Late').length /
            attendance.length) *
            100
        )
      : 0;

  const menuItems: { label: string; sub: string; screen: ScreenId; icon: React.ReactNode }[] = [
    {
      label: 'Personal Information',
      sub: 'Edit name, phone, address & bio',
      screen: 'edit-profile',
      icon: <User className="w-4 h-4" />,
    },
    {
      label: 'My Admissions',
      sub: `${enrolledCourses.length} active & completed enrollments`,
      screen: 'my-courses',
      icon: <BookOpen className="w-4 h-4" />,
    },
    {
      label: 'My Payments',
      sub: 'Tuition receipts & fee history',
      screen: 'my-payments',
      icon: <CreditCard className="w-4 h-4" />,
    },
    {
      label: 'My Attendance',
      sub:
        attendance.length > 0
          ? `${attendancePct}% overall studio attendance`
          : 'No attendance records yet',
      screen: 'attendance',
      icon: <CalendarCheck2 className="w-4 h-4" />,
    },
    {
      label: 'My Certificates',
      sub: `${certificates.length} verified IFDA credentials`,
      screen: 'certificates',
      icon: <Award className="w-4 h-4" />,
    },
    {
      label: 'My Fashion Portfolio',
      sub: 'Garment lookbook & sketches',
      screen: 'fashion-portfolio',
      icon: <ImageIcon className="w-4 h-4" />,
    },
    {
      label: 'Settings',
      sub: 'Alerts, video quality & display',
      screen: 'settings',
      icon: <Settings className="w-4 h-4" />,
    },
    {
      label: 'Help & Support',
      sub: 'Contact IFDA desk & tickets',
      screen: 'support',
      icon: <Headphones className="w-4 h-4" />,
    },
  ];

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-8">
      {/* Profile Header */}
      <div className="bg-gradient-to-br from-[#A50050] via-[#8E0045] to-[#630030] text-white px-5 pt-6 pb-8 rounded-b-[28px]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-[#D4A017] shrink-0 bg-white">
              <SafeImage
                src={profile.photo}
                alt={profile.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold truncate">{profile.name}</h1>
              <p className="text-xs font-mono text-[#F8DDEB] mt-0.5">{profile.studentId}</p>
              <p className="text-xs text-white/80 mt-0.5 truncate">{profile.batch}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('edit-profile')}
            className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 backdrop-blur-xs"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit
          </button>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 text-center bg-black/20 rounded-2xl p-3 tabular-nums">
          <div>
            <p className="text-base font-bold">{enrolledCourses.length}</p>
            <p className="text-[10.5px] text-white/80">Courses</p>
          </div>
          <div className="border-x border-white/15">
            <p className="text-base font-bold">{attendancePct}%</p>
            <p className="text-[10.5px] text-white/80">Attendance</p>
          </div>
          <div>
            <p className="text-base font-bold">{certificates.length}</p>
            <p className="text-[10.5px] text-white/80">Certificates</p>
          </div>
        </div>
      </div>

      {/* Menu List */}
      <div className="px-4 -mt-3 space-y-3">
        {!firebaseUser && (
          <div className="bg-white rounded-2xl p-4 border border-[#A50050]/25 shadow-xs flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#181818]">Sign In to Your IFDA Account</p>
              <p className="text-[11px] text-[#666] mt-0.5">
                Sign in with Email &amp; Password to enroll, attend live classes, and save progress.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('login')}
              className="px-3.5 py-2 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-xs font-semibold flex items-center gap-1.5 shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In
            </button>
          </div>
        )}

        {adminRole !== 'none' && (
          <button
            type="button"
            onClick={() => navigate('admin-dashboard')}
            className="w-full px-4 py-3.5 rounded-2xl bg-[#181818] text-white flex items-center justify-between gap-3 shadow-sm hover:bg-black transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/10 text-[#D4A017] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="text-left">
                <p className="text-sm font-bold">Open IFDA Admin Panel</p>
                <p className="text-[11px] text-white/70">
                  Signed in as {adminRole === 'main-admin' ? 'Main Admin' : 'Co-Admin'}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#D4A017] shrink-0" />
          </button>
        )}

        <div className="bg-white rounded-2xl border border-black/[0.06] divide-y divide-black/[0.05] shadow-xs overflow-hidden">
          {menuItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => navigate(item.screen)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAF7F9] text-left transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#F9E4EF] text-[#A50050] flex items-center justify-center shrink-0">
                  {item.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#181818]">{item.label}</p>
                  <p className="text-[11px] text-[#666] truncate">{item.sub}</p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[#999] shrink-0" />
            </button>
          ))}
        </div>

        {firebaseUser && (
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full py-3.5 rounded-2xl bg-white border border-[#A50050]/20 text-[#A50050] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#F9E4EF]/60 transition"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        )}
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 26: EDIT PROFILE PAGE
============================================================ */
export const EditProfilePage: React.FC = () => {
  const { profile, updateProfile, instituteConfig, showToast, goBack } = useApp();
  const [form, setForm] = useState(profile);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const handlePhotoUpload = async (file?: File) => {
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const url = await uploadToCloudinary(
        file,
        instituteConfig.cloudinaryCloudName,
        instituteConfig.cloudinaryUploadPreset,
        'image'
      );
      setForm((prev) => ({ ...prev, photo: url }));
      showToast('Profile photo uploaded!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    void updateProfile(form);
    goBack();
  };

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-10">
      <SubPageHeader title="Edit Profile" />
      <div className="px-4 py-5 max-w-xl mx-auto">
        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl p-5 border border-black/[0.06] space-y-3.5"
        >
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-black/[0.06]">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-[#A50050]/25 shrink-0">
                <SafeImage src={form.photo} alt={form.name} className="w-full h-full object-cover" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#181818] truncate">{form.name}</p>
                <p className="text-xs font-mono text-[#A50050]">{form.studentId}</p>
              </div>
            </div>
            <label className="px-3 py-2 rounded-xl bg-[#F9E4EF] text-[#A50050] text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0">
              <Upload className="w-3.5 h-3.5" />
              {uploadingPhoto ? 'Uploading...' : 'Change Photo'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handlePhotoUpload(e.target.files?.[0])}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Date of Birth</label>
              <input
                value={form.dob}
                onChange={(e) => setForm({ ...form, dob: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Address</label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs font-semibold mb-1">City</label>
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

          <button
            type="submit"
            className="w-full mt-2 py-3.5 rounded-xl bg-[#A50050] hover:bg-[#840040] text-white text-sm font-semibold shadow-md"
          >
            Save Profile Changes
          </button>
        </form>
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 27: MY PAYMENTS PAGE
============================================================ */
export const MyPaymentsPage: React.FC = () => {
  const {
    payments,
    profile,
    firebaseUser,
    instituteConfig,
    submitInstallmentPayment,
    registerVerifiedServerPayment,
    isServerPaymentVerified,
    showToast,
  } = useApp();
  const [payingId, setPayingId] = useState<string | null>(null);
  const [utrInput, setUtrInput] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [payingOnlineId, setPayingOnlineId] = useState<string | null>(null);

  const isPaymentEffectivePaid = (p: (typeof payments)[number]) =>
    p.status === 'Paid' ||
    isServerPaymentVerified(p.id) ||
    (p.utrNumber ? isServerPaymentVerified(p.utrNumber) : false);

  const totalPaid = payments
    .filter((p) => isPaymentEffectivePaid(p))
    .reduce((sum, p) => sum + p.amount, 0);
  const totalPending = payments
    .filter((p) => !isPaymentEffectivePaid(p))
    .reduce((sum, p) => sum + p.amount, 0);

  const handleReceiptUpload = async (file?: File) => {
    if (!file) return;
    setUploadingReceipt(true);
    try {
      const url = await uploadToCloudinary(
        file,
        instituteConfig.cloudinaryCloudName,
        instituteConfig.cloudinaryUploadPreset,
        'image'
      );
      setReceiptUrl(url);
      showToast('Payment screenshot uploaded!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingReceipt(false);
    }
  };

  const handlePaySubmit = async (paymentId: string) => {
    setSubmitting(true);
    try {
      const ok = await submitInstallmentPayment(
        paymentId,
        'UPI / QR Transfer',
        utrInput,
        receiptUrl
      );
      if (ok) {
        setPayingId(null);
        setUtrInput('');
        setReceiptUrl('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const onlineGatewayActive =
    instituteConfig.paymentOnlineEnabled !== false &&
    instituteConfig.paymentGatewayProvider !== 'upi-only';
  const gatewayLabel = getGatewayProviderLabel(instituteConfig.paymentGatewayProvider);

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-8">
      <SubPageHeader title="My Payments & Installments" />

      <div className="px-4 py-4 space-y-4">
        <div className="rounded-2xl bg-[#181818] text-white p-5 grid grid-cols-2 gap-3 items-center">
          <div>
            <p className="text-xs text-white/70">Verified Paid</p>
            <p className="text-xl sm:text-2xl font-extrabold text-[#D4A017] mt-0.5 tabular-nums">
              ₹{totalPaid.toLocaleString('en-IN')}/-
            </p>
          </div>
          <div className="border-l border-white/15 pl-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs text-white/70">Pending / Due</p>
              <p className="text-lg sm:text-xl font-extrabold text-[#F8DDEB] mt-0.5 tabular-nums">
                ₹{totalPending.toLocaleString('en-IN')}/-
              </p>
            </div>
            <FileCheck className="w-8 h-8 text-[#D4A017]/80 shrink-0 hidden sm:block" />
          </div>
        </div>

        <div className="space-y-3">
          {payments.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-black/[0.06]">
              <CreditCard className="w-9 h-9 text-[#A50050]/40 mx-auto mb-2" />
              <p className="text-sm font-semibold text-[#181818]">No payments recorded yet</p>
              <p className="text-xs text-[#666] mt-1">
                Your admission fees and installment schedules will appear here after enrollment.
              </p>
            </div>
          ) : (
            payments.map((pay) => {
              const isPaid = isPaymentEffectivePaid(pay);
              const hasSubmittedUtr = Boolean(pay.utrNumber && pay.utrNumber.trim().length > 0);
              const isExpanded = payingId === pay.id;

              return (
                <div
                  key={pay.id}
                  className="bg-white rounded-2xl p-4 border border-black/[0.06] space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-[11px] font-mono text-[#A50050] font-semibold">
                          {pay.receiptNo}
                        </p>
                        {pay.installmentNumber && pay.installmentsTotal && pay.installmentsTotal > 1 && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#F9E4EF] text-[#A50050]">
                            Installment {pay.installmentNumber}/{pay.installmentsTotal}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-bold text-[#181818] mt-1">{pay.title}</p>
                      <p className="text-xs text-[#666] mt-0.5">
                        {pay.date} · {pay.method}
                      </p>
                      {hasSubmittedUtr && (
                        <p className="text-[11px] font-mono text-[#333] mt-0.5">
                          UTR: {pay.utrNumber}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-extrabold text-[#181818] tabular-nums">
                        ₹{pay.amount.toLocaleString('en-IN')}/-
                      </p>
                      <p
                        className={`text-[11px] font-bold mt-1 ${
                          isPaid
                            ? 'text-emerald-700'
                            : hasSubmittedUtr
                            ? 'text-amber-700'
                            : 'text-[#A50050]'
                        }`}
                      >
                        {isPaid
                          ? 'Paid ✓'
                          : hasSubmittedUtr
                          ? 'Verification Pending'
                          : 'Payment Due'}
                      </p>
                      {isPaid ? (
                        <button
                          type="button"
                          onClick={() => showToast(`Receipt ${pay.receiptNo} verified.`)}
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#A50050] hover:underline"
                        >
                          <Download className="w-3 h-3" />
                          Receipt
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (isExpanded) {
                              setPayingId(null);
                            } else {
                              setPayingId(pay.id);
                              setUtrInput(pay.utrNumber || '');
                              setReceiptUrl(pay.paymentScreenshotUrl || '');
                            }
                          }}
                          className="mt-1.5 px-3 py-1.5 rounded-lg bg-[#A50050] text-white text-[11px] font-semibold"
                        >
                          {isExpanded ? 'Close' : hasSubmittedUtr ? 'Update UTR' : 'Pay Now'}
                        </button>
                      )}
                    </div>
                  </div>

                  {!isPaid && isExpanded && (
                    <div className="pt-3 border-t border-black/[0.06] space-y-2.5 bg-[#FFF6FA] p-3 rounded-xl">
                      {onlineGatewayActive && (
                        <>
                          <button
                            type="button"
                            disabled={payingOnlineId === pay.id || submitting}
                            onClick={async () => {
                              setPayingOnlineId(pay.id);
                              try {
                                const verified = await openIfdaRazorpayCheckout({
                                  amount: Math.max(1, pay.amount),
                                  paymentType: 'INSTALLMENT',
                                  itemId: pay.id,
                                  courseId: pay.courseId || '',
                                  installmentNumber: pay.installmentNumber || 1,
                                  itemTitle: pay.title,
                                  studentName: profile.name || pay.studentName || 'Student',
                                  studentEmail: profile.email || firebaseUser?.email || '',
                                  studentPhone: profile.phone || '',
                                  userId: firebaseUser?.uid || '',
                                });
                                registerVerifiedServerPayment(verified);
                                await submitInstallmentPayment(
                                  pay.id,
                                  `${gatewayLabel} (${verified.method})`,
                                  verified.paymentId,
                                  ''
                                );
                                setPayingId(null);
                                showToast('Installment verified online!');
                              } catch (err) {
                                const msg = err instanceof Error ? err.message : 'Online payment failed.';
                                if (msg !== 'Payment cancelled.') {
                                  showToast(msg);
                                }
                              } finally {
                                setPayingOnlineId(null);
                              }
                            }}
                            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#A50050] to-[#7C003C] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-60"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>
                              {payingOnlineId === pay.id
                                ? 'Waiting for Chrome Payment...'
                                : `Pay ₹${pay.amount.toLocaleString('en-IN')} in Chrome (${gatewayLabel})`}
                            </span>
                          </button>

                          <p className="text-[10px] text-center text-[#666] font-semibold">
                            — OR pay via UPI QR &amp; submit UTR —
                          </p>
                        </>
                      )}

                      {instituteConfig.paymentQrUrl && (
                        <div className="w-36 h-36 mx-auto rounded-xl overflow-hidden bg-white p-1.5 border border-black/10">
                          <SafeImage
                            src={instituteConfig.paymentQrUrl}
                            alt="IFDA UPI QR"
                            className="w-full h-full object-contain"
                          />
                        </div>
                      )}
                      {instituteConfig.upiId && (
                        <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-black/10">
                          <span className="text-xs font-mono font-bold truncate">
                            UPI: {instituteConfig.upiId}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(instituteConfig.upiId || '').catch(() => {});
                              showToast('UPI ID copied!');
                            }}
                            className="text-xs font-semibold text-[#A50050] inline-flex items-center gap-1 shrink-0"
                          >
                            <Copy className="w-3 h-3" /> Copy
                          </button>
                        </div>
                      )}
                      <input
                        value={utrInput}
                        onChange={(e) => setUtrInput(e.target.value)}
                        placeholder="Enter 12-digit UTR / Transaction ID"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-black/15 text-xs font-mono"
                      />
                      <div className="flex items-center gap-2">
                        <label className="flex-1 px-3 py-2 rounded-xl bg-white border border-dashed border-[#A50050]/40 text-xs font-medium text-[#333] cursor-pointer text-center">
                          {uploadingReceipt
                            ? 'Uploading...'
                            : receiptUrl
                            ? 'Screenshot Uploaded ✓'
                            : 'Upload Receipt (Optional)'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => void handleReceiptUpload(e.target.files?.[0])}
                          />
                        </label>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handlePaySubmit(pay.id)}
                          className="px-4 py-2 rounded-xl bg-[#A50050] text-white text-xs font-semibold disabled:opacity-60"
                        >
                          {submitting ? 'Saving...' : 'Submit UTR'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 28: ATTENDANCE PAGE
============================================================ */
export const AttendancePage: React.FC = () => {
  const { attendance } = useApp();
  const presentCount = attendance.filter((a) => a.status === 'Present').length;
  const lateCount = attendance.filter((a) => a.status === 'Late').length;
  const percent =
    attendance.length > 0
      ? Math.round(((presentCount + lateCount) / attendance.length) * 100)
      : 0;

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-8">
      <SubPageHeader title="My Attendance" />

      <div className="px-4 py-4 space-y-4">
        <div className="bg-white rounded-2xl p-5 border border-black/[0.06] flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#A50050]">Attendance Summary</p>
            <h2 className="text-3xl font-extrabold text-[#181818] mt-1 tabular-nums">{percent}%</h2>
            <p className="text-xs text-[#666] mt-1">
              Present: {presentCount} · Late: {lateCount} · Absent:{' '}
              {attendance.length - presentCount - lateCount}
            </p>
          </div>
          <div className="w-16 h-16 rounded-full border-[5px] border-[#A50050] bg-[#F9E4EF]/50 flex items-center justify-center font-bold text-sm text-[#A50050] tabular-nums">
            {percent}%
          </div>
        </div>

        {attendance.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-black/[0.06]">
            <CalendarCheck2 className="w-9 h-9 text-[#A50050]/40 mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#181818]">No attendance records yet</p>
            <p className="text-xs text-[#666] mt-1">
              Your class attendance will appear here once sessions are logged.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-black/[0.06] divide-y divide-black/[0.05] overflow-hidden">
            {attendance.map((rec) => (
              <div key={rec.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#181818]">{rec.subject}</p>
                  <p className="text-xs text-[#666]">
                    {rec.date} · {rec.mode}
                  </p>
                </div>
                <span
                  className={`text-xs font-bold ${
                    rec.status === 'Present'
                      ? 'text-emerald-700'
                      : rec.status === 'Late'
                      ? 'text-amber-700'
                      : 'text-red-600'
                  }`}
                >
                  {rec.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================
   SCREEN 29: FASHION PORTFOLIO PAGE
============================================================ */
export const FashionPortfolioPage: React.FC = () => {
  const { portfolio, addPortfolioWork, instituteConfig, showToast } = useApp();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Bridal Couture');
  const [fabricNote, setFabricNote] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleUploadImage = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const secureUrl = await uploadToCloudinary(
        file,
        instituteConfig.cloudinaryCloudName,
        instituteConfig.cloudinaryUploadPreset,
        'image'
      );
      setImageUrl(secureUrl);
      showToast('Portfolio image uploaded to Cloudinary!');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cloudinary upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addPortfolioWork({
      title,
      category,
      season: 'Winter Showcase 2026',
      fabricNote: fabricNote || 'Handcrafted silk organza & bespoke studio drape',
      image: imageUrl.trim() || ASSETS.COURSE_ACFD,
    });
    setTitle('');
    setFabricNote('');
    setImageUrl('');
    setAdding(false);
  };

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-8">
      <SubPageHeader
        title="Fashion Portfolio"
        rightAction={
          <button
            type="button"
            onClick={() => setAdding(!adding)}
            className="px-3 py-1.5 mr-2 rounded-xl bg-[#A50050] text-white text-xs font-semibold flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Work
          </button>
        }
      />

      <div className="px-4 py-4 space-y-4">
        {adding && (
          <form
            onSubmit={handleAdd}
            className="bg-white rounded-2xl p-4 border border-[#A50050]/25 space-y-3"
          >
            <h2 className="text-sm font-bold text-[#181818]">Add Design Piece to Portfolio</h2>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Collection / Garment Title"
              required
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm bg-white"
            >
              <option>Bridal Couture</option>
              <option>Western Couture</option>
              <option>Fashion Illustration</option>
              <option>Sustainable Handloom</option>
            </select>
            <input
              value={fabricNote}
              onChange={(e) => setFabricNote(e.target.value)}
              placeholder="Fabric & craftsmanship notes"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
            />
            <div className="flex gap-2">
              <input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Cloudinary Image URL (optional)"
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
              />
              <label className="px-3 py-2.5 rounded-xl bg-[#F9E4EF] text-[#A50050] text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading...' : 'Upload'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void handleUploadImage(e.target.files?.[0])}
                />
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#A50050] text-white text-xs font-semibold"
              >
                Save to Portfolio
              </button>
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="px-4 py-2 rounded-xl bg-[#F4EEF1] text-[#444] text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {portfolio.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-black/[0.06]">
            <ImageIcon className="w-9 h-9 text-[#A50050]/40 mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#181818]">No portfolio pieces yet</p>
            <p className="text-xs text-[#666] mt-1">
              Tap &ldquo;Add Work&rdquo; above to upload your fashion sketches and garment photos.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {portfolio.map((work) => (
              <article
                key={work.id}
                className="bg-white rounded-2xl overflow-hidden border border-black/[0.06] shadow-xs"
              >
                <div className="h-44 bg-[#F9E4EF]">
                  <SafeImage src={work.image} alt={work.title} className="w-full h-full object-cover" />
                </div>
                <div className="p-4">
                  <p className="text-[11px] font-semibold text-[#A50050]">
                    {work.category} · {work.season}
                  </p>
                  <h3 className="text-sm font-bold text-[#181818] mt-1">{work.title}</h3>
                  <p className="text-xs text-[#555] mt-1">{work.fabricNote}</p>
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
   SCREEN 30: SETTINGS PAGE
============================================================ */
export const SettingsPage: React.FC = () => {
  const {
    settings,
    updateSettings,
    showToast,
    firebaseUser,
    changeOwnPassword,
    resetPasswordByEmail,
  } = useApp();
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showPassFields, setShowPassFields] = useState(false);
  const [passBusy, setPassBusy] = useState(false);
  const [passError, setPassError] = useState('');
  const [passSuccess, setPassSuccess] = useState('');

  const canManageEmailPassword = Boolean(
    firebaseUser?.email && !firebaseUser.email.endsWith('@coadmin.ifda.internal')
  );

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError('');
    setPassSuccess('');
    if (newPass.length < 6) {
      setPassError('New password must be at least 6 characters long.');
      return;
    }
    if (newPass !== confirmPass) {
      setPassError('New password and confirm password do not match.');
      return;
    }
    setPassBusy(true);
    const res = await changeOwnPassword(currentPass, newPass);
    setPassBusy(false);
    if (res.ok) {
      setCurrentPass('');
      setNewPass('');
      setConfirmPass('');
      setPassSuccess('Your account password has been updated.');
    } else {
      setPassError(res.error || 'Could not update password.');
    }
  };

  const handleSendSelfReset = async () => {
    if (!firebaseUser?.email) return;
    setPassError('');
    setPassSuccess('');
    setPassBusy(true);
    const res = await resetPasswordByEmail(firebaseUser.email);
    setPassBusy(false);
    if (res.ok) {
      setPassSuccess(
        `Password reset link sent to ${firebaseUser.email}. Check both Inbox and Spam/Junk folder.`
      );
    } else {
      setPassError(res.error || 'Could not send password reset email.');
    }
  };

  const ToggleRow: React.FC<{
    label: string;
    desc: string;
    checked: boolean;
    onChange: (val: boolean) => void;
  }> = ({ label, desc, checked, onChange }) => (
    <div className="py-3.5 flex items-center justify-between gap-3">
      <div>
        <p className="text-sm font-semibold text-[#181818]">{label}</p>
        <p className="text-xs text-[#666]">{desc}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
          checked ? 'bg-[#A50050]' : 'bg-black/20'
        }`}
      >
        <span
          className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-10">
      <SubPageHeader title="App Settings" />

      <div className="px-4 py-4 max-w-xl mx-auto space-y-4">
        <div className="bg-white rounded-2xl px-4 border border-black/[0.06] divide-y divide-black/[0.05]">
          <ToggleRow
            label="Push Notifications"
            desc="Admissions, exam schedules, and runway updates"
            checked={settings.pushNotifications}
            onChange={(val) => updateSettings({ pushNotifications: val })}
          />
          <ToggleRow
            label="Live Class Reminders"
            desc="15-minute alert before scheduled studio sessions"
            checked={settings.classReminders}
            onChange={(val) => updateSettings({ classReminders: val })}
          />
          <ToggleRow
            label="Download PDFs on Wi-Fi Only"
            desc="Save mobile data when viewing study guides"
            checked={settings.wifiOnlyDownloads}
            onChange={(val) => updateSettings({ wifiOnlyDownloads: val })}
          />
          <ToggleRow
            label="Android 390px Frame Preview"
            desc="Preview mobile 390px phone dimensions on desktop screens"
            checked={settings.mobileFrameMode}
            onChange={(val) => updateSettings({ mobileFrameMode: val })}
          />
        </div>

        <div className="bg-white rounded-2xl p-4 border border-black/[0.06] space-y-2">
          <label className="block text-sm font-semibold text-[#181818]">
            Lesson Video Playback Quality
          </label>
          <select
            value={settings.videoQuality}
            onChange={(e) => {
              updateSettings({
                videoQuality: e.target.value as typeof settings.videoQuality,
              });
              showToast(`Video quality set to ${e.target.value}`);
            }}
            className="w-full px-3.5 py-2.5 rounded-xl border border-black/15 text-sm bg-white"
          >
            <option value="Auto (HD)">Auto (HD)</option>
            <option value="1080p Full HD">1080p Full HD</option>
            <option value="720p Data Saver">720p Data Saver</option>
          </select>
        </div>

        {canManageEmailPassword && (
          <div className="bg-white rounded-2xl p-4 border border-black/[0.06] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#A50050]" />
                <div>
                  <h2 className="text-sm font-bold text-[#181818]">Account Password &amp; Security</h2>
                  <p className="text-[11px] text-[#666]">{firebaseUser?.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPassFields(!showPassFields)}
                className="text-xs font-semibold text-[#666] hover:text-[#181818] inline-flex items-center gap-1"
              >
                {showPassFields ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showPassFields ? 'Hide' : 'Show'}</span>
              </button>
            </div>

            {passError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {passError}
              </div>
            )}
            {passSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
                {passSuccess}
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-2.5">
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A50050] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassFields ? 'text' : 'password'}
                  value={currentPass}
                  onChange={(e) => setCurrentPass(e.target.value)}
                  placeholder="Current password"
                  required
                  minLength={6}
                  autoComplete="current-password"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                />
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A50050] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassFields ? 'text' : 'password'}
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="New password (min 6 characters)"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                />
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A50050] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassFields ? 'text' : 'password'}
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                  placeholder="Confirm new password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                />
              </div>
              <button
                type="submit"
                disabled={passBusy}
                className="w-full py-2.5 rounded-xl bg-[#A50050] hover:bg-[#840040] disabled:opacity-60 text-white text-xs font-semibold transition"
              >
                {passBusy ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>

            <div className="pt-2 border-t border-black/[0.06]">
              <button
                type="button"
                disabled={passBusy}
                onClick={() => void handleSendSelfReset()}
                className="w-full py-2.5 rounded-xl bg-[#FAF7F9] hover:bg-[#F9E4EF] border border-black/10 text-xs font-semibold text-[#181818] flex items-center justify-center gap-1.5 transition"
              >
                <Mail className="w-3.5 h-3.5 text-[#A50050]" />
                <span>Forgot Current Password? Send Email Reset Link</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
