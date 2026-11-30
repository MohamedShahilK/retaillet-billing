/**
 * @fileoverview Reactive Client Store & Synchronization for Stock Ledger Operations
 * @module lib/stock-ledger-store
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - The Golden Principle of Stock: Every inventory adjustment or manual transaction
 *   records an immutable ledger entry first, preserving end-to-end traceability.
 * - Clean client storage with zero mock data.
 */

import {
  StockMovement,
  StockAdjustment,
  StockAdjustmentReason,
  StockMovementType,
  StockEffect,
  StockReferenceType,
  PurchaseRequisitionItem,
} from "@/types/inventory-management";

const LEDGER_STORAGE_KEY = "retaillet_stock_ledger_v1";
const ADJUSTMENTS_STORAGE_KEY = "retaillet_stock_adjustments_v1";
const REQUISITIONS_STORAGE_KEY = "retaillet_stock_requisitions_v1";

/**
 * Helper to safely read from localStorage
 */
function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Helper to safely write to localStorage
 */
function writeStorage<T>(key: string, data: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Ignore storage quote errors
  }
}

/**
 * Global reactive listener subscription set
 */
type Listener = () => void;
const listeners = new Set<Listener>();

function notifyListeners(): void {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // safe guard
    }
  });
}

let cachedMovements: StockMovement[] | null = null;
let cachedAdjustments: StockAdjustment[] | null = null;

export const stockLedgerStore = {
  subscribe(fn: Listener): () => void {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },

  /**
   * Get all stock ledger movements in descending chronological order
   */
  getMovements(): StockMovement[] {
    if (!cachedMovements) {
      cachedMovements = readStorage<StockMovement[]>(LEDGER_STORAGE_KEY, []);
    }
    return [...cachedMovements].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  },

  /**
   * Get all stock adjustments
   */
  getAdjustments(): StockAdjustment[] {
    if (!cachedAdjustments) {
      cachedAdjustments = readStorage<StockAdjustment[]>(ADJUSTMENTS_STORAGE_KEY, []);
    }
    return [...cachedAdjustments].sort(
      (a, b) =>
        new Date(b.adjustmentDate).getTime() -
        new Date(a.adjustmentDate).getTime()
    );
  },

  /**
   * Calculate current stock balance for a product
   */
  getProductCurrentBalance(productId: string): number {
    const all = this.getMovements();
    const latestForProduct = all.find((m) => m.productId === productId);
    return latestForProduct ? latestForProduct.balanceAfter : 0;
  },

  /**
   * Record a new stock adjustment.
   */
  recordAdjustment(params: {
    productId: string;
    productName?: string;
    sku?: string;
    warehouseId: string;
    warehouseName: string;
    physicalQuantity: number;
    reason: StockAdjustmentReason;
    notes: string;
    countedBy: string;
  }): { adjustment: StockAdjustment; movement: StockMovement } {
    const currentBalance = this.getProductCurrentBalance(params.productId);
    const variance = params.physicalQuantity - currentBalance;
    const now = new Date().toISOString();
    const voucherNumber = `ADJ-2026-${String(
      Math.floor(1000 + Math.random() * 9000)
    )}`;
    const movementId = `mov-${Date.now()}`;

    const prodName = params.productName || `Product (${params.productId})`;
    const prodSku = params.sku || "SKU-GEN";

    // 1. Stock Adjustment Audit Record
    const adjustment: StockAdjustment = {
      id: `adj-${Date.now()}`,
      voucherNumber,
      adjustmentDate: now,
      productId: params.productId,
      productName: prodName,
      sku: prodSku,
      warehouseId: params.warehouseId,
      warehouseName: params.warehouseName,
      systemQuantity: currentBalance,
      physicalQuantity: params.physicalQuantity,
      varianceQuantity: variance,
      unitCost: 0,
      totalVarianceCost: 0,
      reason: params.reason,
      status: "APPROVED",
      notes: params.notes,
      countedBy: params.countedBy,
      approvedBy: "System Auto-Reconciliation",
      approvedAt: now,
    };

    // 2. Ledger Movement Record
    const movementType: StockMovementType = "STOCK_CORRECTION";
    const effect: StockEffect = variance >= 0 ? "INBOUND" : "OUTBOUND";
    const refType: StockReferenceType = "PHYSICAL_AUDIT";

    const movement: StockMovement = {
      id: movementId,
      timestamp: now,
      productId: params.productId,
      productName: prodName,
      sku: prodSku,
      category: "General",
      brand: "Generic",
      type: movementType,
      typeLabel: "Physical Count Reconciliation",
      effect,
      quantity: variance,
      unit: "pcs",
      balanceBefore: currentBalance,
      balanceAfter: params.physicalQuantity,
      unitCost: 0,
      totalCostValue: 0,
      referenceId: voucherNumber,
      referenceType: refType,
      warehouseName: params.warehouseName,
      warehouseId: params.warehouseId,
      loggedBy: params.countedBy,
      operatorRole: "Inventory Auditor",
      notes: params.notes || `Reconciled via voucher ${voucherNumber}`,
    };

    // Persist to adjustments
    const currentAdjustments = this.getAdjustments();
    const updatedAdjustments = [adjustment, ...currentAdjustments];
    cachedAdjustments = updatedAdjustments;
    writeStorage(ADJUSTMENTS_STORAGE_KEY, updatedAdjustments);

    // Persist to movements
    const currentMovements = this.getMovements();
    const updatedMovements = [movement, ...currentMovements];
    cachedMovements = updatedMovements;
    writeStorage(LEDGER_STORAGE_KEY, updatedMovements);

    notifyListeners();

    return { adjustment, movement };
  },

  /**
   * Record a quick stock purchase replenishment
   */
  recordPurchaseRequisition(item: PurchaseRequisitionItem): StockMovement {
    const currentBalance = this.getProductCurrentBalance(item.productId);
    const newBalance = currentBalance + item.suggestedQuantity;
    const now = new Date().toISOString();
    const poNumber = `PO-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const movement: StockMovement = {
      id: `mov-${Date.now()}`,
      timestamp: now,
      productId: item.productId,
      productName: item.productName,
      sku: item.sku,
      category: "General",
      brand: "Generic",
      type: "PURCHASE",
      typeLabel: "Vendor Purchase",
      effect: "INBOUND",
      quantity: item.suggestedQuantity,
      unit: "pcs",
      balanceBefore: currentBalance,
      balanceAfter: newBalance,
      unitCost: item.unitCost,
      totalCostValue:
        Math.round(item.suggestedQuantity * item.unitCost * 100) / 100,
      referenceId: poNumber,
      referenceType: "PURCHASE_ORDER",
      warehouseName: "Central Distribution Center (Bay A-C)",
      warehouseId: "wh-main",
      loggedBy: "Procurement Dispatcher",
      operatorRole: "Purchasing Officer",
      notes: `Replenishment order dispatched to ${item.supplierName} via 1-Click Requisition.`,
    };

    const currentMovements = this.getMovements();
    const updatedMovements = [movement, ...currentMovements];
    cachedMovements = updatedMovements;
    writeStorage(LEDGER_STORAGE_KEY, updatedMovements);

    // Save record to requisition log
    const savedReqs = readStorage<PurchaseRequisitionItem[]>(
      REQUISITIONS_STORAGE_KEY,
      []
    );
    writeStorage(REQUISITIONS_STORAGE_KEY, [item, ...savedReqs]);

    notifyListeners();
    return movement;
  },

  /**
   * Reset data to clean empty state
   */
  resetToDefaults(): void {
    cachedMovements = [];
    cachedAdjustments = [];
    writeStorage(LEDGER_STORAGE_KEY, []);
    writeStorage(ADJUSTMENTS_STORAGE_KEY, []);
    notifyListeners();
  },
};
