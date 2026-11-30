/**
 * @fileoverview Complete Stock Movement Audit Ledger Page
 * @module app/inventory/stock-ledger/page
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - The Golden Principle of Stock: Never update only the product's current stock number.
 *   Maintain an immutable stock movement ledger for every transaction to trace origins and destinations.
 * - Reactive real-time updates when new stock movements or adjustments are recorded.
 *
 * @author Senior Inventory & Stock Ledger Engineer
 */

"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Boxes,
  SlidersHorizontal,
  RotateCcw,
  Plus,
  ShieldCheck,
  TrendingUp,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  Layers,
  Sparkles,
  HelpCircle,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuickPosModal } from "@/components/pos/QuickPosModal";
import { CommandPaletteModal } from "@/components/dashboard/CommandPaletteModal";
import { StockMovementLedgerTable } from "@/components/inventory/StockMovementLedgerTable";
import { StockValuationCard } from "@/components/inventory/StockValuationCard";
import { StockAdjustmentModal } from "@/components/inventory/StockAdjustmentModal";
import { ProductStockHistoryDrawer } from "@/components/inventory/ProductStockHistoryDrawer";
import { ServerOfflineView } from "@/components/common/ServerOfflineView";
import { useSystemHealth } from "@/context/SystemHealthContext";
import {
  DEFAULT_WAREHOUSES,
  calculateRealtimeStockValuation,
  getProductStockLifecycle,
} from "@/lib/stock-ledger-utils";
import { stockLedgerStore } from "@/lib/stock-ledger-store";
import {
  StockMovement,
  ProductStockLifecycle,
  StockValuation,
} from "@/types/inventory-management";
import { formatCompact, formatCurrency, cn } from "@/lib/utils";

export default function StockLedgerPage() {
  const { isFullyConnected } = useSystemHealth();
  // Navigation & Modal Shell States
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  // Stock Ledger Specific States
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [valuation, setValuation] = useState<StockValuation | null>(null);
  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState(false);

  // Lifecycle Drawer State
  const [selectedProductId, setSelectedProductId] = useState<string | null>(
    null
  );
  const [selectedLifecycle, setSelectedLifecycle] =
    useState<ProductStockLifecycle | null>(null);

  // Refresh reactive data
  const refreshLedger = useCallback(() => {
    const currentMovements = stockLedgerStore.getMovements();
    setMovements(currentMovements);
    const computedValuation = calculateRealtimeStockValuation(currentMovements);
    setValuation(computedValuation);

    if (selectedProductId) {
      const updatedLifecycle = getProductStockLifecycle(
        selectedProductId,
        currentMovements
      );
      setSelectedLifecycle(updatedLifecycle);
    }
  }, [selectedProductId]);

  // Initial load and reactive store subscription
  useEffect(() => {
    refreshLedger();
    const unsubscribe = stockLedgerStore.subscribe(() => {
      refreshLedger();
    });
    return () => unsubscribe();
  }, [refreshLedger]);

  // Open lifecycle drawer for a product
  const handleOpenProductHistory = (productId: string) => {
    setSelectedProductId(productId);
    const lifecycle = getProductStockLifecycle(productId, movements);
    setSelectedLifecycle(lifecycle);
  };

  const handleCloseProductHistory = () => {
    setSelectedProductId(null);
    setSelectedLifecycle(null);
  };

  // KPI Calculations
  const totalInboundUnits = movements
    .filter((m) => m.effect === "INBOUND")
    .reduce((sum, m) => sum + Math.abs(m.quantity), 0);

  const totalOutboundUnits = movements
    .filter((m) => m.effect === "OUTBOUND")
    .reduce((sum, m) => sum + Math.abs(m.quantity), 0);

  const totalAdjustmentCount = movements.filter(
    (m) => m.type === "STOCK_CORRECTION" || m.type === "DAMAGED_EXPIRED"
  ).length;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Primary Sidebar */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isOpenMobile={isOpenMobile}
        onCloseMobile={() => setIsOpenMobile(false)}
        currentPath="/inventory/stock-ledger"
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          onOpenMobile={() => setIsOpenMobile(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenPos={() => setIsPosOpen(true)}
          onAddNew={() => setIsAdjustmentModalOpen(true)}
        />

        {!isFullyConnected ? (
          <ServerOfflineView pageTitle="Stock Movement Audit Ledger" />
        ) : (
          <main className="flex-1 p-4 md:p-6 lg:p-8 space-y-6 max-w-[1600px] w-full mx-auto">
            {/* Breadcrumbs & Header Section */}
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
                <span className="text-slate-700 font-medium">Inventory</span>
                <span>/</span>
                <span className="text-orange-600 font-semibold">
                  Stock Movement Ledger
                </span>
              </div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
                  <Boxes className="w-7 h-7 text-orange-500" />
                  Stock Movement Audit Ledger
                </h1>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Golden Principle Enforced
                </span>
              </div>
              <p className="text-xs md:text-sm text-slate-500 mt-1 max-w-3xl">
                Every physical stock change is immutably logged with source
                traceability, running balance audit, and linked reference vouchers.
              </p>
            </div>

            {/* Top Action CTAs */}
            <div className="flex items-center gap-2.5 self-start sm:self-auto">
              <button
                onClick={() => stockLedgerStore.resetToDefaults()}
                className="px-3 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors shadow-2xs flex items-center gap-1.5 cursor-pointer"
                title="Reset ledger records"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset Baseline</span>
              </button>

              <button
                onClick={() => setIsAdjustmentModalOpen(true)}
                className="px-4 py-2.5 bg-orange-500 hover:bg-orange-600 active:scale-98 text-white font-bold rounded-xl text-xs shadow-sm transition-all flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>+ Record Stock Adjustment</span>
              </button>
            </div>
          </div>

          {/* Golden Principle Architectural Banner */}
          <div className="p-4 bg-gradient-to-r from-orange-50 via-amber-50/50 to-orange-50/30 border border-orange-200 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs text-slate-700 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-orange-500 text-white flex items-center justify-center font-bold shadow-xs shrink-0">
                ★
              </div>
              <div>
                <strong className="text-slate-900 font-bold block text-sm">
                  The Golden Principle of Stock:
                </strong>
                <span className="text-slate-600">
                  Never mutate only the product stock counter. An immutable ledger entry is written for every Purchase (+), Completed Sale (-), Customer Return (+), Supplier Return (-), and Physical Audit (+/-).
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] font-semibold text-orange-800 shrink-0 self-end md:self-auto">
              <span className="px-2 py-1 bg-white/80 rounded-md border border-orange-200">
                100% Traceable
              </span>
              <span className="px-2 py-1 bg-white/80 rounded-md border border-orange-200">
                FIFO Compliant
              </span>
            </div>
          </div>

          {/* Quick KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 md:p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Total Audit Events</span>
                <Boxes className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-2xl font-extrabold text-slate-900">
                {movements.length}
              </div>
              <p className="text-[11px] text-slate-400">
                Lifetime chronological movements
              </p>
            </div>

            <div className="p-4 md:p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Total Inbound Units</span>
                <ArrowUpRight className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-extrabold text-emerald-600">
                +{totalInboundUnits.toLocaleString()}
              </div>
              <p className="text-[11px] text-slate-400">
                POs + Customer returns + Baseline
              </p>
            </div>

            <div className="p-4 md:p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Total Outbound Units</span>
                <ArrowDownLeft className="w-4 h-4 text-rose-500" />
              </div>
              <div className="text-2xl font-extrabold text-rose-600">
                -{totalOutboundUnits.toLocaleString()}
              </div>
              <p className="text-[11px] text-slate-400">
                Sales checkouts + Vendor returns
              </p>
            </div>

            <div className="p-4 md:p-5 bg-white rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Physical Adjustments</span>
                <SlidersHorizontal className="w-4 h-4 text-purple-500" />
              </div>
              <div className="text-2xl font-extrabold text-purple-600">
                {totalAdjustmentCount}
              </div>
              <p className="text-[11px] text-slate-400">
                Discrepancies & write-offs reconciled
              </p>
            </div>
          </div>

          {/* Stock Asset Valuation Summary Component */}
          {valuation && <StockValuationCard valuation={valuation} />}

          {/* Immutable Ledger Audit Log Table */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base md:text-lg font-bold text-slate-900 tracking-tight">
                  Historical Transaction Trail
                </h2>
                <p className="text-xs text-slate-500">
                  Search and inspect balance impact across store branches and distribution warehouses
                </p>
              </div>
            </div>

            <StockMovementLedgerTable
              movements={movements}
              warehouses={DEFAULT_WAREHOUSES}
              onSelectProductHistory={handleOpenProductHistory}
            />
          </div>
        </main>
        )}
      </div>

      {/* Slide-out Product Lifecycle Timeline Drawer */}
      <ProductStockHistoryDrawer
        lifecycle={selectedLifecycle}
        isOpen={!!selectedLifecycle}
        onClose={handleCloseProductHistory}
      />

      {/* Stock Adjustment Form Modal */}
      <StockAdjustmentModal
        isOpen={isAdjustmentModalOpen}
        onClose={() => setIsAdjustmentModalOpen(false)}
        onAdjustmentSuccess={() => {
          refreshLedger();
        }}
      />

      {/* Quick POS Modal */}
      <QuickPosModal
        isOpen={isPosOpen}
        onClose={() => setIsPosOpen(false)}
        onSuccess={() => {
          refreshLedger();
        }}
      />

      {/* Global Command Palette */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenPos={() => setIsPosOpen(true)}
      />
    </div>
  );
}
