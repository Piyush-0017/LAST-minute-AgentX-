import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Code2,
  Database,
  FileJson,
  Play,
  Search,
} from 'lucide-react';
import { CATALOGUE, toCatalogueCsvRows } from '../data/catalogue';
import {
  EVALUATE_PY_SNIPPET,
  SEARCH_PY_SNIPPET,
  STARTER_KIT_FILES,
} from '../data/challengeData';
import { DEV_REQUESTS } from '../data/devRequests';
import { evaluateDevSuite, searchCatalogue } from '../engine/anticipatoryEngine';
import type { EngineConfig, ProductCategory, RequestCategoryTag } from '../types';

interface StarterKitInspectorProps {
  config: EngineConfig;
  onLoadInWorkbench: (requestId: string) => void;
}

type ArtifactTab = 'catalogue.csv' | 'search.py' | 'dev.jsonl' | 'evaluate.py';

export const StarterKitInspector: React.FC<StarterKitInspectorProps> = ({
  config,
  onLoadInWorkbench,
}) => {
  const [activeFile, setActiveFile] = useState<ArtifactTab>('catalogue.csv');

  // catalogue.csv filter state
  const [catQuery, setCatQuery] = useState('');
  const [catCategory, setCatCategory] = useState<string>('ALL');

  // dev.jsonl filter state
  const [devTagFilter, setDevTagFilter] = useState<'ALL' | RequestCategoryTag>('ALL');
  const [selectedJsonlId, setSelectedJsonlId] = useState<string>(DEV_REQUESTS[0].id);

  // search.py interactive tester state
  const [testCategory, setTestCategory] = useState<string>('Running Shoes');
  const [testColour, setTestColour] = useState<string>('Black');
  const [testSize, setTestSize] = useState<string>('9');
  const [testBudget, setTestBudget] = useState<string>('2000');

  const categories = useMemo(
    () => Array.from(new Set(CATALOGUE.map((p) => p.category))).sort(),
    []
  );

  const filteredCatalogue = useMemo(() => {
    const q = catQuery.trim().toLowerCase();
    return CATALOGUE.filter((item) => {
      if (catCategory !== 'ALL' && item.category !== catCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.colour.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [catQuery, catCategory]);

  const filteredDevRequests = useMemo(() => {
    if (devTagFilter === 'ALL') return DEV_REQUESTS;
    return DEV_REQUESTS.filter((r) => r.tag === devTagFilter);
  }, [devTagFilter]);

  const selectedDevReq = useMemo(
    () => DEV_REQUESTS.find((r) => r.id === selectedJsonlId) ?? DEV_REQUESTS[0],
    [selectedJsonlId]
  );

  const searchPyResults = useMemo(() => {
    return searchCatalogue(CATALOGUE, {
      category: testCategory ? (testCategory as ProductCategory) : undefined,
      colour: testColour || undefined,
      size: testSize || undefined,
      budget: testBudget ? Number(testBudget) : undefined,
    });
  }, [testCategory, testColour, testSize, testBudget]);

  const evalSummary = useMemo(
    () => evaluateDevSuite(DEV_REQUESTS, CATALOGUE, config),
    [config]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Artifact Overview Cards */}
      <div className="grid-4">
        {STARTER_KIT_FILES.map((file) => {
          const isSelected = activeFile === file.filename;
          return (
            <button
              key={file.filename}
              type="button"
              onClick={() => setActiveFile(file.filename as ArtifactTab)}
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                background: isSelected ? 'rgba(56, 189, 248, 0.12)' : 'var(--bg-surface)',
                border: `1px solid ${isSelected ? 'var(--cyan)' : 'var(--border-subtle)'}`,
                borderRadius: '14px',
                padding: '16px',
                color: 'var(--text-primary)',
                transition: 'all 0.15s ease',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '8px',
                }}
              >
                <span className="mono" style={{ fontWeight: 700, color: 'var(--cyan)' }}>
                  {file.filename}
                </span>
                <span className="badge badge-slate">{file.badge}</span>
              </div>
              <p style={{ margin: '0 0 6px', fontSize: '0.82rem', color: 'var(--text-primary)' }}>
                {file.summary}
              </p>
              <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {file.notes}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Artifact Inspector */}
      {activeFile === 'catalogue.csv' && (
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <Database size={18} color="#38bdf8" />
              <span>catalogue.csv Inspector ({CATALOGUE.length.toLocaleString()} Products)</span>
            </div>
            <span className="badge badge-cyan">
              Columns: id, name, category, colour, size, price, brand
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              gap: '10px',
              marginBottom: '14px',
              flexWrap: 'wrap',
            }}
          >
            <input
              type="text"
              className="input"
              style={{ flex: '1 1 260px' }}
              placeholder="Search by brand, colour, SKU ID, or product name..."
              value={catQuery}
              onChange={(e) => setCatQuery(e.target.value)}
            />
            <select
              className="select"
              style={{ width: '210px' }}
              value={catCategory}
              onChange={(e) => setCatCategory(e.target.value)}
              aria-label="Filter catalogue by category"
            >
              <option value="ALL">All Categories ({categories.length})</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="table-wrap" style={{ marginBottom: '16px' }}>
            <table>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Colour</th>
                  <th>Size</th>
                  <th>Price</th>
                  <th>Brand</th>
                </tr>
              </thead>
              <tbody>
                {filteredCatalogue.slice(0, 15).map((item) => (
                  <tr key={item.id}>
                    <td className="mono" style={{ color: 'var(--cyan)' }}>
                      {item.id}
                    </td>
                    <td>{item.name}</td>
                    <td>{item.category}</td>
                    <td>{item.colour}</td>
                    <td>{item.size}</td>
                    <td className="mono">₹{item.price.toLocaleString('en-IN')}</td>
                    <td>{item.brand}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
            Showing {Math.min(15, filteredCatalogue.length)} of {filteredCatalogue.length} matching
            rows (total 1,000 SKUs in local catalogue).
          </div>

          <details>
            <summary
              style={{
                cursor: 'pointer',
                fontSize: '0.83rem',
                fontWeight: 600,
                color: 'var(--cyan)',
                marginBottom: '8px',
              }}
            >
              Preview Raw CSV Header &amp; Sample Rows
            </summary>
            <pre className="code-block">{toCatalogueCsvRows(filteredCatalogue, 10)}</pre>
          </details>
        </div>
      )}

      {activeFile === 'search.py' && (
        <div className="grid-2">
          <div className="card">
            <div className="card-header">
              <div className="card-title">
                <Code2 size={18} color="#818cf8" />
                <span>search.py Reference</span>
              </div>
              <span className="badge badge-indigo">Local Search Function</span>
            </div>
            <pre className="code-block">{SEARCH_PY_SNIPPET}</pre>
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">
                <Search size={18} color="#38bdf8" />
                <span>Interactive `search()` Tester</span>
              </div>
              <span className="badge badge-cyan">{searchPyResults.length} matches</span>
            </div>
            <div className="grid-2" style={{ gap: '10px', marginBottom: '14px' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  category
                </label>
                <select
                  className="select"
                  value={testCategory}
                  onChange={(e) => setTestCategory(e.target.value)}
                >
                  <option value="">(Any)</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  colour
                </label>
                <input
                  className="input"
                  value={testColour}
                  onChange={(e) => setTestColour(e.target.value)}
                  placeholder="e.g. Black"
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>size</label>
                <input
                  className="input"
                  value={testSize}
                  onChange={(e) => setTestSize(e.target.value)}
                  placeholder="e.g. 9, M, Free Size"
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  budget (max ₹)
                </label>
                <input
                  className="input"
                  type="number"
                  value={testBudget}
                  onChange={(e) => setTestBudget(e.target.value)}
                  placeholder="e.g. 2000"
                />
              </div>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Product</th>
                    <th>Brand</th>
                    <th>Price</th>
                  </tr>
                </thead>
                <tbody>
                  {searchPyResults.slice(0, 6).map((p) => (
                    <tr key={p.id}>
                      <td className="mono" style={{ color: 'var(--cyan)' }}>
                        {p.id}
                      </td>
                      <td>
                        {p.name} ({p.colour}, {p.size})
                      </td>
                      <td>{p.brand}</td>
                      <td className="mono">₹{p.price}</td>
                    </tr>
                  ))}
                  {searchPyResults.length === 0 && (
                    <tr>
                      <td colSpan={4} style={{ color: 'var(--text-muted)', textAlign: 'center' }}>
                        No catalogue products match these filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeFile === 'dev.jsonl' && (
        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <FileJson size={18} color="#10b981" />
              <span>dev.jsonl Stream Log Inspector</span>
            </div>
            <span className="badge badge-amber">
              Local testing only (~300 requests) · NOT used for hidden evaluation
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px', marginBottom: '14px', flexWrap: 'wrap' }}>
            {(
              [
                'ALL',
                'Standard',
                'Mid-Request Correction',
                'Late Constraint',
                'Hinglish Code-Mixed',
              ] as const
            ).map((tag) => (
              <button
                key={tag}
                type="button"
                className={`btn btn-sm ${devTagFilter === tag ? 'btn-primary' : ''}`}
                onClick={() => setDevTagFilter(tag)}
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="table-wrap" style={{ marginBottom: '16px' }}>
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Type</th>
                  <th>Word-by-Word Stream</th>
                  <th>Ground-Truth Filters</th>
                  <th>Target</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredDevRequests.map((req) => (
                  <tr
                    key={req.id}
                    onClick={() => setSelectedJsonlId(req.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td className="mono" style={{ color: 'var(--cyan)' }}>
                      {req.id}
                    </td>
                    <td>
                      <span className="badge badge-slate">{req.tag}</span>
                    </td>
                    <td style={{ maxWidth: '360px' }}>
                      <div style={{ fontWeight: 600, marginBottom: '2px' }}>{req.title}</div>
                      <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                        "{req.query}"
                      </div>
                    </td>
                    <td className="mono" style={{ fontSize: '0.75rem' }}>
                      {Object.entries(req.groundTruthFilters)
                        .map(([k, v]) => `${k}=${v}`)
                        .join(', ')}
                    </td>
                    <td className="mono" style={{ color: '#6ee7b7' }}>
                      {req.targetProductId}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={(e) => {
                          e.stopPropagation();
                          onLoadInWorkbench(req.id);
                        }}
                      >
                        <Play size={12} /> Stream
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-secondary)' }}>
              Sample <code className="mono">dev.jsonl</code> Record ({selectedDevReq.id}):
            </div>
            <pre className="code-block">
              {JSON.stringify(
                {
                  request_id: selectedDevReq.id,
                  split: 'dev',
                  category_tag: selectedDevReq.tag,
                  tokens: selectedDevReq.tokens,
                  ground_truth_filters: selectedDevReq.groundTruthFilters,
                  target_product_id: selectedDevReq.targetProductId,
                },
                null,
                2
              )}
            </pre>
          </div>
        </div>
      )}

      {activeFile === 'evaluate.py' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="card">
            <div className="card-header">
              <div className="card-title">
                <BarChart3 size={18} color="#38bdf8" />
                <span>evaluate.py Breakdown (Current Tunables: {config.confidenceThreshold}% / {config.maxWastedSearches} max wasted)</span>
              </div>
              <span className="badge badge-emerald">
                Accuracy {evalSummary.accuracy.toFixed(1)}% vs. Baseline {evalSummary.baselineAccuracy.toFixed(1)}%
              </span>
            </div>

            <div className="table-wrap" style={{ marginBottom: '16px' }}>
              <table>
                <thead>
                  <tr>
                    <th>Request</th>
                    <th>Type</th>
                    <th>Commit Token</th>
                    <th>Earliness</th>
                    <th>Wasted Searches</th>
                    <th>Status</th>
                    <th>Verification Note</th>
                  </tr>
                </thead>
                <tbody>
                  {evalSummary.rows.map((row) => (
                    <tr key={row.request.id}>
                      <td className="mono" style={{ color: 'var(--cyan)' }}>
                        {row.request.id}
                      </td>
                      <td>
                        <span className="badge badge-slate">{row.request.tag}</span>
                      </td>
                      <td className="mono">
                        {row.run.commitStepIndex !== null
                          ? `#${row.run.commitStepIndex + 1}/${row.run.tokens.length}`
                          : '—'}
                      </td>
                      <td className="mono" style={{ color: 'var(--cyan)' }}>
                        +{row.earliness} words
                      </td>
                      <td className="mono">{row.wastedSearches}</td>
                      <td>
                        {row.wrongCommit ? (
                          <span className="badge badge-rose">WRONG COMMIT</span>
                        ) : row.accurate ? (
                          <span className="badge badge-emerald">PASS</span>
                        ) : (
                          <span className="badge badge-amber">MISS</span>
                        )}
                      </td>
                      <td style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        {row.run.verification.reason}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <details>
              <summary
                style={{
                  cursor: 'pointer',
                  fontSize: '0.83rem',
                  fontWeight: 600,
                  color: 'var(--cyan)',
                  marginBottom: '8px',
                }}
              >
                View `evaluate.py` Reference Script
              </summary>
              <pre className="code-block">{EVALUATE_PY_SNIPPET}</pre>
            </details>
          </div>
        </div>
      )}
    </div>
  );
};
