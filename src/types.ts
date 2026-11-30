export type ProductCategory =
  | 'Running Shoes'
  | 'Sneakers'
  | 'Hoodie'
  | 'T-Shirt'
  | 'Jacket'
  | 'Jeans'
  | 'Kurta'
  | 'Backpack'
  | 'Headphones'
  | 'Watch'
  | 'Sunglasses';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  colour: string;
  size: string;
  price: number;
  brand: string;
}

export interface ProductFilters {
  category?: ProductCategory;
  colour?: string;
  size?: string;
  budget?: number;
  brand?: string;
}

export type FilterKey = keyof ProductFilters;

export interface CorrectionEvent {
  tokenIndex: number;
  triggerPhrase: string;
  field: FilterKey;
  oldValue: string | number;
  newValue: string | number;
}

export type AgentDecision = 'COMMIT_NOW' | 'WAIT_FOR_MORE_WORDS' | 'VERIFY_AND_COMMIT';

export interface StreamStepState {
  tokenIndex: number;
  token: string;
  partialQuery: string;
  filters: ProductFilters;
  confidence: number;
  decision: AgentDecision;
  decisionReason: string;
  searchExecuted: boolean;
  searchSuppressedByCap: boolean;
  candidateCount: number;
  topCandidates: Product[];
  correctionAtStep: CorrectionEvent | null;
  committedHere: boolean;
  committedProduct: Product | null;
  wastedSearchesSoFar: number;
}

export interface VerificationResult {
  passed: boolean;
  wrongCommit: boolean;
  committedEarly: boolean;
  earlinessWords: number;
  mismatchedFields: FilterKey[];
  reason: string;
  finalExpectedProduct: Product | null;
}

export interface SimulationRun {
  tokens: string[];
  steps: StreamStepState[];
  commitStepIndex: number | null;
  committedProduct: Product | null;
  totalSearches: number;
  wastedSearches: number;
  corrections: CorrectionEvent[];
  finalFilters: ProductFilters;
  verification: VerificationResult;
}

export type RequestCategoryTag =
  | 'Standard'
  | 'Mid-Request Correction'
  | 'Late Constraint'
  | 'Hinglish Code-Mixed';

export interface DevRequest {
  id: string;
  tag: RequestCategoryTag;
  title: string;
  query: string;
  tokens: string[];
  groundTruthFilters: ProductFilters;
  targetProductId: string;
  notes: string;
}

export interface EngineConfig {
  confidenceThreshold: number; // 45 - 98
  maxWastedSearches: number;   // 0 - 8
}

export interface RequestEvalRow {
  request: DevRequest;
  run: SimulationRun;
  accurate: boolean;
  baselineAccurate: boolean;
  earliness: number;
  wastedSearches: number;
  wrongCommit: boolean;
}

export interface EvaluationSummary {
  totalRequests: number;
  accuracy: number;
  baselineAccuracy: number;
  accuracyDelta: number;
  meanEarliness: number;
  wastedSearchesPerRequest: number;
  wrongCommits: number;
  earlyCommitsCount: number;
  rows: RequestEvalRow[];
}

export interface SweepPoint {
  threshold: number;
  accuracy: number;
  meanEarliness: number;
  wrongCommits: number;
  wastedPerReq: number;
}
