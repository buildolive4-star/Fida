import React, { useEffect, useState } from 'react';
import { ExternalLink, Loader2, RefreshCw, ShieldCheck, X } from 'lucide-react';
import {
  cancelPendingChromePayment,
  checkPendingChromePaymentNow,
  PendingChromePaymentState,
  reopenPendingChromePayment,
  subscribePendingChromePayment,
} from '../utils/paymentApi';

export const ChromePaymentModal: React.FC = () => {
  const [pending, setPending] = useState<PendingChromePaymentState | null>(null);

  useEffect(() => {
    return subscribePendingChromePayment(setPending);
  }, []);

  if (!pending) return null;

  const hasAndroidBridge =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { IFDAAndroidBridge?: { openInChrome?: (url: string) => void } })
        .IFDAAndroidBridge?.openInChrome
    );

  return (
    <div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-3">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-[#D4A017]/50">
        <div className="px-5 py-4 bg-gradient-to-r from-[#181818] to-[#2B071B] text-white flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#D4A017]">
              {pending.displayName} · {pending.gatewayLabel}
            </p>
            <h3 className="text-sm font-bold leading-snug mt-0.5">
              Complete Payment in Chrome
            </h3>
          </div>
          <button
            type="button"
            onClick={cancelPendingChromePayment}
            aria-label="Cancel payment wait"
            className="p-1.5 rounded-lg hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-[#FAF7F9] border border-[#A50050]/20 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#181818] truncate">{pending.itemTitle}</p>
              <p className="text-[11px] font-mono text-[#666] mt-0.5 truncate">
                Ref: {pending.orderRef}
              </p>
            </div>
            <span className="text-lg font-extrabold text-[#A50050] tabular-nums shrink-0">
              ₹{pending.amount.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="flex items-start gap-2.5 text-xs text-[#444] bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Payment page Chrome me open ho gaya hai. UPI / GPay / Card se pay karne ke baad is
              app me wapas aayein — verify apne aap ho jayega.
            </p>
          </div>

          {pending.lastError && (
            <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              {pending.lastError}
            </p>
          )}

          <div className="space-y-2.5">
            <a
              href={pending.payUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                if (hasAndroidBridge) {
                  e.preventDefault();
                  reopenPendingChromePayment();
                }
              }}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#A50050] to-[#7C003C] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-md"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Open Payment Page in Chrome</span>
            </a>

            <button
              type="button"
              disabled={pending.checking}
              onClick={() => void checkPendingChromePaymentNow()}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {pending.checking ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>
                {pending.checking
                  ? 'Checking Verification...'
                  : "I've Paid in Chrome — Verify Now"}
              </span>
            </button>

            <button
              type="button"
              onClick={cancelPendingChromePayment}
              className="w-full py-2 rounded-xl border border-black/15 text-xs font-semibold text-[#555] hover:bg-black/[0.03]"
            >
              Cancel / Use UPI QR Instead
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
