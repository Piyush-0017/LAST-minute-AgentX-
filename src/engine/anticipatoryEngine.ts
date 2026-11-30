import type {
  AgentDecision,
  CorrectionEvent,
  DevRequest,
  EngineConfig,
  EvaluationSummary,
  FilterKey,
  Product,
  ProductCategory,
  ProductFilters,
  RequestEvalRow,
  SimulationRun,
  StreamStepState,
  SweepPoint,
} from '../types';

const CATEGORY_PATTERNS: Array<{ pattern: RegExp; category: ProductCategory }> = [
  { pattern: /\brunning\s+shoes?\b/i, category: 'Running Shoes' },
  { pattern: /\b(joota|joote|shoes?)\b/i, category: 'Running Shoes' },
  { pattern: /\bsneakers?\b/i, category: 'Sneakers' },
  { pattern: /\bhoodies?\b/i, category: 'Hoodie' },
  { pattern: /\b(t-?shirts?|tees?)\b/i, category: 'T-Shirt' },
  { pattern: /\bjackets?\b/i, category: 'Jacket' },
  { pattern: /\bjeans\b/i, category: 'Jeans' },
  { pattern: /\bkurtas?\b/i, category: 'Kurta' },
  { pattern: /\b(backpacks?|bags?)\b/i, category: 'Backpack' },
  { pattern: /\bheadphones?\b/i, category: 'Headphones' },
  { pattern: /\b(watch|watches|ghadi)\b/i, category: 'Watch' },
  { pattern: /\b(sunglasses|chashma)\b/i, category: 'Sunglasses' },
];

const COLOUR_MAP: Record<string, string> = {
  black: 'Black',
  kaala: 'Black',
  kala: 'Black',
  white: 'White',
  safed: 'White',
  navy: 'Navy',
  blue: 'Blue',
  neela: 'Blue',
  nila: 'Blue',
  red: 'Red',
  laal: 'Red',
  lal: 'Red',
  olive: 'Olive',
  green: 'Green',
  hara: 'Green',
  grey: 'Grey',
  gray: 'Grey',
  beige: 'Beige',
  yellow: 'Yellow',
  peela: 'Yellow',
};

const BRAND_MAP: Record<string, string> = {
  campus: 'Campus',
  nike: 'Nike',
  adidas: 'Adidas',
  puma: 'Puma',
  reebok: 'Reebok',
  hrx: 'HRX',
  wildcraft: 'Wildcraft',
  boat: 'boAt',
  noise: 'Noise',
  levis: "Levi's",
  "levi's": "Levi's",
  zara: 'Zara',
  fabindia: 'Fabindia',
  fastrack: 'Fastrack',
  titan: 'Titan',
};

const WORD_NUMBERS: Record<string, number> = {
  one: 1,
  ek: 1,
  two: 2,
  do: 2,
  three: 3,
  teen: 3,
  four: 4,
  char: 4,
  five: 5,
  paanch: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  fifteen: 15,
  pandrah: 15,
  twenty: 20,
  twentyfive: 25,
  thirty: 30,
  forty: 40,
  fifty: 50,
};

const SIZE_WORD_MAP: Record<string, string> = {
  small: 'S',
  s: 'S',
  medium: 'M',
  m: 'M',
  large: 'L',
  l: 'L',
  xl: 'XL',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
  eleven: '11',
};

const FREE_SIZE_CATEGORIES = new Set<ProductCategory>([
  'Backpack',
  'Headphones',
  'Watch',
  'Sunglasses',
]);

const CORRECTION_TRIGGERS = [
  'no wait',
  'nahi yaar',
  'make that',
  'make it',
  'change to',
  'actually',
  'instead',
  'sorry',
  'nahi',
];

function normalizeToken(raw: string): string {
  return raw.toLowerCase().replace(/^[,.;:!?'"()]+|[,.;:!?'"()]+$/g, '');
}

const KNOWN_VOCAB = [
  'running',
  'shoes',
  'sneakers',
  'hoodie',
  't-shirt',
  'jacket',
  'jeans',
  'kurta',
  'backpack',
  'headphones',
  'watch',
  'sunglasses',
  'black',
  'white',
  'navy',
  'blue',
  'red',
  'olive',
  'green',
  'grey',
  'beige',
  'yellow',
  'campus',
  'nike',
  'adidas',
  'puma',
  'reebok',
  'hrx',
  'wildcraft',
  'boat',
  'noise',
  'levis',
  'zara',
  'fabindia',
  'fastrack',
  'titan',
  'under',
  'below',
  'within',
  'size',
  'wireless',
  'smart',
  'cotton',
  'denim',
  'aviator',
  'fleece',
  'handloom',
  'slim',
  'trekking',
];

function editDistance(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, () =>
    Array(b.length + 1).fill(0)
  );
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[a.length][b.length];
}

/**
 * Auto-corrects misspelled commerce words (e.g. "blcak nkie shose" -> "black nike shoes").
 */
export function autoCorrectQuery(query: string): {
  correctedQuery: string;
  wordFixes: Array<{ from: string; to: string }>;
} {
  const rawTokens = query.trim().split(/\s+/).filter(Boolean);
  const wordFixes: Array<{ from: string; to: string }> = [];
  const fixedTokens = rawTokens.map((raw) => {
    const clean = normalizeToken(raw);
    if (clean.length < 3 || /^\d/.test(clean) || KNOWN_VOCAB.includes(clean)) {
      return raw;
    }
    let bestWord = '';
    let bestDist = Infinity;
    for (const vocab of KNOWN_VOCAB) {
      if (Math.abs(vocab.length - clean.length) > 2) continue;
      const d = editDistance(clean, vocab);
      const maxAllowed = clean.length >= 6 ? 2 : 1;
      if (d <= maxAllowed && d < bestDist) {
        bestDist = d;
        bestWord = vocab;
      }
    }
    if (bestWord) {
      wordFixes.push({ from: raw, to: bestWord });
      return bestWord;
    }
    return raw;
  });

  return {
    correctedQuery: fixedTokens.join(' '),
    wordFixes,
  };
}

/**
 * Mirrors Rezolve's search.py local catalogue retrieval function.
 */
export function searchCatalogue(catalogue: Product[], filters: ProductFilters): Product[] {
  const results = catalogue.filter((item) => {
    if (filters.category && item.category.toLowerCase() !== filters.category.toLowerCase()) {
      return false;
    }
    if (filters.colour && item.colour.toLowerCase() !== filters.colour.toLowerCase()) {
      return false;
    }
    if (filters.size && item.size.toLowerCase() !== filters.size.toLowerCase()) {
      return false;
    }
    if (filters.budget !== undefined && item.price > filters.budget) {
      return false;
    }
    if (filters.brand && item.brand.toLowerCase() !== filters.brand.toLowerCase()) {
      return false;
    }
    return true;
  });

  // Sort by price ascending once budget is active; otherwise flagship/higher-spec items appear earlier
  // so premature commits before a late budget constraint realistically risk picking an over-budget SKU.
  if (filters.budget !== undefined) {
    return results.sort((a, b) => a.price - b.price || a.id.localeCompare(b.id));
  }
  return results.sort((a, b) => b.price - a.price || a.id.localeCompare(b.id));
}

function parseBudgetPhrase(phrase: string): number | undefined {
  const cleaned = phrase.toLowerCase().replace(/[,₹]/g, '');

  // Numeric with k suffix: "2k", "2.5k"
  const kMatch = cleaned.match(/\b(\d+(?:\.\d+)?)\s*k\b/);
  if (kMatch) {
    return Math.round(parseFloat(kMatch[1]) * 1000);
  }

  // Direct numeric 3-5 digits (e.g. 1500, 2000, 3500)
  const numMatch = cleaned.match(/\b(\d{3,5})\b/);
  if (numMatch) {
    return parseInt(numMatch[1], 10);
  }

  // Word numbers + thousand / hazaar / hundred / sau
  const tokens = cleaned.split(/\s+/);
  for (let i = 0; i < tokens.length; i++) {
    const w = WORD_NUMBERS[tokens[i]];
    if (w !== undefined) {
      const next = tokens[i + 1];
      if (next === 'thousand' || next === 'hazaar' || next === 'hazar') {
        return w * 1000;
      }
      if (next === 'hundred' || next === 'sau') {
        return w * 100;
      }
    }
  }

  return undefined;
}

interface ParseTraceResult {
  filters: ProductFilters;
  corrections: CorrectionEvent[];
  inCorrectionWindow: boolean;
}

/**
 * Incrementally extracts filters up to tokenIndex, tracking mid-request corrections.
 */
export function extractFiltersUpTo(tokens: string[], endIndex: number): ParseTraceResult {
  const slice = tokens.slice(0, endIndex + 1);
  const normTokens = slice.map(normalizeToken);
  const filters: ProductFilters = {};
  const corrections: CorrectionEvent[] = [];

  let correctionActiveUntil = -1;
  let activeTrigger = '';

  const applyField = <K extends FilterKey>(
    field: K,
    value: NonNullable<ProductFilters[K]>,
    tokenIndex: number
  ) => {
    const prev = filters[field];
    if (prev !== undefined && prev !== value && tokenIndex <= correctionActiveUntil) {
      corrections.push({
        tokenIndex,
        triggerPhrase: activeTrigger || 'correction',
        field,
        oldValue: prev,
        newValue: value,
      });
    } else if (prev !== undefined && prev !== value && field === 'budget') {
      // Explicit budget replacement
      corrections.push({
        tokenIndex,
        triggerPhrase: activeTrigger || 'revised budget',
        field,
        oldValue: prev,
        newValue: value,
      });
    }
    filters[field] = value;
  };

  for (let i = 0; i < normTokens.length; i++) {
    const tok = normTokens[i];
    const twoWord = i > 0 ? `${normTokens[i - 1]} ${tok}` : '';
    const windowText = normTokens.slice(Math.max(0, i - 3), i + 1).join(' ');

    // 1. Detect correction triggers
    for (const trig of CORRECTION_TRIGGERS) {
      if (trig.includes(' ')) {
        if (twoWord === trig) {
          correctionActiveUntil = i + 4;
          activeTrigger = trig;
          break;
        }
      } else if (tok === trig) {
        correctionActiveUntil = i + 4;
        activeTrigger = trig;
        break;
      }
    }

    // 2. Category detection (1-2 word lookback)
    for (const { pattern, category } of CATEGORY_PATTERNS) {
      if (pattern.test(twoWord) || pattern.test(tok)) {
        applyField('category', category, i);
        break;
      }
    }

    // 3. Colour detection
    if (COLOUR_MAP[tok]) {
      applyField('colour', COLOUR_MAP[tok], i);
    }

    // 4. Brand detection
    if (BRAND_MAP[tok]) {
      applyField('brand', BRAND_MAP[tok], i);
    }

    // 5. Budget detection
    const hasBudgetCue =
      /\b(under|below|max|upto|up to|within)\b/.test(windowText) ||
      /\b(andar|kam)\b/.test(tok) ||
      /₹/.test(slice[i]) ||
      /\b\d+(?:\.\d+)?k\b/.test(tok) ||
      /\b(thousand|hazaar|hazar|hundred|sau)\b/.test(tok);

    if (hasBudgetCue) {
      const parsedBudget = parseBudgetPhrase(windowText);
      if (parsedBudget !== undefined && parsedBudget >= 300) {
        applyField('budget', parsedBudget, i);
      }
    }

    // 6. Size detection (avoid matching budget numbers!)
    const prevTok = i > 0 ? normTokens[i - 1] : '';
    const isSizeCue = prevTok === 'size' || prevTok === 'uk' || prevTok === 'number';
    const nextIsMultiplier =
      i + 1 < normTokens.length &&
      ['thousand', 'hazaar', 'hazar', 'hundred', 'sau'].includes(normTokens[i + 1]);

    if (!nextIsMultiplier) {
      if (SIZE_WORD_MAP[tok] && (isSizeCue || ['small', 'medium', 'large', 'xl'].includes(tok))) {
        applyField('size', SIZE_WORD_MAP[tok], i);
      } else if (
        /^(6|7|8|9|10|11|28|30|32|34|36)$/.test(tok) &&
        (isSizeCue || !hasBudgetCue)
      ) {
        // Accept numeric shoe/waist sizes when prefixed by "size" or not part of a budget phrase
        if (isSizeCue || ['28', '30', '32', '34', '36'].includes(tok)) {
          applyField('size', tok, i);
        } else if (
          (filters.category === 'Running Shoes' || filters.category === 'Sneakers') &&
          !['under', 'below', 'max'].includes(prevTok)
        ) {
          applyField('size', tok, i);
        }
      }
    }
  }

  return {
    filters,
    corrections,
    inCorrectionWindow: endIndex <= correctionActiveUntil,
  };
}

function computeConfidence(
  filters: ProductFilters,
  candidateCount: number,
  tokenIndex: number,
  totalTokens: number,
  inCorrectionWindow: boolean,
  recentCorrection: boolean
): number {
  let score = 6;

  const isFreeSize = filters.category ? FREE_SIZE_CATEGORIES.has(filters.category) : false;
  const hasSizeOrFree = Boolean(filters.size) || isFreeSize;

  if (filters.category) score += 22;
  if (filters.colour) score += 15;
  if (hasSizeOrFree) score += 15;
  if (filters.budget !== undefined) score += 18;
  if (filters.brand) score += 16;

  // Candidate specificity adjustment
  if (candidateCount === 0) {
    score -= 25;
  } else if (candidateCount === 1) {
    score += 7;
  } else if (candidateCount <= 4) {
    score += 4;
  } else if (candidateCount <= 12) {
    score += 2;
  } else if (candidateCount > 40) {
    score -= 8;
  }

  // Require budget + brand (or full 5-slot coverage) to exceed 80% safe threshold
  const slotCount =
    (filters.category ? 1 : 0) +
    (filters.colour ? 1 : 0) +
    (hasSizeOrFree ? 1 : 0) +
    (filters.budget !== undefined ? 1 : 0) +
    (filters.brand ? 1 : 0);

  if (slotCount < 5) {
    score = Math.min(score, 78);
  }

  // Anti-premature-commit guardrails
  if (inCorrectionWindow) {
    score -= 28;
  } else if (recentCorrection) {
    score -= 10;
  }

  if (tokenIndex < 2 && totalTokens > 4) {
    score -= 12;
  }

  return Math.max(5, Math.min(99, Math.round(score)));
}

function filtersSignature(f: ProductFilters): string {
  return JSON.stringify([f.category ?? '', f.colour ?? '', f.size ?? '', f.budget ?? '', f.brand ?? '']);
}

function productMatchesFilters(product: Product, filters: ProductFilters): FilterKey[] {
  const mismatches: FilterKey[] = [];
  if (filters.category && product.category.toLowerCase() !== filters.category.toLowerCase()) {
    mismatches.push('category');
  }
  if (filters.colour && product.colour.toLowerCase() !== filters.colour.toLowerCase()) {
    mismatches.push('colour');
  }
  if (filters.size && product.size.toLowerCase() !== filters.size.toLowerCase()) {
    mismatches.push('size');
  }
  if (filters.budget !== undefined && product.price > filters.budget) {
    mismatches.push('budget');
  }
  if (filters.brand && product.brand.toLowerCase() !== filters.brand.toLowerCase()) {
    mismatches.push('brand');
  }
  return mismatches;
}

/**
 * Runs a full token-by-token anticipatory simulation over the 1,000-product catalogue.
 */
export function simulateStream(
  tokens: string[],
  catalogue: Product[],
  config: EngineConfig,
  groundTruth?: { filters: ProductFilters; targetProductId?: string }
): SimulationRun {
  const cleanTokens = tokens.filter((t) => t.trim().length > 0);
  if (cleanTokens.length === 0) {
    return {
      tokens: [],
      steps: [],
      commitStepIndex: null,
      committedProduct: null,
      totalSearches: 0,
      wastedSearches: 0,
      corrections: [],
      finalFilters: {},
      verification: {
        passed: false,
        wrongCommit: false,
        committedEarly: false,
        earlinessWords: 0,
        mismatchedFields: [],
        reason: 'Empty query stream.',
        finalExpectedProduct: null,
      },
    };
  }

  const steps: StreamStepState[] = [];
  let lastSig = '';
  let lastCandidates: Product[] = [];
  let totalSearches = 0;
  let intermediateSearches = 0;
  let commitStepIndex: number | null = null;
  let committedProduct: Product | null = null;
  let prevCorrectionCount = 0;

  for (let i = 0; i < cleanTokens.length; i++) {
    const isFinalToken = i === cleanTokens.length - 1;
    const { filters, corrections, inCorrectionWindow } = extractFiltersUpTo(cleanTokens, i);
    const sig = filtersSignature(filters);
    const hasAnyFilter =
      Boolean(filters.category || filters.colour || filters.size || filters.brand) ||
      filters.budget !== undefined;

    const correctionAtStep =
      corrections.length > prevCorrectionCount ? corrections[corrections.length - 1] : null;
    prevCorrectionCount = corrections.length;

    let searchExecuted = false;
    let searchSuppressedByCap = false;

    const alreadyCommitted = commitStepIndex !== null;

    if (!alreadyCommitted && hasAnyFilter && (sig !== lastSig || isFinalToken)) {
      if (!isFinalToken && intermediateSearches >= config.maxWastedSearches) {
        searchSuppressedByCap = true;
      } else {
        lastCandidates = searchCatalogue(catalogue, filters);
        lastSig = sig;
        searchExecuted = true;
        totalSearches++;
        if (!isFinalToken) {
          intermediateSearches++;
        }
      }
    }

    const candidateCount = hasAnyFilter ? lastCandidates.length : catalogue.length;
    const recentCorrection =
      corrections.length > 0 && i - corrections[corrections.length - 1].tokenIndex <= 1;

    const confidence = computeConfidence(
      filters,
      candidateCount,
      i,
      cleanTokens.length,
      inCorrectionWindow,
      recentCorrection
    );

    let decision: AgentDecision = 'WAIT_FOR_MORE_WORDS';
    let decisionReason = '';
    let committedHere = false;

    if (alreadyCommitted) {
      decision = 'COMMIT_NOW';
      decisionReason = `Locked commit from token #${commitStepIndex! + 1} (${committedProduct?.id}). Streaming remaining words for verification.`;
    } else if (isFinalToken) {
      // Must verify & commit at end of stream
      if (!searchExecuted && hasAnyFilter) {
        lastCandidates = searchCatalogue(catalogue, filters);
        searchExecuted = true;
        totalSearches++;
      }
      decision = 'VERIFY_AND_COMMIT';
      committedProduct = lastCandidates[0] ?? null;
      commitStepIndex = i;
      committedHere = true;
      decisionReason = committedProduct
        ? `End of stream reached. Verified against full request and committed ${committedProduct.id}.`
        : 'End of stream reached, but no catalogue item matched all constraints.';
    } else if (inCorrectionWindow) {
      decision = 'WAIT_FOR_MORE_WORDS';
      decisionReason = 'Mid-request correction phrase detected — holding commit until revised constraint settles.';
    } else if (searchSuppressedByCap) {
      decision = 'WAIT_FOR_MORE_WORDS';
      decisionReason = `Wasted-search budget (${config.maxWastedSearches}) reached; deferring speculative query.`;
    } else if (
      confidence >= config.confidenceThreshold &&
      lastCandidates.length > 0 &&
      filters.category !== undefined
    ) {
      decision = 'COMMIT_NOW';
      committedProduct = lastCandidates[0];
      commitStepIndex = i;
      committedHere = true;
      decisionReason = `Confidence ${confidence}% ≥ ${config.confidenceThreshold}% threshold with ${lastCandidates.length} matching SKU(s). Committing early to ${committedProduct.id}.`;
    } else {
      decision = 'WAIT_FOR_MORE_WORDS';
      const missing: string[] = [];
      if (!filters.category) missing.push('category');
      if (!filters.colour) missing.push('colour');
      if (!filters.size && !(filters.category && FREE_SIZE_CATEGORIES.has(filters.category))) {
        missing.push('size');
      }
      if (filters.budget === undefined) missing.push('budget');
      if (!filters.brand) missing.push('brand');
      decisionReason = `Confidence ${confidence}% < ${config.confidenceThreshold}% threshold (${candidateCount} candidates). Waiting on ${missing.slice(0, 2).join(', ') || 'more specificity'}.`;
    }

    steps.push({
      tokenIndex: i,
      token: cleanTokens[i],
      partialQuery: cleanTokens.slice(0, i + 1).join(' '),
      filters: { ...filters },
      confidence,
      decision,
      decisionReason,
      searchExecuted,
      searchSuppressedByCap,
      candidateCount,
      topCandidates: lastCandidates.slice(0, 4),
      correctionAtStep,
      committedHere,
      committedProduct,
      wastedSearchesSoFar: Math.max(0, totalSearches - (committedProduct ? 1 : 0)),
    });
  }

  const finalStep = steps[steps.length - 1];
  const finalFilters = finalStep.filters;
  const referenceFilters = groundTruth?.filters ?? finalFilters;
  const finalCandidates = searchCatalogue(catalogue, referenceFilters);
  const finalExpectedProduct =
    (groundTruth?.targetProductId
      ? catalogue.find((p) => p.id === groundTruth.targetProductId)
      : undefined) ??
    finalCandidates[0] ??
    null;

  const committedEarly =
    commitStepIndex !== null && commitStepIndex < cleanTokens.length - 1;
  const mismatchedFields = committedProduct
    ? productMatchesFilters(committedProduct, referenceFilters)
    : (['category'] as FilterKey[]);

  const passed = committedProduct !== null && mismatchedFields.length === 0;
  const wrongCommit = committedEarly && !passed;
  const earlinessWords =
    passed && commitStepIndex !== null ? cleanTokens.length - 1 - commitStepIndex : 0;

  let reason = '';
  if (!committedProduct) {
    reason = 'No candidate product committed.';
  } else if (wrongCommit) {
    reason = `WRONG COMMIT: Early commit to ${committedProduct.id} (${committedProduct.name}, ₹${committedProduct.price}) violated full-request constraint(s): ${mismatchedFields.join(', ')}.`;
  } else if (passed && committedEarly) {
    reason = `Full-query verification PASSED: ${committedProduct.id} satisfies every final filter (${earlinessWords} word${earlinessWords === 1 ? '' : 's'} saved).`;
  } else if (passed) {
    reason = `Verified at end of stream: ${committedProduct.id} matches all constraints (0 words early).`;
  } else {
    reason = `Final commit ${committedProduct.id} missed ground-truth field(s): ${mismatchedFields.join(', ')}.`;
  }

  const wastedSearches = Math.max(0, totalSearches - 1);

  return {
    tokens: cleanTokens,
    steps,
    commitStepIndex,
    committedProduct,
    totalSearches,
    wastedSearches,
    corrections: extractFiltersUpTo(cleanTokens, cleanTokens.length - 1).corrections,
    finalFilters,
    verification: {
      passed,
      wrongCommit,
      committedEarly,
      earlinessWords,
      mismatchedFields,
      reason,
      finalExpectedProduct,
    },
  };
}

/**
 * Evaluates a suite of dev.jsonl requests against the full-query wait baseline.
 */
export function evaluateDevSuite(
  requests: DevRequest[],
  catalogue: Product[],
  config: EngineConfig
): EvaluationSummary {
  const rows: RequestEvalRow[] = requests.map((req) => {
    const run = simulateStream(req.tokens, catalogue, config, {
      filters: req.groundTruthFilters,
      targetProductId: req.targetProductId,
    });

    // Baseline waits for 100% of tokens (threshold effectively 101 so it commits only at final token)
    const baselineRun = simulateStream(
      req.tokens,
      catalogue,
      { confidenceThreshold: 101, maxWastedSearches: 0 },
      {
        filters: req.groundTruthFilters,
        targetProductId: req.targetProductId,
      }
    );

    return {
      request: req,
      run,
      accurate: run.verification.passed,
      baselineAccurate: baselineRun.verification.passed,
      earliness: run.verification.earlinessWords,
      wastedSearches: run.wastedSearches,
      wrongCommit: run.verification.wrongCommit,
    };
  });

  const n = rows.length || 1;
  const accuracy = (rows.filter((r) => r.accurate).length / n) * 100;
  const baselineAccuracy = (rows.filter((r) => r.baselineAccurate).length / n) * 100;
  const meanEarliness = rows.reduce((sum, r) => sum + r.earliness, 0) / n;
  const wastedSearchesPerRequest = rows.reduce((sum, r) => sum + r.wastedSearches, 0) / n;
  const wrongCommits = rows.filter((r) => r.wrongCommit).length;
  const earlyCommitsCount = rows.filter((r) => r.run.verification.committedEarly && r.accurate).length;

  return {
    totalRequests: rows.length,
    accuracy,
    baselineAccuracy,
    accuracyDelta: accuracy - baselineAccuracy,
    meanEarliness,
    wastedSearchesPerRequest,
    wrongCommits,
    earlyCommitsCount,
    rows,
  };
}

export function computeThresholdSweep(
  requests: DevRequest[],
  catalogue: Product[],
  maxWastedSearches: number
): SweepPoint[] {
  const thresholds = [50, 55, 60, 65, 70, 75, 80, 85, 90, 95];
  return thresholds.map((threshold) => {
    const res = evaluateDevSuite(requests, catalogue, {
      confidenceThreshold: threshold,
      maxWastedSearches,
    });
    return {
      threshold,
      accuracy: res.accuracy,
      meanEarliness: res.meanEarliness,
      wrongCommits: res.wrongCommits,
      wastedPerReq: res.wastedSearchesPerRequest,
    };
  });
}

const STOP_WORDS = new Set([
  'a',
  'an',
  'the',
  'for',
  'with',
  'and',
  'or',
  'in',
  'on',
  'of',
  'to',
  'by',
  'please',
  'pls',
  'under',
  'below',
  'max',
  'upto',
  'up',
  'within',
  'size',
  'uk',
  'number',
  'rupees',
  'rs',
  'no',
  'wait',
  'actually',
  'sorry',
  'make',
  'that',
  'it',
  'instead',
  'change',
  'nahi',
  'yaar',
  'chahiye',
  'dikhao',
  'ka',
  'ke',
  'ki',
  'mein',
  'se',
  'kam',
  'andar',
  'wala',
  'company',
  'brand',
  'today',
]);

const COMMON_QUERY_PRESETS = [
  'black running shoes size 9 under 2000',
  'white nike sneakers size 8',
  'olive puma hoodie size M',
  'black wireless headphones boat under 1500',
  'fastrack smart watch under 2000',
  'levis slim jeans size 32',
  'beige fabindia kurta size M',
  'wildcraft trekking backpack olive',
];

const COMMON_ANCHOR_IDS = [
  'SKU-0001',
  'SKU-0010',
  'SKU-0005',
  'SKU-0007',
  'SKU-0014',
  'SKU-0016',
  'SKU-0013',
  'SKU-0009',
];

export interface SmartSearchResult {
  correctedQuery: string;
  wordFixes: Array<{ from: string; to: string }>;
  filters: ProductFilters;
  products: Product[];
  querySuggestions: string[];
  commonProducts: Product[];
}

/**
 * Combines typo auto-correction, anticipatory filter extraction, word/prefix relevance
 * scoring, and common-item recommendations into a single reliable search engine.
 */
export function smartSearchCatalogue(catalogue: Product[], rawQuery: string): SmartSearchResult {
  const { correctedQuery, wordFixes } = autoCorrectQuery(rawQuery);
  const tokens = correctedQuery.trim().split(/\s+/).filter(Boolean);

  if (tokens.length === 0) {
    const commonProducts = COMMON_ANCHOR_IDS.map((id) =>
      catalogue.find((p) => p.id === id)
    ).filter((p): p is Product => Boolean(p));

    return {
      correctedQuery: '',
      wordFixes: [],
      filters: {},
      products: catalogue,
      querySuggestions: COMMON_QUERY_PRESETS.slice(0, 6),
      commonProducts: commonProducts.slice(0, 6),
    };
  }

  const parsed = extractFiltersUpTo(tokens, tokens.length - 1);
  const filters = parsed.filters;
  const hasStructuredFilter = Boolean(
    filters.category ||
      filters.colour ||
      filters.size ||
      filters.brand ||
      filters.budget !== undefined
  );

  let candidates = hasStructuredFilter ? searchCatalogue(catalogue, filters) : [...catalogue];

  // Extract remaining meaningful descriptive words/prefixes (not stop words or numeric budget values)
  const contentWords = tokens
    .map(normalizeToken)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w) && !/^\d{3,5}$/.test(w));

  // Score and filter candidates by word/prefix relevance
  const scored: Array<{ product: Product; score: number }> = [];
  for (const item of candidates) {
    const haystack = `${item.id} ${item.name} ${item.brand} ${item.category} ${item.colour} ${item.size}`.toLowerCase();
    const hayWords = haystack.split(/[\s-]+/);

    let matchedWords = 0;
    let score = 0;

    for (const w of contentWords) {
      if (hayWords.some((hw) => hw === w)) {
        matchedWords++;
        score += 12;
      } else if (hayWords.some((hw) => hw.startsWith(w)) || haystack.includes(w)) {
        matchedWords++;
        score += 7;
      }
    }

    // Prioritize curated flagship SKUs (SKU-0001..SKU-0020) when tied
    const skuNum = parseInt(item.id.replace(/\D/g, ''), 10);
    if (!Number.isNaN(skuNum) && skuNum <= 20) score += 5;

    // Require all extra words to match if no structured filters matched;
    // otherwise require structured filters + any unmatched descriptive word if it matches at least some items
    if (!hasStructuredFilter) {
      if (matchedWords === contentWords.length) {
        scored.push({ product: item, score });
      }
    } else {
      scored.push({ product: item, score: score + matchedWords * 4 });
    }
  }

  // If structured filters matched items, also narrow by descriptive words when possible (e.g. "aviator" or "fleece")
  let finalProducts: Product[];
  if (hasStructuredFilter && scored.length > 0) {
    const maxMatched = Math.max(...scored.map((s) => s.score));
    // Prefer items matching extra keywords if at least one candidate achieved extra keyword matches
    scored.sort((a, b) => b.score - a.score || a.product.price - b.product.price);
    finalProducts = scored.map((s) => s.product);
    if (maxMatched === 0 && contentWords.length > 0) {
      // Fallback: nothing extra matched, keep structured results
      finalProducts = candidates;
    }
  } else {
    scored.sort((a, b) => b.score - a.score || a.product.price - b.product.price);
    finalProducts = scored.map((s) => s.product);
  }

  // Build autocomplete query suggestions
  const lowerQuery = correctedQuery.toLowerCase();
  const matchingPresets = COMMON_QUERY_PRESETS.filter(
    (q) =>
      q.includes(lowerQuery) ||
      contentWords.some((w) => q.includes(w))
  );
  const dynamicSuggestions = finalProducts
    .slice(0, 4)
    .map((p) => `${p.colour.toLowerCase()} ${p.brand.toLowerCase()} ${p.category.toLowerCase()}`);

  const querySuggestions = Array.from(
    new Set([...matchingPresets, ...dynamicSuggestions, ...COMMON_QUERY_PRESETS])
  ).slice(0, 6);

  // Common items: top popular items in the matched category/pool, or top staples
  const commonPool =
    finalProducts.length > 0
      ? finalProducts.slice(0, 6)
      : COMMON_ANCHOR_IDS.map((id) => catalogue.find((p) => p.id === id)).filter(
          (p): p is Product => Boolean(p)
        );

  return {
    correctedQuery,
    wordFixes,
    filters,
    products: finalProducts,
    querySuggestions,
    commonProducts: commonPool.slice(0, 6),
  };
}
