import React, { useEffect, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  GraduationCap,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  CHALLENGE_META,
  ROUND1_REQUIREMENTS,
  SCORECARD_BREAKDOWN,
  TIMELINE_ITEMS,
} from '../data/challengeData';

const CHECKLIST_STORAGE_KEY = 'agentx_c1_round1_checklist_v1';
const ABSTRACT_STORAGE_KEY = 'agentx_c1_round1_abstract_v1';

const DEFAULT_ABSTRACT = `Impact: Our Anticipatory Commerce agent eliminates latency in conversational shopping by predicting product constraints word by word while users type, cutting time-to-result by multiple words without sacrificing safety.
Cost Estimate: By gating local search.py lookups behind a tunable wasted-search cap and lightweight incremental slot extraction, inference and retrieval overhead stays under $0.002 per session.
Innovation: A calibrated confidence gate paired with mid-request correction detection ("no wait", Hinglish reversals) holds premature commits and verifies every candidate against the full request.
Build Summary: Built with an incremental parser, local 1,000-SKU catalogue search, live threshold sweep evaluator, and optional Web Speech API voice streaming.`;

export const SubmissionAndScoring: React.FC = () => {
  const [round1Raw, setRound1Raw] = useState(78);
  const [round2Score, setRound2Score] = useState(86);

  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [abstractText, setAbstractText] = useState<string>(() => {
    try {
      return localStorage.getItem(ABSTRACT_STORAGE_KEY) ?? DEFAULT_ABSTRACT;
    } catch {
      return DEFAULT_ABSTRACT;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedItems));
    } catch {
      // ignore storage quota errors
    }
  }, [checkedItems]);

  useEffect(() => {
    try {
      localStorage.setItem(ABSTRACT_STORAGE_KEY, abstractText);
    } catch {
      // ignore storage quota errors
    }
  }, [abstractText]);

  const round1Rescaled = (round1Raw / SCORECARD_BREAKDOWN.round1MaxRaw) * 100;
  const totalScore = round1Rescaled * 0.3 + round2Score * 0.7;

  const wordCount = abstractText.trim() ? abstractText.trim().split(/\s+/).length : 0;
  const isOverWordLimit = wordCount > 500;
  const completedCount = ROUND1_REQUIREMENTS.filter((r) => checkedItems[r.id]).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Hidden Evaluation & Metrics */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <Award size={18} color="#38bdf8" />
            <span>Hidden Evaluation (`evaluate.py` on ~300 Hidden Requests)</span>
          </div>
          <span className="badge badge-indigo">Distinct from dev.jsonl</span>
        </div>
        <p style={{ margin: '0 0 14px', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
          Final evaluation runs <code className="mono">evaluate.py</code> on a hidden benchmark of
          ~300 streaming requests (completely separate from <code className="mono">dev.jsonl</code>)
          measuring four core dimensions:
        </p>

        <div className="grid-4">
          {SCORECARD_BREAKDOWN.evaluationMetrics.map((m) => (
            <div key={m.name} className="kpi-card">
              <div className="kpi-label">{m.name}</div>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: '0.92rem',
                  marginBottom: '6px',
                  color:
                    m.tone === 'emerald'
                      ? 'var(--emerald)'
                      : m.tone === 'amber'
                        ? 'var(--amber)'
                        : m.tone === 'rose'
                          ? 'var(--rose)'
                          : 'var(--cyan)',
                }}
              >
                {m.goal}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                {m.description}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 100-Point Scorecard + Eligibility & Timeline */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <Award size={18} color="#10b981" />
              <span>100-Point Competition Scorecard</span>
            </div>
            <span className="badge badge-emerald">30% R1 + 70% R2</span>
          </div>
          <p style={{ margin: '0 0 14px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            {SCORECARD_BREAKDOWN.overallFormula}
          </p>

          <div
            style={{
              background: '#0b101b',
              borderRadius: '10px',
              padding: '14px 16px',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                <span>Round 1 Raw Score (out of 90)</span>
                <span className="mono" style={{ color: 'var(--cyan)' }}>
                  {round1Raw} / 90 → {round1Rescaled.toFixed(1)} / 100 (×30% ={' '}
                  {(round1Rescaled * 0.3).toFixed(1)})
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={90}
                value={round1Raw}
                onChange={(e) => setRound1Raw(Number(e.target.value))}
                aria-label="Round 1 raw score out of 90"
              />
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                <span>Round 2 Finals Score (out of 100)</span>
                <span className="mono" style={{ color: '#a5b4fc' }}>
                  {round2Score} / 100 (×70% = {(round2Score * 0.7).toFixed(1)})
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={round2Score}
                onChange={(e) => setRound2Score(Number(e.target.value))}
                aria-label="Round 2 score out of 100"
              />
            </div>

            <div
              style={{
                paddingTop: '10px',
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontWeight: 700 }}>Projected Final Composite</span>
              <span className="mono" style={{ fontSize: '1.35rem', fontWeight: 800, color: '#6ee7b7' }}>
                {totalScore.toFixed(2)} / 100
              </span>
            </div>
          </div>

          <div
            style={{
              marginTop: '14px',
              padding: '12px 14px',
              borderRadius: '10px',
              background: '#0b101b',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              fontSize: '0.82rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <GraduationCap size={16} color="#38bdf8" />
              <strong>Eligibility:</strong>
              <span style={{ color: 'var(--text-secondary)' }}>{CHALLENGE_META.eligibility}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Users size={16} color="#818cf8" />
              <strong>Portal:</strong>
              <span style={{ color: 'var(--text-secondary)' }}>
                {CHALLENGE_META.submissionPortal}
              </span>
            </div>
          </div>
        </div>

        {/* Timeline */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <Calendar size={18} color="#f59e0b" />
              <span>Official Timeline (Techfest 2026–27)</span>
            </div>
            <span className="badge badge-amber">IST (UTC+5:30)</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {TIMELINE_ITEMS.map((item) => (
              <div
                key={item.phase}
                style={{
                  padding: '14px',
                  borderRadius: '10px',
                  background:
                    item.status === 'urgent' ? 'rgba(245, 158, 11, 0.08)' : '#0b101b',
                  border: `1px solid ${
                    item.status === 'urgent'
                      ? 'rgba(245, 158, 11, 0.4)'
                      : 'var(--border-subtle)'
                  }`,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '8px',
                    flexWrap: 'wrap',
                    marginBottom: '4px',
                  }}
                >
                  <strong style={{ fontSize: '0.9rem' }}>{item.phase}</strong>
                  <span
                    className={`badge ${item.status === 'urgent' ? 'badge-amber' : 'badge-cyan'}`}
                  >
                    {item.date}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Round 1 Submission Checklist + 500-word Abstract Validator */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <ClipboardCheck size={18} color="#10b981" />
              <span>Round 1 Google Drive Submission Checklist</span>
            </div>
            <span className="badge badge-emerald">
              {completedCount} / {ROUND1_REQUIREMENTS.length} Ready
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {ROUND1_REQUIREMENTS.map((req) => {
              const checked = Boolean(checkedItems[req.id]);
              return (
                <label
                  key={req.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    background: checked ? 'rgba(16, 185, 129, 0.08)' : '#0b101b',
                    border: `1px solid ${
                      checked ? 'rgba(16, 185, 129, 0.4)' : 'var(--border-subtle)'
                    }`,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setCheckedItems((prev) => ({ ...prev, [req.id]: e.target.checked }))
                    }
                    style={{ marginTop: '3px', width: '16px', height: '16px', accentColor: '#10b981' }}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{req.title}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {req.detail}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <FileText size={18} color="#38bdf8" />
              <span>Round 1 Abstract Validator (Max 500 Words)</span>
            </div>
            <span className={`badge ${isOverWordLimit ? 'badge-rose' : 'badge-emerald'}`}>
              {isOverWordLimit ? <ShieldAlert size={12} /> : <CheckCircle2 size={12} />}
              {wordCount} / 500 words
            </span>
          </div>
          <p style={{ margin: '0 0 10px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Must cover <strong>Impact</strong>, <strong>Cost Estimate</strong>,{' '}
            <strong>Innovation</strong>, and <strong>Build Summary</strong>. Saved automatically in
            your browser.
          </p>
          <textarea
            className="textarea"
            rows={8}
            value={abstractText}
            onChange={(e) => setAbstractText(e.target.value)}
            aria-label="Round 1 abstract draft"
          />
        </div>
      </div>
    </div>
  );
};
