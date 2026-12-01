import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  CreditCard,
  Package,
  Search,
  ShoppingBag,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SafeImage, SubPageHeader } from '../components/AppChrome';
import { ShopProduct } from '../types/app';
import { uploadToCloudinary } from '../utils/cloudinary';
import { getGatewayProviderLabel, openIfdaRazorpayCheckout } from '../utils/paymentApi';

const SHOP_CATEGORIES = [
  'All',
  'Design Kits',
  'Fabrics & Tools',
  'Books & Guides',
  'Apparel & Merch',
  'Accessories',
] as const;

export const ShopPage: React.FC = () => {
  const {
    shopProducts,
    myShopOrders,
    placeShopOrder,
    profile,
    firebaseUser,
    instituteConfig,
    registerVerifiedServerPayment,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<'catalog' | 'orders'>('catalog');
  const onlineGatewayActive =
    instituteConfig.paymentOnlineEnabled !== false &&
    instituteConfig.paymentGatewayProvider !== 'upi-only';
  const gatewayLabel = getGatewayProviderLabel(instituteConfig.paymentGatewayProvider);
  const [category, setCategory] = useState<(typeof SHOP_CATEGORIES)[number]>('All');
  const [search, setSearch] = useState('');

  // Checkout modal state
  const [checkoutProduct, setCheckoutProduct] = useState<ShopProduct | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [buyerName, setBuyerName] = useState(profile.name || '');
  const [buyerPhone, setBuyerPhone] = useState(profile.phone || '');
  const [address, setAddress] = useState(
    [profile.address, profile.city, profile.state, profile.pincode].filter(Boolean).join(', ')
  );
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Cash on Delivery'>('UPI');
  const [utrNumber, setUtrNumber] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [payingOnline, setPayingOnline] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shopProducts.filter((p) => {
      const catOk = category === 'All' || p.category === category;
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [shopProducts, category, search]);

  const openCheckout = (product: ShopProduct) => {
    setCheckoutProduct(product);
    setQuantity(1);
    setBuyerName(profile.name || '');
    setBuyerPhone(profile.phone || '');
    setAddress(
      [profile.address, profile.city, profile.state, profile.pincode].filter(Boolean).join(', ')
    );
    setPaymentMethod(instituteConfig.upiId || instituteConfig.paymentQrUrl ? 'UPI' : 'Cash on Delivery');
    setUtrNumber('');
    setReceiptUrl('');
    setCheckoutError('');
  };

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
      showToast(err instanceof Error ? err.message : 'Screenshot upload failed.');
    } finally {
      setUploadingReceipt(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutProduct) return;
    setCheckoutError('');

    if (!buyerName.trim() || !buyerPhone.trim() || !address.trim()) {
      setCheckoutError('Please fill in your name, mobile number, and delivery address.');
      return;
    }
    if (paymentMethod === 'UPI' && utrNumber.trim().length < 6) {
      setCheckoutError('Please enter your UPI UTR / Transaction Reference ID (min 6 characters).');
      return;
    }

    setPlacing(true);
    try {
      const created = await placeShopOrder({
        product: checkoutProduct,
        quantity,
        studentName: buyerName,
        studentPhone: buyerPhone,
        shippingAddress: address,
        paymentMethod,
        utrNumber: paymentMethod === 'UPI' ? utrNumber : '',
        paymentScreenshotUrl: paymentMethod === 'UPI' ? receiptUrl : '',
      });
      if (created) {
        setCheckoutProduct(null);
        setTab('orders');
      }
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="min-h-full bg-[#FAF7F9] pb-10">
      <SubPageHeader title="IFDA Shop" />

      {/* Top Tabs */}
      <div className="bg-white border-b border-black/[0.06] px-4 py-3 sticky top-14 z-20">
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F4EEF1]">
          <button
            type="button"
            onClick={() => setTab('catalog')}
            className={`py-2 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
              tab === 'catalog' ? 'bg-[#A50050] text-white shadow-xs' : 'text-[#555]'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Shop Catalog ({shopProducts.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`py-2 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 ${
              tab === 'orders' ? 'bg-[#A50050] text-white shadow-xs' : 'text-[#555]'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            My Orders ({myShopOrders.length})
          </button>
        </div>
      </div>

      {tab === 'catalog' ? (
        <div className="px-4 py-4 space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#A50050] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sewing kits, fabrics, tools, books..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-black/10 text-sm focus:outline-none focus:border-[#A50050]"
            />
          </div>

          {/* Categories */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {SHOP_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                  category === cat
                    ? 'bg-[#A50050] text-white'
                    : 'bg-white text-[#444] border border-black/10'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-black/[0.06]">
              <ShoppingBag className="w-10 h-10 text-[#A50050]/40 mx-auto mb-2" />
              <p className="text-sm font-semibold text-[#181818]">No products available yet</p>
              <p className="text-xs text-[#666] mt-1 max-w-xs mx-auto">
                Fashion design kits, books, and tools added by IFDA Admin will appear here live.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {filteredProducts.map((prod) => (
                <article
                  key={prod.id}
                  className="bg-white rounded-2xl overflow-hidden border border-black/[0.06] shadow-xs flex flex-col"
                >
                  <div className="relative h-36 sm:h-44 bg-[#F9E4EF]">
                    <SafeImage
                      src={prod.image}
                      alt={prod.name}
                      className="w-full h-full object-cover"
                    />
                    {!prod.inStock && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-bold">
                        Out of Stock
                      </span>
                    )}
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-semibold text-[#A50050] uppercase">
                        {prod.category}
                      </p>
                      <h2 className="text-xs sm:text-sm font-bold text-[#181818] line-clamp-2 mt-0.5 leading-snug">
                        {prod.name}
                      </h2>
                      {prod.description && (
                        <p className="text-[11px] text-[#666] line-clamp-2 mt-1">
                          {prod.description}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2 pt-1.5 border-t border-black/[0.06]">
                      <div className="flex items-baseline gap-1.5 tabular-nums">
                        <span className="text-sm sm:text-base font-extrabold text-[#A50050]">
                          ₹{prod.price.toLocaleString('en-IN')}
                        </span>
                        {prod.mrp && prod.mrp > prod.price && (
                          <span className="text-[11px] text-[#888] line-through">
                            ₹{prod.mrp.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={!prod.inStock}
                        onClick={() => openCheckout(prod)}
                        className="w-full py-2 rounded-xl bg-[#A50050] hover:bg-[#840040] disabled:bg-black/20 text-white text-xs font-semibold transition active:scale-[0.98]"
                      >
                        {prod.inStock ? 'Buy Now' : 'Out of Stock'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="px-4 py-4 space-y-3">
          {myShopOrders.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-black/[0.06]">
              <Package className="w-10 h-10 text-[#A50050]/40 mx-auto mb-2" />
              <p className="text-sm font-semibold text-[#181818]">No orders placed yet</p>
              <button
                type="button"
                onClick={() => setTab('catalog')}
                className="mt-3 px-4 py-2 rounded-xl bg-[#A50050] text-white text-xs font-semibold"
              >
                Browse IFDA Shop
              </button>
            </div>
          ) : (
            myShopOrders.map((ord) => (
              <div
                key={ord.id}
                className="bg-white rounded-2xl p-4 border border-black/[0.06] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-[#A50050]">{ord.id}</span>
                  <span
                    className={`font-bold ${
                      ord.status === 'Delivered'
                        ? 'text-emerald-700'
                        : ord.status === 'Cancelled'
                        ? 'text-red-600'
                        : 'text-amber-700'
                    }`}
                  >
                    {ord.status}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {ord.productImage && (
                    <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#F9E4EF] shrink-0">
                      <SafeImage
                        src={ord.productImage}
                        alt={ord.productName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-[#181818] truncate">{ord.productName}</p>
                    <p className="text-xs text-[#666] tabular-nums">
                      Qty: {ord.quantity} · Total: ₹{ord.totalAmount.toLocaleString('en-IN')}/-
                    </p>
                    <p className="text-[11px] text-[#777] mt-0.5">
                      {ord.paymentMethod}
                      {ord.utrNumber ? ` · UTR: ${ord.utrNumber}` : ''} · {ord.orderedAtLabel}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-[#555] bg-[#FAF7F9] px-3 py-2 rounded-lg">
                  Delivery: {ord.shippingAddress}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Checkout Modal */}
      {checkoutProduct && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={handlePlaceOrder}
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl p-5 max-h-[90dvh] overflow-y-auto space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-black/[0.08]">
              <h2 className="text-base font-bold text-[#181818]">Complete Order</h2>
              <button
                type="button"
                onClick={() => setCheckoutProduct(null)}
                aria-label="Close checkout"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#555] hover:bg-black/5"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#FAF7F9] border border-black/[0.06]">
              <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#F9E4EF] shrink-0">
                <SafeImage
                  src={checkoutProduct.image}
                  alt={checkoutProduct.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#181818] line-clamp-2">
                  {checkoutProduct.name}
                </p>
                <p className="text-sm font-extrabold text-[#A50050] mt-0.5 tabular-nums">
                  ₹{(checkoutProduct.price * quantity).toLocaleString('en-IN')}/-
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-7 h-7 rounded-lg border border-black/15 text-sm font-bold"
                >
                  -
                </button>
                <span className="w-6 text-center text-xs font-bold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  className="w-7 h-7 rounded-lg border border-black/15 text-sm font-bold"
                >
                  +
                </button>
              </div>
            </div>

            {checkoutError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {checkoutError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Full Name *</label>
                <input
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Mobile Number *</label>
                <input
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Delivery Address *</label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House/Flat, Street, City, State, Pincode"
                required
                className="w-full px-3 py-2 rounded-xl border border-black/15 text-sm focus:outline-none focus:border-[#A50050]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Payment Method</label>
              <div className="grid grid-cols-2 gap-2">
                {(['UPI', 'Cash on Delivery'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition ${
                      paymentMethod === m
                        ? 'bg-[#A50050] text-white border-[#A50050]'
                        : 'bg-white text-[#444] border-black/15'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {paymentMethod === 'UPI' && (
              <div className="p-3.5 rounded-xl bg-[#F9E4EF]/60 border border-[#A50050]/20 space-y-2.5">
                {onlineGatewayActive && (
                  <>
                    <button
                      type="button"
                      disabled={payingOnline || placing}
                      onClick={async () => {
                        if (!buyerName.trim() || !buyerPhone.trim() || !address.trim()) {
                          setCheckoutError('Please fill in your name, mobile number, and delivery address first.');
                          return;
                        }
                        setCheckoutError('');
                        setPayingOnline(true);
                        try {
                          const totalAmt = checkoutProduct.price * quantity;
                          const verified = await openIfdaRazorpayCheckout({
                            amount: totalAmt,
                            paymentType: 'SHOP_ORDER',
                            itemId: checkoutProduct.id,
                            itemTitle: `${checkoutProduct.name} × ${quantity}`,
                            studentName: buyerName,
                            studentEmail: profile.email || '',
                            studentPhone: buyerPhone,
                            userId: firebaseUser?.uid || '',
                          });
                          registerVerifiedServerPayment(verified);
                          const created = await placeShopOrder({
                            product: checkoutProduct,
                            quantity,
                            studentName: buyerName,
                            studentPhone: buyerPhone,
                            shippingAddress: address,
                            paymentMethod: 'UPI',
                            utrNumber: verified.paymentId,
                            paymentScreenshotUrl: '',
                          });
                          if (created) {
                            setCheckoutProduct(null);
                            setTab('orders');
                            showToast('Order paid & verified online!');
                          }
                        } catch (err) {
                          const msg = err instanceof Error ? err.message : 'Online payment failed.';
                          if (msg !== 'Payment cancelled.') {
                            setCheckoutError(msg);
                          }
                        } finally {
                          setPayingOnline(false);
                        }
                      }}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#A50050] to-[#7C003C] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-60"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>
                        {payingOnline
                          ? 'Waiting for Chrome Payment...'
                          : `Pay ₹${(checkoutProduct.price * quantity).toLocaleString('en-IN')} in Chrome (${gatewayLabel})`}
                      </span>
                    </button>
                    <p className="text-[10px] text-center text-[#666] font-semibold">
                      — OR pay via UPI QR &amp; enter UTR below —
                    </p>
                  </>
                )}
                {instituteConfig.paymentQrUrl && (
                  <div className="w-36 h-36 mx-auto rounded-xl overflow-hidden bg-white p-1.5 border border-black/10">
                    <SafeImage
                      src={instituteConfig.paymentQrUrl}
                      alt="IFDA UPI QR Code"
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}
                {instituteConfig.upiId && (
                  <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-black/10">
                    <span className="text-xs font-mono font-bold text-[#181818] truncate">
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
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </button>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    UPI UTR / Transaction ID *
                  </label>
                  <input
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value)}
                    placeholder="Enter 12-digit UTR number"
                    required
                    className="w-full px-3 py-2 rounded-xl bg-white border border-black/15 text-xs focus:outline-none focus:border-[#A50050]"
                  />
                </div>
                <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-dashed border-[#A50050]/40 cursor-pointer text-xs">
                  <span className="flex items-center gap-1.5 text-[#333] truncate">
                    {receiptUrl ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Upload className="w-4 h-4 text-[#A50050] shrink-0" />
                    )}
                    {receiptUrl ? 'Receipt Uploaded' : 'Upload Payment Screenshot (Optional)'}
                  </span>
                  <span className="font-semibold text-[#A50050] shrink-0">
                    {uploadingReceipt ? 'Uploading...' : 'Upload'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handleReceiptUpload(e.target.files?.[0])}
                  />
                </label>
              </div>
            )}

            <button
              type="submit"
              disabled={placing}
              className="w-full py-3 rounded-xl bg-[#A50050] hover:bg-[#840040] disabled:opacity-60 text-white text-sm font-semibold shadow-md"
            >
              {placing
                ? 'Placing Order...'
                : `Confirm Order · ₹${(checkoutProduct.price * quantity).toLocaleString('en-IN')}/-`}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
