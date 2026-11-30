import React, { useState } from 'react';
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  Clock,
  KeyRound,
  MapPin,
  Package,
  RotateCcw,
  ShieldCheck,
  Truck,
  Undo2,
  X,
  XCircle,
} from 'lucide-react';
import type { PlacedOrder } from './CheckoutModal';
import { ProductIllustration } from './ProductIllustration';

const DELIVERY_STAGES = [
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
];

const RETURN_STAGES = [
  'Requested',
  'Pickup Scheduled',
  'QC Passed',
  'Refund Credited',
];

const REPLACEMENT_STAGES = [
  'Requested',
  'Pickup Scheduled',
  'QC Passed',
  'Replaced',
];

interface OrdersModalProps {
  orders: PlacedOrder[];
  onClose: () => void;
  onOrderUpdated: (updated: PlacedOrder) => void;
  onReorder: (order: PlacedOrder) => void;
}

export const OrdersModal: React.FC<OrdersModalProps> = ({
  orders,
  onClose,
  onOrderUpdated,
  onReorder,
}) => {
  const [filter, setFilter] = useState<
    'all' | 'active' | 'delivered' | 'returns' | 'cancelled'
  >('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Doorstep delivery PIN entry state keyed by orderId
  const [pinInputs, setPinInputs] = useState<Record<string, string>>({});

  // Inline return form state
  const [returnOpenFor, setReturnOpenFor] = useState<string | null>(null);
  const [returnType, setReturnType] = useState<'Refund' | 'Replacement'>('Refund');
  const [returnReason, setReturnReason] = useState<string>('Wrong Size / Fit');
  const [refundMethod, setRefundMethod] = useState<'Original Payment' | 'LAST minute Wallet'>(
    'Original Payment'
  );
  const [returnNotes, setReturnNotes] = useState<string>('');
  const [expandedTimelineFor, setExpandedTimelineFor] = useState<string | null>(null);

  const isReturnOrder = (o: PlacedOrder) =>
    Boolean(o.rmaId) ||
    o.orderStatus === 'Return Requested' ||
    o.orderStatus === 'Pickup Scheduled' ||
    o.orderStatus === 'Picked Up & QC Passed' ||
    o.orderStatus === 'Returned' ||
    o.orderStatus === 'Replaced';

  const filteredOrders = orders.filter((o) => {
    const status = o.orderStatus || 'Order Confirmed';
    if (filter === 'active') {
      return status !== 'Delivered' && status !== 'Cancelled' && !isReturnOrder(o);
    }
    if (filter === 'delivered') return status === 'Delivered';
    if (filter === 'returns') return isReturnOrder(o);
    if (filter === 'cancelled') return status === 'Cancelled';
    return true;
  });

  const handleAdvanceDelivery = async (orderId: string) => {
    setBusyId(orderId);
    setErrorMsg('');
    try {
      const res = await fetch(`http://127.0.0.1:3001/api/orders/${orderId}/advance`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok && data.order) {
        onOrderUpdated(data.order);
      } else {
        setErrorMsg(data.error || 'Could not update delivery stage.');
      }
    } catch {
      setErrorMsg('Backend server unreachable.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDeliveryWithPin = async (orderId: string) => {
    const enteredPin = (pinInputs[orderId] || '').trim();
    if (enteredPin.length !== 4) {
      setErrorMsg('Enter the 4-digit Delivery PIN shown on the order.');
      return;
    }
    setBusyId(orderId);
    setErrorMsg('');
    try {
      const res = await fetch(`http://127.0.0.1:3001/api/orders/${orderId}/deliver`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: enteredPin }),
      });
      const data = await res.json();
      if (res.ok && data.order) {
        onOrderUpdated(data.order);
      } else {
        setErrorMsg(data.error || 'Invalid Delivery PIN.');
      }
    } catch {
      setErrorMsg('Backend server unreachable.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (orderId: string) => {
    setBusyId(orderId);
    setErrorMsg('');
    try {
      const res = await fetch(`http://127.0.0.1:3001/api/orders/${orderId}/cancel`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok && data.order) {
        onOrderUpdated(data.order);
      } else {
        setErrorMsg(data.error || 'Could not cancel order.');
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitReturn = async (e: React.FormEvent, orderId: string) => {
    e.preventDefault();
    setBusyId(orderId);
    setErrorMsg('');
    try {
      const res = await fetch(`http://127.0.0.1:3001/api/orders/${orderId}/return`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          returnType,
          reason: returnReason,
          refundMethod,
          notes: returnNotes,
        }),
      });
      const data = await res.json();
      if (res.ok && data.order) {
        onOrderUpdated(data.order);
        setReturnOpenFor(null);
        setReturnNotes('');
      } else {
        setErrorMsg(data.error || 'Could not submit return request.');
      }
    } catch {
      setErrorMsg('Backend server unreachable.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAdvanceReturn = async (orderId: string) => {
    setBusyId(orderId);
    setErrorMsg('');
    try {
      const res = await fetch(`http://127.0.0.1:3001/api/orders/${orderId}/return/advance`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok && data.order) {
        onOrderUpdated(data.order);
      } else {
        setErrorMsg(data.error || 'Could not advance refund stage.');
      }
    } catch {
      setErrorMsg('Backend server unreachable.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 110,
        background: 'rgba(59, 7, 36, 0.48)',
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
          maxWidth: '840px',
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
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #ec4899, #a855f7)',
                display: 'grid',
                placeItems: 'center',
                color: '#fff',
              }}
            >
              <Package size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.15rem' }}>
                Orders, Delivery &amp; Return / Refund ({orders.length})
              </h3>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                Full lifecycle: Ordering → PIN-Verified Delivery → Return / Exchange → Refund
              </div>
            </div>
          </div>

          <button type="button" className="btn btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Filter Pills */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '14px', flexWrap: 'wrap' }}>
          {(
            [
              { id: 'all', label: `All (${orders.length})` },
              {
                id: 'active',
                label: `In Transit (${
                  orders.filter(
                    (o) =>
                      o.orderStatus !== 'Delivered' &&
                      o.orderStatus !== 'Cancelled' &&
                      !isReturnOrder(o)
                  ).length
                })`,
              },
              {
                id: 'delivered',
                label: `Delivered (${orders.filter((o) => o.orderStatus === 'Delivered').length})`,
              },
              {
                id: 'returns',
                label: `Returns & Refunds (${orders.filter(isReturnOrder).length})`,
              },
              {
                id: 'cancelled',
                label: `Cancelled (${orders.filter((o) => o.orderStatus === 'Cancelled').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`btn btn-sm ${filter === tab.id ? 'btn-primary' : ''}`}
              onClick={() => setFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div
            style={{
              marginBottom: '12px',
              padding: '9px 12px',
              borderRadius: '8px',
              background: '#fff1f2',
              border: '1px solid #fecdd3',
              color: '#e11d48',
              fontSize: '0.8rem',
              fontWeight: 600,
            }}
          >
            {errorMsg}
          </div>
        )}

        {filteredOrders.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '44px 16px',
              background: '#fff5f8',
              borderRadius: '12px',
              border: '1px dashed #fbcfe8',
              color: 'var(--text-muted)',
            }}
          >
            No orders in this section yet.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {filteredOrders.map((order) => {
              const status = order.orderStatus || 'Order Confirmed';
              const isCancelled = status === 'Cancelled';
              const isDelivered = status === 'Delivered';
              const hasReturn = Boolean(order.rmaId);
              const isRefundDone =
                order.refundStatus === 'Refund Credited' ||
                order.refundStatus === 'Replacement Delivered';
              const stageIdx = order.stageIndex ?? 0;
              const returnIdx = order.returnStageIndex ?? 0;
              const returnLabels =
                order.returnType === 'Replacement' ? REPLACEMENT_STAGES : RETURN_STAGES;

              return (
                <div
                  key={order.orderId}
                  style={{
                    borderRadius: '14px',
                    border: `1px solid ${
                      isCancelled
                        ? '#fecdd3'
                        : hasReturn
                          ? '#ddd6fe'
                          : isDelivered
                            ? '#a7f3d0'
                            : '#fbcfe8'
                    }`,
                    background: isCancelled
                      ? '#fff1f2'
                      : hasReturn
                        ? '#faf5ff'
                        : '#fff8fb',
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  {/* Order Top Row */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span
                        className="mono"
                        style={{ fontWeight: 800, color: '#db2777', fontSize: '0.96rem' }}
                      >
                        {order.orderId}
                      </span>
                      <span
                        className={`badge ${
                          isCancelled
                            ? 'badge-rose'
                            : isDelivered || isRefundDone
                              ? 'badge-emerald'
                              : hasReturn
                                ? 'badge-indigo'
                                : 'badge-cyan'
                        }`}
                      >
                        {status}
                      </span>
                      <span className="badge badge-slate">{order.paymentStatus}</span>
                      {order.rmaId && (
                        <span className="badge badge-indigo mono">{order.rmaId}</span>
                      )}
                    </div>

                    <div style={{ fontSize: '1rem', fontWeight: 800 }}>
                      ₹{order.total.toLocaleString('en-IN')}
                    </div>
                  </div>

                  {/* Delivery Stepper (Shown when not cancelled and not yet replaced/returned) */}
                  {!isCancelled && !hasReturn && (
                    <div
                      style={{
                        background: '#fff',
                        borderRadius: '10px',
                        padding: '12px',
                        border: '1px solid #fbcfe8',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '4px' }}>
                        {DELIVERY_STAGES.map((label, idx) => {
                          const done = idx <= stageIdx;
                          return (
                            <div key={label} style={{ flex: 1, textAlign: 'center' }}>
                              <div
                                style={{
                                  height: '6px',
                                  borderRadius: '999px',
                                  background: done
                                    ? 'linear-gradient(90deg, #ec4899, #a855f7)'
                                    : '#fce7f3',
                                  marginBottom: '6px',
                                }}
                              />
                              <div
                                style={{
                                  fontSize: '0.69rem',
                                  fontWeight: done ? 700 : 500,
                                  color: done ? '#db2777' : '#9d5c7c',
                                }}
                              >
                                {label}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Doorstep PIN Verification when Out for Delivery */}
                      {stageIdx === 3 && !isDelivered && (
                        <div
                          style={{
                            marginTop: '10px',
                            paddingTop: '10px',
                            borderTop: '1px dashed #fbcfe8',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: '8px',
                          }}
                        >
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                            <KeyRound
                              size={13}
                              color="#db2777"
                              style={{ verticalAlign: 'middle', marginRight: '4px' }}
                            />
                            Out for delivery! Enter PIN{' '}
                            <strong className="mono" style={{ color: '#db2777' }}>
                              {order.deliveryPin}
                            </strong>{' '}
                            to confirm doorstep delivery:
                          </div>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <input
                              className="input mono"
                              maxLength={4}
                              style={{ width: '90px', padding: '5px 8px', fontSize: '0.82rem' }}
                              placeholder="PIN"
                              value={pinInputs[order.orderId] || ''}
                              onChange={(e) =>
                                setPinInputs((p) => ({ ...p, [order.orderId]: e.target.value }))
                              }
                            />
                            <button
                              type="button"
                              className="btn btn-emerald btn-sm"
                              disabled={busyId === order.orderId}
                              onClick={() => handleConfirmDeliveryWithPin(order.orderId)}
                            >
                              Verify PIN &amp; Deliver ✓
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Return / Refund Progress Stepper (when RMA is active) */}
                  {hasReturn && (
                    <div
                      style={{
                        background: '#fff',
                        borderRadius: '10px',
                        padding: '12px',
                        border: '1px solid #ddd6fe',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: '8px',
                          flexWrap: 'wrap',
                          gap: '6px',
                          fontSize: '0.78rem',
                        }}
                      >
                        <strong style={{ color: '#6b21a8' }}>
                          {order.returnType === 'Replacement'
                            ? 'Replacement Pipeline'
                            : 'Return & Refund Pipeline'}{' '}
                          ({order.rmaId})
                        </strong>
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {order.refundMethod && `Destination: ${order.refundMethod}`}
                          {order.refundRef && (
                            <span className="badge badge-emerald mono" style={{ marginLeft: '6px' }}>
                              {order.refundRef}
                            </span>
                          )}
                        </span>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '4px' }}>
                        {returnLabels.map((label, idx) => {
                          const done = idx <= returnIdx;
                          return (
                            <div key={label} style={{ flex: 1, textAlign: 'center' }}>
                              <div
                                style={{
                                  height: '6px',
                                  borderRadius: '999px',
                                  background: done
                                    ? 'linear-gradient(90deg, #8b5cf6, #10b981)'
                                    : '#ede9fe',
                                  marginBottom: '6px',
                                }}
                              />
                              <div
                                style={{
                                  fontSize: '0.69rem',
                                  fontWeight: done ? 700 : 500,
                                  color: done ? '#5b21b6' : '#94a3b8',
                                }}
                              >
                                {label}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {order.pickupPin && !isRefundDone && !isCancelled && (
                        <div style={{ marginTop: '8px', fontSize: '0.76rem', color: '#5b21b6' }}>
                          Courier Pickup Verification PIN:{' '}
                          <span className="badge badge-indigo mono">{order.pickupPin}</span>
                          {order.returnReason && ` · Reason: ${order.returnReason}`}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Items List */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {order.items.map(({ product, qty }) => (
                      <div
                        key={product.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          background: '#fff',
                          padding: '8px 10px',
                          borderRadius: '10px',
                          border: '1px solid #fce7f3',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: '48px', height: '48px', flexShrink: 0 }}>
                            <ProductIllustration
                              category={product.category}
                              colour={product.colour}
                              productId={product.id}
                              alt={product.name}
                            />
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>{product.name}</div>
                            <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>
                              {product.brand} · {product.colour} · Size {product.size} · Qty {qty}
                            </div>
                          </div>
                        </div>
                        <div className="mono" style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                          ₹{(product.price * qty).toLocaleString('en-IN')}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Inline Return / Refund Request Form */}
                  {returnOpenFor === order.orderId && isDelivered && (
                    <form
                      onSubmit={(e) => handleSubmitReturn(e, order.orderId)}
                      style={{
                        background: '#fff',
                        borderRadius: '12px',
                        padding: '14px',
                        border: '1px solid #c4b5fd',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                      }}
                    >
                      <strong style={{ fontSize: '0.88rem', color: '#5b21b6' }}>
                        Request Return / Refund for {order.orderId} (₹{order.total.toLocaleString('en-IN')})
                      </strong>

                      <div className="grid-3" style={{ gap: '8px' }}>
                        <div>
                          <label style={{ fontSize: '0.73rem', fontWeight: 600 }}>Request Type</label>
                          <select
                            className="select"
                            value={returnType}
                            onChange={(e) =>
                              setReturnType(e.target.value as 'Refund' | 'Replacement')
                            }
                          >
                            <option value="Refund">Return &amp; Full Refund</option>
                            <option value="Replacement">Instant Replacement</option>
                          </select>
                        </div>

                        <div>
                          <label style={{ fontSize: '0.73rem', fontWeight: 600 }}>Reason</label>
                          <select
                            className="select"
                            value={returnReason}
                            onChange={(e) => setReturnReason(e.target.value)}
                          >
                            <option value="Wrong Size / Fit">Wrong Size / Fit</option>
                            <option value="Damaged / Defective Item">Damaged / Defective</option>
                            <option value="Colour / Item Mismatch">Colour / Item Mismatch</option>
                            <option value="Changed Mind">Changed Mind</option>
                          </select>
                        </div>

                        <div>
                          <label style={{ fontSize: '0.73rem', fontWeight: 600 }}>
                            Refund To
                          </label>
                          <select
                            className="select"
                            value={refundMethod}
                            disabled={returnType === 'Replacement'}
                            onChange={(e) =>
                              setRefundMethod(
                                e.target.value as 'Original Payment' | 'LAST minute Wallet'
                              )
                            }
                          >
                            <option value="Original Payment">
                              Original Payment ({order.maskedPayment || order.paymentMethod})
                            </option>
                            <option value="LAST minute Wallet">LAST minute Wallet (Instant)</option>
                          </select>
                        </div>
                      </div>

                      <input
                        className="input"
                        placeholder="Optional pickup notes (e.g. Call before pickup)"
                        value={returnNotes}
                        onChange={(e) => setReturnNotes(e.target.value)}
                      />

                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="submit"
                          className="btn btn-primary btn-sm"
                          disabled={busyId === order.orderId}
                        >
                          Confirm {returnType} Request →
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => setReturnOpenFor(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Metadata & Security Footer */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '10px',
                      fontSize: '0.76rem',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <div>
                      {order.shippingAddress && (
                        <div>
                          <MapPin size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                          <strong>{order.shippingAddress.fullName}</strong> ·{' '}
                          {order.shippingAddress.street}, {order.shippingAddress.city} -{' '}
                          {order.shippingAddress.pincode}
                        </div>
                      )}
                      <div style={{ marginTop: '3px' }}>
                        Payment: <strong>{order.maskedPayment || order.paymentMethod}</strong>
                        {order.securityHash && (
                          <span className="mono" style={{ marginLeft: '8px', color: '#9d5c7c' }}>
                            · Sig #{order.securityHash}
                          </span>
                        )}
                      </div>
                    </div>

                    {order.deliveryPin && !isCancelled && !isDelivered && !hasReturn && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <ShieldCheck size={14} color="#10b981" />
                        <span>Delivery PIN:</span>
                        <span className="badge badge-emerald mono">{order.deliveryPin}</span>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '4px' }}>
                    {!isCancelled && !isDelivered && !hasReturn && stageIdx < 3 && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={busyId === order.orderId}
                        onClick={() => handleAdvanceDelivery(order.orderId)}
                      >
                        <Truck size={13} />
                        {busyId === order.orderId ? 'Updating…' : 'Advance Delivery Stage'}
                        <ArrowRight size={13} />
                      </button>
                    )}

                    {isDelivered && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() =>
                          setReturnOpenFor(returnOpenFor === order.orderId ? null : order.orderId)
                        }
                      >
                        <Undo2 size={13} />
                        Return / Refund
                      </button>
                    )}

                    {hasReturn && !isRefundDone && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={busyId === order.orderId}
                        onClick={() => handleAdvanceReturn(order.orderId)}
                      >
                        <Banknote size={13} />
                        {busyId === order.orderId
                          ? 'Processing…'
                          : returnIdx === 0
                            ? 'Schedule Pickup →'
                            : returnIdx === 1
                              ? 'Complete Pickup & QC →'
                              : order.returnType === 'Replacement'
                                ? 'Deliver Replacement →'
                                : `Credit Refund ₹${order.total.toLocaleString('en-IN')} →`}
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onReorder(order)}
                    >
                      <RotateCcw size={13} /> Reorder
                    </button>

                    {!isCancelled && !isDelivered && !hasReturn && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        style={{ color: '#e11d48', borderColor: '#fecdd3' }}
                        disabled={busyId === order.orderId}
                        onClick={() => handleCancel(order.orderId)}
                      >
                        <XCircle size={13} /> Cancel Order
                      </button>
                    )}

                    {order.timeline && order.timeline.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() =>
                          setExpandedTimelineFor(
                            expandedTimelineFor === order.orderId ? null : order.orderId
                          )
                        }
                      >
                        <Clock size={13} />
                        {expandedTimelineFor === order.orderId ? 'Hide Timeline' : 'Activity Log'}
                      </button>
                    )}

                    {isRefundDone && (
                      <span className="badge badge-emerald">
                        <CheckCircle2 size={12} />{' '}
                        {order.returnType === 'Replacement'
                          ? 'Replacement Completed'
                          : `Refund Credited (${order.refundRef || 'Verified'})`}
                      </span>
                    )}
                  </div>

                  {/* Expandable Order Activity Log */}
                  {expandedTimelineFor === order.orderId && order.timeline && (
                    <div
                      style={{
                        background: '#fff',
                        borderRadius: '10px',
                        padding: '10px 12px',
                        border: '1px solid #fbcfe8',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      {order.timeline.map((ev, i) => (
                        <div
                          key={`${ev.timestamp}-${i}`}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: '8px',
                            fontSize: '0.75rem',
                            borderBottom:
                              i < order.timeline!.length - 1 ? '1px dashed #fce7f3' : 'none',
                            paddingBottom: i < order.timeline!.length - 1 ? '4px' : 0,
                          }}
                        >
                          <div>
                            <strong style={{ color: '#db2777' }}>{ev.title}:</strong>{' '}
                            <span style={{ color: 'var(--text-secondary)' }}>{ev.detail}</span>
                          </div>
                          <span className="mono" style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                            {new Date(ev.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
