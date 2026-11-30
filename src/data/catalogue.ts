import type { Product, ProductCategory } from '../types';

const ANCHOR_PRODUCTS: Product[] = [
  {
    id: 'SKU-0001',
    name: 'Campus Nitro Pulse Running Shoes',
    category: 'Running Shoes',
    colour: 'Black',
    size: '9',
    price: 1799,
    brand: 'Campus',
  },
  {
    id: 'SKU-0002',
    name: 'Nike Revolution 7 Running Shoes',
    category: 'Running Shoes',
    colour: 'White',
    size: '9',
    price: 3499,
    brand: 'Nike',
  },
  {
    id: 'SKU-0003',
    name: 'Puma Velocity Knit Running Shoes',
    category: 'Running Shoes',
    colour: 'Black',
    size: '9',
    price: 2799,
    brand: 'Puma',
  },
  {
    id: 'SKU-0004',
    name: 'Campus Glide Mesh Running Shoes',
    category: 'Running Shoes',
    colour: 'White',
    size: '9',
    price: 1849,
    brand: 'Campus',
  },
  {
    id: 'SKU-0005',
    name: 'Puma Essential Fleece Hoodie',
    category: 'Hoodie',
    colour: 'Olive',
    size: 'M',
    price: 2199,
    brand: 'Puma',
  },
  {
    id: 'SKU-0006',
    name: 'HRX Active Zip Hoodie',
    category: 'Hoodie',
    colour: 'Navy',
    size: 'M',
    price: 1899,
    brand: 'HRX',
  },
  {
    id: 'SKU-0007',
    name: 'boAt Rockerz 450 Pro Headphones',
    category: 'Headphones',
    colour: 'Black',
    size: 'Free Size',
    price: 1399,
    brand: 'boAt',
  },
  {
    id: 'SKU-0008',
    name: 'boAt Nirvana 751 ANC Headphones',
    category: 'Headphones',
    colour: 'Black',
    size: 'Free Size',
    price: 2999,
    brand: 'boAt',
  },
  {
    id: 'SKU-0009',
    name: "Levi's Trucker Denim Jacket",
    category: 'Jacket',
    colour: 'Black',
    size: 'L',
    price: 2799,
    brand: "Levi's",
  },
  {
    id: 'SKU-0010',
    name: 'Nike Court Vision Low Sneakers',
    category: 'Sneakers',
    colour: 'White',
    size: '8',
    price: 2899,
    brand: 'Nike',
  },
  {
    id: 'SKU-0011',
    name: 'Puma Flyer Flex Gym Sneakers',
    category: 'Sneakers',
    colour: 'Black',
    size: '10',
    price: 3599,
    brand: 'Puma',
  },
  {
    id: 'SKU-0012',
    name: 'HRX Dry-Tech Crew T-Shirt',
    category: 'T-Shirt',
    colour: 'White',
    size: 'L',
    price: 799,
    brand: 'HRX',
  },
  {
    id: 'SKU-0013',
    name: 'Wildcraft Trailblazer 35L Backpack',
    category: 'Backpack',
    colour: 'Olive',
    size: 'Free Size',
    price: 2199,
    brand: 'Wildcraft',
  },
  {
    id: 'SKU-0014',
    name: 'Fastrack Reflex Vox Smart Watch',
    category: 'Watch',
    colour: 'Black',
    size: 'Free Size',
    price: 1999,
    brand: 'Fastrack',
  },
  {
    id: 'SKU-0015',
    name: 'Fabindia Handloom Straight Kurta',
    category: 'Kurta',
    colour: 'Beige',
    size: 'M',
    price: 1499,
    brand: 'Fabindia',
  },
  {
    id: 'SKU-0016',
    name: "Levi's 511 Slim Tapered Jeans",
    category: 'Jeans',
    colour: 'Navy',
    size: '32',
    price: 2499,
    brand: "Levi's",
  },
  {
    id: 'SKU-0017',
    name: 'Fastrack UV Shield Aviator Sunglasses',
    category: 'Sunglasses',
    colour: 'Black',
    size: 'Free Size',
    price: 1199,
    brand: 'Fastrack',
  },
  {
    id: 'SKU-0018',
    name: 'Adidas Runfalcon 3.0 Running Shoes',
    category: 'Running Shoes',
    colour: 'Blue',
    size: '8',
    price: 2899,
    brand: 'Adidas',
  },
  {
    id: 'SKU-0019',
    name: 'Reebok Energen Tech Running Shoes',
    category: 'Running Shoes',
    colour: 'Red',
    size: '9',
    price: 2399,
    brand: 'Reebok',
  },
  {
    id: 'SKU-0020',
    name: 'Noise Two Wireless Headphones',
    category: 'Headphones',
    colour: 'Blue',
    size: 'Free Size',
    price: 1499,
    brand: 'Noise',
  },
];

interface CategoryBlueprint {
  category: ProductCategory;
  brands: string[];
  sizes: string[];
  colours: string[];
  basePrices: number[];
  adjectives: string[];
}

const BLUEPRINTS: CategoryBlueprint[] = [
  {
    category: 'Running Shoes',
    brands: ['Campus', 'Nike', 'Adidas', 'Puma', 'Reebok', 'HRX'],
    sizes: ['6', '7', '8', '9', '10', '11'],
    colours: ['Black', 'White', 'Blue', 'Red', 'Grey', 'Navy'],
    basePrices: [1299, 1599, 1899, 2299, 2799, 3499, 4499],
    adjectives: ['Stride', 'Velocity', 'Turbo', 'Aero', 'Sprint', 'Pulse'],
  },
  {
    category: 'Sneakers',
    brands: ['Nike', 'Puma', 'Adidas', 'Reebok', 'Campus', 'Zara'],
    sizes: ['6', '7', '8', '9', '10', '11'],
    colours: ['White', 'Black', 'Beige', 'Blue', 'Olive', 'Red'],
    basePrices: [1499, 1999, 2499, 2999, 3699, 4299],
    adjectives: ['Court', 'Street', 'Classic', 'Urban', 'Retro', 'Flex'],
  },
  {
    category: 'Hoodie',
    brands: ['Puma', 'HRX', 'Nike', 'Adidas', 'Zara'],
    sizes: ['S', 'M', 'L', 'XL'],
    colours: ['Black', 'Navy', 'Olive', 'Grey', 'White', 'Red'],
    basePrices: [1199, 1499, 1799, 2199, 2699, 3299],
    adjectives: ['Fleece', 'Essential', 'Tech', 'Heavyweight', 'Thermal'],
  },
  {
    category: 'T-Shirt',
    brands: ['HRX', 'Puma', 'Nike', 'Adidas', 'Zara', 'Fabindia'],
    sizes: ['S', 'M', 'L', 'XL'],
    colours: ['White', 'Black', 'Navy', 'Blue', 'Olive', 'Grey', 'Red'],
    basePrices: [499, 699, 899, 1099, 1399, 1699],
    adjectives: ['Dry-Tech', 'Cotton', 'Crew', 'Oversized', 'Performance'],
  },
  {
    category: 'Jacket',
    brands: ["Levi's", 'Zara', 'Puma', 'HRX', 'Wildcraft'],
    sizes: ['S', 'M', 'L', 'XL'],
    colours: ['Black', 'Navy', 'Olive', 'Blue', 'Beige', 'Grey'],
    basePrices: [1999, 2499, 2999, 3499, 4199, 4999],
    adjectives: ['Trucker', 'Bomber', 'Windcheater', 'Quilted', 'Denim'],
  },
  {
    category: 'Jeans',
    brands: ["Levi's", 'Zara', 'HRX'],
    sizes: ['28', '30', '32', '34', '36'],
    colours: ['Navy', 'Black', 'Blue', 'Grey'],
    basePrices: [1499, 1899, 2299, 2699, 3199],
    adjectives: ['Slim', 'Straight', 'Tapered', 'Relaxed', 'Stretch'],
  },
  {
    category: 'Kurta',
    brands: ['Fabindia', 'Zara'],
    sizes: ['S', 'M', 'L', 'XL'],
    colours: ['Beige', 'White', 'Blue', 'Navy', 'Olive', 'Red', 'Yellow'],
    basePrices: [999, 1299, 1599, 1999, 2499],
    adjectives: ['Handloom', 'Linen', 'Festive', 'Mandarin', 'Cotton'],
  },
  {
    category: 'Backpack',
    brands: ['Wildcraft', 'Puma', 'Nike', 'Adidas'],
    sizes: ['Free Size'],
    colours: ['Black', 'Olive', 'Navy', 'Grey', 'Blue', 'Red'],
    basePrices: [999, 1399, 1799, 2199, 2699, 3199],
    adjectives: ['Trail', 'Commuter', 'Campus', 'Daypack', 'Explorer'],
  },
  {
    category: 'Headphones',
    brands: ['boAt', 'Noise'],
    sizes: ['Free Size'],
    colours: ['Black', 'Blue', 'White', 'Red', 'Grey'],
    basePrices: [999, 1299, 1499, 1999, 2499, 2999, 3499],
    adjectives: ['Bass', 'Studio', 'Wireless', 'ANC', 'Pro'],
  },
  {
    category: 'Watch',
    brands: ['Fastrack', 'Titan', 'Noise', 'boAt'],
    sizes: ['Free Size'],
    colours: ['Black', 'Blue', 'Grey', 'White', 'Beige'],
    basePrices: [1299, 1699, 1999, 2499, 3299, 4499],
    adjectives: ['Chrono', 'Smart', 'Minimal', 'Analog', 'Pulse'],
  },
  {
    category: 'Sunglasses',
    brands: ['Fastrack', 'Titan', 'Zara'],
    sizes: ['Free Size'],
    colours: ['Black', 'Grey', 'Blue', 'Beige'],
    basePrices: [799, 1099, 1399, 1799, 2299],
    adjectives: ['Aviator', 'Wayfarer', 'Polarized', 'Retro', 'Sport'],
  },
];

function generateCatalogue(): Product[] {
  const items: Product[] = [...ANCHOR_PRODUCTS];
  let idx = ANCHOR_PRODUCTS.length + 1;

  // Deterministic LCG PRNG so the 1,000-product catalogue is identical across runs
  let seed = 20261130;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  while (items.length < 1000) {
    const bp = BLUEPRINTS[(idx - 1) % BLUEPRINTS.length];
    const brand = bp.brands[Math.floor(nextRand() * bp.brands.length)];
    const colour = bp.colours[Math.floor(nextRand() * bp.colours.length)];
    const size = bp.sizes[Math.floor(nextRand() * bp.sizes.length)];
    const basePrice = bp.basePrices[Math.floor(nextRand() * bp.basePrices.length)];
    const adj = bp.adjectives[Math.floor(nextRand() * bp.adjectives.length)];
    const variant = Math.floor(nextRand() * 9) + 1;

    // Slight deterministic price jitter ending in 49 or 99
    const priceOffset = Math.floor(nextRand() * 3) * 50;
    const price = Math.max(399, basePrice + priceOffset);

    items.push({
      id: `SKU-${String(idx).padStart(4, '0')}`,
      name: `${brand} ${adj} ${bp.category} v${variant}`,
      category: bp.category,
      colour,
      size,
      price,
      brand,
    });
    idx++;
  }

  return items;
}

export const CATALOGUE: Product[] = generateCatalogue();

export function toCatalogueCsvRows(products: Product[], limit = 25): string {
  const header = 'id,name,category,colour,size,price,brand';
  const rows = products.slice(0, limit).map((p) =>
    [p.id, `"${p.name}"`, p.category, p.colour, p.size, p.price, p.brand].join(',')
  );
  return [header, ...rows].join('\n');
}
