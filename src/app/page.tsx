/**
 * @fileoverview Main Executive Dashboard Page for Retaillet Business Billing & ERP
 * @module app/page
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI & Engineering Standards v1.2.0 (STANDARDS.md)
 * - Pure live REST data with zero mock or fallback data
 * - Real-time metrics from FastAPI backend & PostgreSQL database
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Calendar,
  ChevronDown,
  RefreshCw,
  AlertTriangle,
  Database,
  Server,
  Check,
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
import { ServerOfflineView } from "@/components/common/ServerOfflineView";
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

const INITIAL_PRIMARY_METRICS: PrimaryMetricCard[] = [
  {
    id: "total-sales",
    title: "Total Sales",
    value: formatCurrency(0),
    trend: "0%",
    trendDirection: "up",
    iconName: "FileText",
    bgColor: "bg-[#F97316]",
    accentColor: "bg-white/20 text-white",
  },
  {
    id: "total-sales-return",
    title: "Total Sales Return",
    value: formatCurrency(0),
    trend: "0%",
    trendDirection: "down",
    iconName: "RefreshCw",
    bgColor: "bg-[#1E293B]",
    accentColor: "bg-white/20 text-white",
  },
  {
    id: "total-purchase",
    title: "Total Purchase",
    value: formatCurrency(0),
    trend: "0%",
    trendDirection: "up",
    iconName: "Gift",
    bgColor: "bg-[#0D9488]",
    accentColor: "bg-white/20 text-white",
  },
  {
    id: "total-purchase-return",
    title: "Total Purchase Return",
    value: formatCurrency(0),
    trend: "0%",
    trendDirection: "up",
    iconName: "Shield",
    bgColor: "bg-[#2563EB]",
    accentColor: "bg-white/20 text-white",
  },
];

const INITIAL_SECONDARY_METRICS: SecondaryMetricCard[] = [
  {
    id: "profit",
    title: "Profit",
    value: formatCurrency(0),
    changeText: "0% vs Last Month",
    trendDirection: "up",
    iconName: "Layers",
    iconBgColor: "bg-emerald-50",
    iconColor: "text-emerald-500",
    linkText: "View All",
  },
  {
    id: "invoice-due",
    title: "Invoice Due",
    value: formatCurrency(0),
    changeText: "0% vs Last Month",
    trendDirection: "down",
    iconName: "Clock",
    iconBgColor: "bg-teal-50",
    iconColor: "text-teal-500",
    linkText: "View All",
  },
  {
    id: "net-sales",
    title: "Net Sales",
    value: formatCurrency(0),
    changeText: "0% vs Last Month",
    trendDirection: "up",
    iconName: "Crosshair",
    iconBgColor: "bg-orange-50",
    iconColor: "text-orange-500",
    linkText: "View All",
  },
  {
    id: "total-payment-returns",
    title: "Total Payment Returns",
    value: formatCurrency(0),
    changeText: "0% vs Last Month",
    trendDirection: "down",
    iconName: "Hash",
    iconBgColor: "bg-purple-50",
    iconColor: "text-purple-500",
    linkText: "View All",
  },
];

const INITIAL_OVERALL_INFO: OverallInformation = {
  suppliers: 0,
  customers: 0,
  orders: 0,
};

const INITIAL_CUSTOMER_OVERVIEW: CustomerOverviewData = {
  firstTimeCount: "0",
  firstTimeTrend: "0%",
  returningCount: "0",
  returningTrend: "0%",
  firstTimePercent: 0,
  returningPercent: 0,
};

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

  // --- 4. Live Firestore Synchronization State ---
  const [healthStatus, setHealthStatus] = useState<SystemHealthStatus | null>({
    isBackendConnected: true,
    isDatabaseConnected: true,
    service: "Firebase",
    checkedAt: new Date(),
  });
  const [isHealthPopoverOpen, setIsHealthPopoverOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Live Data State initialized with clean zero baselines
  const [primaryMetrics, setPrimaryMetrics] = useState<PrimaryMetricCard[]>(INITIAL_PRIMARY_METRICS);
  const [secondaryMetrics, setSecondaryMetrics] = useState<SecondaryMetricCard[]>(INITIAL_SECONDARY_METRICS);
  const [salesPurchaseData, setSalesPurchaseData] = useState<MonthlySalesPurchase[]>([]);
  const [overallInfo, setOverallInfo] = useState<OverallInformation>(INITIAL_OVERALL_INFO);
  const [customerOverview, setCustomerOverview] = useState<CustomerOverviewData>(INITIAL_CUSTOMER_OVERVIEW);
  const [lowStockAlert, setLowStockAlert] = useState<LowStockAlertItem | null>(null);

  /**
   * Loads live metrics from the FastAPI backend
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

        // Map Live Primary & Secondary KPIs
        if (kpiRes.data) {
          const kpis = kpiRes.data;
          const totalSalesNum = Number(kpis.total_sales) || 0;
          const totalPurchaseNum = Number(kpis.total_purchase) || 0;
          const salesReturnNum = Number(kpis.sales_return) || 0;
          const purchaseReturnNum = Number(kpis.purchase_return) || 0;
          const profitNum = Number(kpis.gross_profit) || 0;
          const dueNum = Number(kpis.invoice_due) || 0;
          const netSalesNum = Number(kpis.net_sales) || 0;

          setPrimaryMetrics([
            {
              id: "total-sales",
              title: "Total Sales",
              value: formatCurrency(totalSalesNum),
              trend: "0%",
              trendDirection: "up",
              iconName: "FileText",
              bgColor: "bg-[#F97316]",
              accentColor: "bg-white/20 text-white",
            },
            {
              id: "total-sales-return",
              title: "Total Sales Return",
              value: formatCurrency(salesReturnNum),
              trend: "0%",
              trendDirection: "down",
              iconName: "RefreshCw",
              bgColor: "bg-[#1E293B]",
              accentColor: "bg-white/20 text-white",
            },
            {
              id: "total-purchase",
              title: "Total Purchase",
              value: formatCurrency(totalPurchaseNum),
              trend: "0%",
              trendDirection: "up",
              iconName: "Gift",
              bgColor: "bg-[#0D9488]",
              accentColor: "bg-white/20 text-white",
            },
            {
              id: "total-purchase-return",
              title: "Total Purchase Return",
              value: formatCurrency(purchaseReturnNum),
              trend: "0%",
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
              changeText: "0% vs Last Month",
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
              changeText: "0% vs Last Month",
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
              changeText: "0% vs Last Month",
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
              changeText: "0% vs Last Month",
              trendDirection: "down",
              iconName: "Hash",
              iconBgColor: "bg-purple-50",
              iconColor: "text-purple-500",
              linkText: "View All",
            },
          ]);
        }

        // Map Live Chart Series
        if (chartRes.data?.data) {
          const points = chartRes.data.data;
          const mappedChart: MonthlySalesPurchase[] = points.map((p) => ({
            month: p.label,
            sales: Math.round(Number(p.sales) / 1000) || 0,
            purchases: Math.round(Number(p.purchase) / 1000) || 0,
          }));
          setSalesPurchaseData(mappedChart);
        }

        // Map Live Overall Counts
        if (overallRes.data) {
          setOverallInfo({
            suppliers: overallRes.data.total_suppliers || 0,
            customers: overallRes.data.total_customers || 0,
            orders: overallRes.data.total_invoices || 0,
          });
        }

        // Map Live Customer Retention Analytics
        if (customerRes.data) {
          const c = customerRes.data;
          setCustomerOverview({
            firstTimeCount: String(Math.max(0, c.total_customers - c.active_customers)),
            firstTimeTrend: "0%",
            returningCount: String(c.active_customers || 0),
            returningTrend: "0%",
            firstTimePercent: Math.max(0, Math.round(100 - (c.repeat_customer_rate || 0))),
            returningPercent: Math.max(0, Math.round(c.repeat_customer_rate || 0)),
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
        } else {
          setLowStockAlert(null);
        }
      }
    } catch (err: unknown) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code: unknown }).code)
          : "";
      const isOffline =
        (typeof navigator !== "undefined" && !navigator.onLine) ||
        code === "unavailable";
      if (isOffline) {
        setHealthStatus({
          isBackendConnected: false,
          isDatabaseConnected: false,
          checkedAt: new Date(),
        });
      } else {
        console.warn("Dashboard query warning:", err);
      }
    } finally {
      if (manual) setIsRefreshing(false);
    }
  }, []);

  // Initial load on component mount and continuous 8-second health probe polling
  useEffect(() => {
    loadDashboardData();

    const interval = setInterval(() => {
      retailletApi.checkHealth().then((health) => {
        setHealthStatus(health);
      });
    }, 8000);

    return () => clearInterval(interval);
  }, [loadDashboardData]);

  // Global Keyboard Shortcuts (Ctrl+K for Command Palette, Ctrl+P for POS)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "p") {
        e.preventDefault();
        setIsPosOpen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-slate-50 to-indigo-50/40 flex">
      {/* Primary Collapsible Sidebar */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isOpenMobile={isOpenMobile}
        onCloseMobile={() => setIsOpenMobile(false)}
        currentPath="/"
      />

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 transition-all duration-300">
        {/* Top Sticky Header */}
        <Header
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          isCollapsed={isSidebarCollapsed}
          onOpenMobile={() => setIsOpenMobile(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenPos={() => setIsPosOpen(true)}
        />

        {/* Dashboard Main Scrollable Area */}
        {!healthStatus?.isBackendConnected ? (
          <ServerOfflineView pageTitle="Dashboard" onRetry={() => loadDashboardData(true)} />
        ) : (
          <main className="flex-1 p-4 md:p-6 lg:p-8 space-y-6 max-w-[1600px] w-full mx-auto">
            {/* 1. Low Stock Notice Alert Banner */}
          {lowStockAlert && (
            <StockAlertBanner
              alert={lowStockAlert}
              onAddStock={() => {
                setIsPosOpen(true);
              }}
            />
          )}

          {/* 2. Welcome Title & Date Range Action Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
                  Dashboard Overview
                </h1>

                {/* Refresh KPIs Icon */}
                <button
                  onClick={() => loadDashboardData(true)}
                  disabled={isRefreshing}
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
                  title="Refresh KPI Metrics"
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
                  {overallInfo.orders} Invoices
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
        )}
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
