/**
 * @fileoverview Reactive Client Store & Synchronization for Stock Ledger Operations
 * @module lib/stock-ledger-store
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - The Golden Principle of Stock: Every inventory adjustment or manual transaction
 *   records an immutable ledger entry first, preserving end-to-end traceability.
 * - In-memory and localStorage synchronization for realistic interactive prototyping.
 *
 * @author Senior Inventory & Stock Ledger Engineer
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
import {
  MOCK_STOCK_MOVEMENTS,
  MOCK_STOCK_ADJUSTMENTS,
  MOCK_LOW_STOCK_ITEMS,
  MOCK_TRACKED_PRODUCTS,
} from "@/data/mock-stock-ledger";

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
    // Ignore storage quote errors in demo environments
  }
}

/**
 * Global reactive listener subscription set
 */
type Listener = () => void;
const listeners = new Set<Listener>();

function notifyListeners() {
  listeners.forEach((listener) => {
    try {
      listener();
    } catch (e) {
      console.error("Stock Ledger Store listener error:", e);
    }
  });
}

/**
 * In-memory fallback caches
 */
let cachedMovements: StockMovement[] | null = null;
let cachedAdjustments: StockAdjustment[] | null = null;

export const stockLedgerStore = {
  /**
   * Subscribe to state updates
   */
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  /**
   * Get all stock ledger movements in descending chronological order
   */
  getMovements(): StockMovement[] {
    if (!cachedMovements) {
      cachedMovements = readStorage<StockMovement[]>(
        LEDGER_STORAGE_KEY,
        MOCK_STOCK_MOVEMENTS
      );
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
      cachedAdjustments = readStorage<StockAdjustment[]>(
        ADJUSTMENTS_STORAGE_KEY,
        MOCK_STOCK_ADJUSTMENTS
      );
    }
    return [...cachedAdjustments].sort(
      (a, b) =>
        new Date(b.adjustmentDate).getTime() -
        new Date(a.adjustmentDate).getTime()
    );
  },

  /**
   * Get product current on-hand balance derived from latest ledger entry
   */
  getProductCurrentBalance(productId: string): number {
    const movements = this.getMovements();
    const latestForProduct = movements.find((m) => m.productId === productId);
    return latestForProduct ? latestForProduct.balanceAfter : 0;
  },

  /**
   * Record a new stock adjustment.
   * This is an atomic operation:
   * 1. Creates a StockAdjustment audit record
   * 2. Appends an immutable StockMovement entry into the Ledger
   * 3. Recalculates product balance
   */
  recordAdjustment(params: {
    productId: string;
    warehouseId: string;
    warehouseName: string;
    physicalQuantity: number;
    reason: StockAdjustmentReason;
    notes: string;
    countedBy: string;
  }): { adjustment: StockAdjustment; movement: StockMovement } {
    const prod = MOCK_TRACKED_PRODUCTS[params.productId];
    if (!prod) {
      throw new Error(`Product not found with ID: ${params.productId}`);
    }

    const currentBalance = this.getProductCurrentBalance(params.productId);
    const variance = params.physicalQuantity - currentBalance;
    const now = new Date().toISOString();
    const voucherNumber = `ADJ-2026-${String(
      Math.floor(1000 + Math.random() * 9000)
    )}`;
    const movementId = `mov-${Date.now()}`;

    // 1. Stock Adjustment Audit Record
    const adjustment: StockAdjustment = {
      id: `adj-${Date.now()}`,
      voucherNumber,
      adjustmentDate: now,
      productId: params.productId,
      productName: prod.name,
      sku: prod.sku,
      warehouseId: params.warehouseId,
      warehouseName: params.warehouseName,
      systemQuantity: currentBalance,
      physicalQuantity: params.physicalQuantity,
      varianceQuantity: variance,
      unitCost: prod.costPrice,
      totalVarianceCost: Math.round(variance * prod.costPrice * 100) / 100,
      reason: params.reason,
      notes: params.notes,
      status: "APPROVED",
      countedBy: params.countedBy,
      approvedBy: "System Auditor (Instant Reconcile)",
      approvedAt: now,
    };

    // 2. Immutable Ledger Movement Entry
    let type: StockMovementType = "STOCK_CORRECTION";
    let typeLabel = "Audit Correction";
    let effect: StockEffect = "NEUTRAL";
    let refType: StockReferenceType = "PHYSICAL_AUDIT";

    if (params.reason === "DAMAGE" || params.reason === "EXPIRY") {
      type = "DAMAGED_EXPIRED";
      typeLabel = "Damage / Expiry";
      effect = "OUTBOUND";
      refType = "DAMAGE_WRITEOFF";
    } else if (variance > 0) {
      effect = "INBOUND";
    } else if (variance < 0) {
      effect = "OUTBOUND";
    }

    const movement: StockMovement = {
      id: movementId,
      timestamp: now,
      productId: prod.id,
      productName: prod.name,
      sku: prod.sku,
      category: prod.category,
      brand: prod.brand,
      type,
      typeLabel,
      effect,
      quantity: variance,
      unit: prod.unit,
      balanceBefore: currentBalance,
      balanceAfter: params.physicalQuantity,
      unitCost: prod.costPrice,
      totalCostValue: Math.round(Math.abs(variance) * prod.costPrice * 100) / 100,
      referenceId: voucherNumber,
      referenceType: refType,
      warehouseName: params.warehouseName,
      warehouseId: params.warehouseId,
      loggedBy: params.countedBy,
      operatorRole: "Stock Controller",
      reasonCode: params.reason,
      notes: params.notes,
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
   * Record a quick stock purchase replenishment (e.g. from low stock one-click action)
   */
  recordPurchaseRequisition(item: PurchaseRequisitionItem): StockMovement {
    const prod = MOCK_TRACKED_PRODUCTS[item.productId];
    if (!prod) {
      throw new Error(`Product not found with ID: ${item.productId}`);
    }

    const currentBalance = this.getProductCurrentBalance(item.productId);
    const newBalance = currentBalance + item.suggestedQuantity;
    const now = new Date().toISOString();
    const poNumber = `PO-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const movement: StockMovement = {
      id: `mov-${Date.now()}`,
      timestamp: now,
      productId: prod.id,
      productName: prod.name,
      sku: prod.sku,
      category: prod.category,
      brand: prod.brand,
      type: "PURCHASE",
      typeLabel: "Vendor Purchase",
      effect: "INBOUND",
      quantity: item.suggestedQuantity,
      unit: prod.unit,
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
   * Reset data to mock default baseline
   */
  resetToDefaults(): void {
    cachedMovements = MOCK_STOCK_MOVEMENTS;
    cachedAdjustments = MOCK_STOCK_ADJUSTMENTS;
    writeStorage(LEDGER_STORAGE_KEY, MOCK_STOCK_MOVEMENTS);
    writeStorage(ADJUSTMENTS_STORAGE_KEY, MOCK_STOCK_ADJUSTMENTS);
    notifyListeners();
  },
};
