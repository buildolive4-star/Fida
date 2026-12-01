export type IfdaPaymentType =
  | 'ADMISSION'
  | 'INSTALLMENT'
  | 'LIVE_CLASS'
  | 'SHOP_ORDER'
  | 'EVENT'
  | 'FEE';

export interface IfdaServerPaymentRecord {
  verified: boolean;
  app: 'IFDA';
  orderRef: string;
  orderId: string;
  paymentId: string;
  amount: number;
  currency: string;
  paymentType: IfdaPaymentType | string;
  itemId: string;
  courseId: string;
  installmentNumber: number;
  itemTitle: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  userId: string;
  status: string;
  method: string;
  verifiedAt: number;
}

export const DEFAULT_IFDA_PAYMENT_SERVER = 'https://jaiambey.shop';
export const DEFAULT_IFDA_PAYMENT_DISPLAY_NAME = 'IFDA – Institute of Fashion Design & Art';

export type ActiveGatewayProvider = 'razorpay' | 'phonepe' | 'upi-only';

export interface RuntimePaymentGatewayConfig {
  serverUrl: string;
  provider: ActiveGatewayProvider;
  displayName: string;
  onlineEnabled: boolean;
}

let runtimeGatewayConfig: RuntimePaymentGatewayConfig = {
  serverUrl: '',
  provider: 'razorpay',
  displayName: DEFAULT_IFDA_PAYMENT_DISPLAY_NAME,
  onlineEnabled: true,
};

export function sanitizePaymentServerUrl(raw?: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed.replace(/\/+$/, '');
  }
  return `https://${trimmed.replace(/^\/+/, '')}`.replace(/\/+$/, '');
}

export function setRuntimePaymentGatewayConfig(cfg: Partial<RuntimePaymentGatewayConfig>): void {
  runtimeGatewayConfig = {
    serverUrl:
      cfg.serverUrl !== undefined
        ? sanitizePaymentServerUrl(cfg.serverUrl)
        : runtimeGatewayConfig.serverUrl,
    provider:
      cfg.provider === 'phonepe' || cfg.provider === 'upi-only' || cfg.provider === 'razorpay'
        ? cfg.provider
        : runtimeGatewayConfig.provider,
    displayName:
      cfg.displayName !== undefined
        ? String(cfg.displayName || '').trim() || DEFAULT_IFDA_PAYMENT_DISPLAY_NAME
        : runtimeGatewayConfig.displayName,
    onlineEnabled:
      cfg.onlineEnabled !== undefined ? Boolean(cfg.onlineEnabled) : runtimeGatewayConfig.onlineEnabled,
  };
}

export function getRuntimePaymentGatewayConfig(): RuntimePaymentGatewayConfig {
  return {
    ...runtimeGatewayConfig,
    serverUrl: getPaymentServerBaseUrl(),
  };
}

export function getGatewayProviderLabel(provider?: ActiveGatewayProvider): string {
  const active = provider || runtimeGatewayConfig.provider;
  if (active === 'phonepe') return 'PhonePe / UPI';
  if (active === 'upi-only') return 'UPI QR';
  return 'Razorpay / UPI';
}

export function getPaymentServerBaseUrl(overrideUrl?: string): string {
  const override = sanitizePaymentServerUrl(overrideUrl);
  if (override) return override;
  if (runtimeGatewayConfig.serverUrl) return runtimeGatewayConfig.serverUrl;
  const configured = sanitizePaymentServerUrl(
    String(import.meta.env.VITE_PAYMENT_SERVER_URL || DEFAULT_IFDA_PAYMENT_SERVER)
  );
  return configured || DEFAULT_IFDA_PAYMENT_SERVER;
}

export async function checkIfdaPaymentGateway(overrideUrl?: string): Promise<{
  reachable: boolean;
  razorpayConfigured: boolean;
  phonepeConfigured: boolean;
  serverUrl: string;
}> {
  const base = getPaymentServerBaseUrl(overrideUrl);
  try {
    const res = await fetch(`${base}/api/ifda/health`, { method: 'GET', cache: 'no-store' });
    if (!res.ok) {
      return { reachable: false, razorpayConfigured: false, phonepeConfigured: false, serverUrl: base };
    }
    const data = (await res.json()) as {
      ok?: boolean;
      razorpayConfigured?: boolean;
      phonepeConfigured?: boolean;
    };
    return {
      reachable: Boolean(data.ok),
      razorpayConfigured: Boolean(data.razorpayConfigured),
      phonepeConfigured: Boolean(data.phonepeConfigured),
      serverUrl: base,
    };
  } catch {
    return { reachable: false, razorpayConfigured: false, phonepeConfigured: false, serverUrl: base };
  }
}

export interface OpenIfdaCheckoutInput {
  amount: number;
  orderRef?: string;
  paymentType: IfdaPaymentType;
  itemId?: string;
  courseId?: string;
  installmentNumber?: number;
  itemTitle: string;
  studentName?: string;
  studentEmail?: string;
  studentPhone?: string;
  userId?: string;
}

export interface PendingChromePaymentState {
  orderRef: string;
  payUrl: string;
  amount: number;
  itemTitle: string;
  paymentType: IfdaPaymentType;
  gatewayLabel: string;
  displayName: string;
  checking: boolean;
  lastError: string;
}

interface AndroidBridge {
  openInChrome?: (url: string) => void;
}

function getAndroidBridge(): AndroidBridge | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { IFDAAndroidBridge?: AndroidBridge };
  return w.IFDAAndroidBridge || null;
}

export function launchUrlInExternalChrome(url: string): void {
  if (typeof window === 'undefined') return;
  const bridge = getAndroidBridge();
  if (bridge && typeof bridge.openInChrome === 'function') {
    try {
      bridge.openInChrome(url);
      return;
    } catch {
      // fall through to anchor click
    }
  }

  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function buildIfdaChromePayUrl(input: OpenIfdaCheckoutInput, orderRef: string): string {
  const base = getPaymentServerBaseUrl();
  const params = new URLSearchParams();
  params.set('orderRef', orderRef);
  params.set('amount', String(Math.max(1, Math.round(Number(input.amount) || 0))));
  params.set('paymentType', input.paymentType);
  params.set('itemTitle', String(input.itemTitle || 'IFDA Institute Fee').slice(0, 100));
  params.set(
    'gateway',
    runtimeGatewayConfig.provider === 'phonepe' ? 'phonepe' : 'razorpay'
  );
  params.set(
    'brandName',
    (runtimeGatewayConfig.displayName || DEFAULT_IFDA_PAYMENT_DISPLAY_NAME).slice(0, 100)
  );
  if (input.itemId) params.set('itemId', input.itemId.slice(0, 80));
  if (input.courseId) params.set('courseId', input.courseId.slice(0, 80));
  if (input.installmentNumber) {
    params.set('installmentNumber', String(input.installmentNumber));
  }
  if (input.studentName) params.set('studentName', input.studentName.slice(0, 80));
  if (input.studentEmail) params.set('studentEmail', input.studentEmail.slice(0, 100));
  if (input.studentPhone) params.set('studentPhone', input.studentPhone.slice(0, 20));
  if (input.userId) params.set('userId', input.userId.slice(0, 80));
  return `${base}/ifda-pay?${params.toString()}`;
}

type PendingListener = (state: PendingChromePaymentState | null) => void;

let activePendingState: PendingChromePaymentState | null = null;
let activeCheckFn: (() => Promise<boolean>) | null = null;
let activeCancelFn: (() => void) | null = null;
const pendingListeners = new Set<PendingListener>();

function emitPendingState(next: PendingChromePaymentState | null) {
  activePendingState = next;
  for (const listener of pendingListeners) {
    listener(next);
  }
}

export function subscribePendingChromePayment(listener: PendingListener): () => void {
  pendingListeners.add(listener);
  listener(activePendingState);
  return () => {
    pendingListeners.delete(listener);
  };
}

export function reopenPendingChromePayment(): void {
  if (activePendingState?.payUrl) {
    launchUrlInExternalChrome(activePendingState.payUrl);
  }
}

export async function checkPendingChromePaymentNow(): Promise<boolean> {
  if (!activeCheckFn) return false;
  return activeCheckFn();
}

export function cancelPendingChromePayment(): void {
  activeCancelFn?.();
}

export async function pollIfdaPaymentStatus(orderRef: string): Promise<IfdaServerPaymentRecord | null> {
  if (!orderRef) return null;
  const base = getPaymentServerBaseUrl();
  try {
    const res = await fetch(`${base}/api/ifda/payment-status/${encodeURIComponent(orderRef)}`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<IfdaServerPaymentRecord>;
    if (data && data.verified && data.paymentId) {
      return data as IfdaServerPaymentRecord;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Opens IFDA Razorpay checkout strictly in external Chrome (`/ifda-pay`),
 * never inside the app, and polls the server until payment is verified.
 */
export function openIfdaRazorpayCheckout(
  input: OpenIfdaCheckoutInput
): Promise<IfdaServerPaymentRecord> {
  if (!runtimeGatewayConfig.onlineEnabled || runtimeGatewayConfig.provider === 'upi-only') {
    return Promise.reject(
      new Error('Online Chrome checkout is paused by Admin. Please use UPI QR / UTR payment below.')
    );
  }

  // Cancel any stale pending wait before starting a fresh one
  activeCancelFn?.();

  const orderRef =
    input.orderRef ||
    `IFDA_${input.paymentType}_${Date.now()}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
  const payUrl = buildIfdaChromePayUrl(input, orderRef);

  // Launch Chrome synchronously on user tap to avoid popup blockers
  launchUrlInExternalChrome(payUrl);

  return new Promise<IfdaServerPaymentRecord>((resolve, reject) => {
    let settled = false;
    let pollTimer: number | null = null;
    let timeoutTimer: number | null = null;

    const cleanup = () => {
      if (pollTimer !== null) window.clearInterval(pollTimer);
      if (timeoutTimer !== null) window.clearTimeout(timeoutTimer);
      window.removeEventListener('focus', handleResume);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('ifda-payment-deep-link', handleDeepLink as EventListener);
      activeCheckFn = null;
      activeCancelFn = null;
      emitPendingState(null);
    };

    const verifyOnce = async (manualTrigger = false): Promise<boolean> => {
      if (settled) return false;
      if (manualTrigger && activePendingState) {
        emitPendingState({ ...activePendingState, checking: true, lastError: '' });
      }
      const verified = await pollIfdaPaymentStatus(orderRef);
      if (settled) return false;
      if (verified) {
        settled = true;
        cleanup();
        resolve(verified);
        return true;
      }
      if (manualTrigger && activePendingState) {
        emitPendingState({
          ...activePendingState,
          checking: false,
          lastError: 'Payment not confirmed yet. Complete payment in Chrome and tap Verify again.',
        });
      }
      return false;
    };

    const handleResume = () => {
      void verifyOnce(false);
    };

    const handleVisibility = () => {
      if (!document.hidden) {
        void verifyOnce(false);
      }
    };

    const handleDeepLink = (ev: CustomEvent<string>) => {
      const urlStr = typeof ev.detail === 'string' ? ev.detail : '';
      if (!urlStr || urlStr.includes(orderRef)) {
        void verifyOnce(true);
      }
    };

    activeCheckFn = () => verifyOnce(true);
    activeCancelFn = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('Payment cancelled.'));
    };

    emitPendingState({
      orderRef,
      payUrl,
      amount: Math.max(1, Math.round(Number(input.amount) || 0)),
      itemTitle: input.itemTitle,
      paymentType: input.paymentType,
      gatewayLabel: getGatewayProviderLabel(),
      displayName: runtimeGatewayConfig.displayName || DEFAULT_IFDA_PAYMENT_DISPLAY_NAME,
      checking: false,
      lastError: '',
    });

    window.addEventListener('focus', handleResume);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('ifda-payment-deep-link', handleDeepLink as EventListener);

    pollTimer = window.setInterval(() => {
      void verifyOnce(false);
    }, 2200);

    // Timeout after 15 minutes if abandoned
    timeoutTimer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        cleanup();
        reject(new Error('Chrome payment timed out. Please try again.'));
      }
    }, 15 * 60 * 1000);
  });
}

export async function fetchIfdaUserPayments(
  userId: string,
  firebaseIdToken: string
): Promise<IfdaServerPaymentRecord[]> {
  if (!userId || !firebaseIdToken) return [];
  const base = getPaymentServerBaseUrl();
  try {
    const res = await fetch(`${base}/api/ifda/user-payments/${encodeURIComponent(userId)}`, {
      headers: {
        Authorization: `Bearer ${firebaseIdToken}`,
      },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { payments?: IfdaServerPaymentRecord[] };
    return Array.isArray(data.payments) ? data.payments : [];
  } catch {
    return [];
  }
}

export async function fetchIfdaAdminTransactions(firebaseIdToken: string): Promise<{
  ok: boolean;
  totalRevenue: number;
  transactions: IfdaServerPaymentRecord[];
}> {
  const base = getPaymentServerBaseUrl();
  try {
    const res = await fetch(`${base}/api/ifda/admin/transactions`, {
      headers: {
        Authorization: `Bearer ${firebaseIdToken}`,
      },
    });
    if (!res.ok) return { ok: false, totalRevenue: 0, transactions: [] };
    const data = (await res.json()) as {
      ok?: boolean;
      totalRevenue?: number;
      transactions?: IfdaServerPaymentRecord[];
    };
    return {
      ok: Boolean(data.ok),
      totalRevenue: Number(data.totalRevenue) || 0,
      transactions: Array.isArray(data.transactions) ? data.transactions : [],
    };
  } catch {
    return { ok: false, totalRevenue: 0, transactions: [] };
  }
}
