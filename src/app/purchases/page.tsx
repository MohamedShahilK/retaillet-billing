"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Plus,
  Search,
  RefreshCw,
  Truck,
  Users,
  IndianRupee,
  Receipt,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuickPosModal } from "@/components/pos/QuickPosModal";
import { CommandPaletteModal } from "@/components/dashboard/CommandPaletteModal";
import { getPurchases, type PurchaseRecord } from "@/lib/services/purchaseService";
import { formatCurrency } from "@/lib/utils";

export default function PurchasesPage() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modeFilter, setModeFilter] = useState<"ALL" | "SINGLE" | "MULTIPLE">("ALL");

  const loadPurchases = async () => {
    setLoading(true);
    try {
      const list = await getPurchases();
      setPurchases(list);
    } catch (err) {
      console.warn("Failed to load purchases:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPurchases();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return purchases.filter((p) => {
      const matchesMode =
        modeFilter === "ALL" || (p.mode || "SINGLE") === modeFilter;
      const matchesSearch =
        !q ||
        p.invoiceNumber?.toLowerCase().includes(q) ||
        p.supplierName?.toLowerCase().includes(q);
      return matchesMode && matchesSearch;
    });
  }, [purchases, search, modeFilter]);

  const kpis = useMemo(() => {
    const totalAmount = purchases.reduce((s, p) => s + (p.grandTotal || 0), 0);
    const totalGst = purchases.reduce((s, p) => s + (p.gstTotal || 0), 0);
    const totalPaid = purchases.reduce((s, p) => s + (p.amountPaid || 0), 0);
    const totalDue = purchases.reduce((s, p) => s + (p.balanceDue || 0), 0);
    return { totalAmount, totalGst, totalPaid, totalDue };
  }, [purchases]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-slate-50 to-indigo-50/40 flex">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isOpenMobile={isOpenMobile}
        onCloseMobile={() => setIsOpenMobile(false)}
        currentPath="/purchases"
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          isCollapsed={isSidebarCollapsed}
          onOpenMobile={() => setIsOpenMobile(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenPos={() => setIsPosOpen(true)}
        />

        <main className="flex-1 p-4 md:p-8 max-w-[1440px] w-full mx-auto space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-indigo-600 text-white shadow-xs">
                  <ShoppingCart className="w-5 h-5" />
                </span>
                <span>Purchases</span>
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Manage single-supplier and multi-supplier stock purchases and supplier payables.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={loadPurchases}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh</span>
              </button>
              <Link
                href="/purchases/new"
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Purchase</span>
              </Link>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Total Purchases</span>
                <IndianRupee className="w-4 h-4 text-indigo-500" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {formatCurrency(kpis.totalAmount, true)}
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Input GST Paid</span>
                <Receipt className="w-4 h-4 text-violet-500" />
              </div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {formatCurrency(kpis.totalGst, true)}
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Amount Paid</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-bold text-emerald-600 mt-1">
                {formatCurrency(kpis.totalPaid, true)}
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>Payables Due</span>
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-2xl font-bold text-amber-600 mt-1">
                {formatCurrency(kpis.totalDue, true)}
              </div>
            </div>
          </div>

          {/* Filters + Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search invoice # or supplier..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center gap-1.5">
                {(["ALL", "SINGLE", "MULTIPLE"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setModeFilter(m)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      modeFilter === m
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {m === "ALL" ? "All" : m === "SINGLE" ? "Single Supplier" : "Multiple Suppliers"}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Invoice #</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Mode</th>
                    <th className="py-3 px-4">Supplier(s)</th>
                    <th className="py-3 px-4 text-center">Items</th>
                    <th className="py-3 px-4 text-right">Subtotal</th>
                    <th className="py-3 px-4 text-right">GST</th>
                    <th className="py-3 px-4 text-right">Grand Total</th>
                    <th className="py-3 px-4 text-right">Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="py-10 text-center text-slate-400">
                        Loading purchases from Firestore...
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        No purchases found. Click &ldquo;Add Purchase&rdquo; to record stock intake.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((p) => {
                      const isMulti = p.mode === "MULTIPLE";
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-bold text-slate-900 font-mono">
                            {p.invoiceNumber}
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {p.purchaseDate || "-"}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                isMulti
                                  ? "bg-violet-50 text-violet-700"
                                  : "bg-indigo-50 text-indigo-700"
                              }`}
                            >
                              {isMulti ? (
                                <Users className="w-3 h-3" />
                              ) : (
                                <Truck className="w-3 h-3" />
                              )}
                              {isMulti ? "Multiple" : "Single"}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-800 max-w-xs truncate">
                            {p.supplierName || "-"}
                          </td>
                          <td className="py-3 px-4 text-center font-semibold">
                            {p.items?.length || 0}
                          </td>
                          <td className="py-3 px-4 text-right font-mono">
                            {formatCurrency(p.subtotal, true)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-slate-600">
                            {formatCurrency(p.gstTotal, true)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                            {formatCurrency(p.grandTotal, true)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-semibold text-amber-600">
                            {formatCurrency(p.balanceDue, true)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>

      <QuickPosModal isOpen={isPosOpen} onClose={() => setIsPosOpen(false)} />
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />
    </div>
  );
}
