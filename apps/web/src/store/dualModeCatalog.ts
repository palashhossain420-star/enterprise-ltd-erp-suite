export type WarehouseLocation = 'WH-BULK' | 'SR-RETAIL';

export interface ProductParent {
  id: string;
  style_code: string;
  name: string;
  category: string;
  base_uom: 'PCS';
  mrp: number;
  wholesale_price: number;
  dealer_price: number;
  pack_ratio: Record<string, number>; // Per Dozen (12 PCS)
}

export interface ProductVariant {
  id: string;
  product_id: string;
  style_code: string;
  sku: string;
  barcode: string;
  size: 'S' | 'M' | 'L' | 'XL';
  color: string;
  stock_by_location: Record<WarehouseLocation, number>;
}

export interface DealerAccount {
  id: string;
  code: string;
  name: string;
  tier: 'WHOLESALE' | 'DEALER';
  credit_limit_usd: number;
  current_balance_usd: number;
}

export const INITIAL_PRODUCTS: ProductParent[] = [
  {
    id: 'prod-1',
    style_code: 'HM-Polo-09',
    name: 'Classic Pique Polo Shirt',
    category: 'Knitwear',
    base_uom: 'PCS',
    mrp: 18.0,
    wholesale_price: 11.5,
    dealer_price: 9.8,
    pack_ratio: { S: 2, M: 4, L: 4, XL: 2 },
  },
  {
    id: 'prod-2',
    style_code: 'ZR-Denim-03',
    name: 'Relaxed Tapered Selvedge Denim',
    category: 'Denim',
    base_uom: 'PCS',
    mrp: 34.0,
    wholesale_price: 22.0,
    dealer_price: 19.25,
    pack_ratio: { S: 2, M: 4, L: 4, XL: 2 },
  },
  {
    id: 'prod-3',
    style_code: 'Nordic Hoodie-v2',
    name: 'Heavy Brushed Fleece Hoodie v2',
    category: 'Outerwear',
    base_uom: 'PCS',
    mrp: 29.0,
    wholesale_price: 18.5,
    dealer_price: 16.0,
    pack_ratio: { S: 2, M: 4, L: 4, XL: 2 },
  },
];

export const INITIAL_VARIANTS: ProductVariant[] = [
  { id: 'var-1', product_id: 'prod-1', style_code: 'HM-Polo-09', sku: 'HMP09-NVY-S', barcode: '8942001001011', size: 'S', color: 'Navy', stock_by_location: { 'WH-BULK': 480, 'SR-RETAIL': 24 } },
  { id: 'var-2', product_id: 'prod-1', style_code: 'HM-Polo-09', sku: 'HMP09-NVY-M', barcode: '8942001001028', size: 'M', color: 'Navy', stock_by_location: { 'WH-BULK': 720, 'SR-RETAIL': 36 } },
  { id: 'var-3', product_id: 'prod-1', style_code: 'HM-Polo-09', sku: 'HMP09-NVY-L', barcode: '8942001001035', size: 'L', color: 'Navy', stock_by_location: { 'WH-BULK': 640, 'SR-RETAIL': 32 } },
  { id: 'var-4', product_id: 'prod-1', style_code: 'HM-Polo-09', sku: 'HMP09-NVY-XL', barcode: '8942001001042', size: 'XL', color: 'Navy', stock_by_location: { 'WH-BULK': 360, 'SR-RETAIL': 18 } },
  { id: 'var-5', product_id: 'prod-2', style_code: 'ZR-Denim-03', sku: 'ZRD03-IND-S', barcode: '8942002002018', size: 'S', color: 'Indigo', stock_by_location: { 'WH-BULK': 300, 'SR-RETAIL': 15 } },
  { id: 'var-6', product_id: 'prod-2', style_code: 'ZR-Denim-03', sku: 'ZRD03-IND-M', barcode: '8942002002025', size: 'M', color: 'Indigo', stock_by_location: { 'WH-BULK': 520, 'SR-RETAIL': 28 } },
  { id: 'var-7', product_id: 'prod-2', style_code: 'ZR-Denim-03', sku: 'ZRD03-IND-L', barcode: '8942002002032', size: 'L', color: 'Indigo', stock_by_location: { 'WH-BULK': 480, 'SR-RETAIL': 25 } },
  { id: 'var-8', product_id: 'prod-2', style_code: 'ZR-Denim-03', sku: 'ZRD03-IND-XL', barcode: '8942002002049', size: 'XL', color: 'Indigo', stock_by_location: { 'WH-BULK': 240, 'SR-RETAIL': 12 } },
  { id: 'var-9', product_id: 'prod-3', style_code: 'Nordic Hoodie-v2', sku: 'NHV2-CHR-S', barcode: '8942003003015', size: 'S', color: 'Charcoal', stock_by_location: { 'WH-BULK': 280, 'SR-RETAIL': 14 } },
  { id: 'var-10', product_id: 'prod-3', style_code: 'Nordic Hoodie-v2', sku: 'NHV2-CHR-M', barcode: '8942003003022', size: 'M', color: 'Charcoal', stock_by_location: { 'WH-BULK': 440, 'SR-RETAIL': 22 } },
  { id: 'var-11', product_id: 'prod-3', style_code: 'Nordic Hoodie-v2', sku: 'NHV2-CHR-L', barcode: '8942003003039', size: 'L', color: 'Charcoal', stock_by_location: { 'WH-BULK': 420, 'SR-RETAIL': 20 } },
  { id: 'var-12', product_id: 'prod-3', style_code: 'Nordic Hoodie-v2', sku: 'NHV2-CHR-XL', barcode: '8942003003046', size: 'XL', color: 'Charcoal', stock_by_location: { 'WH-BULK': 220, 'SR-RETAIL': 10 } },
];

export const INITIAL_DEALERS: DealerAccount[] = [
  { id: 'dlr-1', code: 'DLR-DHK-01', name: 'Dhaka Metro Apparel Distributors', tier: 'DEALER', credit_limit_usd: 25000, current_balance_usd: 8400 },
  { id: 'dlr-2', code: 'DLR-CTG-02', name: 'Chattogram Port Trade House', tier: 'DEALER', credit_limit_usd: 15000, current_balance_usd: 12900 },
  { id: 'dlr-3', code: 'WHL-SYL-03', name: 'Sylhet Grand Wholesale Mart', tier: 'WHOLESALE', credit_limit_usd: 40000, current_balance_usd: 5000 },
];
