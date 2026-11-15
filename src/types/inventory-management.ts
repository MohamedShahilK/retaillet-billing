/**
 * @fileoverview Domain Types & Interfaces for Retaillet Inventory Management & Stock Movement Ledger
 * @module types/inventory-management
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - The Golden Principle of Stock: Never update only the product's current stock number.
 *   Maintain an immutable stock movement ledger for every transaction to trace source and destination.
 * - Supports seven core transaction types:
 *   1. Purchase (+) -> Increases stock (linked to Purchase Order or GRN)
 *   2. Completed Sale (-) -> Decreases stock (linked to Sales Invoice)
 *   3. Customer Return (+) -> Increases stock (linked to Sales Return Credit Note)
 *   4. Purchase Return (-) -> Decreases stock (linked to Debit Note)
 *   5. Damaged / Expired Product (-) -> Decreases stock (with write-off justification)
 *   6. Manual Stock Correction (+/-) -> Increases/decreases with audit approval
 *   7. Opening Stock Entry (+) -> Initial inventory baseline
 *
 * @author Senior Inventory & Stock Ledger Engineer
 */

/**
 * Standardized stock movement transaction type enumeration
 */
export type StockMovementType =
  | "PURCHASE"              // (+) Increases stock (PO / GRN)
  | "COMPLETED_SALE"        // (-) Decreases stock (Invoice)
  | "CUSTOMER_RETURN"       // (+) Increases stock (Sales Return Credit Note)
  | "PURCHASE_RETURN"       // (-) Decreases stock (Debit Note)
  | "DAMAGED_EXPIRED"       // (-) Decreases stock (Write-off with reason)
  | "STOCK_CORRECTION"      // (+/-) Increases or decreases with audit approval
  | "OPENING_STOCK";        // (+) Initial inventory baseline

/**
 * Directional impact of transaction on physical inventory
 */
export type StockEffect = "INBOUND" | "OUTBOUND" | "NEUTRAL";

/**
 * Reference document types linked to stock movements
 */
export type StockReferenceType =
  | "PURCHASE_ORDER"
  | "GOODS_RECEIPT_NOTE"
  | "SALES_INVOICE"
  | "CREDIT_NOTE"
  | "DEBIT_NOTE"
  | "DAMAGE_WRITEOFF"
  | "PHYSICAL_AUDIT"
  | "OPENING_BALANCE_SHEET";

/**
 * Standardized discrepancy reason codes for adjustments & write-offs
 */
export type StockAdjustmentReason =
  | "DAMAGE"
  | "EXPIRY"
  | "THEFT_LOSS"
  | "PHYSICAL_COUNT_DISCREPANCY"
  | "SUPPLIER_SHORTAGE"
  | "CUSTOMER_EXCHANGE"
  | "DATA_ENTRY_ERROR"
  | "OTHER";

/**
 * Approval status for stock adjustments
 */
export type StockAdjustmentStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED";

/**
 * Urgency level for inventory replenishment
 */
export type StockUrgency = "CRITICAL" | "HIGH" | "MEDIUM" | "HEALTHY";

/**
 * Immutable Stock Movement Ledger Entry
 * Represents a single atomic change in physical stock.
 */
export interface StockMovement {
  /** Unique movement identifier (UUID) */
  id: string;
  /** ISO 8601 timestamp of movement registration */
  timestamp: string;
  /** Unique product identifier */
  productId: string;
  /** Product commercial name */
  productName: string;
  /** Stock Keeping Unit */
  sku: string;
  /** Primary category name */
  category: string;
  /** Brand or manufacturer name */
  brand?: string;
  /** Transaction classification */
  type: StockMovementType;
  /** Human-readable badge label */
  typeLabel: string;
  /** Inbound or outbound classification */
  effect: StockEffect;
  /** Quantity delta (positive for additions, negative for reductions) */
  quantity: number;
  /** Unit of measurement (e.g., "Pcs", "Kg", "Box") */
  unit: string;
  /** Stock level before this movement */
  balanceBefore: number;
  /** Stock level after this movement */
  balanceAfter: number;
  /** Cost price per unit at the time of movement */
  unitCost: number;
  /** Total monetary valuation of this movement (unitCost * Math.abs(quantity)) */
  totalCostValue: number;
  /** Linked document reference code (e.g. "INV-2026-1049", "PO-8921") */
  referenceId: string;
  /** Classification of the linked reference document */
  referenceType: StockReferenceType;
  /** Warehouse or store location name */
  warehouseName: string;
  /** Warehouse location identifier */
  warehouseId: string;
  /** Staff member or automated system that registered the entry */
  loggedBy: string;
  /** User role or title of the operator */
  operatorRole?: string;
  /** Standardized reason code (mandatory for corrections, damage, expiry) */
  reasonCode?: StockAdjustmentReason;
  /** Detailed operational remarks or notes */
  notes?: string;
  /** Optional manufacturer batch or lot number */
  batchNumber?: string;
  /** Optional batch expiration date (ISO string) */
  expirationDate?: string;
}

/**
 * Stock Adjustment & Reconciliation Record
 * Records physical inventory count reconciliations, shrinkage losses, and audit verifications.
 */
export interface StockAdjustment {
  /** Unique adjustment audit identifier */
  id: string;
  /** Formal voucher code (e.g., "ADJ-2026-081") */
  voucherNumber: string;
  /** Date of physical count or inspection */
  adjustmentDate: string;
  /** Product identifier */
  productId: string;
  /** Product display name */
  productName: string;
  /** Product SKU */
  sku: string;
  /** Target warehouse location ID */
  warehouseId: string;
  /** Target warehouse name */
  warehouseName: string;
  /** Expected stock units according to system records */
  systemQuantity: number;
  /** Actual physical count verified on shelf */
  physicalQuantity: number;
  /** Delta variance: physicalQuantity - systemQuantity (+ for surplus, - for deficit) */
  varianceQuantity: number;
  /** Cost price per unit */
  unitCost: number;
  /** Total financial impact of variance (varianceQuantity * unitCost) */
  totalVarianceCost: number;
  /** Categorized reason code */
  reason: StockAdjustmentReason;
  /** User narrative explaining cause and root analysis */
  notes: string;
  /** Current workflow authorization state */
  status: StockAdjustmentStatus;
  /** Name of the stock controller or cashier who performed the count */
  countedBy: string;
  /** Name of the supervisor or store manager who authorized the adjustment */
  approvedBy?: string;
  /** Timestamp when approval was granted */
  approvedAt?: string;
}

/**
 * Warehouse & Storage Facility Location
 */
export interface WarehouseLocation {
  id: string;
  name: string;
  code: string;
  type: "CENTRAL_WAREHOUSE" | "RETAIL_STORE" | "REGIONAL_HUB" | "COLD_STORAGE";
  address: string;
  city: string;
  managerName: string;
  contactEmail: string;
  contactPhone: string;
  totalCapacityUnits: number;
  currentOccupancyUnits: number;
  isActive: boolean;
}

/**
 * Real-time Inventory Valuation Summary
 */
export interface StockValuation {
  /** Total physical units currently on hand across all SKUs */
  totalUnitsOnHand: number;
  /** Total inventory cost value (Units * Cost Price) */
  totalCostValue: number;
  /** Potential retail valuation if sold at current selling prices */
  potentialRetailValue: number;
  /** Absolute gross profit potential (potentialRetailValue - totalCostValue) */
  expectedMargin: number;
  /** Expected gross profit margin percentage */
  expectedMarginPercentage: number;
  /** Count of distinct active catalog SKUs */
  activeSkuCount: number;
  /** Number of SKUs currently below reorder threshold */
  lowStockCount: number;
  /** Number of SKUs with zero physical units */
  outOfStockCount: number;
  /** Number of items exceeding maximum shelf capacity */
  overstockCount: number;
  /** Departmental/Category valuation distribution */
  categoryBreakdown: CategoryValuation[];
}

/**
 * Department or category level valuation rollup
 */
export interface CategoryValuation {
  category: string;
  unitsOnHand: number;
  costValue: number;
  retailValue: number;
  marginPercentage: number;
}

/**
 * Replenishment & Low Stock Tracking Item
 */
export interface LowStockItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  barcode: string;
  category: string;
  brand: string;
  currentStock: number;
  minThreshold: number;
  reorderQuantity: number;
  unitCost: number;
  sellingPrice: number;
  unit: string;
  averageDailySales: number;
  daysOfStockRemaining: number;
  urgency: StockUrgency;
  primarySupplier: {
    id: string;
    name: string;
    email: string;
    leadTimeDays: number;
  };
  preferredWarehouse: string;
  lastPurchaseDate: string;
  lastPurchaseCost: number;
}

/**
 * Product-specific Stock Lifecycle Lifecycle Trail
 * Aggregates all movements for a single product from baseline to current.
 */
export interface ProductStockLifecycle {
  productId: string;
  productName: string;
  sku: string;
  category: string;
  brand: string;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  currentStock: number;
  minThreshold: number;
  openingStock: number;
  totalPurchased: number;
  totalSold: number;
  totalCustomerReturns: number;
  totalPurchaseReturns: number;
  totalWrittenOff: number;
  totalAdjusted: number;
  stockTurnoverRate: number;
  movements: StockMovement[];
}

/**
 * Filter state for stock movement ledger audit table
 */
export interface StockLedgerFilters {
  searchQuery: string;
  selectedType: string; // "ALL" or StockMovementType
  selectedWarehouse: string; // "ALL" or warehouseId
  dateRange: "ALL" | "TODAY" | "WEEK" | "MONTH";
  effect: "ALL" | "INBOUND" | "OUTBOUND";
}

/**
 * Requisition Item for batch PO creation
 */
export interface PurchaseRequisitionItem {
  productId: string;
  productName: string;
  sku: string;
  currentStock: number;
  suggestedQuantity: number;
  unitCost: number;
  totalEstimatedCost: number;
  supplierId: string;
  supplierName: string;
  preferredWarehouseId: string;
}
