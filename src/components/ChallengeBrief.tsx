import React from 'react';
import {
  ArrowRight,
  Brain,
  CheckSquare,
  Cpu,
  Languages,
  MessageSquareText,
  Mic,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { CHALLENGE_META } from '../data/challengeData';

interface ChallengeBriefProps {
  onLaunchScenario: (requestId: string) => void;
  onLaunchVoiceDemo: () => void;
}

export const ChallengeBrief: React.FC<ChallengeBriefProps> = ({
  onLaunchScenario,
  onLaunchVoiceDemo,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Core Idea: Standard vs Anticipatory */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <Brain size={18} color="#38bdf8" />
            <span>Overview & Core Idea: Why Anticipatory Commerce?</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <span className="badge badge-cyan">
              <MessageSquareText size={12} /> {CHALLENGE_META.coreInputConstraint}
            </span>
            <span className="badge badge-indigo">
              <Cpu size={12} /> {CHALLENGE_META.modelPolicy}
            </span>
          </div>
        </div>

        <div className="grid-2">
          <div
            style={{
              padding: '16px',
              borderRadius: '12px',
              background: '#0b101b',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span className="badge badge-slate">Standard Shopping Assistant</span>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Wait-for-Full-Query Baseline
              </span>
            </div>
            <p style={{ margin: '0 0 10px', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Standard assistants sit idle until the user finishes typing the entire sentence:
            </p>
            <div
              className="mono"
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                background: 'var(--bg-surface)',
                fontSize: '0.8rem',
                color: 'var(--text-secondary)',
              }}
            >
              "black running shoes, size nine, under two thousand..." → [waits 100% of tokens] → 1
              search → 0 words early
            </div>
          </div>

          <div
            style={{
              padding: '16px',
              borderRadius: '12px',
              background: 'rgba(16, 185, 129, 0.06)',
              border: '1px solid rgba(16, 185, 129, 0.35)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span className="badge badge-emerald">Anticipatory Shopping Agent</span>
              <span style={{ fontSize: '0.78rem', color: '#6ee7b7' }}>Challenge 1 Goal</span>
            </div>
            <p style={{ margin: '0 0 10px', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              Predicts shopper intent <strong>one word at a time</strong>, runs speculative early
              searches halfway through, and decides when it is safe to commit without making wrong
              commits:
            </p>
            <div
              className="mono"
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                background: '#0b101b',
                fontSize: '0.8rem',
                color: '#a7f3d0',
              }}
            >
              "black running shoes, size nine, under two thousand..." → predicts filters live →
              commits early &amp; verifies!
            </div>
          </div>
        </div>
      </div>

      {/* Must-Haves */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <CheckSquare size={18} color="#10b981" />
            <span>Must-Have Agent Capabilities</span>
          </div>
          <span className="badge badge-emerald">Core Evaluation Requirements</span>
        </div>

        <div className="grid-3">
          <div
            style={{
              padding: '16px',
              borderRadius: '12px',
              background: '#0b101b',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <Sparkles size={16} color="#38bdf8" />
                <strong style={{ fontSize: '0.94rem' }}>1. Word-by-Word Filter + Confidence</strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Predict <code className="mono">category</code>, <code className="mono">colour</code>
                , <code className="mono">size</code>, <code className="mono">budget</code>, and{' '}
                <code className="mono">brand</code> incrementally from partial queries, paired with
                a calibrated confidence score deciding{' '}
                <strong style={{ color: '#6ee7b7' }}>"commit now"</strong> vs.{' '}
                <strong style={{ color: '#fcd34d' }}>"wait for more words"</strong>.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onLaunchScenario('dev-001')}
            >
              Simulate Example <ArrowRight size={13} />
            </button>
          </div>

          <div
            style={{
              padding: '16px',
              borderRadius: '12px',
              background: '#0b101b',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <ShieldCheck size={16} color="#10b981" />
                <strong style={{ fontSize: '0.94rem' }}>
                  2. Early Search + Full-Request Verification
                </strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Execute early local catalogue searches via <code className="mono">search.py</code>{' '}
                and verify candidate matches against the complete full request before finalizing an
                answer—preventing silent constraint violations.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onLaunchScenario('dev-004')}
            >
              Test Late Budget Trap <ArrowRight size={13} />
            </button>
          </div>

          <div
            style={{
              padding: '16px',
              borderRadius: '12px',
              background: '#0b101b',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <RefreshCw size={16} color="#f59e0b" />
                <strong style={{ fontSize: '0.94rem' }}>
                  3. Mid-Request Corrections & Late Constraints
                </strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Gracefully handle mid-stream reversals (e.g.,{' '}
                <code className="mono">"black ... added late ... no wait, white"</code>) and
                late-arriving constraints without locking onto invalidated early candidates.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onLaunchScenario('dev-002')}
            >
              Run Colour Reversal <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Stretch Goals */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <span>Stretch Goals (Implemented Live in This App)</span>
          </div>
          <span className="badge badge-indigo">Bonus Differentiation</span>
        </div>

        <div className="grid-3">
          <div
            style={{
              padding: '16px',
              borderRadius: '12px',
              background: '#0b101b',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <Languages size={16} color="#10b981" />
                <strong style={{ fontSize: '0.94rem' }}>Hindi-English Code-Mixed</strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                A small Hinglish set is included in <code className="mono">dev.jsonl</code> (e.g.,{' '}
                <code className="mono">"kaala running shoes... do hazaar ke andar"</code> or{' '}
                <code className="mono">"nahi yaar black"</code>).
              </p>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-emerald"
              onClick={() => onLaunchScenario('dev-006')}
            >
              Try Hinglish Correction <ArrowRight size={13} />
            </button>
          </div>

          <div
            style={{
              padding: '16px',
              borderRadius: '12px',
              background: '#0b101b',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <Mic size={16} color="#38bdf8" />
                <strong style={{ fontSize: '0.94rem' }}>Speech-to-Text Voice Demo</strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Live Web Speech API voice capture streams spoken tokens directly into the
                anticipatory filter extractor &amp; early commit engine.
              </p>
            </div>
            <button type="button" className="btn btn-sm btn-primary" onClick={onLaunchVoiceDemo}>
              Launch Voice Capture <Mic size={13} />
            </button>
          </div>

          <div
            style={{
              padding: '16px',
              borderRadius: '12px',
              background: '#0b101b',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <Sliders size={16} color="#f59e0b" />
                <strong style={{ fontSize: '0.94rem' }}>Tunable Wasted-Search Limit</strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Configurable cap (<code className="mono">0–8</code>) limiting how many speculative
                intermediate searches the agent may perform per request.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => onLaunchScenario('dev-001')}
            >
              Adjust in Workbench <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
