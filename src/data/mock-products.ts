/**
 * @fileoverview Rich Mock Dataset for Product Management Module
 * @module data/mock-products
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Realistic master catalog spanning Electronics, FMCG, Grocery, Beverages, Apparel
 * - Ready for testing filtering, stock alerts, barcode scanning, and margin calculations
 *
 * @author Senior Development Team
 */

import {
  Product,
  ProductCategory,
  ProductBrand,
  ProductUnit,
} from "@/types/product-management";

/**
 * Standard Units of Measurement
 */
export const MOCK_UNITS: ProductUnit[] = [
  { id: "unit-pcs", name: "Piece", shortCode: "pcs", allowDecimals: false, isActive: true },
  { id: "unit-kg", name: "Kilogram", shortCode: "kg", allowDecimals: true, isActive: true },
  { id: "unit-ltr", name: "Litre", shortCode: "ltr", allowDecimals: true, isActive: true },
  { id: "unit-box", name: "Box", shortCode: "box", allowDecimals: false, isActive: true },
  { id: "unit-pkt", name: "Packet", shortCode: "pkt", allowDecimals: false, isActive: true },
  { id: "unit-ctn", name: "Carton", shortCode: "ctn", allowDecimals: false, isActive: true },
  { id: "unit-g", name: "Gram", shortCode: "g", allowDecimals: true, isActive: true },
  { id: "unit-doz", name: "Dozen", shortCode: "doz", allowDecimals: false, isActive: true },
];

/**
 * Master Product Categories
 */
export const MOCK_CATEGORIES: ProductCategory[] = [
  {
    id: "cat-elec",
    name: "Electronics & Tech",
    code: "ELEC",
    description: "Smartphones, audio gear, accessories, and computing peripherals",
    colorHex: "#3B82F6",
    productCount: 4,
    isActive: true,
  },
  {
    id: "cat-groc",
    name: "Grocery & Staples",
    code: "GROC",
    description: "Rice, grains, pulses, flour, cooking oils, and condiments",
    colorHex: "#10B981",
    productCount: 4,
    isActive: true,
  },
  {
    id: "cat-bev",
    name: "Beverages & Drinks",
    code: "BEV",
    description: "Packaged juices, soft drinks, teas, coffees, and energy drinks",
    colorHex: "#F59E0B",
    productCount: 3,
    isActive: true,
  },
  {
    id: "cat-dairy",
    name: "Dairy & Bakery",
    code: "DAIRY",
    description: "Fresh milk, artisan breads, yogurts, cheeses, and butter",
    colorHex: "#06B6D4",
    productCount: 3,
    isActive: true,
  },
  {
    id: "cat-care",
    name: "Personal Care",
    code: "CARE",
    description: "Soaps, shampoos, oral hygiene, and skincare essentials",
    colorHex: "#EC4899",
    productCount: 2,
    isActive: true,
  },
  {
    id: "cat-apparel",
    name: "Apparel & Fashion",
    code: "APPRL",
    description: "Cotton t-shirts, activewear, caps, and uniforms",
    colorHex: "#8B5CF6",
    productCount: 2,
    isActive: true,
  },
];

/**
 * Master Product Brands
 */
export const MOCK_BRANDS: ProductBrand[] = [
  {
    id: "brand-apple",
    name: "Apple Inc.",
    code: "APPL",
    origin: "Cupertino, USA",
    productCount: 2,
    isActive: true,
  },
  {
    id: "brand-samsung",
    name: "Samsung",
    code: "SMSG",
    origin: "Seoul, South Korea",
    productCount: 1,
    isActive: true,
  },
  {
    id: "brand-sony",
    name: "Sony",
    code: "SNY",
    origin: "Tokyo, Japan",
    productCount: 1,
    isActive: true,
  },
  {
    id: "brand-nestle",
    name: "Nestlé",
    code: "NSTL",
    origin: "Vevey, Switzerland",
    productCount: 2,
    isActive: true,
  },
  {
    id: "brand-amul",
    name: "Amul",
    code: "AMUL",
    origin: "Anand, India",
    productCount: 2,
    isActive: true,
  },
  {
    id: "brand-coca",
    name: "Coca-Cola",
    code: "COCA",
    origin: "Atlanta, USA",
    productCount: 1,
    isActive: true,
  },
  {
    id: "brand-unilever",
    name: "Unilever",
    code: "UNIL",
    origin: "London, UK",
    productCount: 2,
    isActive: true,
  },
  {
    id: "brand-britannia",
    name: "Britannia",
    code: "BRIT",
    origin: "Kolkata, India",
    productCount: 2,
    isActive: true,
  },
  {
    id: "brand-nike",
    name: "Nike",
    code: "NIKE",
    origin: "Beaverton, USA",
    productCount: 1,
    isActive: true,
  },
  {
    id: "brand-local",
    name: "Local Organic Farms",
    code: "LOCL",
    origin: "Regional Cooperative",
    productCount: 4,
    isActive: true,
  },
];

/**
 * Rich Initial Product Inventory Dataset
 */
export const MOCK_PRODUCTS: Product[] = [
  {
    id: "prod-appl-ip15",
    name: "Apple iPhone 15 Pro 128GB - Natural Titanium",
    brand: MOCK_BRANDS[0], // Apple
    category: MOCK_CATEGORIES[0], // Electronics
    sku: "APPL-IP15P-128NT",
    barcode: "8901234560012",
    unit: MOCK_UNITS[0], // pcs
    purchasePrice: 849.0,
    sellingPrice: 999.0,
    taxRate: 18,
    hsnCode: "85171300",
    minStock: 5,
    currentStock: 3, // LOW STOCK
    imageUrl: "https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=300&auto=format&fit=crop&q=80",
    status: "active",
    description: "A17 Pro chip, titanium design, 48MP main camera, USB-C connector with USB 3 speeds.",
    createdAt: "2024-01-10T08:30:00Z",
    updatedAt: "2024-02-14T11:20:00Z",
  },
  {
    id: "prod-appl-ap2",
    name: "Apple AirPods Pro (2nd Generation) USB-C",
    brand: MOCK_BRANDS[0], // Apple
    category: MOCK_CATEGORIES[0], // Electronics
    sku: "APPL-APP2-USBC",
    barcode: "8901234560029",
    unit: MOCK_UNITS[0], // pcs
    purchasePrice: 175.0,
    sellingPrice: 249.0,
    taxRate: 18,
    hsnCode: "85183000",
    minStock: 8,
    currentStock: 24,
    imageUrl: "https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=300&auto=format&fit=crop&q=80",
    status: "active",
    description: "Active Noise Cancellation, Transparency mode, Personalized Spatial Audio.",
    createdAt: "2024-01-12T09:15:00Z",
    updatedAt: "2024-02-01T15:00:00Z",
  },
  {
    id: "prod-smsg-s24",
    name: "Samsung Galaxy S24 Ultra 256GB - Titanium Gray",
    brand: MOCK_BRANDS[1], // Samsung
    category: MOCK_CATEGORIES[0], // Electronics
    sku: "SMSG-S24U-256TG",
    barcode: "8901234560036",
    unit: MOCK_UNITS[0], // pcs
    purchasePrice: 920.0,
    sellingPrice: 1199.0,
    taxRate: 18,
    hsnCode: "85171300",
    minStock: 4,
    currentStock: 8,
    imageUrl: "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=300&auto=format&fit=crop&q=80",
    status: "active",
    description: "Galaxy AI powered flagship with built-in S Pen and 200MP Quad Tele camera.",
    createdAt: "2024-01-20T10:00:00Z",
    updatedAt: "2024-02-10T14:45:00Z",
  },
  {
    id: "prod-sny-wh1000",
    name: "Sony WH-1000XM5 Wireless Noise Canceling Headphones",
    brand: MOCK_BRANDS[2], // Sony
    category: MOCK_CATEGORIES[0], // Electronics
    sku: "SNY-WH1000-XM5",
    barcode: "8901234560043",
    unit: MOCK_UNITS[0], // pcs
    purchasePrice: 260.0,
    sellingPrice: 398.0,
    taxRate: 18,
    hsnCode: "85183000",
    minStock: 6,
    currentStock: 0, // OUT OF STOCK
    imageUrl: "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=300&auto=format&fit=crop&q=80",
    status: "active",
    description: "Industry leading noise cancellation, crystal clear hands-free calling, 30hr battery.",
    createdAt: "2024-01-14T11:20:00Z",
    updatedAt: "2024-02-15T09:10:00Z",
  },
  {
    id: "prod-nstl-nescafe",
    name: "Nescafé Gold Blend Instant Coffee 200g Jar",
    brand: MOCK_BRANDS[3], // Nestle
    category: MOCK_CATEGORIES[2], // Beverages
    sku: "NSTL-NESCG-200G",
    barcode: "8901234560050",
    unit: MOCK_UNITS[0], // pcs
    purchasePrice: 6.2,
    sellingPrice: 9.99,
    taxRate: 12,
    hsnCode: "21011110",
    minStock: 15,
    currentStock: 42,
    imageUrl: "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=300&auto=format&fit=crop&q=80",
    status: "active",
    description: "Crafted with Arabica beans ground 10 times finer to unlock subtle coffee aromas.",
    createdAt: "2024-01-05T07:15:00Z",
    updatedAt: "2024-02-12T16:20:00Z",
  },
  {
    id: "prod-nstl-maggi",
    name: "Maggi 2-Minute Masala Noodles Pack of 12",
    brand: MOCK_BRANDS[3], // Nestle
    category: MOCK_CATEGORIES[1], // Grocery
    sku: "NSTL-MAGGI-12PK",
    barcode: "8901234560067",
    unit: MOCK_UNITS[4], // pkt
    purchasePrice: 3.4,
    sellingPrice: 5.25,
    taxRate: 12,
    hsnCode: "19023010",
    minStock: 20,
    currentStock: 65,
    imageUrl: "https://images.unsplash.com/photo-1612927601601-6638404737ce?w=300&auto=format&fit=crop&q=80",
    status: "active",
    description: "Classic Indian favourite snack with authentic spice mix, fortified with iron.",
    createdAt: "2024-01-08T12:00:00Z",
    updatedAt: "2024-02-11T13:40:00Z",
  },
  {
    id: "prod-amul-butter",
    name: "Amul Pasteurised Butter 500g Block",
    brand: MOCK_BRANDS[4], // Amul
    category: MOCK_CATEGORIES[3], // Dairy
    sku: "AMUL-BUTR-500G",
    barcode: "8901234560074",
    unit: MOCK_UNITS[4], // pkt
    purchasePrice: 3.1,
    sellingPrice: 4.45,
    taxRate: 12,
    hsnCode: "04051000",
    minStock: 15,
    currentStock: 12, // LOW STOCK
    imageUrl: "https://images.unsplash.com/photo-1589985270826-4b7bb135bc9d?w=300&auto=format&fit=crop&q=80",
    status: "active",
    description: "Rich, creamy pure dairy butter made from fresh cream. The taste of India.",
    createdAt: "2024-01-04T06:30:00Z",
    updatedAt: "2024-02-16T10:15:00Z",
  },
  {
    id: "prod-amul-milk",
    name: "Amul Taaza Homogenised Toned Milk 1L Tetra",
    brand: MOCK_BRANDS[4], // Amul
    category: MOCK_CATEGORIES[3], // Dairy
    sku: "AMUL-MILK-1LTR",
    barcode: "8901234560081",
    unit: MOCK_UNITS[2], // ltr
    purchasePrice: 0.85,
    sellingPrice: 1.35,
    taxRate: 0,
    hsnCode: "04012000",
    minStock: 25,
    currentStock: 80,
    imageUrl: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=300&auto=format&fit=crop&q=80",
    status: "active",
    description: "No bacteria, zero preservation needed before opening, fortified with Vitamin A & D.",
    createdAt: "2024-01-02T05:00:00Z",
    updatedAt: "2024-02-16T08:00:00Z",
  },
  {
    id: "prod-coca-orig",
    name: "Coca-Cola Original Taste Can 330ml (Pack of 6)",
    brand: MOCK_BRANDS[5], // Coca Cola
    category: MOCK_CATEGORIES[2], // Beverages
    sku: "COCA-CAN-6PK",
    barcode: "8901234560098",
    unit: MOCK_UNITS[3], // box
    purchasePrice: 3.8,
    sellingPrice: 5.99,
    taxRate: 28,
    hsnCode: "22021010",
    minStock: 10,
    currentStock: 35,
    imageUrl: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=300&auto=format&fit=crop&q=80",
    status: "active",
    description: "The classic refreshing sparkling soft drink served chilled.",
    createdAt: "2024-01-11T14:10:00Z",
    updatedAt: "2024-02-09T18:00:00Z",
  },
  {
    id: "prod-unil-dove",
    name: "Dove Deeply Nourishing Body Wash 500ml",
    brand: MOCK_BRANDS[6], // Unilever
    category: MOCK_CATEGORIES[4], // Personal Care
    sku: "UNIL-DOVE-500ML",
    barcode: "8901234560104",
    unit: MOCK_UNITS[0], // pcs
    purchasePrice: 4.5,
    sellingPrice: 7.49,
    taxRate: 18,
    hsnCode: "34013000",
    minStock: 8,
    currentStock: 19,
    imageUrl: "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=300&auto=format&fit=crop&q=80",
    status: "active",
    description: "Moisturising body wash with skin-natural nourishers and 0% sulphate SLES.",
    createdAt: "2024-01-09T11:40:00Z",
    updatedAt: "2024-02-05T12:30:00Z",
  },
  {
    id: "prod-unil-surf",
    name: "Surf Excel Matic Front Load Liquid Detergent 2L",
    brand: MOCK_BRANDS[6], // Unilever
    category: MOCK_CATEGORIES[4], // Care
    sku: "UNIL-SURF-2LTR",
    barcode: "8901234560111",
    unit: MOCK_UNITS[2], // ltr
    purchasePrice: 8.2,
    sellingPrice: 12.99,
    taxRate: 18,
    hsnCode: "34022090",
    minStock: 12,
    currentStock: 28,
    imageUrl: "https://images.unsplash.com/photo-1585832770485-e68a5dbfad52?w=300&auto=format&fit=crop&q=80",
    status: "active",
    description: "Superior stain removal in washing machines, dissolved easily with no residue.",
    createdAt: "2024-01-15T09:20:00Z",
    updatedAt: "2024-02-08T15:10:00Z",
  },
  {
    id: "prod-brit-goodday",
    name: "Britannia Good Day Butter Cookies 250g",
    brand: MOCK_BRANDS[7], // Britannia
    category: MOCK_CATEGORIES[1], // Grocery
    sku: "BRIT-GDAY-250G",
    barcode: "8901234560128",
    unit: MOCK_UNITS[4], // pkt
    purchasePrice: 1.1,
    sellingPrice: 1.85,
    taxRate: 5,
    hsnCode: "19053100",
    minStock: 25,
    currentStock: 90,
    imageUrl: "https://images.unsplash.com/photo-1558961363-fa8fdf82db35?w=300&auto=format&fit=crop&q=80",
    status: "active",
    description: "Smile cookies baked with abundant butter and delicate crispness.",
    createdAt: "2024-01-03T08:00:00Z",
    updatedAt: "2024-02-14T17:00:00Z",
  },
  {
    id: "prod-nike-dri-tee",
    name: "Nike Dri-FIT Men's Training T-Shirt - Obsidian M",
    brand: MOCK_BRANDS[8], // Nike
    category: MOCK_CATEGORIES[5], // Apparel
    sku: "NIKE-DRIT-OBS-M",
    barcode: "8901234560135",
    unit: MOCK_UNITS[0], // pcs
    purchasePrice: 18.0,
    sellingPrice: 35.0,
    taxRate: 5,
    hsnCode: "61091000",
    minStock: 5,
    currentStock: 14,
    imageUrl: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=300&auto=format&fit=crop&q=80",
    status: "active",
    description: "Sweat-wicking fabric helps keep you dry and comfortable during your workout.",
    createdAt: "2024-01-18T13:45:00Z",
    updatedAt: "2024-02-13T16:30:00Z",
  },
  {
    id: "prod-locl-basmati",
    name: "Royal Heritage Aged Basmati Rice 5kg Bag",
    brand: MOCK_BRANDS[9], // Local Farms
    category: MOCK_CATEGORIES[1], // Grocery
    sku: "LOCL-BASM-5KG",
    barcode: "8901234560142",
    unit: MOCK_UNITS[1], // kg
    purchasePrice: 9.5,
    sellingPrice: 14.5,
    taxRate: 0,
    hsnCode: "10063020",
    minStock: 10,
    currentStock: 32,
    imageUrl: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=300&auto=format&fit=crop&q=80",
    status: "active",
    description: "Extra long grain aged basmati rice with exquisite aroma for festive biryanis.",
    createdAt: "2024-01-06T10:10:00Z",
    updatedAt: "2024-02-07T11:55:00Z",
  },
  {
    id: "prod-locl-olive",
    name: "Pure Cold Pressed Extra Virgin Olive Oil 1L",
    brand: MOCK_BRANDS[9], // Local Farms
    category: MOCK_CATEGORIES[1], // Grocery
    sku: "LOCL-EVOO-1LTR",
    barcode: "8901234560159",
    unit: MOCK_UNITS[2], // ltr
    purchasePrice: 11.0,
    sellingPrice: 18.25,
    taxRate: 5,
    hsnCode: "15091000",
    minStock: 8,
    currentStock: 2, // LOW STOCK
    imageUrl: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=300&auto=format&fit=crop&q=80",
    status: "active",
    description: "Single estate cold extracted olive oil ideal for healthy salads and Mediterranean dishes.",
    createdAt: "2024-01-16T12:00:00Z",
    updatedAt: "2024-02-15T14:20:00Z",
  },
  {
    id: "prod-locl-sourdough",
    name: "Artisan Woodfired Sourdough Loaf 600g",
    brand: MOCK_BRANDS[9], // Local Farms
    category: MOCK_CATEGORIES[3], // Dairy / Bakery
    sku: "LOCL-SRD-600G",
    barcode: "8901234560166",
    unit: MOCK_UNITS[0], // pcs
    purchasePrice: 2.2,
    sellingPrice: 4.95,
    taxRate: 0,
    hsnCode: "19059020",
    minStock: 5,
    currentStock: 0, // OUT OF STOCK
    imageUrl: "https://images.unsplash.com/photo-1586444248902-2f64eddc13df?w=300&auto=format&fit=crop&q=80",
    status: "inactive",
    description: "Naturally fermented for 36 hours with golden crust and airy crumb structure.",
    createdAt: "2024-01-01T04:30:00Z",
    updatedAt: "2024-02-16T09:30:00Z",
  },
];
