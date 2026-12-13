/**
 * @fileoverview Domain Types & Interfaces for Product Management Module
 * @module types/product-management
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Strict typing for Product Catalog, Categories, Brands, Units, Tax Rates, and Filter Criteria
 * - Comprehensive JSDoc documentation for enterprise production standards
 *
 * @author Senior Development Team
 */

/**
 * Standard GST Tax Rate Brackets supported across retail inventory
 */
export type TaxRateBracket = 0 | 5 | 12 | 18 | 28;

/**
 * Active status state for products, categories, and brands
 */
export type ItemStatus = "active" | "inactive";

/**
 * Stock availability classification status
 */
export type StockStatus = "all" | "in_stock" | "low_stock" | "out_of_stock";

/**
 * Supported sorting fields for the product catalog table
 */
export type ProductSortField =
  | "name"
  | "sku"
  | "sellingPrice"
  | "purchasePrice"
  | "currentStock"
  | "createdAt";

/**
 * Sort order direction
 */
export type SortOrder = "asc" | "desc";

/**
 * Unit of Measure representation (e.g., Piece, kg, Litre, Box)
 */
export interface ProductUnit {
  /** Unique unit identifier */
  id: string;
  /** Full descriptive name (e.g., "Kilogram", "Piece") */
  name: string;
  /** Abbreviated code (e.g., "kg", "pcs", "ltr", "box", "pkt", "ctn") */
  shortCode: string;
  /** Whether fractional quantities are permitted (e.g. true for kg, false for pcs) */
  allowDecimals: boolean;
  /** Operational status */
  isActive: boolean;
}

/**
 * Product Brand entity model
 */
export interface ProductBrand {
  /** Unique brand identifier */
  id: string;
  /** Brand display name (e.g., "Apple", "Samsung", "Nestle") */
  name: string;
  /** Alphanumeric identifier code */
  code: string;
  /** Brand logo URL or icon path */
  logoUrl?: string;
  /** Origin or manufacturer summary */
  origin?: string;
  /** Cached total products count under this brand */
  productCount?: number;
  /** Operational status */
  isActive: boolean;
}

/**
 * Product Category entity model
 */
export interface ProductCategory {
  /** Unique category identifier */
  id: string;
  /** Category display name (e.g., "Electronics", "Beverages") */
  name: string;
  /** Alphanumeric identifier code (e.g., "ELEC", "BEV") */
  code: string;
  /** Category brief description */
  description?: string;
  /** Color badge accent for UI tagging */
  colorHex?: string;
  /** Cached total products count in this category */
  productCount?: number;
  /** Operational status */
  isActive: boolean;
}

/**
 * Master Product Entity Specification
 */
export interface Product {
  /** Product unique identifier (UUID / alphanumeric) */
  id: string;
  /** Display product title */
  name: string;
  /** Brand association */
  brand: ProductBrand;
  /** Category association */
  category: ProductCategory;
  /** Unique Stock Keeping Unit code */
  sku: string;
  /** Barcode (EAN-13, UPC, or Code-128 alphanumeric string) */
  barcode: string;
  /** Unit of measurement */
  unit: ProductUnit;
  /** Cost/Purchase price paid to vendor */
  purchasePrice: number;
  /** Retail/Selling price charged to customer */
  sellingPrice: number;
  /** GST / VAT Tax rate percentage (0, 5, 12, 18, 28) */
  taxRate: TaxRateBracket;
  /** Harmonized System of Nomenclature code (e.g. "8517", "1905") */
  hsnCode: string;
  /** Minimum stock threshold alerting for replenishment */
  minStock: number;
  /** Current quantity on hand in warehouse / store */
  currentStock: number;
  /** Product image URL or base64 thumbnail preview */
  imageUrl?: string;
  /** Associated supplier ID & name */
  supplierId?: string;
  supplierName?: string;
  /** Catalog availability status */
  status: ItemStatus;
  /** Optional product description or specs */
  description?: string;
  /** ISO timestamp of record creation */
  createdAt: string;
  /** ISO timestamp of last modification */
  updatedAt: string;
}

/**
 * Product Creation and Editing Form Payload
 */
export interface ProductFormData {
  id?: string;
  name: string;
  brandId: string;
  categoryId: string;
  sku: string;
  barcode: string;
  unitId: string;
  purchasePrice: number | string;
  sellingPrice: number | string;
  taxRate: TaxRateBracket;
  hsnCode: string;
  minStock: number | string;
  currentStock: number | string;
  imageUrl?: string;
  imageFile?: File;
  status: ItemStatus;
  description?: string;
}

/**
 * Filter and query criteria for product catalog exploration
 */
export interface ProductFilterCriteria {
  /** Search term matching name, SKU, or barcode */
  searchQuery: string;
  /** Selected Category ID or "all" */
  categoryId: string;
  /** Selected Brand ID or "all" */
  brandId: string;
  /** Stock level status classification */
  stockStatus: StockStatus;
  /** Item status (all, active, inactive) */
  status: "all" | ItemStatus;
  /** Field to order records by */
  sortBy: ProductSortField;
  /** Ascending or Descending */
  sortOrder: SortOrder;
}

/**
 * Product Inventory Statistical Overview Metrics
 */
export interface ProductCatalogStats {
  /** Total distinct catalog products */
  totalProducts: number;
  /** Products with current stock <= minStock and > 0 */
  lowStockCount: number;
  /** Products with 0 stock */
  outOfStockCount: number;
  /** Total monetary valuation of on-hand inventory (Cost valuation) */
  totalStockCostValue: number;
  /** Total monetary retail potential valuation (Retail valuation) */
  totalStockRetailValue: number;
  /** Total active categories */
  totalCategories: number;
  /** Total active brands */
  totalBrands: number;
}

/**
 * Quick stock adjustment payload
 */
export interface StockAdjustmentData {
  productId: string;
  adjustmentType: "add" | "reduce" | "set";
  quantity: number;
  reason: string;
  notes?: string;
}
