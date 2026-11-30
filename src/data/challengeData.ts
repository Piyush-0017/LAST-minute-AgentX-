export const CHALLENGE_META = {
  title: 'Challenge 1: Anticipatory Commerce',
  event: 'AgentX: The Agentic Commerce Challenge',
  organizers: 'Techfest 2026–27 at IIT Bombay × Rezolve',
  coreInputConstraint: 'Text-only inputs for the core challenge',
  modelPolicy: 'Teams may use any open or commercial model for reasoning',
  eligibility: 'Students enrolled in Indian institutions aged 18+ (solo or teams up to 4 members)',
  submissionPortal: 'techfest.org (submitted by the Team Leader via Google Drive link)',
};

export const TIMELINE_ITEMS = [
  {
    phase: 'Registration & Round 1 Submission Deadline',
    date: 'November 30, 2026 · 11:59 PM IST',
    detail: 'Team Leader submits Google Drive link (Abstract ≤500 words, 3-min demo video, code repo + dev outputs) on techfest.org.',
    status: 'urgent' as const,
  },
  {
    phase: 'Round 1 Results Announcement',
    date: 'By December 5, 2026',
    detail: 'Shortlisted teams notified for the live IIT Bombay Finale (Round 2).',
    status: 'upcoming' as const,
  },
  {
    phase: 'Round 2 Finals at IIT Bombay',
    date: 'December 16–18, 2026',
    detail: 'On-campus finals during Techfest 2026–27 at IIT Bombay.',
    status: 'upcoming' as const,
  },
];

export const SCORECARD_BREAKDOWN = {
  overallFormula: 'Final Score (100 pts) = 30% Round 1 (rescaled from 90 → 100) + 70% Round 2',
  round1MaxRaw: 90,
  round1Weight: 30,
  round2Weight: 70,
  evaluationMetrics: [
    {
      name: 'Earliness',
      description: 'How many words before the end of the request the correct target product was committed.',
      goal: 'Maximize words saved',
      tone: 'cyan',
    },
    {
      name: 'Accuracy vs. Baseline',
      description: 'Must not fall below the simple baseline in evaluate.py that waits for the full request.',
      goal: '≥ Full-query baseline',
      tone: 'emerald',
    },
    {
      name: 'Wasted Searches / Request',
      description: 'Intermediate local searches executed that do not directly lead to the final verified commit.',
      goal: 'Minimize / respect tunable cap',
      tone: 'amber',
    },
    {
      name: 'Wrong Commits',
      description: 'Early commits invalidated by mid-request corrections or late-arriving constraints.',
      goal: 'Target ZERO (heavily penalized)',
      tone: 'rose',
    },
  ],
};

export const STARTER_KIT_FILES = [
  {
    filename: 'catalogue.csv',
    badge: '~1,000 SKUs',
    summary: 'Product catalogue with category, colour, size, price, and brand columns.',
    notes: 'Local synthetic e-commerce inventory used by search.py for candidate retrieval.',
  },
  {
    filename: 'search.py',
    badge: 'Local Retriever',
    summary: 'A simple local search function over catalogue.csv accepting predicted filter constraints.',
    notes: 'Called speculatively as partial requests stream in; every call counts toward search budget.',
  },
  {
    filename: 'dev.jsonl',
    badge: '~300 Requests',
    summary: 'Streaming requests revealed word by word with ground-truth filters and target product.',
    notes: 'For local testing only — NOT used to evaluate final submissions (final eval runs on a hidden ~300-request split).',
  },
  {
    filename: 'evaluate.py',
    badge: 'Scorer + Baseline',
    summary: 'Official scoring script plus a simple baseline that waits for the full request before searching.',
    notes: 'Measures earliness, accuracy vs. baseline, wasted searches per request, and wrong commits.',
  },
];

export const SEARCH_PY_SNIPPET = `# search.py — Rezolve Starter Kit Local Search Reference
import csv
from typing import Optional, List, Dict, Any

def load_catalogue(path: str = "catalogue.csv") -> List[Dict[str, Any]]:
    with open(path, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
        for r in rows:
            r["price"] = float(r["price"])
        return rows

def search(
    catalogue: List[Dict[str, Any]],
    category: Optional[str] = None,
    colour: Optional[str] = None,
    size: Optional[str] = None,
    budget: Optional[float] = None,
    brand: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Return matching products from catalogue.csv for partial or full filters."""
    results = []
    for item in catalogue:
        if category and item["category"].lower() != category.lower():
            continue
        if colour and item["colour"].lower() != colour.lower():
            continue
        if size and item["size"].lower() != size.lower():
            continue
        if budget is not None and item["price"] > budget:
            continue
        if brand and item["brand"].lower() != brand.lower():
            continue
        results.append(item)
    return sorted(results, key=lambda x: x["price"])`;

export const EVALUATE_PY_SNIPPET = `# evaluate.py — Scoring Script & Full-Query Wait Baseline Reference
def full_query_baseline(tokens, catalogue, agent):
    """Simple baseline: waits for 100% of tokens before searching & committing."""
    full_text = " ".join(tokens)
    filters = agent.extract_filters(full_text)
    candidates = search(catalogue, **filters)
    return {
        "commit_index": len(tokens) - 1,  # Earliness = 0
        "product": candidates[0] if candidates else None,
        "searches": 1,
        "wasted_searches": 0,
    }

def score_submission(predictions, hidden_requests):
    """
    Evaluates on hidden ~300 requests (distinct from dev.jsonl):
      - Earliness: mean(len(tokens) - 1 - commit_index)
      - Accuracy: must NOT fall below full_query_baseline accuracy
      - Wasted searches per request: total_wasted / N
      - Wrong commits: early commit violating final request (heavily penalized -> target 0)
    """
    pass`;

export const ROUND1_REQUIREMENTS = [
  {
    id: 'abstract',
    title: 'Abstract (Max 500 Words)',
    detail: 'Must cover four sections: Impact, Cost Estimate, Innovation, and Build Summary.',
  },
  {
    id: 'video',
    title: '3-Minute Demo Video',
    detail: 'Screen recording demonstrating word-by-word prediction, mid-request corrections, verification, and stretch goals.',
  },
  {
    id: 'repo',
    title: 'Code Repository & Public Dev Outputs',
    detail: 'Complete source code plus generated outputs on the public dev.jsonl set uploaded to Google Drive.',
  },
  {
    id: 'portal',
    title: 'Team Leader Submission on techfest.org',
    detail: 'Google Drive folder link (with viewer access enabled) submitted by the Team Leader before Nov 30, 2026, 11:59 PM IST.',
  },
];
