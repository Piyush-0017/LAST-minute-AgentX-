import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Eye,
  GitCompare,
  Heart,
  LayoutGrid,
  List,
  ShoppingCart,
  Sparkles,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { ProductIllustration } from './ProductIllustration';
import { CATALOGUE } from '../data/catalogue';
import { DEV_REQUESTS } from '../data/devRequests';
import {
  simulateStream,
  smartSearchCatalogue,
} from '../engine/anticipatoryEngine';
import type {
  DevRequest,
  EngineConfig,
  Product,
} from '../types';

interface StreamingWorkbenchProps {
  selectedRequestId: string;
  onSelectRequestId: (id: string) => void;
  config: EngineConfig;
  onChangeConfig: (cfg: EngineConfig) => void;
  autoTriggerVoice?: boolean;
  onVoiceTriggerHandled?: () => void;
  externalCustomQuery?: string;
  externalQuickViewProduct?: Product | null;
  onQuickViewConsumed?: () => void;
  selectedCategoryFilter?: string;
  onSelectCategory?: (cat: string) => void;
  onAddToCart?: (product: Product) => void;
  onBuyNow?: (product: Product) => void;
  wishlistIds?: string[];
  onToggleWishlist?: (productId: string) => void;
}

const SIDEBAR_CATEGORIES = [
  'All',
  'Running Shoes',
  'Sneakers',
  'Hoodie',
  'T-Shirt',
  'Jacket',
  'Jeans',
  'Kurta',
  'Backpack',
  'Headphones',
  'Watch',
  'Sunglasses',
];

const COLOUR_SWATCH: Record<string, string> = {
  Black: '#1e293b',
  White: '#f8fafc',
  Navy: '#1e3a8a',
  Blue: '#2563eb',
  Red: '#dc2626',
  Olive: '#4d7c0f',
  Green: '#16a34a',
  Grey: '#64748b',
  Beige: '#d6c7b2',
  Yellow: '#eab308',
};

interface SpeechRecognitionAlternative {
  transcript: string;
}
interface SpeechRecognitionResultItem {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultItem>;
}
interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSizesForCategory(category: string, fallbackSize: string): string[] {
  if (category === 'Running Shoes' || category === 'Sneakers') {
    return ['6', '7', '8', '9', '10'];
  }
  if (category === 'Hoodie' || category === 'T-Shirt' || category === 'Jacket' || category === 'Kurta') {
    return ['S', 'M', 'L', 'XL'];
  }
  if (category === 'Jeans') {
    return ['28', '30', '32', '34'];
  }
  return [fallbackSize || 'Free Size'];
}

function getColoursForCategory(category: string, fallbackColour: string): string[] {
  const map: Record<string, string[]> = {
    'Running Shoes': ['Black', 'White', 'Red', 'Grey', 'Blue', 'Olive'],
    Sneakers: ['White', 'Beige', 'Red', 'Black', 'Blue'],
    Hoodie: ['Grey', 'Olive', 'White', 'Red'],
    'T-Shirt': ['Black', 'White', 'Beige', 'Blue', 'Grey'],
    Jacket: ['Black', 'Olive', 'Beige', 'Navy'],
    Jeans: ['Black', 'Blue', 'Navy', 'Grey'],
    Kurta: ['Blue', 'Red', 'White'],
    Backpack: ['Navy', 'Black', 'Red'],
    Headphones: ['Black', 'White', 'Grey', 'Blue', 'Red'],
    Watch: ['White', 'Black', 'Grey', 'Beige'],
    Sunglasses: ['Black', 'Grey', 'Beige'],
  };
  const list = map[category] ?? [fallbackColour];
  return list.includes(fallbackColour) ? list : [fallbackColour, ...list];
}

export const StreamingWorkbench: React.FC<StreamingWorkbenchProps> = ({
  selectedRequestId,
  config,
  autoTriggerVoice,
  onVoiceTriggerHandled,
  externalCustomQuery,
  externalQuickViewProduct,
  onQuickViewConsumed,
  selectedCategoryFilter = 'All',
  onSelectCategory,
  onAddToCart,
  onBuyNow,
  wishlistIds = [],
  onToggleWishlist,
}) => {
  const [sortBy, setSortBy] = useState<'relevance' | 'price-asc' | 'price-desc'>('relevance');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [selectedColours, setSelectedColours] = useState<Record<string, string>>({});
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  const [manualColour, setManualColour] = useState<string>('All');
  const [manualBrand, setManualBrand] = useState<string>('All');
  const [manualMaxBudget, setManualMaxBudget] = useState<number>(5000);
  const [visibleCount, setVisibleCount] = useState<number>(15);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const openQuickView = (prod: Product) => {
    setQuickViewProduct(prod);
    setRecentlyViewedIds((prev) => [prod.id, ...prev.filter((id) => id !== prod.id)].slice(0, 6));
  };

  useEffect(() => {
    if (externalQuickViewProduct) {
      openQuickView(externalQuickViewProduct);
      onQuickViewConsumed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalQuickViewProduct]);
  const activePreset: DevRequest = useMemo(
    () => DEV_REQUESTS.find((r) => r.id === selectedRequestId) ?? DEV_REQUESTS[0],
    [selectedRequestId]
  );

  const [isCustomMode, setIsCustomMode] = useState(true);
  const [customInput, setCustomInput] = useState('');
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs] = useState(550);

  // Voice input state (Stretch Goal: Web Speech API)
  const [isListening, setIsListening] = useState(false);
  const [, setVoiceStatus] = useState<string>('');
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  // Sync header search bar input (including clearing back to all products)
  useEffect(() => {
    if (externalCustomQuery !== undefined) {
      setIsCustomMode(true);
      setCustomInput(externalCustomQuery);
      const toks = externalCustomQuery.trim().split(/\s+/).filter(Boolean);
      setStepIndex(Math.max(0, toks.length - 1));
      setIsPlaying(false);
    }
  }, [externalCustomQuery]);

  const smartResult = useMemo(
    () => smartSearchCatalogue(CATALOGUE, isCustomMode ? customInput : activePreset.query),
    [isCustomMode, customInput, activePreset.query]
  );

  const autoCorrectionResult = useMemo(
    () => ({
      correctedQuery: smartResult.correctedQuery,
      wordFixes: smartResult.wordFixes,
    }),
    [smartResult.correctedQuery, smartResult.wordFixes]
  );

  const activeTokens = useMemo(() => {
    if (isCustomMode) {
      return autoCorrectionResult.correctedQuery.trim().split(/\s+/).filter(Boolean);
    }
    return activePreset.tokens;
  }, [isCustomMode, autoCorrectionResult.correctedQuery, activePreset]);

  const simulation = useMemo(() => {
    return simulateStream(
      activeTokens,
      CATALOGUE,
      config,
      isCustomMode
        ? undefined
        : {
            filters: activePreset.groundTruthFilters,
            targetProductId: activePreset.targetProductId,
          }
    );
  }, [activeTokens, config, isCustomMode, activePreset]);

  const clampedStep = Math.min(stepIndex, Math.max(0, simulation.steps.length - 1));
  const currentStep = simulation.steps[clampedStep];
  const isAtEnd = clampedStep >= simulation.steps.length - 1;

  useEffect(() => {
    setStepIndex(0);
    setIsPlaying(false);
  }, [selectedRequestId]);

  useEffect(() => {
    if (!isPlaying) return;
    if (clampedStep >= simulation.steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(prev + 1, simulation.steps.length - 1));
    }, speedMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, clampedStep, simulation.steps.length, speedMs]);

  // Displayed products in the storefront grid using smart ranked search + manual filters
  const storefrontProducts = useMemo(() => {
    let base = smartResult.products;

    if (selectedCategoryFilter !== 'All') {
      base = base.filter((p) => p.category === selectedCategoryFilter);
    }
    if (manualColour !== 'All') {
      base = base.filter((p) => p.colour === manualColour);
    }
    if (manualBrand !== 'All') {
      base = base.filter((p) => p.brand === manualBrand);
    }
    if (manualMaxBudget < 5000) {
      base = base.filter((p) => p.price <= manualMaxBudget);
    }

    return base;
  }, [smartResult.products, selectedCategoryFilter, manualColour, manualBrand, manualMaxBudget]);

  const lastMatchedRef = useRef<Product[]>(CATALOGUE.slice(0, 12));
  if (storefrontProducts.length > 0) {
    lastMatchedRef.current = storefrontProducts;
  }
  const showingLastMatched = storefrontProducts.length === 0;
  const displayedProducts = showingLastMatched ? lastMatchedRef.current : storefrontProducts;

  const handleToggleVoice = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceStatus(
        'Web Speech API is unavailable in this browser. Loaded a Hinglish voice sample into the stream!'
      );
      setIsCustomMode(true);
      setCustomInput('kaala running shoes chahiye size 9 do hazaar ke andar campus brand');
      setStepIndex(0);
      setIsPlaying(true);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-IN';
      rec.onresult = (event) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript + ' ';
        }
        const trimmed = transcript.trim();
        if (trimmed) {
          setIsCustomMode(true);
          setCustomInput(trimmed);
          const toks = trimmed.split(/\s+/).filter(Boolean);
          setStepIndex(Math.max(0, toks.length - 1));
        }
      };
      rec.onerror = (err) => {
        setVoiceStatus(`Speech recognition error: ${err.error}.`);
        setIsListening(false);
      };
      rec.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
      setIsCustomMode(true);
      setVoiceStatus('Listening (en-IN)… speak your shopping request word by word.');
    } catch {
      setVoiceStatus('Could not start microphone capture.');
      setIsListening(false);
    }
  };

  useEffect(() => {
    if (autoTriggerVoice) {
      handleToggleVoice();
      onVoiceTriggerHandled?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoTriggerVoice]);

  return (
    <div className="fk-storefront-layout">
      {/* LEFT SIDEBAR: Categories (above Filter on Laptop) + Merged Filter & Sort */}
      <aside style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Categories Card (placed above Filter on Laptop/Desktop) */}
        <div className="card">
          <div className="card-header" style={{ marginBottom: '10px' }}>
            <div className="card-title" style={{ fontSize: '0.92rem' }}>
              <Sparkles size={15} color="#ec4899" />
              <span>Categories</span>
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {SIDEBAR_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`fk-cat-pill ${selectedCategoryFilter === cat ? 'active' : ''}`}
                onClick={() => onSelectCategory?.(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Merged Filter & Sort + Live Auto-Detected Filters */}
        <div className="card">
          <div className="card-header" style={{ marginBottom: '10px' }}>
            <div className="card-title" style={{ fontSize: '0.92rem' }}>
              <span>Filter &amp; Sort</span>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setSortBy('relevance');
                setManualColour('All');
                setManualBrand('All');
                setManualMaxBudget(5000);
                onSelectCategory?.('All');
              }}
            >
              Clear All
            </button>
          </div>

          {/* Live Auto-Detected Search Filters */}
          {currentStep &&
            (currentStep.filters.category ||
              currentStep.filters.colour ||
              currentStep.filters.size ||
              currentStep.filters.budget !== undefined ||
              currentStep.filters.brand) && (
              <div
                style={{
                  marginBottom: '12px',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  background: '#fff5f8',
                  border: '1px solid #fbcfe8',
                }}
              >
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#db2777', marginBottom: '6px' }}>
                  AUTO-DETECTED FROM SEARCH
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                  {currentStep.filters.category && (
                    <span className="badge badge-cyan">{currentStep.filters.category}</span>
                  )}
                  {currentStep.filters.colour && (
                    <span className="badge badge-cyan">{currentStep.filters.colour}</span>
                  )}
                  {currentStep.filters.size && (
                    <span className="badge badge-cyan">Size {currentStep.filters.size}</span>
                  )}
                  {currentStep.filters.budget !== undefined && (
                    <span className="badge badge-cyan">≤ ₹{currentStep.filters.budget}</span>
                  )}
                  {currentStep.filters.brand && (
                    <span className="badge badge-cyan">{currentStep.filters.brand}</span>
                  )}
                </div>
              </div>
            )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Sort By
              </label>
              <select
                className="select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'relevance' | 'price-asc' | 'price-desc')}
                aria-label="Sidebar sort by"
              >
                <option value="relevance">Relevance</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>

            <div>
              <label style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                Colour: <strong style={{ color: '#db2777' }}>{manualColour}</strong>
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {['All', 'Black', 'White', 'Navy', 'Blue', 'Red', 'Olive', 'Grey', 'Beige', 'Green'].map(
                  (c) => {
                    const active = manualColour === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setManualColour(c)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '4px 8px',
                          borderRadius: '999px',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          border: `1px solid ${active ? '#ec4899' : '#fbcfe8'}`,
                          background: active ? '#ec4899' : '#fff',
                          color: active ? '#fff' : '#831843',
                        }}
                      >
                        {c !== 'All' && (
                          <span
                            style={{
                              width: '10px',
                              height: '10px',
                              borderRadius: '50%',
                              background: COLOUR_SWATCH[c] ?? '#94a3b8',
                              border: '1px solid rgba(0,0,0,0.2)',
                            }}
                          />
                        )}
                        {c}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            <div>
              <label style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Brand
              </label>
              <select
                className="select"
                value={manualBrand}
                onChange={(e) => setManualBrand(e.target.value)}
                aria-label="Filter by brand"
              >
                {[
                  'All',
                  'Campus',
                  'Nike',
                  'Adidas',
                  'Puma',
                  'Reebok',
                  'HRX',
                  'Wildcraft',
                  'boAt',
                  'Noise',
                  "Levi's",
                  'Zara',
                  'Fabindia',
                  'Fastrack',
                  'Titan',
                ].map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem' }}>
                <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Max Price</span>
                <span className="mono" style={{ fontWeight: 700, color: '#db2777' }}>
                  {manualMaxBudget >= 5000 ? 'Any' : `₹${manualMaxBudget.toLocaleString('en-IN')}`}
                </span>
              </div>
              <input
                type="range"
                min={500}
                max={5000}
                step={250}
                value={manualMaxBudget}
                onChange={(e) => setManualMaxBudget(Number(e.target.value))}
                aria-label="Filter by max price"
              />
            </div>
          </div>
        </div>
      </aside>

      {/* RIGHT MAIN AREA: 3D Storefront Hero + Product Grid */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Gen Z 3D Baby-Pink + Lavender + Peach Storefront Banner */}
        <div
          className="card"
          style={{
            background: 'linear-gradient(135deg, #f472b6 0%, #ec4899 45%, #a855f7 100%)',
            color: '#fff',
            border: 'none',
            borderRadius: '18px',
            padding: '22px',
            boxShadow: '0 16px 36px rgba(236, 72, 153, 0.28)',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <div style={{ fontSize: '0.74rem', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#fdf2f8' }}>
                LAST minute · MAIN CHARACTER ENERGY ✨
              </div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: '3px', color: '#fff' }}>
                Cop Your Vibe. Zero Wait.
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#fce7f3' }}>
                Smart auto-correct search + instant drops curated for your mood.
              </p>
            </div>
            <span
              style={{
                background: 'rgba(255,255,255,0.22)',
                backdropFilter: 'blur(10px)',
                padding: '8px 16px',
                borderRadius: '999px',
                fontSize: '0.8rem',
                fontWeight: 700,
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.35)',
              }}
            >
              1,000+ Real Drops
            </span>
          </div>

          {/* Gen Z Vibe Quick Pills */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { label: '✨ All Drops', action: () => { onSelectCategory?.('All'); setManualMaxBudget(5000); setManualColour('All'); setManualBrand('All'); } },
              { label: '🔥 Streetwear', action: () => { onSelectCategory?.('Hoodie'); setManualMaxBudget(5000); } },
              { label: '👟 Sneakerhead', action: () => { onSelectCategory?.('Sneakers'); setManualMaxBudget(5000); } },
              { label: '🎧 Aesthetic Tech', action: () => { onSelectCategory?.('Headphones'); setManualMaxBudget(5000); } },
              { label: '🕶️ Y2K Shades', action: () => { onSelectCategory?.('Sunglasses'); setManualMaxBudget(5000); } },
              { label: '💸 Under ₹1,500', action: () => { onSelectCategory?.('All'); setManualMaxBudget(1500); } },
            ].map((vibe) => (
              <button
                key={vibe.label}
                type="button"
                onClick={vibe.action}
                style={{
                  border: '1px solid rgba(255,255,255,0.4)',
                  background: 'rgba(255,255,255,0.16)',
                  backdropFilter: 'blur(6px)',
                  color: '#fff',
                  padding: '6px 13px',
                  borderRadius: '999px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {vibe.label}
              </button>
            ))}
          </div>
        </div>

        {/* Product Results Header */}
        <div className="card" style={{ padding: '12px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <strong style={{ fontSize: '0.95rem' }}>
                Showing {Math.min(visibleCount, displayedProducts.length)} of {displayedProducts.length} products
              </strong>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: '8px' }}>
                (from 1,000-SKU catalogue.csv)
              </span>
              {showingLastMatched && (
                <div style={{ marginTop: '4px', fontSize: '0.78rem', color: '#e65100', fontWeight: 600 }}>
                  No exact match for current search — showing your last matched products
                </div>
              )}
              {autoCorrectionResult.wordFixes.length > 0 && (
                <div style={{ marginTop: '4px', fontSize: '0.78rem', color: '#db2777', fontWeight: 600 }}>
                  Auto-corrected:{' '}
                  {autoCorrectionResult.wordFixes
                    .map((f) => `"${f.from}" → "${f.to}"`)
                    .join(', ')}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {currentStep?.searchSuppressedByCap && (
                <span className="badge badge-amber">Capped ({config.maxWastedSearches})</span>
              )}
              {compareIds.length > 0 && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setIsCompareOpen(true)}
                >
                  <GitCompare size={13} /> Compare ({compareIds.length}/3)
                </button>
              )}
              <div
                style={{
                  display: 'inline-flex',
                  border: '1px solid var(--border-strong)',
                  borderRadius: '6px',
                  overflow: 'hidden',
                }}
              >
                <button
                  type="button"
                  className={`btn btn-sm ${viewMode === 'grid' ? 'btn-primary' : ''}`}
                  style={{ border: 'none', borderRadius: 0 }}
                  onClick={() => setViewMode('grid')}
                  title="Grid View"
                >
                  <LayoutGrid size={14} />
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${viewMode === 'list' ? 'btn-primary' : ''}`}
                  style={{ border: 'none', borderRadius: 0 }}
                  onClick={() => setViewMode('list')}
                  title="List View"
                >
                  <List size={14} />
                </button>
              </div>
              <select
                className="select"
                style={{ width: 'auto', padding: '5px 10px', fontSize: '0.78rem' }}
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'relevance' | 'price-asc' | 'price-desc')}
                aria-label="Sort products"
              >
                <option value="relevance">Sort: Relevance</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Product Grid / List */}
        <div className={viewMode === 'list' ? 'fk-product-list' : 'fk-product-grid'}>
          {[...displayedProducts]
            .sort((a, b) =>
              sortBy === 'price-asc'
                ? a.price - b.price
                : sortBy === 'price-desc'
                  ? b.price - a.price
                  : 0
            )
            .slice(0, visibleCount)
            .map((prod) => {
            const isCommitted = currentStep?.committedProduct?.id === prod.id;
            const isWrong = isAtEnd && isCommitted && simulation.verification.wrongCommit;
            const isWishlisted = wishlistIds.includes(prod.id);
            const isCompared = compareIds.includes(prod.id);
            const mrp = Math.round(prod.price * 1.35);
            const savings = mrp - prod.price;
            const discountPct = Math.round((savings / mrp) * 100);
            const rating = (4.2 + ((prod.price % 7) * 0.1)).toFixed(1);
            const reviewCount = 120 + ((prod.price * 7) % 980);
            const sizeChoices = getSizesForCategory(prod.category, prod.size);
            const colourChoices = getColoursForCategory(prod.category, prod.colour);
            const chosenSize = selectedSizes[prod.id] || prod.size;
            const chosenColour = selectedColours[prod.id] || prod.colour;
            const prodWithChosenSize: Product = { ...prod, size: chosenSize, colour: chosenColour };

            return (
              <div
                key={prod.id}
                className={`fk-product-card ${isWrong ? 'wrong-commit' : isCommitted ? 'committed' : ''}`}
              >
                <div
                  className="fk-product-thumb"
                  style={{ height: '182px', overflow: 'hidden', cursor: 'pointer' }}
                  onClick={() => openQuickView(prodWithChosenSize)}
                >
                  <ProductIllustration
                    category={prod.category}
                    colour={chosenColour}
                    productId={prod.id}
                    alt={`${chosenColour} ${prod.name}`}
                  />
                  {!isCommitted && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '8px',
                        left: '8px',
                        background: 'rgba(17, 24, 39, 0.74)',
                        backdropFilter: 'blur(6px)',
                        color: '#fff',
                        padding: '3px 9px',
                        borderRadius: '999px',
                        fontSize: '0.67rem',
                        fontWeight: 700,
                      }}
                    >
                      {prod.price <= 1500
                        ? '💸 STEAL DEAL'
                        : prod.price % 2 === 0
                          ? '🔥 TRENDING'
                          : '✨ GEN Z PICK'}
                    </span>
                  )}
                  <span className="fk-quick-view-pill">
                    <Eye size={11} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
                    Quick View
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleWishlist?.(prod.id);
                    }}
                    title={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      border: 'none',
                      background: '#ffffff',
                      borderRadius: '50%',
                      width: '30px',
                      height: '30px',
                      display: 'grid',
                      placeItems: 'center',
                      cursor: 'pointer',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.14)',
                    }}
                  >
                    <Heart
                      size={14}
                      color={isWishlisted ? '#ec4899' : '#9d5c7c'}
                      fill={isWishlisted ? '#ec4899' : 'none'}
                    />
                  </button>
                  <span
                    title={`Colour: ${chosenColour}`}
                    style={{
                      position: 'absolute',
                      bottom: '8px',
                      right: '8px',
                      padding: '2px 7px',
                      borderRadius: '999px',
                      background: 'rgba(255,255,255,0.92)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      color: '#3b0724',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
                    }}
                  >
                    <span
                      style={{
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        background: COLOUR_SWATCH[chosenColour] ?? '#94a3b8',
                        border: '1px solid rgba(0,0,0,0.2)',
                      }}
                    />
                    {chosenColour}
                  </span>
                  {isCommitted && (
                    <span
                      className={`badge ${isWrong ? 'badge-rose' : 'badge-emerald'}`}
                      style={{ position: 'absolute', top: '8px', left: '8px' }}
                    >
                      {isWrong ? 'Wrong Commit' : 'Committed Early ✓'}
                    </span>
                  )}
                </div>

                <div style={{ flex: 1, minWidth: '210px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#db2777' }}>
                        {prod.brand} · <span className="mono">{prod.id}</span>
                      </span>
                      <span style={{ fontSize: '0.68rem', color: '#10b981', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                        <Truck size={11} /> 24h Express
                      </span>
                    </div>
                    <div
                      onClick={() => openQuickView(prodWithChosenSize)}
                      style={{
                        fontWeight: 700,
                        fontSize: '0.91rem',
                        color: 'var(--text-primary)',
                        marginTop: '3px',
                        cursor: 'pointer',
                      }}
                    >
                      {prod.name}
                    </div>
                  </div>

                  {/* Interactive Colour Swatch Selector (Matched to Photo) */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                      Colour:
                    </span>
                    {colourChoices.map((col) => {
                      const active = chosenColour === col;
                      return (
                        <button
                          key={col}
                          type="button"
                          title={`Switch picture & colour to ${col}`}
                          onClick={() =>
                            setSelectedColours((prev) => ({ ...prev, [prod.id]: col }))
                          }
                          style={{
                            width: '18px',
                            height: '18px',
                            borderRadius: '50%',
                            padding: 0,
                            cursor: 'pointer',
                            background: COLOUR_SWATCH[col] ?? '#94a3b8',
                            border: active ? '2.5px solid #ec4899' : '1.5px solid #cbd5e1',
                            boxShadow: active ? '0 0 0 2px #fce7f3' : 'none',
                          }}
                        />
                      );
                    })}
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#831843' }}>
                      {chosenColour}
                    </span>
                  </div>

                  {/* Interactive Size Selector Pills */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                      Size:
                    </span>
                    {sizeChoices.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSelectedSizes((prev) => ({ ...prev, [prod.id]: sz }))}
                        style={{
                          padding: '2px 7px',
                          borderRadius: '6px',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          border: `1px solid ${chosenSize === sz ? '#ec4899' : '#fbcfe8'}`,
                          background: chosenSize === sz ? '#ec4899' : '#fff5f8',
                          color: chosenSize === sz ? '#ffffff' : '#831843',
                        }}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>

                  {/* Rating + Reviews + Compare */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span className="fk-rating-pill">
                        {rating} <Star size={10} fill="#fff" />
                      </span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        ({reviewCount})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setCompareIds((prev) =>
                          prev.includes(prod.id)
                            ? prev.filter((id) => id !== prod.id)
                            : prev.length < 3
                              ? [...prev, prod.id]
                              : prev
                        )
                      }
                      style={{
                        border: `1px solid ${isCompared ? '#a855f7' : '#fbcfe8'}`,
                        background: isCompared ? '#f3e8ff' : '#fff',
                        color: isCompared ? '#6b21a8' : '#9d5c7c',
                        borderRadius: '999px',
                        padding: '2px 8px',
                        fontSize: '0.69rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {isCompared ? '✓ Comparing' : '+ Compare'}
                    </button>
                  </div>

                  {/* Price & Savings */}
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '7px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '1.1rem', fontWeight: 800 }}>
                      ₹{prod.price.toLocaleString('en-IN')}
                    </span>
                    <span
                      style={{
                        fontSize: '0.78rem',
                        color: '#9d5c7c',
                        textDecoration: 'line-through',
                      }}
                    >
                      ₹{mrp.toLocaleString('en-IN')}
                    </span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#10b981' }}>
                      {discountPct}% off (Save ₹{savings})
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => onAddToCart?.(prodWithChosenSize)}
                    >
                      <ShoppingCart size={13} />
                      Add to Cart
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ background: '#fdf2f8', borderColor: '#f472b6', color: '#db2777' }}
                      onClick={() => onBuyNow?.(prodWithChosenSize)}
                    >
                      Buy Now
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {displayedProducts.length > visibleCount && (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '6px' }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ padding: '10px 26px', borderRadius: '999px' }}
              onClick={() => setVisibleCount((c) => c + 12)}
            >
              Show More Products (+{Math.min(12, displayedProducts.length - visibleCount)})
            </button>
          </div>
        )}

        {/* Recently Viewed Products Strip */}
        {recentlyViewedIds.length > 0 && (
          <div className="card" style={{ marginTop: '6px' }}>
            <div className="card-header" style={{ marginBottom: '10px' }}>
              <div className="card-title" style={{ fontSize: '0.92rem' }}>
                <Eye size={15} color="#ec4899" />
                <span>Recently Viewed</span>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setRecentlyViewedIds([])}
              >
                Clear
              </button>
            </div>
            <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '4px' }}>
              {recentlyViewedIds
                .map((id) => CATALOGUE.find((p) => p.id === id))
                .filter((p): p is Product => Boolean(p))
                .map((item) => (
                  <div
                    key={item.id}
                    onClick={() => openQuickView(item)}
                    style={{
                      minWidth: '170px',
                      padding: '8px',
                      borderRadius: '10px',
                      background: '#fff5f8',
                      border: '1px solid #fbcfe8',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    <div style={{ width: '100%', height: '86px', overflow: 'hidden', borderRadius: '8px' }}>
                      <ProductIllustration
                        category={item.category}
                        colour={item.colour}
                        productId={item.id}
                        alt={item.name}
                      />
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.76rem', color: '#3b0724' }}>
                      {item.name}
                    </div>
                    <div className="mono" style={{ fontWeight: 800, fontSize: '0.78rem', color: '#db2777' }}>
                      ₹{item.price.toLocaleString('en-IN')}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Quick View Product Modal */}
        {quickViewProduct && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 110,
              background: 'rgba(59, 7, 36, 0.45)',
              backdropFilter: 'blur(4px)',
              display: 'grid',
              placeItems: 'center',
              padding: '16px',
            }}
            onClick={() => setQuickViewProduct(null)}
          >
            <div
              className="card"
              style={{ maxWidth: '580px', width: '100%', padding: '24px', borderRadius: '18px' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                <div style={{ width: '220px', height: '220px', flexShrink: 0 }}>
                  <ProductIllustration
                    category={quickViewProduct.category}
                    colour={selectedColours[quickViewProduct.id] || quickViewProduct.colour}
                    productId={quickViewProduct.id}
                    alt={quickViewProduct.name}
                  />
                </div>
                <div style={{ flex: 1, minWidth: '220px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#db2777' }}>
                      {quickViewProduct.brand} · {quickViewProduct.id}
                    </span>
                    <span className="badge badge-emerald">⚡ Express 24h</span>
                  </div>
                  <h3 style={{ margin: '6px 0 8px', fontSize: '1.2rem' }}>
                    {quickViewProduct.name}
                  </h3>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                    Category: <strong>{quickViewProduct.category}</strong> · Colour:{' '}
                    <strong>{selectedColours[quickViewProduct.id] || quickViewProduct.colour}</strong> · Size:{' '}
                    <strong>{selectedSizes[quickViewProduct.id] || quickViewProduct.size}</strong>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap', marginBottom: '10px' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Colour:</span>
                    {getColoursForCategory(quickViewProduct.category, quickViewProduct.colour).map((col) => {
                      const active = (selectedColours[quickViewProduct.id] || quickViewProduct.colour) === col;
                      return (
                        <button
                          key={col}
                          type="button"
                          title={`Select ${col}`}
                          onClick={() =>
                            setSelectedColours((prev) => ({ ...prev, [quickViewProduct.id]: col }))
                          }
                          style={{
                            width: '22px',
                            height: '22px',
                            borderRadius: '50%',
                            padding: 0,
                            cursor: 'pointer',
                            background: COLOUR_SWATCH[col] ?? '#94a3b8',
                            border: active ? '2.5px solid #ec4899' : '1.5px solid #cbd5e1',
                            boxShadow: active ? '0 0 0 2px #fce7f3' : 'none',
                          }}
                        />
                      );
                    })}
                  </div>
                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginBottom: '12px' }}>
                    {getSizesForCategory(quickViewProduct.category, quickViewProduct.size).map((sz) => {
                      const active = (selectedSizes[quickViewProduct.id] || quickViewProduct.size) === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() =>
                            setSelectedSizes((prev) => ({ ...prev, [quickViewProduct.id]: sz }))
                          }
                          style={{
                            padding: '4px 10px',
                            borderRadius: '8px',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            border: `1px solid ${active ? '#ec4899' : '#fbcfe8'}`,
                            background: active ? '#ec4899' : '#fff5f8',
                            color: active ? '#ffffff' : '#831843',
                          }}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '14px' }}>
                    ₹{quickViewProduct.price.toLocaleString('en-IN')}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        const sz = selectedSizes[quickViewProduct.id] || quickViewProduct.size;
                        const col = selectedColours[quickViewProduct.id] || quickViewProduct.colour;
                        onAddToCart?.({ ...quickViewProduct, size: sz, colour: col });
                        setQuickViewProduct(null);
                      }}
                    >
                      <ShoppingCart size={15} /> Add to Cart
                    </button>
                    <button
                      type="button"
                      className="btn"
                      style={{ background: '#fdf2f8', borderColor: '#f472b6', color: '#db2777' }}
                      onClick={() => {
                        const sz = selectedSizes[quickViewProduct.id] || quickViewProduct.size;
                        const col = selectedColours[quickViewProduct.id] || quickViewProduct.colour;
                        onBuyNow?.({ ...quickViewProduct, size: sz, colour: col });
                        setQuickViewProduct(null);
                      }}
                    >
                      Buy Now
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setQuickViewProduct(null)}
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Side-by-Side Product Comparison Modal */}
        {isCompareOpen && (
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
            onClick={() => setIsCompareOpen(false)}
          >
            <div
              className="card"
              style={{ maxWidth: '820px', width: '100%', padding: '24px', borderRadius: '18px' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <GitCompare size={18} color="#a855f7" />
                  <h3 style={{ fontSize: '1.1rem' }}>Compare Selected Products ({compareIds.length}/3)</h3>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="button" className="btn btn-sm" onClick={() => { setCompareIds([]); setIsCompareOpen(false); }}>
                    Clear All
                  </button>
                  <button type="button" className="btn btn-sm" onClick={() => setIsCompareOpen(false)}>
                    <X size={15} />
                  </button>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Feature</th>
                      {CATALOGUE.filter((p) => compareIds.includes(p.id)).map((p) => (
                        <th key={p.id}>{p.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><strong>Preview</strong></td>
                      {CATALOGUE.filter((p) => compareIds.includes(p.id)).map((p) => (
                        <td key={p.id}>
                          <div style={{ width: '90px', height: '75px' }}>
                            <ProductIllustration category={p.category} colour={p.colour} productId={p.id} alt={p.name} />
                          </div>
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td><strong>Price</strong></td>
                      {CATALOGUE.filter((p) => compareIds.includes(p.id)).map((p) => (
                        <td key={p.id} className="mono" style={{ fontWeight: 800, color: '#db2777' }}>
                          ₹{p.price.toLocaleString('en-IN')}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td><strong>Brand</strong></td>
                      {CATALOGUE.filter((p) => compareIds.includes(p.id)).map((p) => (
                        <td key={p.id}>{p.brand}</td>
                      ))}
                    </tr>
                    <tr>
                      <td><strong>Colour</strong></td>
                      {CATALOGUE.filter((p) => compareIds.includes(p.id)).map((p) => (
                        <td key={p.id}>{p.colour}</td>
                      ))}
                    </tr>
                    <tr>
                      <td><strong>Default Size</strong></td>
                      {CATALOGUE.filter((p) => compareIds.includes(p.id)).map((p) => (
                        <td key={p.id}>{selectedSizes[p.id] || p.size}</td>
                      ))}
                    </tr>
                    <tr>
                      <td><strong>Action</strong></td>
                      {CATALOGUE.filter((p) => compareIds.includes(p.id)).map((p) => (
                        <td key={p.id}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              onAddToCart?.({ ...p, size: selectedSizes[p.id] || p.size });
                              setIsCompareOpen(false);
                            }}
                          >
                            Add to Cart
                          </button>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
