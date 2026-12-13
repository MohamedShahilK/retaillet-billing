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
  RotateCcw,
  X,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuickPosModal } from "@/components/pos/QuickPosModal";
import { CommandPaletteModal } from "@/components/dashboard/CommandPaletteModal";
import { getPurchases, type PurchaseRecord } from "@/lib/services/purchaseService";
import {
  createPurchaseReturn,
  getReturns,
  type ReturnItemInput,
  type ReturnRecord,
} from "@/lib/services/returnService";
import { generateReturnBillPdf } from "@/lib/pdf/generateInvoicePdf";
import { formatCurrency } from "@/lib/utils";

export default function PurchasesPage() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);
  const [purchaseReturns, setPurchaseReturns] = useState<ReturnRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modeFilter, setModeFilter] = useState<"ALL" | "SINGLE" | "MULTIPLE">("ALL");

  // Supplier Return (Defect / Debit Note) Modal
  const [returnPurchase, setReturnPurchase] = useState<PurchaseRecord | null>(null);
  const [returnQtys, setReturnQtys] = useState<Record<string, number>>({});
  const [returnExplanation, setReturnExplanation] = useState("");
  const [returning, setReturning] = useState(false);
  const [returnError, setReturnError] = useState<string | null>(null);

  const returnedQtyByProduct = useMemo(() => {
    const map = new Map<string, number>();
    if (!returnPurchase) return map;
    for (const r of purchaseReturns) {
      if (r.returnType === "PURCHASE_RETURN" && r.referenceId === returnPurchase.id) {
        for (const it of r.items || []) {
          map.set(it.productId, (map.get(it.productId) || 0) + (it.quantity || 0));
        }
      }
    }
    return map;
  }, [returnPurchase, purchaseReturns]);

  const availablePurchaseReturnItems = useMemo(() => {
    if (!returnPurchase) return [];
    return (returnPurchase.items || [])
      .map((it) => {
        const ret = returnedQtyByProduct.get(it.productId) || 0;
        const remaining = Math.max(0, it.quantity - ret);
        return { ...it, alreadyReturned: ret, remainingQty: remaining };
      })
      .filter((it) => it.remainingQty > 0);
  }, [returnPurchase, returnedQtyByProduct]);

  const alreadyReturnedPurchaseItems = useMemo(() => {
    if (!returnPurchase) return [];
    return (returnPurchase.items || [])
      .map((it) => ({
        productId: it.productId,
        productName: it.productName,
        alreadyReturned: returnedQtyByProduct.get(it.productId) || 0,
      }))
      .filter((it) => it.alreadyReturned > 0);
  }, [returnPurchase, returnedQtyByProduct]);

  const handleConfirmSupplierReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnPurchase) return;
    setReturnError(null);

    const chosen: ReturnItemInput[] = [];
    for (const it of availablePurchaseReturnItems) {
      const qty = Number(returnQtys[it.productId] || 0);
      if (qty > 0) {
        if (qty > it.remainingQty) {
          setReturnError(
            `Return qty for ${it.productName} cannot exceed available ${it.remainingQty}.`
          );
          return;
        }
        chosen.push({
          productId: it.productId,
          productName: it.productName,
          quantity: qty,
          unitPrice: it.unitCost,
          gstRate: it.gstRate,
        });
      }
    }

    if (chosen.length === 0) {
      setReturnError("Enter a return quantity for at least 1 defective product.");
      return;
    }
    if (!returnExplanation.trim()) {
      setReturnError("Please enter an explanation for returning to supplier.");
      return;
    }

    setReturning(true);
    try {
      const created = await createPurchaseReturn({
        purchaseId: returnPurchase.id,
        purchaseInvoiceNumber: returnPurchase.invoiceNumber,
        supplierId: returnPurchase.supplierId,
        supplierName: returnPurchase.supplierName,
        items: chosen,
        explanation: returnExplanation.trim(),
      });
      generateReturnBillPdf(created);
      setReturnPurchase(null);
      setReturnQtys({});
      setReturnExplanation("");
      await loadPurchases();
    } catch (err: unknown) {
      setReturnError(
        err instanceof Error ? err.message : "Failed to create supplier return"
      );
    } finally {
      setReturning(false);
    }
  };

  const loadPurchases = async () => {
    setLoading(true);
    try {
      const [list, rets] = await Promise.all([getPurchases(), getReturns()]);
      setPurchases(list);
      setPurchaseReturns(rets);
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
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={10} className="py-10 text-center text-slate-400">
                        Loading purchases from Firestore...
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-12 text-center text-slate-400">
                        No purchases found. Click &ldquo;Add Purchase&rdquo; to record stock intake.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((p) => {
                      const isMulti = p.mode === "MULTIPLE";
                      const retMap = new Map<string, number>();
                      for (const r of purchaseReturns) {
                        if (r.returnType === "PURCHASE_RETURN" && r.referenceId === p.id) {
                          for (const it of r.items || []) {
                            retMap.set(it.productId, (retMap.get(it.productId) || 0) + (it.quantity || 0));
                          }
                        }
                      }
                      const hasReturnableItems = (p.items || []).some(
                        (it) => it.quantity - (retMap.get(it.productId) || 0) > 0
                      );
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
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              disabled={!hasReturnableItems}
                              title={
                                hasReturnableItems
                                  ? "Return Products"
                                  : "All items have already been returned"
                              }
                              onClick={() => {
                                setReturnPurchase(p);
                                setReturnQtys({});
                                setReturnExplanation("");
                                setReturnError(null);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 hover:bg-amber-100 disabled:opacity-50 disabled:cursor-not-allowed text-amber-800 border border-amber-200 rounded-lg text-[11px] font-semibold"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Return</span>
                            </button>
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

      {/* Supplier Defect / Return Debit Note Modal */}
      {returnPurchase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <form
            onSubmit={handleConfirmSupplierReturn}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Return to Supplier — {returnPurchase.invoiceNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  Supplier: {returnPurchase.supplierName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReturnPurchase(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {returnError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{returnError}</span>
                </div>
              )}

              {alreadyReturnedPurchaseItems.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1">
                  <p className="font-bold text-amber-800">Already Returned Items:</p>
                  <div className="flex flex-wrap gap-2">
                    {alreadyReturnedPurchaseItems.map((ar) => (
                      <span
                        key={ar.productId}
                        className="px-2 py-0.5 rounded-md bg-white border border-amber-200 text-amber-800 font-medium"
                      >
                        {ar.productName} ({ar.alreadyReturned} returned)
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {availablePurchaseReturnItems.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 text-center">
                  All items from this purchase have already been returned.
                </div>
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-3">Available Product</th>
                        <th className="py-2 px-3 text-center">Remaining Qty</th>
                        <th className="py-2 px-3 text-right">Cost</th>
                        <th className="py-2 px-3 text-center">Return Qty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {availablePurchaseReturnItems.map((it) => (
                        <tr key={it.productId}>
                          <td className="py-2 px-3 font-semibold text-slate-800">
                            {it.productName}
                          </td>
                          <td className="py-2 px-3 text-center font-semibold text-indigo-700">
                            {it.remainingQty}
                          </td>
                          <td className="py-2 px-3 text-right font-mono">
                            {formatCurrency(it.unitCost, true)}
                          </td>
                          <td className="py-2 px-3 text-center">
                            <input
                              type="number"
                              min="0"
                              max={it.remainingQty}
                              value={returnQtys[it.productId] ?? 0}
                              onChange={(e) =>
                                setReturnQtys((prev) => ({
                                  ...prev,
                                  [it.productId]: Math.max(
                                    0,
                                    Math.min(it.remainingQty, Number(e.target.value) || 0)
                                  ),
                                }))
                              }
                              className="w-20 px-2 py-1 text-center bg-slate-50 border border-slate-200 rounded-lg"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Defect / Return Explanation *
                </label>
                <textarea
                  rows={3}
                  required
                  value={returnExplanation}
                  onChange={(e) => setReturnExplanation(e.target.value)}
                  placeholder="Describe the defect, damage, or reason for returning to the supplier..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setReturnPurchase(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={returning || availablePurchaseReturnItems.length === 0}
                className="px-5 py-2 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-xl flex items-center gap-1.5"
              >
                {returning && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>
                  {returning ? "Generating..." : "Confirm Return & Download Debit Note PDF"}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
