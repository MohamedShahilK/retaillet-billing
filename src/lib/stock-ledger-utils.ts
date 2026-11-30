/**
 * @fileoverview Stock ledger calculations and lifecycle tracking utilities
 * @module lib/stock-ledger-utils
 */

import {
  StockMovement,
  ProductStockLifecycle,
  StockValuation,
  WarehouseLocation,
} from "@/types/inventory-management";

export type { WarehouseLocation };

export const DEFAULT_WAREHOUSES: WarehouseLocation[] = [
  {
    id: "wh-main",
    name: "Main Central Warehouse",
    code: "WH-CENTRAL",
    type: "CENTRAL_WAREHOUSE",
    address: "Bhiwandi Logistics Park, Plot 14",
    city: "Mumbai",
    managerName: "Sanjay Mehta",
    contactEmail: "warehouse.central@retaillet.com",
    contactPhone: "+91 98200 11223",
    totalCapacityUnits: 50000,
    currentOccupancyUnits: 0,
    isActive: true,
  },
];

export interface TrackedProductInfo {
  id: string;
  name: string;
  sku: string;
  category: string;
  brand: string;
  unit: string;
  costPrice: number;
  sellingPrice: number;
  minThreshold: number;
}

/**
 * Calculates stock valuation from ledger movements and tracked products
 */
export function calculateRealtimeStockValuation(
  movements: StockMovement[] = [],
  trackedProducts: Record<string, TrackedProductInfo> = {}
): StockValuation {
  const latestBalances: Record<string, number> = {};

  for (const mov of movements) {
    latestBalances[mov.productId] = mov.balanceAfter;
  }

  let totalUnits = 0;
  let totalCost = 0;
  let totalRetail = 0;
  let lowCount = 0;
  let outOfStockCount = 0;

  const categoryMap: Record<
    string,
    { units: number; cost: number; retail: number }
  > = {};

  for (const [prodId, prod] of Object.entries(trackedProducts)) {
    const units = latestBalances[prodId] ?? 0;
    totalUnits += units;
    const cost = units * prod.costPrice;
    const retail = units * prod.sellingPrice;
    totalCost += cost;
    totalRetail += retail;

    if (units === 0) {
      outOfStockCount++;
    } else if (units <= prod.minThreshold) {
      lowCount++;
    }

    if (!categoryMap[prod.category]) {
      categoryMap[prod.category] = { units: 0, cost: 0, retail: 0 };
    }
    categoryMap[prod.category].units += units;
    categoryMap[prod.category].cost += cost;
    categoryMap[prod.category].retail += retail;
  }

  const expectedMargin = totalRetail - totalCost;
  const expectedMarginPercentage =
    totalRetail > 0 ? (expectedMargin / totalRetail) * 100 : 0;

  const categoryBreakdown = Object.entries(categoryMap).map(
    ([category, data]) => {
      const margin = data.retail - data.cost;
      return {
        category,
        unitsOnHand: data.units,
        costValue: Math.round(data.cost * 100) / 100,
        retailValue: Math.round(data.retail * 100) / 100,
        marginPercentage:
          data.retail > 0 ? Math.round((margin / data.retail) * 1000) / 10 : 0,
      };
    }
  );

  return {
    totalUnitsOnHand: totalUnits,
    totalCostValue: Math.round(totalCost * 100) / 100,
    potentialRetailValue: Math.round(totalRetail * 100) / 100,
    expectedMargin: Math.round(expectedMargin * 100) / 100,
    expectedMarginPercentage: Math.round(expectedMarginPercentage * 10) / 10,
    activeSkuCount: Object.keys(trackedProducts).length,
    lowStockCount: lowCount,
    outOfStockCount: outOfStockCount,
    overstockCount: 0,
    categoryBreakdown,
  };
}

/**
 * Retrieves the full chronological lifecycle for a single product
 */
export function getProductStockLifecycle(
  productId: string,
  movements: StockMovement[] = [],
  productInfo?: TrackedProductInfo
): ProductStockLifecycle | null {
  const productMovements = movements
    .filter((m) => m.productId === productId)
    .sort(
      (a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

  if (productMovements.length === 0 && !productInfo) return null;

  let openingStock = 0;
  let totalPurchased = 0;
  let totalSold = 0;
  let totalCustomerReturns = 0;
  let totalPurchaseReturns = 0;
  let totalWrittenOff = 0;
  let totalAdjusted = 0;

  for (const m of productMovements) {
    switch (m.type) {
      case "OPENING_STOCK":
        openingStock += m.quantity;
        break;
      case "PURCHASE":
        totalPurchased += m.quantity;
        break;
      case "COMPLETED_SALE":
        totalSold += Math.abs(m.quantity);
        break;
      case "CUSTOMER_RETURN":
        totalCustomerReturns += m.quantity;
        break;
      case "PURCHASE_RETURN":
        totalPurchaseReturns += Math.abs(m.quantity);
        break;
      case "DAMAGED_EXPIRED":
        totalWrittenOff += Math.abs(m.quantity);
        break;
      case "STOCK_CORRECTION":
        totalAdjusted += m.quantity;
        break;
    }
  }

  const currentStock =
    productMovements.length > 0
      ? productMovements[productMovements.length - 1].balanceAfter
      : 0;

  const stockTurnoverRate =
    openingStock + totalPurchased > 0
      ? Math.round((totalSold / ((openingStock + currentStock) / 2 || 1)) * 10) /
        10
      : 0;

  const firstMov = productMovements[0];

  return {
    productId,
    productName: productInfo?.name || firstMov?.productName || "Product",
    sku: productInfo?.sku || firstMov?.sku || "",
    category: productInfo?.category || "General",
    brand: productInfo?.brand || "Generic",
    unit: productInfo?.unit || "pcs",
    costPrice: productInfo?.costPrice || 0,
    sellingPrice: productInfo?.sellingPrice || 0,
    currentStock,
    minThreshold: productInfo?.minThreshold || 5,
    openingStock,
    totalPurchased,
    totalSold,
    totalCustomerReturns,
    totalPurchaseReturns,
    totalWrittenOff,
    totalAdjusted,
    stockTurnoverRate,
    movements: productMovements,
  };
}
