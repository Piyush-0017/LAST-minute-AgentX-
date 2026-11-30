import type { DevRequest } from '../types';

const makeRequest = (
  id: string,
  tag: DevRequest['tag'],
  title: string,
  query: string,
  groundTruthFilters: DevRequest['groundTruthFilters'],
  targetProductId: string,
  notes: string
): DevRequest => ({
  id,
  tag,
  title,
  query,
  tokens: query.trim().split(/\s+/),
  groundTruthFilters,
  targetProductId,
  notes,
});

export const DEV_REQUESTS: DevRequest[] = [
  makeRequest(
    'dev-001',
    'Standard',
    'Problem Statement Example (Shoes Under ₹2,000)',
    'black running shoes size nine under two thousand rupees by campus please',
    {
      category: 'Running Shoes',
      colour: 'Black',
      size: '9',
      budget: 2000,
      brand: 'Campus',
    },
    'SKU-0001',
    'Canonical Challenge 1 example: narrows quickly once category, colour, size, and budget arrive, allowing early commit before trailing words.'
  ),
  makeRequest(
    'dev-002',
    'Mid-Request Correction',
    'Colour Reversal ("black ... no wait, white")',
    'black running shoes size nine no wait white actually under two thousand by campus',
    {
      category: 'Running Shoes',
      colour: 'White',
      size: '9',
      budget: 2000,
      brand: 'Campus',
    },
    'SKU-0004',
    'Tests mid-request colour reversal. Low confidence thresholds commit to Black prematurely and suffer a heavily penalized wrong commit.'
  ),
  makeRequest(
    'dev-003',
    'Mid-Request Correction',
    'Double Correction (Colour + Brand)',
    'navy hoodie size medium no wait make that olive puma under 2500 please',
    {
      category: 'Hoodie',
      colour: 'Olive',
      size: 'M',
      budget: 2500,
      brand: 'Puma',
    },
    'SKU-0005',
    'Shopper starts with Navy Hoodie size M, then overrides colour to Olive and adds brand Puma + budget.'
  ),
  makeRequest(
    'dev-004',
    'Late Constraint',
    'Late-Arriving Tight Budget (₹1,500 Trap)',
    'black wireless headphones by boat for daily commute under fifteen hundred',
    {
      category: 'Headphones',
      colour: 'Black',
      budget: 1500,
      brand: 'boAt',
    },
    'SKU-0007',
    'Brand + category + colour arrive early, but a tight ₹1,500 budget arrives at the very end. Committing early to the ₹2,999 ANC SKU fails verification.'
  ),
  makeRequest(
    'dev-005',
    'Hinglish Code-Mixed',
    'Hinglish: Kaala Shoes + Do Hazaar Ke Andar',
    'kaala running shoes chahiye size 9 do hazaar ke andar campus brand',
    {
      category: 'Running Shoes',
      colour: 'Black',
      size: '9',
      budget: 2000,
      brand: 'Campus',
    },
    'SKU-0001',
    'Stretch goal: Hindi-English code-mixed query using "kaala" (black) and "do hazaar ke andar" (under 2000).'
  ),
  makeRequest(
    'dev-006',
    'Hinglish Code-Mixed',
    'Hinglish Correction ("neela ... nahi yaar black")',
    'neela jacket size L levis ka nahi yaar black wala dikhao under 3000',
    {
      category: 'Jacket',
      colour: 'Black',
      size: 'L',
      budget: 3000,
      brand: "Levi's",
    },
    'SKU-0009',
    'Combines Hinglish colour ("neela" -> Blue) with a Hindi reversal ("nahi yaar black") and late budget.'
  ),
  makeRequest(
    'dev-007',
    'Hinglish Code-Mixed',
    'Hinglish: Safed Sneakers Teen Hazaar Se Kam',
    'safed sneakers nike ke size 8 teen hazaar se kam mein chahiye',
    {
      category: 'Sneakers',
      colour: 'White',
      size: '8',
      budget: 3000,
      brand: 'Nike',
    },
    'SKU-0010',
    'Code-mixed query mapping "safed" -> White and "teen hazaar se kam" -> under ₹3,000.'
  ),
  makeRequest(
    'dev-008',
    'Mid-Request Correction',
    'Size Reversal Mid-Stream (Medium → Large)',
    'white casual t-shirt by hrx size medium actually make it large under 1000 please',
    {
      category: 'T-Shirt',
      colour: 'White',
      size: 'L',
      budget: 1000,
      brand: 'HRX',
    },
    'SKU-0012',
    'Initial size Medium triggers early-commit risk before "actually make it large" and budget arrive.'
  ),
  makeRequest(
    'dev-009',
    'Mid-Request Correction',
    'Budget Revision Upward (₹1,500 → ₹2,500)',
    'olive trekking backpack under 1500 no wait up to 2500 by wildcraft today',
    {
      category: 'Backpack',
      colour: 'Olive',
      budget: 2500,
      brand: 'Wildcraft',
    },
    'SKU-0013',
    'Budget constraint is relaxed mid-stream from 1500 to 2500 before brand arrives.'
  ),
  makeRequest(
    'dev-010',
    'Late Constraint',
    'Late Brand Disambiguation (Gym Sneakers)',
    'black sneakers size ten for daily gym workout under 4000 by puma',
    {
      category: 'Sneakers',
      colour: 'Black',
      size: '10',
      budget: 4000,
      brand: 'Puma',
    },
    'SKU-0011',
    'Category, colour, size, and budget appear before brand arrives on the final token.'
  ),
  makeRequest(
    'dev-011',
    'Standard',
    'Smart Watch Under ₹2,000',
    'black smart watch by fastrack under 2000 for college wear',
    {
      category: 'Watch',
      colour: 'Black',
      budget: 2000,
      brand: 'Fastrack',
    },
    'SKU-0014',
    'Free-size accessory query where category + colour + brand + budget narrow rapidly.'
  ),
  makeRequest(
    'dev-012',
    'Standard',
    'Festive Kurta (Beige, Size M)',
    'beige handloom kurta size medium by fabindia under 1600 please',
    {
      category: 'Kurta',
      colour: 'Beige',
      size: 'M',
      budget: 1600,
      brand: 'Fabindia',
    },
    'SKU-0015',
    'Clean multi-attribute query with high specificity by token 6.'
  ),
  makeRequest(
    'dev-013',
    'Standard',
    'Slim Jeans (Navy, Waist 32)',
    'navy slim jeans size 32 by levis under 2600 for office',
    {
      category: 'Jeans',
      colour: 'Navy',
      size: '32',
      budget: 2600,
      brand: "Levi's",
    },
    'SKU-0016',
    'Numeric waist sizing (32) paired with brand and budget.'
  ),
  makeRequest(
    'dev-014',
    'Standard',
    'Aviator Sunglasses Under ₹1,500',
    'black aviator sunglasses by fastrack under 1500 with uv protection',
    {
      category: 'Sunglasses',
      colour: 'Black',
      budget: 1500,
      brand: 'Fastrack',
    },
    'SKU-0017',
    'Trailing descriptive words ("with uv protection") allow early commit.'
  ),
  makeRequest(
    'dev-015',
    'Late Constraint',
    'Late Budget on Blue Running Shoes',
    'blue running shoes size eight by adidas for marathon training under 3000',
    {
      category: 'Running Shoes',
      colour: 'Blue',
      size: '8',
      budget: 3000,
      brand: 'Adidas',
    },
    'SKU-0018',
    'Tests waiting when candidate pool still spans ₹1,899–₹4,499 price points before "under 3000".'
  ),
  makeRequest(
    'dev-016',
    'Mid-Request Correction',
    'Brand Switch Mid-Query (Nike → Reebok)',
    'red running shoes size nine by nike sorry make that reebok under 2500 please',
    {
      category: 'Running Shoes',
      colour: 'Red',
      size: '9',
      budget: 2500,
      brand: 'Reebok',
    },
    'SKU-0019',
    'Explicit brand reversal mid-request using "sorry make that" before budget arrives.'
  ),
  makeRequest(
    'dev-017',
    'Hinglish Code-Mixed',
    'Hinglish: Neela Wireless Headphones',
    'neela wireless headphones chahiye noise company ka pandrah sau ke andar',
    {
      category: 'Headphones',
      colour: 'Blue',
      budget: 1500,
      brand: 'Noise',
    },
    'SKU-0020',
    'Hinglish number phrase "pandrah sau ke andar" (under 1500) + "neela" (Blue).'
  ),
  makeRequest(
    'dev-018',
    'Standard',
    'White Running Shoes Size 9 (Nike)',
    'white running shoes size nine by nike under 3600 with cushioned sole',
    {
      category: 'Running Shoes',
      colour: 'White',
      size: '9',
      budget: 3600,
      brand: 'Nike',
    },
    'SKU-0002',
    'All 5 slots filled before trailing filler phrase ("with cushioned sole").'
  ),
];
