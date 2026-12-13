"use client";

import React, { useEffect, useState } from "react";
import {
  RotateCcw,
  Plus,
  Download,
  FileText,
  Truck,
  ShoppingBag,
  X,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuickPosModal } from "@/components/pos/QuickPosModal";
import { CommandPaletteModal } from "@/components/dashboard/CommandPaletteModal";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import {
  getReturns,
  createSalesReturn,
  type ReturnRecord,
  type ReturnItemInput,
} from "@/lib/services/returnService";
import { getSales, type SaleRecord } from "@/lib/services/salesService";
import { generateReturnBillPdf } from "@/lib/pdf/generateInvoicePdf";
import { formatCurrency } from "@/lib/utils";

export default function ReturnsPage() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  const [returnsList, setReturnsList] = useState<ReturnRecord[]>([]);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<"ALL" | "SALES_RETURN" | "PURCHASE_RETURN">("ALL");

  // New Sales Return Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSaleId, setSelectedSaleId] = useState("");
  const [returnQuantities, setReturnQuantities] = useState<Record<string, number>>({});
  const [explanation, setExplanation] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [rets, sls] = await Promise.all([getReturns(), getSales()]);
      setReturnsList(rets);
      setSales(sls.filter((s) => s.status === "COMPLETED"));
    } catch (err) {
      console.warn("Failed to load returns:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const selectedSale = sales.find((s) => s.id === selectedSaleId);

  const returnedQtyByProduct = React.useMemo(() => {
    const map = new Map<string, number>();
    if (!selectedSale) return map;
    for (const r of returnsList) {
      if (r.returnType === "SALES_RETURN" && r.referenceId === selectedSale.id) {
        for (const it of r.items || []) {
          map.set(it.productId, (map.get(it.productId) || 0) + (it.quantity || 0));
        }
      }
    }
    return map;
  }, [selectedSale, returnsList]);

  const availableReturnItems = React.useMemo(() => {
    if (!selectedSale) return [];
    return selectedSale.items
      .map((item) => {
        const returned = returnedQtyByProduct.get(item.productId) || 0;
        const remaining = Math.max(0, item.quantity - returned);
        return { ...item, alreadyReturned: returned, remainingQty: remaining };
      })
      .filter((item) => item.remainingQty > 0);
  }, [selectedSale, returnedQtyByProduct]);

  const alreadyReturnedItems = React.useMemo(() => {
    if (!selectedSale) return [];
    return selectedSale.items
      .map((item) => ({
        productId: item.productId,
        productName: item.productName,
        alreadyReturned: returnedQtyByProduct.get(item.productId) || 0,
      }))
      .filter((item) => item.alreadyReturned > 0);
  }, [selectedSale, returnedQtyByProduct]);

  const handleSelectSale = (saleId: string) => {
    setSelectedSaleId(saleId);
    setReturnQuantities({});
    setError(null);
  };

  const handleCreateSalesReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!selectedSale) {
      setError("Please select an invoice.");
      return;
    }

    const chosenItems: ReturnItemInput[] = [];
    for (const item of availableReturnItems) {
      const qty = Number(returnQuantities[item.productId] || 0);
      if (qty > 0) {
        if (qty > item.remainingQty) {
          setError(
            `Return quantity for ${item.productName} cannot exceed available ${item.remainingQty}.`
          );
          return;
        }
        chosenItems.push({
          productId: item.productId,
          productName: item.productName,
          quantity: qty,
          unitPrice: item.unitPrice,
          gstRate: item.gstRate,
          discountAmount: 0,
        });
      }
    }

    if (chosenItems.length === 0) {
      setError("Enter a return quantity for at least 1 product.");
      return;
    }

    setSaving(true);
    try {
      const created = await createSalesReturn({
        saleId: selectedSale.id,
        invoiceNumber: selectedSale.invoiceNumber,
        customerId: selectedSale.customerId,
        customerName: selectedSale.customerName,
        customerGstin: selectedSale.customerGstin,
        items: chosenItems,
        explanation: explanation.trim() || "Customer sales return",
      });

      generateReturnBillPdf(created);
      setIsModalOpen(false);
      setSelectedSaleId("");
      setReturnQuantities({});
      setExplanation("");
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create return bill");
    } finally {
      setSaving(false);
    }
  };

  const filtered = returnsList.filter(
    (r) => filterType === "ALL" || r.returnType === filterType
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-slate-50 to-indigo-50/40 flex">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isOpenMobile={isOpenMobile}
        onCloseMobile={() => setIsOpenMobile(false)}
        currentPath="/returns"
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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-indigo-600 text-white shadow-xs">
                  <RotateCcw className="w-5 h-5" />
                </span>
                <span>Returns & Credit / Debit Notes</span>
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Generate single or multiple partial return bills for sales and defective supplier returns.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>New Sales Return Bill</span>
            </button>
          </div>

          <div className="flex gap-2">
            {(
              [
                { id: "ALL", label: "All Returns" },
                { id: "SALES_RETURN", label: "Sales Returns (Credit Notes)" },
                { id: "PURCHASE_RETURN", label: "Supplier Returns (Debit Notes)" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilterType(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  filterType === t.id
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Return #</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Ref Invoice</th>
                    <th className="py-3 px-4">Party</th>
                    <th className="py-3 px-4">Explanation</th>
                    <th className="py-3 px-4 text-center">Items</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4 text-right">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-10 text-center text-slate-400">
                        Loading return bills...
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        No return bills generated yet.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((r) => {
                      const isSup = r.returnType === "PURCHASE_RETURN";
                      return (
                        <tr key={r.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-bold font-mono text-slate-900">
                            {r.returnNumber}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                isSup
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-indigo-50 text-indigo-700"
                              }`}
                            >
                              {isSup ? (
                                <Truck className="w-3 h-3" />
                              ) : (
                                <ShoppingBag className="w-3 h-3" />
                              )}
                              {isSup ? "Supplier Debit Note" : "Sales Credit Note"}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-700">
                            {r.referenceInvoiceNumber}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-800">
                            {r.partyName}
                          </td>
                          <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                            {r.explanation}
                          </td>
                          <td className="py-3 px-4 text-center font-semibold">
                            {r.items?.length || 0}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                            {formatCurrency(r.grandTotal, true)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => generateReturnBillPdf(r)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[11px] font-semibold"
                            >
                              <Download className="w-3 h-3" />
                              <span>PDF</span>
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

      {/* Create Sales Return Bill Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <form
            onSubmit={handleCreateSalesReturn}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Generate Sales Return Bill (Credit Note)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Select Completed Sale Invoice *
                </label>
                <SelectDropdown
                  value={selectedSaleId}
                  onChange={handleSelectSale}
                  placeholder="Select invoice..."
                  clearLabel="Clear selection"
                  options={sales.map((s) => ({
                    value: s.id,
                    label: `${s.invoiceNumber} — ${s.customerName}`,
                    hint: `Total: ${formatCurrency(s.grandTotal, true)} • ${s.items.length} items`,
                  }))}
                />
              </div>

              {selectedSale && (
                <div className="space-y-3">
                  {alreadyReturnedItems.length > 0 && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1">
                      <p className="font-bold text-amber-800">
                        Already Returned Items:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {alreadyReturnedItems.map((ar) => (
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

                  {availableReturnItems.length === 0 ? (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 text-center">
                      All items from this invoice have already been returned.
                    </div>
                  ) : (
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                          <tr>
                            <th className="py-2 px-3">Available Product</th>
                            <th className="py-2 px-3 text-center">Remaining Qty</th>
                            <th className="py-2 px-3 text-right">Rate</th>
                            <th className="py-2 px-3 text-center">Return Qty</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {availableReturnItems.map((item) => (
                            <tr key={item.productId}>
                              <td className="py-2 px-3 font-semibold text-slate-800">
                                {item.productName}
                              </td>
                              <td className="py-2 px-3 text-center font-semibold text-indigo-700">
                                {item.remainingQty}
                              </td>
                              <td className="py-2 px-3 text-right font-mono">
                                {formatCurrency(item.unitPrice, true)}
                              </td>
                              <td className="py-2 px-3 text-center">
                                <input
                                  type="number"
                                  min="0"
                                  max={item.remainingQty}
                                  value={returnQuantities[item.productId] ?? 0}
                                  onChange={(e) =>
                                    setReturnQuantities((prev) => ({
                                      ...prev,
                                      [item.productId]: Math.max(
                                        0,
                                        Math.min(
                                          item.remainingQty,
                                          Number(e.target.value) || 0
                                        )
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
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Return Reason / Explanation *
                </label>
                <textarea
                  rows={2}
                  required
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="e.g., Customer returned 1 defective unit..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{saving ? "Generating..." : "Generate Return Bill & PDF"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      <QuickPosModal isOpen={isPosOpen} onClose={() => setIsPosOpen(false)} />
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />
    </div>
  );
}
