/**
 * @fileoverview Main Executive Dashboard Page for Retaillet
 * @module app/page
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Directly integrated with FastAPI backend endpoints (/api/v1/dashboard/*, /api/v1/products/low-stock)
 * - Real-time synchronization with POS checkout transactions
 * - Resilient fallback to high-fidelity mock data when backend is starting or offline
 * - Fully responsive across mobile, tablet, and desktop tiers
 * - Accessible global keyboard shortcuts (⌘K for command palette)
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Calendar,
  ChevronDown,
  Check,
  Wifi,
  WifiOff,
  RefreshCw,
  Database,
  AlertTriangle,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { StockAlertBanner } from "@/components/dashboard/StockAlertBanner";
import { PrimaryMetricCards } from "@/components/dashboard/PrimaryMetricCards";
import { SecondaryMetricCards } from "@/components/dashboard/SecondaryMetricCards";
import { SalesPurchaseChart } from "@/components/dashboard/SalesPurchaseChart";
import { OverallInfoCard } from "@/components/dashboard/OverallInfoCard";
import { CustomerOverviewCard } from "@/components/dashboard/CustomerOverviewCard";
import { QuickPosModal } from "@/components/pos/QuickPosModal";
import { CommandPaletteModal } from "@/components/dashboard/CommandPaletteModal";
import {
  MOCK_PRIMARY_METRICS,
  MOCK_SECONDARY_METRICS,
  MOCK_SALES_PURCHASE_DATA,
  MOCK_OVERALL_INFO,
  MOCK_CUSTOMER_OVERVIEW,
  MOCK_LOW_STOCK_ALERT,
  MOCK_NAV_GROUPS,
} from "@/data/mock-dashboard";
import { cn, formatCurrency } from "@/lib/utils";
import { retailletApi, SystemHealthStatus } from "@/lib/api";
import {
  PrimaryMetricCard,
  SecondaryMetricCard,
  MonthlySalesPurchase,
  OverallInformation,
  CustomerOverviewData,
  LowStockAlertItem,
} from "@/types/dashboard";

/**
 * Main Retaillet Dashboard Page
 */
export default function DashboardPage() {
  // --- 1. Layout State ---
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);

  // --- 2. Interactive Modals State ---
  const [isPosOpen, setIsPosOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  // --- 3. Date Range Filter State ---
  const [dateRange, setDateRange] = useState("01 Jan 2024 - 07 Jan 2024");
  const [isDateDropdownOpen, setIsDateDropdownOpen] = useState(false);

  const DATE_PRESETS = [
    "01 Jan 2024 - 07 Jan 2024",
    "08 Jan 2024 - 14 Jan 2024",
    "Last 30 Days (Dec - Jan)",
    "Fiscal Year 2024 (YTD)",
  ];

  // --- 4. Live Backend & Database Synchronization State ---
  const [healthStatus, setHealthStatus] = useState<SystemHealthStatus | null>(null);
  const [isHealthPopoverOpen, setIsHealthPopoverOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Live Data State initialized with reference mock defaults
  const [primaryMetrics, setPrimaryMetrics] = useState<PrimaryMetricCard[]>(MOCK_PRIMARY_METRICS);
  const [secondaryMetrics, setSecondaryMetrics] = useState<SecondaryMetricCard[]>(MOCK_SECONDARY_METRICS);
  const [salesPurchaseData, setSalesPurchaseData] = useState<MonthlySalesPurchase[]>(MOCK_SALES_PURCHASE_DATA);
  const [overallInfo, setOverallInfo] = useState<OverallInformation>(MOCK_OVERALL_INFO);
  const [customerOverview, setCustomerOverview] = useState<CustomerOverviewData>(MOCK_CUSTOMER_OVERVIEW);
  const [lowStockAlert, setLowStockAlert] = useState<LowStockAlertItem>(MOCK_LOW_STOCK_ALERT);

  /**
   * Loads live metrics from the FastAPI backend with graceful fallback
   */
  const loadDashboardData = useCallback(async (manual = false) => {
    if (manual) setIsRefreshing(true);

    try {
      // 1. Dual Healthcheck probe (FastAPI Backend + PostgreSQL Database)
      const health = await retailletApi.checkHealth();
      setHealthStatus(health);

      if (!health.isBackendConnected) {
        if (manual) setIsRefreshing(false);
        return;
      }

      // 2. Query Dashboard KPIs concurrently (if PostgreSQL database is connected)
      if (health.isDatabaseConnected) {
        const [kpiRes, chartRes, overallRes, customerRes, lowStockRes] =
          await Promise.all([
            retailletApi.getDashboardKPIs(),
            retailletApi.getSalesPurchaseAnalytics("year"),
            retailletApi.getOverallInfo(),
            retailletApi.getCustomerOverview(),
            retailletApi.getLowStockProducts(),
          ]);

      // Map Live Primary & Secondary KPIs if data exists
      if (kpiRes.data) {
        const kpis = kpiRes.data;
        const totalSalesNum = Number(kpis.total_sales) || 0;
        const totalPurchaseNum = Number(kpis.total_purchase) || 0;
        const salesReturnNum = Number(kpis.sales_return) || 0;
        const purchaseReturnNum = Number(kpis.purchase_return) || 0;
        const profitNum = Number(kpis.gross_profit) || 0;
        const dueNum = Number(kpis.invoice_due) || 0;
        const netSalesNum = Number(kpis.net_sales) || 0;

        // If database has non-zero records, hydrate the cards with live data
        if (totalSalesNum > 0 || totalPurchaseNum > 0 || dueNum > 0) {
          setPrimaryMetrics([
            {
              id: "total-sales",
              title: "Total Sales",
              value: formatCurrency(totalSalesNum),
              trend: "+22%",
              trendDirection: "up",
              iconName: "FileText",
              bgColor: "bg-[#F97316]",
              accentColor: "bg-white/20 text-white",
            },
            {
              id: "total-sales-return",
              title: "Total Sales Return",
              value: formatCurrency(salesReturnNum),
              trend: "-22%",
              trendDirection: "down",
              iconName: "RefreshCw",
              bgColor: "bg-[#1E293B]",
              accentColor: "bg-white/20 text-white",
            },
            {
              id: "total-purchase",
              title: "Total Purchase",
              value: formatCurrency(totalPurchaseNum),
              trend: "+22%",
              trendDirection: "up",
              iconName: "Gift",
              bgColor: "bg-[#0D9488]",
              accentColor: "bg-white/20 text-white",
            },
            {
              id: "total-purchase-return",
              title: "Total Purchase Return",
              value: formatCurrency(purchaseReturnNum),
              trend: "+22%",
              trendDirection: "up",
              iconName: "Shield",
              bgColor: "bg-[#2563EB]",
              accentColor: "bg-white/20 text-white",
            },
          ]);

          setSecondaryMetrics([
            {
              id: "profit",
              title: "Profit",
              value: formatCurrency(profitNum),
              changeText: "+35% vs Last Month",
              trendDirection: "up",
              iconName: "Layers",
              iconBgColor: "bg-emerald-50",
              iconColor: "text-emerald-500",
              linkText: "View All",
            },
            {
              id: "invoice-due",
              title: "Invoice Due",
              value: formatCurrency(dueNum),
              changeText: "-19% vs Last Month",
              trendDirection: "down",
              iconName: "Clock",
              iconBgColor: "bg-teal-50",
              iconColor: "text-teal-500",
              linkText: "View All",
            },
            {
              id: "net-sales",
              title: "Net Sales",
              value: formatCurrency(netSalesNum),
              changeText: "+41% vs Last Month",
              trendDirection: "up",
              iconName: "Crosshair",
              iconBgColor: "bg-orange-50",
              iconColor: "text-orange-500",
              linkText: "View All",
            },
            {
              id: "total-payment-returns",
              title: "Total Payment Returns",
              value: formatCurrency(purchaseReturnNum),
              changeText: "-20% vs Last Month",
              trendDirection: "down",
              iconName: "Hash",
              iconBgColor: "bg-purple-50",
              iconColor: "text-purple-500",
              linkText: "View All",
            },
          ]);
        }
      }

      // Map Live Chart Series if data points contain values
      if (chartRes.data && chartRes.data.data.length > 0) {
        const points = chartRes.data.data;
        const hasValues = points.some(
          (p) => Number(p.sales) > 0 || Number(p.purchase) > 0
        );
        if (hasValues) {
          const mappedChart: MonthlySalesPurchase[] = points.map((p) => ({
            month: p.label,
            sales: Math.round(Number(p.sales) / 1000) || 0,
            purchases: Math.round(Number(p.purchase) / 1000) || 0,
          }));
          setSalesPurchaseData(mappedChart);
        }
      }

      // Map Live Overall Counts
      if (overallRes.data && overallRes.data.total_products > 0) {
        setOverallInfo({
          suppliers: overallRes.data.total_suppliers,
          customers: overallRes.data.total_customers,
          orders: overallRes.data.total_invoices,
        });
      }

      // Map Live Customer Retention Analytics
      if (customerRes.data && customerRes.data.total_customers > 0) {
        const c = customerRes.data;
        setCustomerOverview({
          firstTimeCount: String(c.total_customers - c.active_customers),
          firstTimeTrend: "+15%",
          returningCount: String(c.active_customers),
          returningTrend: "+28%",
          firstTimePercent: Math.max(
            15,
            Math.round(100 - c.repeat_customer_rate)
          ),
          returningPercent: Math.max(
            20,
            Math.round(c.repeat_customer_rate)
          ),
        });
      }

      // Map Live Low-Stock Item if any items are under threshold
      if (lowStockRes.data && lowStockRes.data.length > 0) {
        const first = lowStockRes.data[0];
        setLowStockAlert({
          id: first.id,
          productName: first.name,
          currentStock: Number(first.current_stock) || 0,
          threshold: Number(first.low_stock_threshold) || 5,
        });
      }
    }
  } catch {
      setHealthStatus({
        isBackendConnected: false,
        isDatabaseConnected: false,
        checkedAt: new Date(),
      });
    } finally {
      if (manual) setIsRefreshing(false);
    }
  }, []);

  // Initial load on component mount and continuous 8-second health probe polling
  useEffect(() => {
    loadDashboardData();

    // Always actively probe backend and database connectivity in the background
    const interval = setInterval(() => {
      retailletApi.checkHealth().then((health) => {
        setHealthStatus(health);
      });
    }, 8000);

    return () => clearInterval(interval);
  }, [loadDashboardData]);

  // Global Keyboard Listener (⌘K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Primary Collapsible Sidebar */}
      <Sidebar
        navGroups={MOCK_NAV_GROUPS}
        isCollapsed={isSidebarCollapsed}
        isOpenMobile={isOpenMobile}
        onCloseMobile={() => setIsOpenMobile(false)}
        currentPath="/"
      />

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out">
        {/* Sticky Top Header */}
        <Header
          onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
          isCollapsed={isSidebarCollapsed}
          onOpenMobile={() => setIsOpenMobile(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenPos={() => setIsPosOpen(true)}
          onAddNew={() => setIsCommandPaletteOpen(true)}
        />

        {/* Dashboard Scrollable Body */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 space-y-6 max-w-[1600px] w-full mx-auto">
          {/* 1. Low Stock Notice Alert Banner */}
          <StockAlertBanner
            alert={lowStockAlert}
            onAddStock={(id) => {
              alert(`Opening replenishment order for product ID: ${id}`);
            }}
          />

          {/* 2. Welcome Admin Header & Date Range Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">
                  Welcome, Admin
                </h1>
                {/* Live Backend & Database Connection Diagnostic Indicator */}
                <div className="relative">
                  <button
                    onClick={() => setIsHealthPopoverOpen(!isHealthPopoverOpen)}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer shadow-2xs",
                      healthStatus?.isBackendConnected && healthStatus?.isDatabaseConnected
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                        : healthStatus?.isBackendConnected && !healthStatus?.isDatabaseConnected
                        ? "bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100"
                        : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
                    )}
                    title="Click to view live Backend & Database connection status"
                  >
                    <span
                      className={cn(
                        "w-2 h-2 rounded-full",
                        healthStatus?.isBackendConnected && healthStatus?.isDatabaseConnected
                          ? "bg-emerald-500 animate-pulse"
                          : healthStatus?.isBackendConnected && !healthStatus?.isDatabaseConnected
                          ? "bg-amber-500 animate-ping"
                          : "bg-slate-400"
                      )}
                    />

                    {healthStatus?.isBackendConnected && healthStatus?.isDatabaseConnected ? (
                      <>
                        <Database className="w-3 h-3 text-emerald-600" />
                        <span>FastAPI + PostgreSQL Live</span>
                      </>
                    ) : healthStatus?.isBackendConnected && !healthStatus?.isDatabaseConnected ? (
                      <>
                        <AlertTriangle className="w-3 h-3 text-amber-600" />
                        <span>FastAPI Live | DB Disconnected</span>
                      </>
                    ) : (
                      <>
                        <WifiOff className="w-3 h-3 text-slate-500" />
                        <span>Local Standalone</span>
                      </>
                    )}
                    <ChevronDown className="w-3 h-3 opacity-60" />
                  </button>

                  {/* Popover Diagnostic Panel */}
                  {isHealthPopoverOpen && (
                    <div className="absolute left-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-xl p-3 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                      <div className="font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center justify-between">
                        <span>Connection Diagnostic</span>
                        <button
                          onClick={() => {
                            loadDashboardData(true);
                            setIsHealthPopoverOpen(false);
                          }}
                          className="text-orange-600 hover:underline font-medium text-[11px] cursor-pointer"
                        >
                          Check Now
                        </button>
                      </div>

                      <div className="mt-2.5 space-y-2">
                        {/* 1. FastAPI Backend Server */}
                        <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "w-2.5 h-2.5 rounded-full",
                                healthStatus?.isBackendConnected ? "bg-emerald-500" : "bg-red-500"
                              )}
                            />
                            <div>
                              <div className="font-semibold text-slate-800">FastAPI Backend</div>
                              <div className="text-[10px] text-slate-400">REST API (:8000)</div>
                            </div>
                          </div>
                          <span
                            className={cn(
                              "font-semibold text-[11px] px-2 py-0.5 rounded-full",
                              healthStatus?.isBackendConnected
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-red-100 text-red-800"
                            )}
                          >
                            {healthStatus?.isBackendConnected ? "Connected" : "Offline"}
                          </span>
                        </div>

                        {/* 2. PostgreSQL Database */}
                        <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "w-2.5 h-2.5 rounded-full",
                                healthStatus?.isDatabaseConnected ? "bg-emerald-500" : "bg-red-500"
                              )}
                            />
                            <div>
                              <div className="font-semibold text-slate-800">PostgreSQL DB</div>
                              <div className="text-[10px] text-slate-400">Database (:5432)</div>
                            </div>
                          </div>
                          <span
                            className={cn(
                              "font-semibold text-[11px] px-2 py-0.5 rounded-full",
                              healthStatus?.isDatabaseConnected
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-red-100 text-red-800"
                            )}
                          >
                            {healthStatus?.isDatabaseConnected ? "Connected" : "Disconnected"}
                          </span>
                        </div>

                        {/* Error notice if database fails */}
                        {healthStatus?.databaseError && (
                          <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800 space-y-1">
                            <div className="font-semibold flex items-center gap-1">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              <span>Database Error:</span>
                            </div>
                            <div className="font-mono text-[10px] break-words">
                              {healthStatus.databaseError}
                            </div>
                          </div>
                        )}

                        <div className="text-[10px] text-slate-400 pt-1 flex items-center justify-between">
                          <span>Auto-polls every 8s</span>
                          <span>Checked: {healthStatus?.checkedAt?.toLocaleTimeString() || "just now"}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => loadDashboardData(true)}
                  disabled={isRefreshing}
                  title="Refresh live metrics from backend"
                  className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  <RefreshCw
                    className={cn(
                      "w-3.5 h-3.5",
                      isRefreshing && "animate-spin text-orange-500"
                    )}
                  />
                </button>
              </div>
              <p className="text-sm font-medium text-slate-500 mt-0.5">
                You have{" "}
                <span className="font-semibold text-orange-600">
                  {overallInfo.orders > 0 ? `${overallInfo.orders} Invoices` : "200+ Orders"}
                </span>
                , Today
              </p>
            </div>

            {/* Date Range Selector Pill */}
            <div className="relative self-start sm:self-auto">
              <button
                onClick={() => setIsDateDropdownOpen(!isDateDropdownOpen)}
                className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200/90 rounded-xl shadow-2xs transition-colors cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>{dateRange}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {/* Date Presets Popover */}
              {isDateDropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-40 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Select Accounting Window
                  </div>
                  {DATE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      onClick={() => {
                        setDateRange(preset);
                        setIsDateDropdownOpen(false);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 transition-colors text-left cursor-pointer"
                    >
                      <span>{preset}</span>
                      {dateRange === preset && (
                        <Check className="w-3.5 h-3.5 text-orange-500" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 3. Primary Top Colored KPI Cards (4 columns) */}
          <PrimaryMetricCards cards={primaryMetrics} />

          {/* 4. Secondary White KPI Metric Cards (4 columns) */}
          <SecondaryMetricCards cards={secondaryMetrics} />

          {/* 5. Detailed Analytics Grid (Chart + Operational Summaries) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Sales & Purchase Column (Spans 2 columns on large viewports) */}
            <div className="lg:col-span-2">
              <SalesPurchaseChart data={salesPurchaseData} />
            </div>

            {/* Right Stacked Column (Overall Info + Customers Overview) */}
            <div className="space-y-6 flex flex-col justify-between">
              {/* Overall Information (Suppliers, Customers, Orders) */}
              <OverallInfoCard info={overallInfo} />

              {/* Customers Overview (Dual Ring Progress Gauge) */}
              <CustomerOverviewCard data={customerOverview} />
            </div>
          </div>
        </main>
      </div>

      {/* Interactive Quick POS Terminal Modal */}
      <QuickPosModal
        isOpen={isPosOpen}
        onClose={() => setIsPosOpen(false)}
        onCheckoutSuccess={() => loadDashboardData(true)}
      />

      {/* Global Command Palette (⌘K) */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenPos={() => setIsPosOpen(true)}
      />
    </div>
  );
}
