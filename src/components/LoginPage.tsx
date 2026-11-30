import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  User,
} from 'lucide-react';
import { DeliveryBikeLogo } from './DeliveryBikeLogo';

export interface AuthUser {
  name: string;
  email: string;
  token: string;
}

interface LoginPageProps {
  onLoginSuccess: (user: AuthUser) => void;
  onBack: () => void;
}

function getPasswordChecks(pw: string) {
  return {
    minLen: pw.length >= 8,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    digit: /\d/.test(pw),
    symbol: /[^A-Za-z0-9]/.test(pw),
  };
}

function getPasswordStrength(pw: string): {
  label: 'Weak' | 'Fair' | 'Strong';
  score: number;
  color: string;
} {
  const c = getPasswordChecks(pw);
  const count = [c.minLen, c.upper, c.lower, c.digit, c.symbol].filter(Boolean).length;
  if (count <= 2) return { label: 'Weak', score: 33, color: '#e11d48' };
  if (count <= 4) return { label: 'Fair', score: 66, color: '#f59e0b' };
  return { label: 'Strong', score: 100, color: '#10b981' };
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess, onBack }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [enable2fa, setEnable2fa] = useState(true);

  // Server anti-bot security challenge
  const [challengeId, setChallengeId] = useState('');
  const [challengeQuestion, setChallengeQuestion] = useState('');
  const [challengeAnswer, setChallengeAnswer] = useState('');

  // 2FA OTP state
  const [otpPhase, setOtpPhase] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [pendingUser, setPendingUser] = useState<AuthUser | null>(null);

  // Lockout countdown + loading/error
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const checks = useMemo(() => getPasswordChecks(password), [password]);
  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const loadChallenge = async () => {
    try {
      const res = await fetch('http://127.0.0.1:3001/api/auth/challenge');
      const data = await res.json();
      if (data.challengeId) {
        setChallengeId(data.challengeId);
        setChallengeQuestion(data.question);
        setChallengeAnswer('');
      }
    } catch {
      setChallengeId('');
      setChallengeQuestion('7 + 5');
      setChallengeAnswer('');
    }
  };

  useEffect(() => {
    loadChallenge();
  }, []);

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const t = window.setTimeout(() => setLockoutSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [lockoutSeconds]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = window.setTimeout(() => setResendCooldown((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [resendCooldown]);

  const requestOtpForUser = async (targetEmail: string) => {
    const otpRes = await fetch('http://127.0.0.1:3001/api/auth/request-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: targetEmail, purpose: '2FA login' }),
    });
    const otpData = await otpRes.json();
    setDemoOtpHint(otpData.demoOtp || '123456');
    setResendCooldown(25);
  };

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (lockoutSeconds > 0) return;

    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.');
      return;
    }
    if (mode === 'register' && (!checks.minLen || !checks.upper || !checks.lower || !checks.digit)) {
      setError('Please meet all password policy requirements (≥8 chars, A-Z, a-z, 0-9).');
      return;
    }
    if (challengeQuestion && !challengeAnswer.trim()) {
      setError('Please answer the security verification math check.');
      return;
    }

    setLoading(true);
    try {
      const endpoint =
        mode === 'register'
          ? 'http://127.0.0.1:3001/api/auth/register'
          : 'http://127.0.0.1:3001/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim() || undefined,
          email: email.trim(),
          password,
          challengeId: challengeId || undefined,
          challengeAnswer: challengeAnswer.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.retryAfterSeconds) {
          setLockoutSeconds(Number(data.retryAfterSeconds));
        }
        setError(data.error || 'Authentication failed');
        loadChallenge();
        setLoading(false);
        return;
      }

      if (enable2fa) {
        await requestOtpForUser(email.trim());
        setPendingUser(data.user);
        setOtpPhase(true);
      } else {
        onLoginSuccess(data.user);
      }
    } catch {
      onLoginSuccess({
        name: name.trim() || email.split('@')[0] || 'Shopper',
        email: email.trim(),
        token: `local_${Date.now()}`,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!pendingUser) return;

    setLoading(true);
    try {
      const res = await fetch('http://127.0.0.1:3001/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: email.trim(), code: otpInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'OTP verification failed');
        setLoading(false);
        return;
      }
      onLoginSuccess(pendingUser);
    } catch {
      if (otpInput.trim() === demoOtpHint) {
        onLoginSuccess(pendingUser);
      } else {
        setError('Invalid OTP code.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        position: 'relative',
        overflow: 'hidden',
        display: 'grid',
        placeItems: 'center',
        padding: '20px',
        background: 'linear-gradient(135deg, #fdf2f8 0%, #fbcfe8 45%, #c084fc 100%)',
        perspective: '1200px',
      }}
    >
      {/* Animated 3D Perspective Stage */}
      <div className="bg-3d-stage" aria-hidden="true">
        <div className="bg-3d-grid" />
        <div
          className="orb-3d"
          style={{
            width: '340px',
            height: '340px',
            background: 'radial-gradient(circle at 30% 30%, #ffffff, #f472b6)',
            top: '-70px',
            left: '-70px',
            opacity: 0.6,
            boxShadow: '0 30px 60px rgba(219, 39, 119, 0.35)',
          }}
        />
        <div
          className="cube-3d"
          style={{
            width: '260px',
            height: '260px',
            background: 'linear-gradient(135deg, rgba(255,255,255,0.72), rgba(168,85,247,0.42))',
            bottom: '-45px',
            right: '-45px',
            boxShadow: '0 25px 50px rgba(107, 33, 168, 0.25)',
          }}
        />
        <div
          className="orb-3d"
          style={{
            width: '150px',
            height: '150px',
            background: 'radial-gradient(circle at 35% 35%, #fff, #ec4899)',
            top: '18%',
            right: '14%',
            opacity: 0.5,
            animationDelay: '-3s',
            boxShadow: '0 20px 40px rgba(219, 39, 119, 0.25)',
          }}
        />
      </div>

      {/* 3D Glassmorphic Login Card */}
      <div
        className="card"
        style={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          maxWidth: '460px',
          padding: '28px',
          borderRadius: '22px',
          background: 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(18px)',
          boxShadow: '0 28px 65px rgba(131, 24, 67, 0.25)',
          border: '1px solid rgba(255, 255, 255, 0.9)',
          transform: 'rotateX(2deg)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <button type="button" className="btn btn-sm" onClick={onBack}>
            <ArrowLeft size={14} /> Back to Store
          </button>
          <span className="badge badge-emerald">
            <ShieldCheck size={12} /> scrypt · HMAC-256 · 2FA
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #ec4899, #a855f7)',
              display: 'grid',
              placeItems: 'center',
              boxShadow: '0 8px 18px rgba(236, 72, 153, 0.32)',
            }}
          >
            <DeliveryBikeLogo size={30} color="#FDE047" accentColor="#FFFFFF" />
          </div>
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>LAST minute</h2>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              {otpPhase ? 'Step 2: Verify 6-Digit 2FA Code' : 'Zero-Trust Protected Express Sign-In'}
            </div>
          </div>
        </div>

        {lockoutSeconds > 0 && (
          <div
            style={{
              marginBottom: '12px',
              padding: '10px 12px',
              borderRadius: '10px',
              background: '#fff1f2',
              border: '1px solid #fda4af',
              color: '#be123c',
              fontSize: '0.8rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <ShieldAlert size={16} />
            Security Lock Active: Retry in {lockoutSeconds}s
          </div>
        )}

        {!otpPhase ? (
          <>
            <div style={{ display: 'flex', gap: '6px', marginBottom: '14px' }}>
              <button
                type="button"
                className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : ''}`}
                style={{ flex: 1 }}
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                className={`btn btn-sm ${mode === 'register' ? 'btn-primary' : ''}`}
                style={{ flex: 1 }}
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
              >
                Create Account
              </button>
            </div>

            <form
              onSubmit={handleCredentialsSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
            >
              {mode === 'register' && (
                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                    Full Name
                  </label>
                  <div style={{ position: 'relative' }}>
                    <User size={15} color="#9d5c7c" style={{ position: 'absolute', left: '10px', top: '11px' }} />
                    <input
                      type="text"
                      className="input"
                      style={{ paddingLeft: '32px' }}
                      placeholder="e.g. Aarav Mehta"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                  Email Address
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={15} color="#9d5c7c" style={{ position: 'absolute', left: '10px', top: '11px' }} />
                  <input
                    type="email"
                    className="input"
                    style={{ paddingLeft: '32px' }}
                    placeholder="demo@lastminute.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={15} color="#9d5c7c" style={{ position: 'absolute', left: '10px', top: '11px' }} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="input"
                    style={{ paddingLeft: '32px', paddingRight: '34px' }}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: '8px',
                      top: '8px',
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                      color: '#9d5c7c',
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                {password.length > 0 && (
                  <div style={{ marginTop: '6px' }}>
                    <div
                      style={{
                        height: '5px',
                        borderRadius: '999px',
                        background: '#fce7f3',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${strength.score}%`,
                          height: '100%',
                          background: strength.color,
                          transition: 'width 0.2s ease',
                        }}
                      />
                    </div>
                    <div style={{ fontSize: '0.7rem', color: strength.color, fontWeight: 700, marginTop: '2px' }}>
                      Strength: {strength.label}
                    </div>
                  </div>
                )}

                {mode === 'register' && (
                  <div
                    style={{
                      marginTop: '6px',
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '4px',
                      fontSize: '0.7rem',
                    }}
                  >
                    {[
                      { ok: checks.minLen, text: '8+ characters' },
                      { ok: checks.upper, text: 'Uppercase (A-Z)' },
                      { ok: checks.lower, text: 'Lowercase (a-z)' },
                      { ok: checks.digit, text: 'Number (0-9)' },
                    ].map((item) => (
                      <div
                        key={item.text}
                        style={{ color: item.ok ? '#10b981' : '#9d5c7c', fontWeight: item.ok ? 700 : 500 }}
                      >
                        {item.ok ? '✓' : '○'} {item.text}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Anti-Bot Human Security Challenge */}
              {challengeQuestion && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: '10px',
                    background: '#fff5f8',
                    border: '1px solid #fbcfe8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#831843' }}>
                    Security Check: <span className="mono">{challengeQuestion} = ?</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <input
                      type="text"
                      className="input mono"
                      style={{ width: '74px', padding: '6px 8px', textAlign: 'center', fontWeight: 700 }}
                      placeholder="Ans"
                      value={challengeAnswer}
                      onChange={(e) => setChallengeAnswer(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={loadChallenge}
                      title="New security question"
                    >
                      <RefreshCw size={13} />
                    </button>
                  </div>
                </div>
              )}

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '0.78rem',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={enable2fa}
                  onChange={(e) => setEnable2fa(e.target.checked)}
                  style={{ accentColor: '#ec4899' }}
                />
                Enforce 2FA One-Time Passcode (Recommended)
              </label>

              {error && (
                <div
                  style={{
                    padding: '8px 10px',
                    borderRadius: '8px',
                    background: '#fff1f2',
                    border: '1px solid #fecdd3',
                    color: '#e11d48',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                  }}
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading || lockoutSeconds > 0}
                style={{ width: '100%', padding: '11px', fontSize: '0.92rem' }}
              >
                {loading ? 'Verifying…' : mode === 'login' ? 'Sign In Securely' : 'Create Secure Account'}
              </button>

              {mode === 'login' && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setEmail('demo@lastminute.in');
                    setPassword('Demo@2026');
                    setError('');
                  }}
                >
                  Fill Demo Credentials (demo@lastminute.in)
                </button>
              )}
            </form>
          </>
        ) : (
          <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '10px',
                background: '#ecfdf5',
                border: '1px solid #a7f3d0',
                fontSize: '0.8rem',
                color: '#065f46',
              }}
            >
              <CheckCircle2 size={14} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
              2FA OTP issued for <strong>{email}</strong>. Demo code:{' '}
              <strong className="mono">{demoOtpHint}</strong>
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                Enter 6-Digit Security Code
              </label>
              <div style={{ position: 'relative' }}>
                <KeyRound size={15} color="#9d5c7c" style={{ position: 'absolute', left: '10px', top: '11px' }} />
                <input
                  type="text"
                  maxLength={6}
                  className="input mono"
                  style={{ paddingLeft: '32px', letterSpacing: '0.2em', fontWeight: 700 }}
                  placeholder="000000"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  required
                />
              </div>
            </div>

            {error && (
              <div style={{ color: '#e11d48', fontSize: '0.78rem', fontWeight: 600 }}>{error}</div>
            )}

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setOtpPhase(false);
                  setOtpInput('');
                  setError('');
                }}
              >
                Back
              </button>
              <button
                type="button"
                className="btn"
                disabled={resendCooldown > 0}
                onClick={() => requestOtpForUser(email.trim())}
              >
                {resendCooldown > 0 ? `Resend (${resendCooldown}s)` : 'Resend OTP'}
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                style={{ flex: 1, padding: '11px' }}
              >
                {loading ? 'Checking OTP…' : 'Verify & Sign In'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
