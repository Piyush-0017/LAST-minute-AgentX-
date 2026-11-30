import React, { useEffect, useState } from 'react';
import { CheckCircle2, Lock, RefreshCw, ShieldCheck, X } from 'lucide-react';
import type { AuthUser } from './LoginPage';

interface AuditEvent {
  id: string;
  event: string;
  detail: string;
  severity: 'info' | 'success' | 'warn' | 'danger';
  timestamp: string;
}

interface SecurityCenterModalProps {
  user: AuthUser | null;
  onClose: () => void;
}

export const SecurityCenterModal: React.FC<SecurityCenterModalProps> = ({ user, onClose }) => {
  const [protections, setProtections] = useState<string[]>([
    'scrypt Password Hashing + Per-User Salt',
    'HMAC-SHA256 Signed Bearer Tokens (24h TTL)',
    'Brute-Force Rate Limiter (5 Failed Attempts → 60s Lockout)',
    '2FA OTP Challenge for Login & Payment Verification',
    'Server-Side Price & Coupon Integrity Check',
    'PCI-Safe Card/UPI Masking + Zero CVV Storage',
    '4-Digit Doorstep Delivery Security OTP',
  ]);
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAudit = async () => {
    setLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (user?.token) headers.Authorization = `Bearer ${user.token}`;
      const res = await fetch('http://127.0.0.1:3001/api/security/audit', { headers });
      const data = await res.json();
      if (Array.isArray(data.protections)) setProtections(data.protections);
      if (Array.isArray(data.events)) setEvents(data.events);
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAudit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 115,
        background: 'rgba(59, 7, 36, 0.45)',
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
          maxWidth: '640px',
          width: '100%',
          maxHeight: '88vh',
          overflowY: 'auto',
          borderRadius: '18px',
          padding: '24px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingBottom: '12px',
            borderBottom: '1px solid var(--border-subtle)',
            marginBottom: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: 'linear-gradient(135deg, #10b981, #059669)',
                display: 'grid',
                placeItems: 'center',
                color: '#fff',
              }}
            >
              <ShieldCheck size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.1rem' }}>Security Center &amp; Audit Log</h3>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                {user ? `Signed session active for ${user.email}` : 'Guest browsing · TLS/HMAC enabled'}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button type="button" className="btn btn-sm" onClick={loadAudit} title="Refresh audit log">
              <RefreshCw size={14} />
            </button>
            <button type="button" className="btn btn-sm" onClick={onClose}>
              <X size={15} />
            </button>
          </div>
        </div>

        <div
          style={{
            padding: '14px',
            borderRadius: '12px',
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            marginBottom: '16px',
          }}
        >
          <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#065f46', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Lock size={14} /> Active Security Layers
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '6px' }}>
            {protections.map((p) => (
              <div key={p} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.77rem', color: '#047857' }}>
                <CheckCircle2 size={13} color="#10b981" />
                <span>{p}</span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <strong style={{ fontSize: '0.86rem', display: 'block', marginBottom: '8px' }}>
            Live Backend Security Events
          </strong>
          {loading ? (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Loading audit events…</div>
          ) : events.length === 0 ? (
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No security events recorded yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {events.map((ev) => (
                <div
                  key={ev.id}
                  style={{
                    padding: '8px 12px',
                    borderRadius: '8px',
                    background: '#fff5f8',
                    border: '1px solid #fbcfe8',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <span
                      className={`badge ${
                        ev.severity === 'danger'
                          ? 'badge-rose'
                          : ev.severity === 'warn'
                            ? 'badge-amber'
                            : ev.severity === 'success'
                              ? 'badge-emerald'
                              : 'badge-cyan'
                      }`}
                      style={{ marginRight: '8px' }}
                    >
                      {ev.event}
                    </span>
                    <span style={{ fontSize: '0.78rem' }}>{ev.detail}</span>
                  </div>
                  <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    {new Date(ev.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
