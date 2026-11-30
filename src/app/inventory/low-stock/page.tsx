/**
 * @fileoverview Low Stock Alerts & Replenishment Hub Page
 * @module app/inventory/low-stock/page
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Proactive stock shortage detection with days of inventory remaining
 * - One-click purchase order requisition generator
 * - Integrated OutOfStockReportModal and ProductStockHistoryDrawer
 *
 * @author Senior Inventory & Stock Ledger Engineer
 */

"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  TrendingDown,
  AlertTriangle,
  AlertOctagon,
  Search,
  Filter,
  ShoppingCart,
  FileSpreadsheet,
  LayoutGrid,
  List,
  CheckCircle2,
  Clock,
  Truck,
  RotateCcw,
  Boxes,
  Plus,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuickPosModal } from "@/components/pos/QuickPosModal";
import { CommandPaletteModal } from "@/components/dashboard/CommandPaletteModal";
import { LowStockAlertCard } from "@/components/inventory/LowStockAlertCard";
import { OutOfStockReportModal } from "@/components/inventory/OutOfStockReportModal";
import { ProductStockHistoryDrawer } from "@/components/inventory/ProductStockHistoryDrawer";
import { ServerOfflineView } from "@/components/common/ServerOfflineView";
import { useSystemHealth } from "@/context/SystemHealthContext";
import { getProductStockLifecycle } from "@/lib/stock-ledger-utils";
import { retailletApi } from "@/lib/api";
import { stockLedgerStore } from "@/lib/stock-ledger-store";
import {
  LowStockItem,
  ProductStockLifecycle,
  PurchaseRequisitionItem,
} from "@/types/inventory-management";
import { formatCurrency, cn } from "@/lib/utils";

export default function LowStockReplenishmentPage() {
  const { isFullyConnected } = useSystemHealth();
  // Navigation & Shell
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  // Low stock items state
  const [items, setItems] = useState<LowStockItem[]>([]);
  const [viewMode, setViewMode] = useState<"GRID" | "LIST">("GRID");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUrgency, setSelectedUrgency] = useState<string>("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");

  useEffect(() => {
    async function fetchLowStock() {
      try {
        const res = await retailletApi.getLowStockProducts();
        if (res.data) {
          const mapped: LowStockItem[] = res.data.map((p) => {
            const currentStock = Number(p.current_stock) || 0;
            const threshold = Number(p.low_stock_threshold) || 5;
            return {
              id: p.id,
              productId: p.id,
              productName: p.name,
              sku: p.sku,
              barcode: p.barcode || "",
              category: p.category?.name || "General",
              brand: p.brand?.name || "Generic",
              currentStock,
              minThreshold: threshold,
              reorderQuantity: 20,
              unitCost: Number(p.cost_price) || 0,
              sellingPrice: Number(p.selling_price) || 0,
              unit: p.unit?.short_code || "pcs",
              primarySupplier: {
                id: "sup-default",
                name: "Primary Supplier",
                email: "supplier@example.com",
                leadTimeDays: 3,
              },
              urgency: currentStock === 0 ? "CRITICAL" : "HIGH",
              daysOfStockRemaining: currentStock,
              averageDailySales: 1,
              preferredWarehouse: "Main Central Warehouse",
              lastPurchaseDate: new Date().toISOString(),
              lastPurchaseCost: Number(p.cost_price) || 0,
            };
          });
          setItems(mapped);
        }
      } catch {
        // empty fallback
      }
    }
    fetchLowStock();
  }, []);

  // Modals state
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null
  );
  const [selectedLifecycle, setSelectedLifecycle] =
    useState<ProductStockLifecycle | null>(null);

  // Success message toast
  const [notificationToast, setNotificationToast] = useState<string | null>(
    null
  );

  // Synchronize stock numbers from ledger store
  const refreshStockBalances = useCallback(() => {
    setItems((prev) =>
      prev.map((item) => {
        const liveBalance = stockLedgerStore.getProductCurrentBalance(
          item.productId
        );
        const dailyRunRate = item.averageDailySales || 1;
        const daysLeft =
          Math.round((liveBalance / dailyRunRate) * 10) / 10;

        return {
          ...item,
          currentStock: liveBalance,
          daysOfStockRemaining: Math.max(daysLeft, 0),
          urgency:
            liveBalance === 0 || daysLeft <= 2
              ? "CRITICAL"
              : daysLeft <= 5
              ? "HIGH"
              : "MEDIUM",
        };
      })
    );
  }, []);

  useEffect(() => {
    refreshStockBalances();
    const unsubscribe = stockLedgerStore.subscribe(() => {
      refreshStockBalances();
    });
    return () => unsubscribe();
  }, [refreshStockBalances]);

  // One-click reorder execution
  const handleOneClickReorder = (item: LowStockItem) => {
    const requisition: PurchaseRequisitionItem = {
      productId: item.productId,
      productName: item.productName,
      sku: item.sku,
      currentStock: item.currentStock,
      suggestedQuantity: item.reorderQuantity,
      unitCost: item.unitCost,
      totalEstimatedCost: item.reorderQuantity * item.unitCost,
      supplierId: item.primarySupplier.id,
      supplierName: item.primarySupplier.name,
      preferredWarehouseId: "wh-main",
    };

    stockLedgerStore.recordPurchaseRequisition(requisition);
    setNotificationToast(
      `PO Requisition sent to ${item.primarySupplier.name} for ${item.reorderQuantity} units of ${item.productName}.`
    );
    setTimeout(() => setNotificationToast(null), 4000);
  };

  // Batch requisition from report modal
  const handleBatchRequisition = (selectedItems: LowStockItem[]) => {
    for (const item of selectedItems) {
      stockLedgerStore.recordPurchaseRequisition({
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        currentStock: item.currentStock,
        suggestedQuantity: item.reorderQuantity,
        unitCost: item.unitCost,
        totalEstimatedCost: item.reorderQuantity * item.unitCost,
        supplierId: item.primarySupplier.id,
        supplierName: item.primarySupplier.name,
        preferredWarehouseId: "wh-main",
      });
    }

    setNotificationToast(
      `Successfully generated batch purchase orders for ${selectedItems.length} low-stock SKUs.`
    );
    setTimeout(() => setNotificationToast(null), 5000);
  };

  // Inspect product lifecycle drawer
  const handleViewLifecycle = (productId: string) => {
    setSelectedProductId(productId);
    const lifecycle = getProductStockLifecycle(productId);
    setSelectedLifecycle(lifecycle);
  };

  // Filtered Items
  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return items.filter((item) => {
      if (q) {
        const matchesName = item.productName.toLowerCase().includes(q);
        const matchesSku = item.sku.toLowerCase().includes(q);
        const matchesCat = item.category.toLowerCase().includes(q);
        const matchesVendor = item.primarySupplier.name
          .toLowerCase()
          .includes(q);
        if (!matchesName && !matchesSku && !matchesCat && !matchesVendor) {
          return false;
        }
      }

      if (selectedUrgency !== "ALL" && item.urgency !== selectedUrgency) {
        return false;
      }

      if (selectedCategory !== "ALL" && item.category !== selectedCategory) {
        return false;
      }

      return true;
    });
  }, [items, searchQuery, selectedUrgency, selectedCategory]);

  // Distinct categories
  const categories = Array.from(new Set(items.map((i) => i.category)));

  // KPI Metrics
  const criticalCount = items.filter((i) => i.urgency === "CRITICAL").length;
  const highCount = items.filter((i) => i.urgency === "HIGH").length;
  const totalReplenishmentCost = items.reduce(
    (sum, i) => sum + i.reorderQuantity * i.unitCost,
    0
  );
  const uniqueVendors = Array.from(
    new Set(items.map((i) => i.primarySupplier.name))
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Primary Sidebar */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isOpenMobile={isOpenMobile}
        onCloseMobile={() => setIsOpenMobile(false)}
        currentPath="/inventory/low-stock"
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          onOpenMobile={() => setIsOpenMobile(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenPos={() => setIsPosOpen(true)}
          onAddNew={() => setIsReportModalOpen(true)}
        />

        {!isFullyConnected ? (
          <ServerOfflineView pageTitle="Low Stock & Replenishment" />
        ) : (
          <main className="flex-1 p-4 md:p-6 lg:p-8 space-y-6 max-w-[1600px] w-full mx-auto">
            {/* Breadcrumb & Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                <Link
                  href="/"
                  className="hover:text-orange-600 transition-colors"
                >
                  Dashboard
                </Link>
                <span>/</span>
                <Link
                  href="/inventory/stock-ledger"
                  className="hover:text-orange-600 transition-colors"
                >
                  Inventory
                </Link>
                <span>/</span>
                <span className="text-orange-600 font-semibold">
                  Low Stocks & Replenishment
                </span>
              </div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
                  <TrendingDown className="w-7 h-7 text-rose-500" />
                  Low Stock Alerts & Replenishment Hub
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                  {criticalCount} Critical
                </span>
              </div>
              <p className="text-xs md:text-sm text-slate-500 mt-1 max-w-3xl">
                Proactive depletion detection calculating days of runway remaining, supplier lead times, and one-click purchase requisitions.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2.5 self-start sm:self-auto">
              <button
                onClick={() => setIsReportModalOpen(true)}
                className="px-4 py-2.5 bg-orange-500 hover:bg-orange-600 active:scale-98 text-white font-bold rounded-xl text-xs shadow-sm transition-all flex items-center gap-2 cursor-pointer"
              >
                <AlertOctagon className="w-4 h-4" />
                <span>Out-of-Stock Report ({items.length})</span>
              </button>
            </div>
          </div>

          {/* Success Banner Notification Toast */}
          {notificationToast && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between gap-3 text-xs text-emerald-800 animate-in fade-in duration-200 shadow-xs">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-semibold">{notificationToast}</span>
              </div>
              <button
                onClick={() => setNotificationToast(null)}
                className="text-emerald-700 hover:text-emerald-900 font-bold"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 md:p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Critical Depletion</span>
                <AlertOctagon className="w-4 h-4 text-rose-500" />
              </div>
              <div className="text-2xl font-extrabold text-rose-600">
                {criticalCount} SKUs
              </div>
              <p className="text-[11px] text-slate-400">
                Less than 2 days stock remaining
              </p>
            </div>

            <div className="p-4 md:p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>High Depletion</span>
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-extrabold text-amber-600">
                {highCount} SKUs
              </div>
              <p className="text-[11px] text-slate-400">
                Between 2 to 5 days remaining
              </p>
            </div>

            <div className="p-4 md:p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Total Reorder Capital</span>
                <ShoppingCart className="w-4 h-4 text-orange-500" />
              </div>
              <div className="text-2xl font-extrabold text-orange-600">
                {formatCurrency(totalReplenishmentCost, false)}
              </div>
              <p className="text-[11px] text-slate-400">
                Estimated purchase order value
              </p>
            </div>

            <div className="p-4 md:p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Active Vendors</span>
                <Truck className="w-4 h-4 text-blue-500" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900">
                {uniqueVendors} Vendors
              </div>
              <p className="text-[11px] text-slate-400">
                Suppliers to dispatch replenishment to
              </p>
            </div>
          </div>

          {/* Filter Bar & View Toggle */}
          <div className="p-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search low stock SKU, product name, or vendor..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs md:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {/* Urgency Filter */}
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
                <span className="text-slate-400">Urgency:</span>
                <select
                  value={selectedUrgency}
                  onChange={(e) => setSelectedUrgency(e.target.value)}
                  className="bg-transparent text-slate-700 font-medium focus:outline-hidden cursor-pointer"
                >
                  <option value="ALL">All Urgencies</option>
                  <option value="CRITICAL">Critical (&lt; 2d)</option>
                  <option value="HIGH">High (&lt; 5d)</option>
                  <option value="MEDIUM">Moderate</option>
                </select>
              </div>

              {/* Category Filter */}
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
                <span className="text-slate-400">Category:</span>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="bg-transparent text-slate-700 font-medium focus:outline-hidden cursor-pointer"
                >
                  <option value="ALL">All Categories</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* View Toggle */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/80">
                <button
                  onClick={() => setViewMode("GRID")}
                  className={cn(
                    "p-1.5 rounded-md transition-colors cursor-pointer",
                    viewMode === "GRID"
                      ? "bg-white text-orange-600 shadow-2xs font-bold"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                  title="Grid view"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode("LIST")}
                  className={cn(
                    "p-1.5 rounded-md transition-colors cursor-pointer",
                    viewMode === "LIST"
                      ? "bg-white text-orange-600 shadow-2xs font-bold"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                  title="List view"
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Main Grid View */}
          {viewMode === "GRID" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredItems.map((item) => (
                <LowStockAlertCard
                  key={item.id}
                  item={item}
                  onOneClickReorder={handleOneClickReorder}
                  onViewHistory={handleViewLifecycle}
                />
              ))}
            </div>
          ) : (
            /* Main List View */
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-bold text-[10px] tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Product / SKU</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4 text-right">On Hand</th>
                      <th className="py-3 px-4 text-right">Threshold</th>
                      <th className="py-3 px-4 text-center">Runway</th>
                      <th className="py-3 px-4 text-right">Reorder Qty</th>
                      <th className="py-3 px-4 text-right">Est. Outlay</th>
                      <th className="py-3 px-4">Vendor</th>
                      <th className="py-3 px-4 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredItems.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">
                            {item.productName}
                          </div>
                          <div className="font-mono text-[11px] text-slate-400">
                            {item.sku}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium text-[11px]">
                            {item.category}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-extrabold text-rose-600">
                          {item.currentStock} {item.unit}
                        </td>
                        <td className="py-3.5 px-4 text-right text-slate-500 font-medium">
                          {item.minThreshold} {item.unit}
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1",
                              item.daysOfStockRemaining <= 2
                                ? "bg-rose-100 text-rose-800"
                                : "bg-amber-100 text-amber-800"
                            )}
                          >
                            <Clock className="w-2.5 h-2.5" />
                            {item.daysOfStockRemaining} days
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                          {item.reorderQuantity} {item.unit}
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                          {formatCurrency(
                            item.reorderQuantity * item.unitCost,
                            true
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 text-[11px]">
                          <div>{item.primarySupplier.name}</div>
                          <div className="text-slate-400 text-[10px]">
                            Lead: {item.primarySupplier.leadTimeDays}d
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <button
                            onClick={() => handleOneClickReorder(item)}
                            className="px-3 py-1 bg-orange-500 hover:bg-orange-600 text-white font-bold rounded-lg text-xs shadow-2xs transition-colors cursor-pointer"
                          >
                            Reorder
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
        )}
      </div>

      {/* Out of Stock & Replenishment Report Modal */}
      <OutOfStockReportModal
        criticalItems={items}
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        onGenerateBatchRequisition={handleBatchRequisition}
      />

      {/* Product Stock Lifecycle Drawer */}
      <ProductStockHistoryDrawer
        lifecycle={selectedLifecycle}
        isOpen={!!selectedLifecycle}
        onClose={() => {
          setSelectedProductId(null);
          setSelectedLifecycle(null);
        }}
      />

      {/* POS Modal */}
      <QuickPosModal
        isOpen={isPosOpen}
        onClose={() => setIsPosOpen(false)}
        onSuccess={() => {
          refreshStockBalances();
        }}
      />

      {/* Command Palette */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenPos={() => setIsPosOpen(true)}
      />
    </div>
  );
}
