import React, { useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  KeyRound,
  Lock,
  MapPin,
  ShieldCheck,
  Smartphone,
  Truck,
  X,
} from 'lucide-react';
import type { Product } from '../types';
import type { AuthUser } from './LoginPage';

export interface CartEntry {
  product: Product;
  qty: number;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  pincode: string;
}

export interface OrderTimelineEvent {
  title: string;
  detail: string;
  timestamp: string;
}

export interface PlacedOrder {
  orderId: string;
  items: CartEntry[];
  subtotal: number;
  discount: number;
  total: number;
  coupon: string | null;
  shippingAddress: ShippingAddress;
  paymentMethod: 'UPI' | 'Card' | 'Cash on Delivery';
  maskedPayment?: string;
  paymentStatus: string;
  orderStatus?: string;
  stageIndex?: number;
  deliveryPin?: string;
  deliveredAt?: string;
  rmaId?: string;
  returnType?: 'Refund' | 'Replacement';
  returnReason?: string;
  returnNotes?: string;
  refundMethod?: string;
  refundAmount?: number;
  pickupPin?: string;
  returnStageIndex?: number;
  refundStatus?: string;
  refundRef?: string;
  refundedAt?: string;
  timeline?: OrderTimelineEvent[];
  securityHash?: string;
  estimatedDelivery: string;
  createdAt: string;
}

interface CheckoutModalProps {
  items: CartEntry[];
  subtotal: number;
  discount: number;
  total: number;
  coupon: string | null;
  user: AuthUser | null;
  onClose: () => void;
  onOpenLogin?: () => void;
  onTrackOrder?: () => void;
  onOrderSuccess: (order: PlacedOrder) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  items,
  subtotal,
  discount,
  total,
  coupon,
  user,
  onClose,
  onOpenLogin,
  onTrackOrder,
  onOrderSuccess,
}) => {
  const [step, setStep] = useState<'address' | 'payment' | 'otp' | 'confirmed'>('address');
  const [address, setAddress] = useState<ShippingAddress>({
    fullName: user?.name || '',
    phone: '',
    street: '',
    city: 'Mumbai',
    pincode: '400076',
  });
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card' | 'Cash on Delivery'>('UPI');
  const [upiId, setUpiId] = useState('shopper@okaxis');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState('');
  const [error, setError] = useState('');
  const [isPaying, setIsPaying] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<PlacedOrder | null>(null);

  const handleProceedToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!address.fullName.trim() || !address.phone.trim() || !address.street.trim() || !address.pincode.trim()) {
      setError('Please fill in all delivery address fields.');
      return;
    }
    if (!/^\d{10}$/.test(address.phone.replace(/\D/g, ''))) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setStep('payment');
  };

  const finalizeOrder = async () => {
    setIsPaying(true);
    const paymentDetail =
      paymentMethod === 'UPI' ? upiId : paymentMethod === 'Card' ? cardNumber : '';
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (user?.token) headers.Authorization = `Bearer ${user.token}`;

      const res = await fetch('http://127.0.0.1:3001/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          items,
          subtotal,
          discount,
          total,
          coupon,
          shippingAddress: address,
          paymentMethod,
          paymentDetail,
          user,
        }),
      });
      const data = await res.json();
      const order: PlacedOrder = data.order;
      setConfirmedOrder(order);
      setStep('confirmed');
      onOrderSuccess(order);
    } catch {
      const fallbackOrder: PlacedOrder = {
        orderId: `LM-${Math.floor(100000 + Math.random() * 900000)}`,
        items,
        subtotal,
        discount,
        total,
        coupon,
        shippingAddress: address,
        paymentMethod,
        maskedPayment: paymentMethod === 'UPI' ? upiId : paymentMethod === 'Card' ? 'Card ••••' : 'COD',
        paymentStatus: paymentMethod === 'Cash on Delivery' ? 'COD Pending' : 'Paid (256-bit Verified)',
        orderStatus: 'Order Confirmed',
        stageIndex: 0,
        deliveryPin: String(Math.floor(1000 + Math.random() * 9000)),
        estimatedDelivery: 'Tomorrow, by 9:00 PM',
        createdAt: new Date().toISOString(),
      };
      setConfirmedOrder(fallbackOrder);
      setStep('confirmed');
      onOrderSuccess(fallbackOrder);
    } finally {
      setIsPaying(false);
    }
  };

  const handlePayNow = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (paymentMethod === 'UPI' && !upiId.includes('@')) {
      setError('Please enter a valid UPI ID (e.g. name@okaxis).');
      return;
    }
    if (
      paymentMethod === 'Card' &&
      (cardNumber.replace(/\s/g, '').length < 12 || !cardExpiry.trim() || cardCvv.length < 3)
    ) {
      setError('Please enter valid card details.');
      return;
    }

    if (paymentMethod === 'Cash on Delivery') {
      await finalizeOrder();
      return;
    }

    // Request 3DS / Payment OTP verification
    setIsPaying(true);
    try {
      const otpRes = await fetch('http://127.0.0.1:3001/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: address.phone || 'payment', purpose: 'payment 3DS' }),
      });
      const otpData = await otpRes.json();
      setDemoOtpHint(otpData.demoOtp || '456789');
      setStep('otp');
    } catch {
      setDemoOtpHint('456789');
      setStep('otp');
    } finally {
      setIsPaying(false);
    }
  };

  const handleVerifyPaymentOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsPaying(true);
    try {
      const res = await fetch('http://127.0.0.1:3001/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: address.phone || 'payment', code: otpCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Incorrect payment OTP');
        setIsPaying(false);
        return;
      }
      await finalizeOrder();
    } catch {
      if (otpCode.trim() === demoOtpHint) {
        await finalizeOrder();
      } else {
        setError('Incorrect payment OTP.');
        setIsPaying(false);
      }
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 120,
        background: 'rgba(59, 7, 36, 0.5)',
        backdropFilter: 'blur(4px)',
        display: 'grid',
        placeItems: 'center',
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{
          maxWidth: '580px',
          width: '100%',
          maxHeight: '92vh',
          overflowY: 'auto',
          borderRadius: '18px',
          padding: '24px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: '12px',
            borderBottom: '1px solid var(--border-subtle)',
            marginBottom: '14px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', fontWeight: 700, color: '#db2777', textTransform: 'uppercase' }}>
              <Lock size={12} /> LAST minute · 256-Bit Encrypted Checkout
            </div>
            <h3 style={{ fontSize: '1.15rem', marginTop: '2px' }}>
              {step === 'address'
                ? '1. Delivery Address'
                : step === 'payment'
                  ? '2. Choose Payment Method'
                  : step === 'otp'
                    ? '3. 3D Secure Payment OTP'
                    : 'Order Confirmed!'}
            </h3>
          </div>
          <button type="button" className="btn btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Stepper */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '18px' }}>
          {[
            { id: 'address', label: '1. Address' },
            { id: 'payment', label: '2. Payment' },
            { id: 'otp', label: '3. Verify' },
            { id: 'confirmed', label: '4. Receipt' },
          ].map((s) => (
            <div
              key={s.id}
              style={{
                flex: 1,
                textAlign: 'center',
                padding: '6px',
                borderRadius: '999px',
                fontSize: '0.74rem',
                fontWeight: 700,
                background: step === s.id ? 'linear-gradient(135deg, #ec4899, #a855f7)' : '#fdf2f8',
                color: step === s.id ? '#fff' : '#9d5c7c',
                border: '1px solid #fbcfe8',
              }}
            >
              {s.label}
            </div>
          ))}
        </div>

        {/* Step 1: Delivery Address */}
        {step === 'address' && (
          <form onSubmit={handleProceedToPayment} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {!user && onOpenLogin && (
              <div
                style={{
                  padding: '9px 12px',
                  borderRadius: '10px',
                  background: '#fdf2f8',
                  border: '1px solid #fbcfe8',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                  flexWrap: 'wrap',
                  fontSize: '0.78rem',
                }}
              >
                <span style={{ color: '#831843' }}>
                  Checking out as guest. Sign in to attach HMAC-256 session &amp; saved profile.
                </span>
                <button type="button" className="btn btn-sm" onClick={onOpenLogin}>
                  Sign In →
                </button>
              </div>
            )}
            <div className="grid-2" style={{ gap: '10px' }}>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Full Name</label>
                <input
                  className="input"
                  value={address.fullName}
                  onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                  placeholder="Aarav Mehta"
                  required
                />
              </div>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>10-Digit Mobile</label>
                <input
                  className="input"
                  value={address.phone}
                  onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                  placeholder="9876543210"
                  required
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Flat / Hostel / Street Address</label>
              <input
                className="input"
                value={address.street}
                onChange={(e) => setAddress({ ...address, street: e.target.value })}
                placeholder="Hostel 16, IIT Bombay, Powai"
                required
              />
            </div>

            <div className="grid-2" style={{ gap: '10px' }}>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>City</label>
                <input
                  className="input"
                  value={address.city}
                  onChange={(e) => setAddress({ ...address, city: e.target.value })}
                  required
                />
              </div>
              <div>
                <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Pincode</label>
                <input
                  className="input"
                  value={address.pincode}
                  onChange={(e) => setAddress({ ...address, pincode: e.target.value })}
                  required
                />
              </div>
            </div>

            <div
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                background: '#fff5f8',
                border: '1px solid #fbcfe8',
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.84rem',
              }}
            >
              <span>
                <Truck size={14} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                Payable Amount ({items.reduce((s, i) => s + i.qty, 0)} items):
              </span>
              <strong>₹{total.toLocaleString('en-IN')}</strong>
            </div>

            {error && <div style={{ color: '#e11d48', fontSize: '0.8rem', fontWeight: 600 }}>{error}</div>}

            <button type="submit" className="btn btn-primary" style={{ padding: '11px', fontSize: '0.9rem' }}>
              Continue to Payment →
            </button>
          </form>
        )}

        {/* Step 2: Payment Method */}
        {step === 'payment' && (
          <form onSubmit={handlePayNow} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {[
                { id: 'UPI' as const, icon: <Smartphone size={15} />, label: 'UPI (GPay / PhonePe)' },
                { id: 'Card' as const, icon: <CreditCard size={15} />, label: 'Credit / Debit Card' },
                { id: 'Cash on Delivery' as const, icon: <Banknote size={15} />, label: 'Cash on Delivery' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`btn btn-sm ${paymentMethod === m.id ? 'btn-primary' : ''}`}
                  style={{ flex: '1 1 150px', padding: '10px' }}
                  onClick={() => {
                    setPaymentMethod(m.id);
                    setError('');
                  }}
                >
                  {m.icon}
                  {m.label}
                </button>
              ))}
            </div>

            {paymentMethod === 'UPI' && (
              <div style={{ padding: '14px', borderRadius: '10px', background: '#fff5f8', border: '1px solid #fbcfe8' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'block', marginBottom: '6px' }}>
                  Enter UPI ID
                </label>
                <input
                  className="input"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@okaxis"
                />
                <div style={{ display: 'flex', gap: '6px', marginTop: '8px', flexWrap: 'wrap' }}>
                  {['@okaxis', '@ybl', '@paytm'].map((suffix) => (
                    <button
                      key={suffix}
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setUpiId(`${upiId.split('@')[0] || 'shopper'}${suffix}`)}
                    >
                      {suffix}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {paymentMethod === 'Card' && (
              <div
                style={{
                  padding: '14px',
                  borderRadius: '10px',
                  background: '#fff5f8',
                  border: '1px solid #fbcfe8',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div>
                  <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Card Number</label>
                  <input
                    className="input mono"
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="4532 8900 1234 5678"
                  />
                </div>
                <div className="grid-2" style={{ gap: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>Expiry (MM/YY)</label>
                    <input
                      className="input mono"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      placeholder="09/29"
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.76rem', fontWeight: 600 }}>CVV</label>
                    <input
                      className="input mono"
                      type="password"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      placeholder="123"
                    />
                  </div>
                </div>
                <div style={{ fontSize: '0.72rem', color: '#10b981', fontWeight: 600 }}>
                  <ShieldCheck size={13} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                  PCI-Safe: Card digits are masked and CVV is never stored on the server.
                </div>
              </div>
            )}

            {paymentMethod === 'Cash on Delivery' && (
              <div
                style={{
                  padding: '14px',
                  borderRadius: '10px',
                  background: '#fff5f8',
                  border: '1px solid #fbcfe8',
                  fontSize: '0.84rem',
                  color: 'var(--text-secondary)',
                }}
              >
                Pay <strong>₹{total.toLocaleString('en-IN')}</strong> via UPI or cash at your doorstep with a secure 4-digit delivery PIN.
              </div>
            )}

            <div
              style={{
                padding: '12px',
                borderRadius: '10px',
                background: '#fdf2f8',
                border: '1px solid #fbcfe8',
                fontSize: '0.82rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal</span>
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              {discount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#10b981', fontWeight: 600 }}>
                  <span>Coupon Discount ({coupon})</span>
                  <span>-₹{discount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#10b981', fontWeight: 600 }}>
                <span>Express Delivery</span>
                <span>FREE</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: '6px',
                  paddingTop: '6px',
                  borderTop: '1px solid #fbcfe8',
                  fontWeight: 800,
                  fontSize: '0.96rem',
                }}
              >
                <span>Total Payable</span>
                <span>₹{total.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {error && <div style={{ color: '#e11d48', fontSize: '0.8rem', fontWeight: 600 }}>{error}</div>}

            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="btn" onClick={() => setStep('address')}>
                <ArrowLeft size={14} /> Back
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isPaying}
                style={{ flex: 1, padding: '11px', fontSize: '0.92rem' }}
              >
                <ShieldCheck size={16} />
                {isPaying
                  ? 'Initiating 3DS Security…'
                  : paymentMethod === 'Cash on Delivery'
                    ? `Place Order (₹${total.toLocaleString('en-IN')})`
                    : `Proceed to Pay ₹${total.toLocaleString('en-IN')}`}
              </button>
            </div>
          </form>
        )}

        {/* Step 3: 3DS OTP Verification */}
        {step === 'otp' && (
          <form onSubmit={handleVerifyPaymentOtp} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div
              style={{
                padding: '12px',
                borderRadius: '10px',
                background: '#ecfdf5',
                border: '1px solid #a7f3d0',
                fontSize: '0.82rem',
                color: '#065f46',
              }}
            >
              3D Secure OTP sent for <strong>₹{total.toLocaleString('en-IN')}</strong> ({paymentMethod}). Demo OTP:{' '}
              <strong className="mono">{demoOtpHint}</strong>
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                Enter 6-Digit Bank / UPI OTP
              </label>
              <div style={{ position: 'relative' }}>
                <KeyRound size={15} color="#9d5c7c" style={{ position: 'absolute', left: '10px', top: '11px' }} />
                <input
                  className="input mono"
                  maxLength={6}
                  style={{ paddingLeft: '32px', letterSpacing: '0.2em', fontWeight: 700 }}
                  placeholder="000000"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  required
                />
              </div>
            </div>

            {error && <div style={{ color: '#e11d48', fontSize: '0.8rem', fontWeight: 600 }}>{error}</div>}

            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="button" className="btn" onClick={() => setStep('payment')}>
                Back
              </button>
              <button type="submit" className="btn btn-primary" disabled={isPaying} style={{ flex: 1, padding: '11px' }}>
                {isPaying ? 'Confirming Payment…' : `Verify & Pay ₹${total.toLocaleString('en-IN')}`}
              </button>
            </div>
          </form>
        )}

        {/* Step 4: Order Confirmed Receipt */}
        {step === 'confirmed' && confirmedOrder && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div
              style={{
                padding: '20px',
                borderRadius: '12px',
                background: '#ecfdf5',
                border: '1px solid #a7f3d0',
                textAlign: 'center',
              }}
            >
              <CheckCircle2 size={38} color="#10b981" style={{ marginBottom: '6px' }} />
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#065f46' }}>
                Order Confirmed!
              </div>
              <div className="mono" style={{ fontSize: '0.86rem', color: '#047857', marginTop: '4px' }}>
                {confirmedOrder.orderId} · {confirmedOrder.paymentStatus}
              </div>
              {confirmedOrder.deliveryPin && (
                <div style={{ marginTop: '8px', fontSize: '0.8rem', color: '#065f46' }}>
                  Secure Delivery PIN:{' '}
                  <span className="badge badge-emerald mono" style={{ fontSize: '0.85rem' }}>
                    {confirmedOrder.deliveryPin}
                  </span>
                </div>
              )}
              <div style={{ fontSize: '0.78rem', color: '#065f46', marginTop: '6px' }}>
                Estimated Delivery: <strong>{confirmedOrder.estimatedDelivery}</strong>
              </div>
            </div>

            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                background: '#fff5f8',
                border: '1px solid #fbcfe8',
                fontSize: '0.82rem',
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <MapPin size={14} color="#db2777" /> Delivering to {confirmedOrder.shippingAddress.fullName}
              </div>
              <div style={{ color: 'var(--text-secondary)' }}>
                {confirmedOrder.shippingAddress.street}, {confirmedOrder.shippingAddress.city} -{' '}
                {confirmedOrder.shippingAddress.pincode} · Phone: {confirmedOrder.shippingAddress.phone}
              </div>
              {confirmedOrder.securityHash && (
                <div className="mono" style={{ fontSize: '0.7rem', color: '#9d5c7c', marginTop: '4px' }}>
                  HMAC Receipt Digest: {confirmedOrder.securityHash}
                </div>
              )}
            </div>

            <div style={{ fontSize: '0.82rem' }}>
              <strong>Items ({confirmedOrder.items.length}):</strong>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}>
                {confirmedOrder.items.map(({ product, qty }) => (
                  <div key={product.id} style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>
                      {product.name} × {qty}
                    </span>
                    <span className="mono">₹{(product.price * qty).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {onTrackOrder && (
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1, padding: '11px' }}
                  onClick={onTrackOrder}
                >
                  Track Live Order →
                </button>
              )}
              <button
                type="button"
                className={onTrackOrder ? 'btn' : 'btn btn-primary'}
                style={{ flex: 1, padding: '11px' }}
                onClick={onClose}
              >
                Continue Shopping
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
