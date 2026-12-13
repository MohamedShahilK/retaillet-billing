"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ShoppingCart,
  Truck,
  Users,
  Plus,
  Trash2,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuickPosModal } from "@/components/pos/QuickPosModal";
import { CommandPaletteModal } from "@/components/dashboard/CommandPaletteModal";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { getProducts, createProduct } from "@/lib/services/productService";
import { getSuppliers, type SupplierRecord } from "@/lib/services/supplierService";
import { createPurchase } from "@/lib/services/purchaseService";
import { formatCurrency } from "@/lib/utils";

interface PurchaseLineRow {
  productId: string;
  productName: string;
  quantity: number;
  unitCost: number;
  gstRate: number;
  supplierId: string;
  supplierName: string;
}

export default function NewPurchasePage() {
  const router = useRouter();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  const [mode, setMode] = useState<"SINGLE" | "MULTIPLE">("SINGLE");
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [products, setProducts] = useState<
    Array<{ id: string; name: string; costPrice: number; taxRate: number; stock: number }>
  >([]);
  const [loadingLists, setLoadingLists] = useState(true);

  // Header fields
  const [singleSupplierId, setSingleSupplierId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState(
    `PUR-${new Date().getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`
  );
  const [purchaseDate, setPurchaseDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [amountPaid, setAmountPaid] = useState("0");
  const [notes, setNotes] = useState("");

  // Item builder
  const [selectedProductId, setSelectedProductId] = useState("");
  const [rowSupplierId, setRowSupplierId] = useState("");
  const [rowQty, setRowQty] = useState("1");
  const [rowCost, setRowCost] = useState("");
  const [rowGst, setRowGst] = useState("");
  const [singleItems, setSingleItems] = useState<PurchaseLineRow[]>([]);
  const [multipleItems, setMultipleItems] = useState<PurchaseLineRow[]>([]);

  const items = mode === "SINGLE" ? singleItems : multipleItems;
  const setItems = mode === "SINGLE" ? setSingleItems : setMultipleItems;

  const handleModeChange = (nextMode: "SINGLE" | "MULTIPLE") => {
    setMode(nextMode);
    setSelectedProductId("");
    setRowSupplierId("");
    setRowQty("1");
    setRowCost("");
    setRowGst("");
    setError(null);
  };

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Quick-Create Product Modal State
  const [isNewProdOpen, setIsNewProdOpen] = useState(false);
  const [newProdName, setNewProdName] = useState("");
  const [newProdCost, setNewProdCost] = useState("");
  const [newProdSell, setNewProdSell] = useState("");
  const [newProdGst, setNewProdGst] = useState("18");
  const [creatingProd, setCreatingProd] = useState(false);

  useEffect(() => {
    setLoadingLists(true);
    Promise.all([getSuppliers(), getProducts()])
      .then(([sups, prods]) => {
        setSuppliers(sups);
        setProducts(
          prods.map((p) => {
            const raw = p as unknown as Record<string, unknown>;
            return {
              id: p.id,
              name: p.name,
              costPrice: Number(raw.purchasePrice ?? raw.costPrice ?? raw.cost_price ?? 0),
              taxRate: Number(raw.taxRate ?? raw.tax_rate ?? 0),
              stock: Number(raw.currentStock ?? raw.stockQuantity ?? raw.current_stock ?? 0),
            };
          })
        );
      })
      .catch(() => {})
      .finally(() => setLoadingLists(false));
  }, []);

  const refreshProducts = async () => {
    const prods = await getProducts();
    setProducts(
      prods.map((p) => {
        const raw = p as unknown as Record<string, unknown>;
        return {
          id: p.id,
          name: p.name,
          costPrice: Number(raw.purchasePrice ?? raw.costPrice ?? raw.cost_price ?? 0),
          taxRate: Number(raw.taxRate ?? raw.tax_rate ?? 0),
          stock: Number(raw.currentStock ?? raw.stockQuantity ?? raw.current_stock ?? 0),
        };
      })
    );
  };

  const handleCreateQuickProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim()) return;
    const activeSupId = mode === "SINGLE" ? singleSupplierId : rowSupplierId;
    const sup = suppliers.find((s) => s.id === activeSupId);
    setCreatingProd(true);
    try {
      const costVal = Number(newProdCost) || 0;
      const sellVal = Number(newProdSell) || costVal;
      const gstVal = Number(newProdGst) || 0;
      const newId = await createProduct({
        name: newProdName.trim(),
        sku: "",
        barcode: "",
        category: { id: "", name: "", code: "", isActive: true },
        brand: { id: "", name: "", code: "", isActive: true },
        unit: { id: "qty", name: "Quantity", shortCode: "qty", allowDecimals: false, isActive: true },
        purchasePrice: costVal,
        sellingPrice: sellVal,
        costPrice: costVal,
        taxRate: gstVal as 0 | 5 | 12 | 18 | 28,
        hsnCode: "",
        minStock: 0,
        currentStock: 0,
        stockQuantity: 0,
        supplierId: sup?.id,
        supplierName: sup?.name,
        status: "active",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as Parameters<typeof createProduct>[0]);
      await refreshProducts();
      setSelectedProductId(newId);
      setRowCost(String(costVal || ""));
      setRowGst(String(gstVal || 0));
      setNewProdName("");
      setNewProdCost("");
      setNewProdSell("");
      setIsNewProdOpen(false);
    } finally {
      setCreatingProd(false);
    }
  };

  const handleSelectProduct = (prodId: string) => {
    setSelectedProductId(prodId);
    const p = products.find((x) => x.id === prodId);
    if (p) {
      setRowCost(String(p.costPrice || ""));
      setRowGst(String(p.taxRate || 0));
    } else {
      setRowCost("");
      setRowGst("");
    }
  };

  const handleAddItem = () => {
    setError(null);
    const prod = products.find((p) => p.id === selectedProductId);
    if (!prod) {
      setError("Please select a product.");
      return;
    }

    const activeSupId = mode === "SINGLE" ? singleSupplierId : rowSupplierId;
    const sup = suppliers.find((s) => s.id === activeSupId);
    if (mode === "MULTIPLE" && !sup) {
      setError("Please select a supplier for this item.");
      return;
    }

    const qty = Math.max(1, Number(rowQty) || 1);
    const cost = Math.max(0, Number(rowCost) || 0);
    const gst = Math.max(0, Number(rowGst) || 0);

    setItems((prev) => [
      ...prev,
      {
        productId: prod.id,
        productName: prod.name,
        quantity: qty,
        unitCost: cost,
        gstRate: gst,
        supplierId: sup?.id || "",
        supplierName: sup?.name || "",
      },
    ]);

    setSelectedProductId("");
    setRowQty("1");
    setRowCost("");
    setRowGst("");
  };

  const summary = useMemo(() => {
    let subtotal = 0;
    let gstTotal = 0;
    const bySupplier = new Map<
      string,
      { supplierName: string; subtotal: number; gst: number; total: number }
    >();

    for (const it of items) {
      const line = it.unitCost * it.quantity;
      const gst = (line * it.gstRate) / 100;
      subtotal += line;
      gstTotal += gst;

      const supName =
        mode === "MULTIPLE"
          ? it.supplierName || "Unassigned"
          : suppliers.find((s) => s.id === singleSupplierId)?.name || "Selected Supplier";
      const key = mode === "MULTIPLE" ? it.supplierId || supName : singleSupplierId || "single";
      const prev = bySupplier.get(key) || {
        supplierName: supName,
        subtotal: 0,
        gst: 0,
        total: 0,
      };
      prev.subtotal += line;
      prev.gst += gst;
      prev.total += line + gst;
      bySupplier.set(key, prev);
    }

    const grandTotal = subtotal + gstTotal;
    const paid = Math.max(0, Number(amountPaid) || 0);
    const balanceDue = Math.max(0, grandTotal - paid);

    return {
      subtotal,
      gstTotal,
      grandTotal,
      balanceDue,
      allocations: Array.from(bySupplier.values()),
    };
  }, [items, amountPaid, mode, singleSupplierId, suppliers]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (mode === "SINGLE" && !singleSupplierId) {
      setError("Please select a supplier.");
      return;
    }
    if (items.length === 0) {
      setError("Please add at least one product to the purchase.");
      return;
    }

    const singleSup = suppliers.find((s) => s.id === singleSupplierId);

    setSaving(true);
    try {
      await createPurchase({
        mode,
        supplierId: mode === "SINGLE" ? singleSupplierId : "MULTIPLE",
        supplierName: mode === "SINGLE" ? singleSup?.name || "" : "Multiple Suppliers",
        invoiceNumber: invoiceNumber.trim() || `PUR-${Date.now()}`,
        purchaseDate,
        items: items.map((i) => ({
          productId: i.productId,
          productName: i.productName,
          quantity: i.quantity,
          unitCost: i.unitCost,
          gstRate: i.gstRate,
          supplierId: mode === "MULTIPLE" ? i.supplierId : singleSupplierId,
          supplierName: mode === "MULTIPLE" ? i.supplierName : singleSup?.name || "",
        })),
        amountPaid: Number(amountPaid) || 0,
        notes: notes.trim(),
      });

      setSuccess("Purchase saved! Product stock and supplier payables updated in Firestore.");
      setTimeout(() => router.push("/purchases"), 900);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save purchase");
    } finally {
      setSaving(false);
    }
  };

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

        <main className="flex-1 p-4 md:p-8 max-w-6xl w-full mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <Link
                href="/purchases"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Purchases</span>
              </Link>
              <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-indigo-600 text-white shadow-xs">
                  <ShoppingCart className="w-5 h-5" />
                </span>
                <span>Add Purchase</span>
              </h1>
            </div>

            {/* Single vs Multiple Supplier Mode Toggle */}
            <div className="inline-flex p-1 bg-white border border-slate-200 rounded-xl shadow-2xs">
              <button
                type="button"
                onClick={() => handleModeChange("SINGLE")}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  mode === "SINGLE"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Single Supplier</span>
              </button>
              <button
                type="button"
                onClick={() => handleModeChange("MULTIPLE")}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  mode === "MULTIPLE"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Multiple Suppliers</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid lg:grid-cols-3 gap-6 items-start">
            {/* Left 2 Columns */}
            <div className="lg:col-span-2 space-y-6">
              {/* Invoice & Supplier Header */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  Purchase Details
                </h2>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Purchase Invoice # *
                    </label>
                    <input
                      type="text"
                      required
                      value={invoiceNumber}
                      onChange={(e) => setInvoiceNumber(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Purchase Date
                    </label>
                    <input
                      type="date"
                      value={purchaseDate}
                      onChange={(e) => setPurchaseDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>

                  {mode === "SINGLE" && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Supplier *
                      </label>
                      <SelectDropdown
                        value={singleSupplierId}
                        onChange={setSingleSupplierId}
                        disabled={loadingLists}
                        placeholder="Select supplier..."
                        clearLabel="Clear supplier"
                        options={suppliers.map((s) => ({
                          value: s.id,
                          label: s.name,
                          hint: s.gstin || s.phone || undefined,
                        }))}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Add Item Card */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  Add Purchased Products
                </h2>

                <div className="grid sm:grid-cols-12 gap-3 items-end">
                  {mode === "MULTIPLE" && (
                    <div className="sm:col-span-4">
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Item Supplier *
                      </label>
                      <SelectDropdown
                        value={rowSupplierId}
                        onChange={setRowSupplierId}
                        disabled={loadingLists}
                        placeholder="Select supplier..."
                        clearLabel="Clear supplier"
                        options={suppliers.map((s) => ({
                          value: s.id,
                          label: s.name,
                          hint: s.gstin || undefined,
                        }))}
                      />
                    </div>
                  )}

                  <div className={mode === "MULTIPLE" ? "sm:col-span-4" : "sm:col-span-5"}>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-slate-600">
                        Product *
                      </label>
                      <button
                        type="button"
                        onClick={() => setIsNewProdOpen(true)}
                        className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        + New Product
                      </button>
                    </div>
                    <SelectDropdown
                      value={selectedProductId}
                      onChange={handleSelectProduct}
                      disabled={loadingLists}
                      placeholder="Select product..."
                      clearLabel="Clear product"
                      options={products.map((p) => ({
                        value: p.id,
                        label: p.name,
                        hint: `Stock: ${p.stock} • Cost: ${formatCurrency(p.costPrice)}`,
                      }))}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Qty
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={rowQty}
                      onChange={(e) => setRowQty(e.target.value)}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Cost (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={rowCost}
                      onChange={(e) => setRowCost(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>

                  <div className={mode === "MULTIPLE" ? "sm:col-span-2" : "sm:col-span-1"}>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      GST%
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={rowGst}
                      onChange={(e) => setRowGst(e.target.value)}
                      placeholder="0"
                      className="w-full px-2.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>

                  <div className={mode === "MULTIPLE" ? "sm:col-span-10 sm:col-start-3" : "sm:col-span-2"}>
                    <button
                      type="button"
                      onClick={handleAddItem}
                      className="w-full py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>

                {/* Line Items Table */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Product</th>
                        {mode === "MULTIPLE" && <th className="py-2.5 px-3">Supplier</th>}
                        <th className="py-2.5 px-3 text-center">Qty</th>
                        <th className="py-2.5 px-3 text-right">Unit Cost</th>
                        <th className="py-2.5 px-3 text-right">GST</th>
                        <th className="py-2.5 px-3 text-right">Line Total</th>
                        <th className="py-2.5 px-2 w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {items.length === 0 ? (
                        <tr>
                          <td
                            colSpan={mode === "MULTIPLE" ? 7 : 6}
                            className="py-8 text-center text-slate-400"
                          >
                            No items added yet. Select a product above and click Add.
                          </td>
                        </tr>
                      ) : (
                        items.map((it, idx) => {
                          const line = it.unitCost * it.quantity;
                          const gstAmt = (line * it.gstRate) / 100;
                          return (
                            <tr key={idx} className="hover:bg-slate-50/50">
                              <td className="py-2.5 px-3 font-semibold text-slate-800">
                                {it.productName}
                              </td>
                              {mode === "MULTIPLE" && (
                                <td className="py-2.5 px-3 text-indigo-700 font-medium">
                                  {it.supplierName}
                                </td>
                              )}
                              <td className="py-2.5 px-3 text-center font-semibold">
                                {it.quantity}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono">
                                {formatCurrency(it.unitCost, true)}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono text-slate-500">
                                {formatCurrency(gstAmt, true)} ({it.gstRate}%)
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                                {formatCurrency(line + gstAmt, true)}
                              </td>
                              <td className="py-2.5 px-2 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setItems((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                  className="p-1 text-slate-400 hover:text-rose-600 rounded"
                                >
                                  <Trash2 className="w-4 h-4" />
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
            </div>

            {/* Right Column: Summary & Supplier Breakdown */}
            <div className="space-y-6">
              {mode === "MULTIPLE" && summary.allocations.length > 0 && (
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Supplier-Wise Breakdown
                  </h3>
                  <div className="space-y-2 text-xs">
                    {summary.allocations.map((a, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between"
                      >
                        <span className="font-semibold text-slate-800 truncate pr-2">
                          {a.supplierName}
                        </span>
                        <span className="font-mono font-bold text-indigo-700">
                          {formatCurrency(a.total, true)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  Payment & Totals
                </h2>

                <div className="space-y-2 text-xs text-slate-600 border-b border-slate-100 pb-4">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {formatCurrency(summary.subtotal, true)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total GST</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {formatCurrency(summary.gstTotal, true)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-slate-900 pt-1">
                    <span>Grand Total</span>
                    <span className="font-mono text-indigo-600">
                      {formatCurrency(summary.grandTotal, true)}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Amount Paid (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono"
                  />
                  <p className="text-[11px] text-amber-600 font-semibold mt-1">
                    Balance Due: {formatCurrency(summary.balanceDue, true)}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Notes
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional purchase notes..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-sm font-semibold shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2 transition-all"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>{saving ? "Saving Purchase..." : "Save Purchase"}</span>
                </button>
              </div>
            </div>
          </form>
        </main>
      </div>

      <QuickPosModal isOpen={isPosOpen} onClose={() => setIsPosOpen(false)} />
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />

      {isNewProdOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <form
            onSubmit={handleCreateQuickProduct}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900">
              Create New Product
            </h3>
            <p className="text-xs text-slate-500">
              Saves directly to the Firestore products collection
              {(() => {
                const activeSupId = mode === "SINGLE" ? singleSupplierId : rowSupplierId;
                const sup = suppliers.find((s) => s.id === activeSupId);
                return sup ? ` under supplier "${sup.name}"` : "";
              })()}
              .
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={newProdName}
                  onChange={(e) => setNewProdName(e.target.value)}
                  placeholder="Enter product name"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Cost (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newProdCost}
                    onChange={(e) => setNewProdCost(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Sell (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newProdSell}
                    onChange={(e) => setNewProdSell(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    GST %
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newProdGst}
                    onChange={(e) => setNewProdGst(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsNewProdOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingProd}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl"
              >
                {creatingProd ? "Saving..." : "Save Product"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
