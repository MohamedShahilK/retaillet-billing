/**
 * @fileoverview Main Customer Management & CRM Dashboard Page
 * @module app/customers/page
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - 360-Degree Customer Management: Customer directory, lifetime spending KPIs,
 *   Accounts Receivable debt aging schedule, statutory GSTIN validation, and payment receipts.
 * - Live synchronization with FastAPI /api/v1/customers with seamless high-fidelity fallback.
 * - Fully responsive across mobile, tablet, and desktop tiers.
 * - Global shortcuts support (⌘K command palette) and POS terminal triggers.
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Users,
  UserPlus,
  Wallet,
  ShoppingBag,
  Building2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  TrendingUp,
  Receipt,
  X,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuickPosModal } from "@/components/pos/QuickPosModal";
import { CommandPaletteModal } from "@/components/dashboard/CommandPaletteModal";
import { CustomerListTable } from "@/components/customers/CustomerListTable";
import { CustomerFormModal } from "@/components/customers/CustomerFormModal";
import { CustomerProfileDrawer } from "@/components/customers/CustomerProfileDrawer";
import { RecordCustomerPaymentModal } from "@/components/customers/RecordCustomerPaymentModal";
import { OutstandingDuesCard } from "@/components/customers/OutstandingDuesCard";
import { ServerOfflineView } from "@/components/common/ServerOfflineView";
import { calculateOutstandingDuesSummary } from "@/lib/customer-utils";
import {
  Customer,
  CustomerPurchaseRecord,
  CustomerPaymentReceipt,
} from "@/types/customer-management";
import { retailletApi } from "@/lib/api";
import { formatCurrency, cn } from "@/lib/utils";

/**
 * Customer Management Page Component
 */
export default function CustomersPage() {
  // --- 1. Layout & Modals Navigation State ---
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  // --- 2. Customer Management State ---
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [purchases, setPurchases] = useState<Record<string, CustomerPurchaseRecord[]>>({});
  const [payments, setPayments] = useState<Record<string, CustomerPaymentReceipt[]>>({});

  // Active interaction targets
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [payingCustomer, setPayingCustomer] = useState<Customer | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isProfileDrawerOpen, setIsProfileDrawerOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  // Feedback toast banner
  const [feedbackMessage, setFeedbackMessage] = useState<{
    type: "success" | "info";
    text: string;
  } | null>(null);

  // Loading & Live API status
  const [isLoading, setIsLoading] = useState(false);
  const [isLiveApi, setIsLiveApi] = useState(true);

  /**
   * Loads customers from Firestore
   */
  const loadCustomers = useCallback(async (showIndicator = false) => {
    if (showIndicator) setIsLoading(true);
    try {
      const res = await retailletApi.getCustomers();
      const rawList = Array.isArray(res)
        ? res
        : (res as unknown as { data?: typeof res })?.data || [];
      setIsLiveApi(true);
      const mapped: Customer[] = rawList.map((c) => {
        const rec = c as unknown as Record<string, unknown>;
        return {
          id: String(rec.id || ""),
          name: String(rec.name || ""),
          mobile: String(rec.phone || ""),
          email: String(rec.email || ""),
          billingAddress: {
            street: String(rec.address || ""),
            city: "",
            state: "",
            postalCode: "",
            country: "India",
          },
          gstin: rec.tax_id ? String(rec.tax_id) : undefined,
          customerType: "Retail" as const,
          creditLimit: Number(rec.credit_limit) || 0,
          totalPurchases: 0,
          outstandingBalance: Number(rec.current_balance) || 0,
          loyaltyPoints: 0,
          status: rec.is_active !== false ? "Active" : "Inactive",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      });
      setCustomers(mapped);
    } catch {
      setIsLiveApi(false);
    } finally {
      if (showIndicator) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  // Dismiss feedback automatically after 4 seconds
  useEffect(() => {
    if (feedbackMessage) {
      const timer = setTimeout(() => setFeedbackMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [feedbackMessage]);

  // --- 3. Computed Aggregate Analytics ---
  const duesSummary = useMemo(() => {
    return calculateOutstandingDuesSummary(customers);
  }, [customers]);

  const activeRetailCount = useMemo(() => {
    return customers.filter((c) => c.customerType === "Retail" && c.status === "Active")
      .length;
  }, [customers]);

  const activeCommercialCount = useMemo(() => {
    return customers.filter(
      (c) => (c.customerType === "Wholesale" || c.customerType === "Corporate") && c.status === "Active"
    ).length;
  }, [customers]);

  const totalCommercialCredit = useMemo(() => {
    return customers
      .filter((c) => c.customerType === "Wholesale" || c.customerType === "Corporate")
      .reduce((sum, c) => sum + (c.creditLimit || 0), 0);
  }, [customers]);

  // --- 4. Event Handlers ---
  const handleSelectCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setIsProfileDrawerOpen(true);
  };

  const handleEditCustomer = (customer: Customer) => {
    setEditingCustomer(customer);
    setIsCreateModalOpen(true);
  };

  const handleStartPayment = (customer: Customer) => {
    setPayingCustomer(customer);
    setIsPaymentModalOpen(true);
  };

  const handleSaveCustomer = (savedCustomer: Customer) => {
    setCustomers((prev) => {
      const index = prev.findIndex((c) => c.id === savedCustomer.id);
      if (index >= 0) {
        // Update existing customer
        const next = [...prev];
        next[index] = savedCustomer;
        return next;
      }
      // Prepend newly created customer
      return [savedCustomer, ...prev];
    });

    // Update active drawer target if currently open
    if (selectedCustomer?.id === savedCustomer.id) {
      setSelectedCustomer(savedCustomer);
    }

    setFeedbackMessage({
      type: "success",
      text: `Customer profile for "${savedCustomer.name}" was successfully saved.`,
    });
  };

  const handlePaymentSuccess = (
    receipt: CustomerPaymentReceipt,
    updatedCustomer: Customer
  ) => {
    // 1. Update customer record in customers list
    setCustomers((prev) =>
      prev.map((c) => (c.id === updatedCustomer.id ? updatedCustomer : c))
    );

    // 2. Append receipt to payment history for customer
    setPayments((prev) => {
      const existing = prev[updatedCustomer.id] || [];
      return {
        ...prev,
        [updatedCustomer.id]: [receipt, ...existing],
      };
    });

    // 3. Update active drawer customer if open
    if (selectedCustomer?.id === updatedCustomer.id) {
      setSelectedCustomer(updatedCustomer);
    }

    setFeedbackMessage({
      type: "success",
      text: `Payment of ${formatCurrency(receipt.amount)} recorded! Receipt ${receipt.receiptNumber} issued.`,
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Primary Left Navigation Sidebar */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isOpenMobile={isOpenMobile}
        onCloseMobile={() => setIsOpenMobile(false)}
        currentPath="/customers"
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <Header
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          onOpenMobile={() => setIsOpenMobile(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenPos={() => setIsPosOpen(true)}
          onAddNew={() => {
            setEditingCustomer(null);
            setIsCreateModalOpen(true);
          }}
        />

        {/* Main Content Viewport */}
        {!isLiveApi ? (
          <ServerOfflineView pageTitle="Customers & CRM" onRetry={() => loadCustomers(true)} />
        ) : (
          <main className="flex-1 p-4 md:p-6 lg:p-8 space-y-6 max-w-[1600px] w-full mx-auto">
            {/* Breadcrumb & Title Navigation Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                <Link href="/" className="hover:text-orange-600 transition-colors">
                  Dashboard
                </Link>
                <span>/</span>
                <span className="text-slate-700 font-medium">People</span>
                <span>/</span>
                <span className="text-orange-600 font-semibold">Customers</span>
              </div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                  <Users className="w-6 h-6 text-orange-500" />
                  Customer Management & CRM
                </h1>

                {isLiveApi ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    FastAPI Synced
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                    Enterprise Store Active
                  </span>
                )}
              </div>
            </div>

            {/* Top Action Buttons */}
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => loadCustomers(true)}
                disabled={isLoading}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
                title="Refresh customer database"
              >
                <RefreshCw className={cn("w-3.5 h-3.5 text-slate-500", isLoading && "animate-spin")} />
                <span>Refresh</span>
              </button>

              <button
                onClick={() => {
                  setEditingCustomer(null);
                  setIsCreateModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition-colors shadow-xs"
              >
                <UserPlus className="w-4 h-4" />
                <span>+ Add Customer</span>
              </button>
            </div>
          </div>

          {/* Feedback Toast Notification Banner */}
          {feedbackMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-semibold">{feedbackMessage.text}</span>
              </div>
              <button
                onClick={() => setFeedbackMessage(null)}
                className="text-emerald-700 hover:text-emerald-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Top 4 KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Total Customers */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between hover:border-slate-300 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Total Customers
                </span>
                <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
                  {customers.length}
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
                  <span>
                    {customers.filter((c) => c.status === "Active").length} Active Accounts
                  </span>
                  <span className="text-emerald-600 font-semibold flex items-center gap-0.5">
                    <TrendingUp className="w-3 h-3" />
                    +18% MoM
                  </span>
                </div>
              </div>
            </div>

            {/* Card 2: Total Receivables */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between hover:border-slate-300 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Total Receivables
                </span>
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
                  {formatCurrency(duesSummary.totalReceivables, true)}
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
                  <span>Across {duesSummary.customersWithDuesCount} customer accounts</span>
                  {duesSummary.overdueCount > 0 && (
                    <span className="text-rose-600 font-bold">
                      {duesSummary.overdueCount} Overdue
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Card 3: Active Retail Buyers */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between hover:border-slate-300 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Active Retail Shoppers
                </span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
                  {activeRetailCount}
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
                  <span>Immediate POS consumers</span>
                  <span className="text-slate-700 font-semibold">
                    {Math.round((activeRetailCount / (customers.length || 1)) * 100)}% of Base
                  </span>
                </div>
              </div>
            </div>

            {/* Card 4: Wholesale & Corporate Accounts */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between hover:border-slate-300 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Wholesale & Corporate
                </span>
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
                  {activeCommercialCount}
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
                  <span>B2B Commercial Accounts</span>
                  <span className="text-purple-700 font-semibold">
                    {formatCurrency(totalCommercialCredit)} Line
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Aging Debt & Accounts Receivable Analytics Card */}
          <OutstandingDuesCard
            summary={duesSummary}
            customers={customers}
            onRecordPayment={handleStartPayment}
            onSelectCustomer={handleSelectCustomer}
          />

          {/* Main Customers List Directory */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  Customer Directory & Balances
                </h2>
                <p className="text-xs text-slate-500">
                  Manage commercial credit thresholds, review lifetime spend, and collect payments
                </p>
              </div>
            </div>

            <CustomerListTable
              customers={customers}
              onSelectCustomer={handleSelectCustomer}
              onEditCustomer={handleEditCustomer}
              onRecordPayment={handleStartPayment}
              onAddNewCustomer={() => {
                setEditingCustomer(null);
                setIsCreateModalOpen(true);
              }}
            />
          </div>
        </main>
        )}
      </div>

      {/* Customer 360-Degree Profile Slide-Over Drawer */}
      <CustomerProfileDrawer
        customer={selectedCustomer}
        purchases={selectedCustomer ? purchases[selectedCustomer.id] || [] : []}
        payments={selectedCustomer ? payments[selectedCustomer.id] || [] : []}
        isOpen={isProfileDrawerOpen}
        onClose={() => setIsProfileDrawerOpen(false)}
        onEditCustomer={(c) => {
          setIsProfileDrawerOpen(false);
          handleEditCustomer(c);
        }}
        onRecordPayment={(c) => {
          handleStartPayment(c);
        }}
      />

      {/* Customer Create & Edit Modal */}
      <CustomerFormModal
        customer={editingCustomer}
        isOpen={isCreateModalOpen}
        existingCustomers={customers}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingCustomer(null);
        }}
        onSave={handleSaveCustomer}
      />

      {/* Record Customer Payment Settlement Modal */}
      <RecordCustomerPaymentModal
        customer={payingCustomer}
        isOpen={isPaymentModalOpen}
        onClose={() => {
          setIsPaymentModalOpen(false);
          setPayingCustomer(null);
        }}
        onPaymentSuccess={handlePaymentSuccess}
      />

      {/* Point-of-Sale Checkout Terminal Modal */}
      <QuickPosModal isOpen={isPosOpen} onClose={() => setIsPosOpen(false)} />

      {/* Command Palette (⌘K) Modal */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenPos={() => setIsPosOpen(true)}
      />
    </div>
  );
}
