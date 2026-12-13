"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ShoppingBag,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  User,
  Save,
  Loader2,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuickPosModal } from "@/components/pos/QuickPosModal";
import { CommandPaletteModal } from "@/components/dashboard/CommandPaletteModal";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import { getProducts } from "@/lib/services/productService";
import { createOrder, getOrderById, updateOrder } from "@/lib/services/orderService";
import { formatCurrency } from "@/lib/utils";

interface OrderLineItem {
  productId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  taxRate: number;
}

function OrderFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");
  const isEditMode = Boolean(editId);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  // Catalog from Firestore
  const [products, setProducts] = useState<
    Array<{ id: string; name: string; sellingPrice: number; taxRate: number; stock: number }>
  >([]);
  const [loadingLists, setLoadingLists] = useState(true);

  // Form State
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [notes, setNotes] = useState("");

  // Product picker & Line Items
  const [selectedProductId, setSelectedProductId] = useState("");
  const [itemQty, setItemQty] = useState("1");
  const [lineItems, setLineItems] = useState<OrderLineItem[]>([]);

  const [saving, setSaving] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isPastDeliveryDate = Boolean(
    isEditMode &&
      deliveryDate &&
      new Date().toISOString().split("T")[0] > deliveryDate
  );

  useEffect(() => {
    async function loadData() {
      setLoadingLists(true);
      try {
        const prods = await getProducts();
        setProducts(
          prods.map((p) => {
            const raw = p as unknown as Record<string, unknown>;
            return {
              id: p.id,
              name: p.name,
              sellingPrice: Number(raw.sellingPrice ?? raw.selling_price ?? 0),
              taxRate: Number(raw.taxRate ?? raw.tax_rate ?? 0),
              stock: Number(raw.currentStock ?? raw.stockQuantity ?? raw.current_stock ?? 0),
            };
          })
        );

        if (editId) {
          const existing = await getOrderById(editId);
          if (existing) {
            const raw = existing as unknown as Record<string, unknown>;
            setCustomerName(existing.customerName || "");
            setCustomerPhone(raw.customerPhone ? String(raw.customerPhone) : "");
            setCustomerAddress(raw.customerAddress ? String(raw.customerAddress) : "");
            if (raw.deliveryDate) setDeliveryDate(String(raw.deliveryDate));
            setNotes(existing.notes || "");
            setLineItems(
              (existing.items || []).map((it) => ({
                productId: it.productId,
                name: it.productName,
                unitPrice: it.unitPrice,
                quantity: it.quantity,
                taxRate: it.gstRate,
              }))
            );
          }
        }
      } catch (err) {
        console.warn("Failed to load order data:", err);
      } finally {
        setLoadingLists(false);
      }
    }
    loadData();
  }, [editId]);

  const totals = useMemo(() => {
    let subtotal = 0;
    let taxTotal = 0;
    for (const item of lineItems) {
      const line = item.unitPrice * item.quantity;
      const tax = (line * item.taxRate) / 100;
      subtotal += line;
      taxTotal += tax;
    }
    return {
      subtotal,
      taxTotal,
      totalAmount: subtotal + taxTotal,
    };
  }, [lineItems]);

  const handleAddSelectedProduct = () => {
    if (!selectedProductId) return;
    const prod = products.find((p) => p.id === selectedProductId);
    if (!prod) return;
    const qty = Math.max(1, Number(itemQty) || 1);

    setLineItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === prod.id);
      if (idx >= 0) {
        return prev.map((i, k) =>
          k === idx ? { ...i, quantity: i.quantity + qty } : i
        );
      }
      return [
        ...prev,
        {
          productId: prod.id,
          name: prod.name,
          unitPrice: prod.sellingPrice,
          quantity: qty,
          taxRate: prod.taxRate,
        },
      ];
    });
    setSelectedProductId("");
    setItemQty("1");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!customerName.trim()) {
      setErrorMessage("Customer name is required.");
      return;
    }
    if (lineItems.length === 0) {
      setErrorMessage("Please add at least one product to the order.");
      return;
    }

    const itemsPayload = lineItems.map((i) => ({
      productId: i.productId,
      productName: i.name,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      gstRate: i.taxRate,
      discountAmount: 0,
    }));

    const orderPayload = {
      customerId: null,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerAddress: customerAddress.trim(),
      deliveryDate: deliveryDate || "",
      items: itemsPayload,
      totalAmount: totals.totalAmount,
      notes: notes.trim(),
    };

    setSaving(true);
    try {
      if (editId) {
        await updateOrder(editId, orderPayload);
      } else {
        await createOrder(orderPayload);
      }
      setIsSubmitted(true);
      setTimeout(() => router.push("/sales"), 900);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to save order"
      );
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
        currentPath="/sales"
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          isCollapsed={isSidebarCollapsed}
          onOpenMobile={() => setIsOpenMobile(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenPos={() => setIsPosOpen(true)}
        />

        <main className="flex-1 p-4 md:p-8 max-w-5xl w-full mx-auto space-y-6">
          <div className="space-y-1">
            <Link
              href="/sales"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Sales & Orders</span>
            </Link>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-indigo-600 text-white shadow-xs">
                <ShoppingBag className="w-5 h-5" />
              </span>
              <span>{isEditMode ? "Edit Order" : "Create New Order"}</span>
            </h1>
          </div>

          {isSubmitted && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800 text-sm font-semibold">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>
                Order {isEditMode ? "updated" : "saved"} in Firestore! Redirecting to sales...
              </span>
            </div>
          )}

          {isPastDeliveryDate && (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-amber-800 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                The delivery date ({deliveryDate}) has passed. This order can no longer be edited.
              </span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid lg:grid-cols-3 gap-6 items-start">
            {/* Left 2 Columns: Customer, Supplier, Products */}
            <div className="lg:col-span-2 space-y-6">
              {/* Customer & Supplier Card */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <User className="w-4 h-4 text-indigo-600" />
                  <span>Customer Details</span>
                </h2>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Customer Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Enter customer name"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Customer Phone
                    </label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Customer Address
                  </label>
                  <textarea
                    rows={2}
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Street, City, State, PIN..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Delivery Date
                  </label>
                  <input
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Product Selection & Line Items */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-indigo-600" />
                    <span>Order Products</span>
                  </h2>
                  <span className="text-xs font-semibold text-slate-500">
                    {lineItems.length} items
                  </span>
                </div>

                <div className="grid sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-7">
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Select Product
                    </label>
                    <SelectDropdown
                      value={selectedProductId}
                      onChange={setSelectedProductId}
                      disabled={loadingLists}
                      placeholder={
                        products.length === 0 ? "No products yet" : "Select a product..."
                      }
                      clearLabel="Clear product"
                      options={products.map((p) => ({
                        value: p.id,
                        label: `${p.name} — ${formatCurrency(p.sellingPrice)}`,
                        hint: `Stock: ${p.stock} • Tax: ${p.taxRate}%`,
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
                      value={itemQty}
                      onChange={(e) => setItemQty(e.target.value)}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <button
                      type="button"
                      onClick={handleAddSelectedProduct}
                      disabled={!selectedProductId}
                      className="w-full py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Item</span>
                    </button>
                  </div>
                </div>

                {/* Items Table */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Product</th>
                        <th className="py-2.5 px-3 text-right">Price</th>
                        <th className="py-2.5 px-3 text-center w-24">Qty</th>
                        <th className="py-2.5 px-3 text-right">Total</th>
                        <th className="py-2.5 px-2 w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {lineItems.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-slate-400">
                            Select a product above and click Add Item.
                          </td>
                        </tr>
                      ) : (
                        lineItems.map((item, idx) => {
                          const lineTotal =
                            item.unitPrice * item.quantity * (1 + item.taxRate / 100);
                          return (
                            <tr key={item.productId} className="hover:bg-slate-50/50">
                              <td className="py-2.5 px-3 font-semibold text-slate-800">
                                {item.name}
                                <span className="block text-[10px] font-normal text-slate-400">
                                  Tax: {item.taxRate}%
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right text-slate-700">
                                {formatCurrency(item.unitPrice)}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <input
                                  type="number"
                                  min="1"
                                  value={item.quantity}
                                  onChange={(e) => {
                                    const q = Math.max(1, Number(e.target.value) || 1);
                                    setLineItems((prev) =>
                                      prev.map((it, i) =>
                                        i === idx ? { ...it, quantity: q } : it
                                      )
                                    );
                                  }}
                                  className="w-16 px-2 py-1 text-center bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold"
                                />
                              </td>
                              <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                                {formatCurrency(lineTotal, true)}
                              </td>
                              <td className="py-2.5 px-2 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setLineItems((prev) =>
                                      prev.filter((_, i) => i !== idx)
                                    )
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

            {/* Right Column: Notes, Summary & Submit */}
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  Order Summary
                </h2>

                <div className="space-y-2 text-xs text-slate-600 border-b border-slate-100 pb-4">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-semibold text-slate-900">
                      {formatCurrency(totals.subtotal, true)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Tax</span>
                    <span className="font-semibold text-slate-900">
                      {formatCurrency(totals.taxTotal, true)}
                    </span>
                  </div>
                </div>

                <div className="flex justify-between items-center text-base font-bold text-slate-900">
                  <span>Grand Total</span>
                  <span className="text-indigo-600">
                    {formatCurrency(totals.totalAmount, true)}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Order Notes
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional delivery or order notes..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <button
                  type="submit"
                  disabled={saving || isSubmitted || isPastDeliveryDate}
                  className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-sm font-semibold shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2 transition-all"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>
                    {saving
                      ? "Saving to Firestore..."
                      : isEditMode
                      ? "Update Order"
                      : "Save Order"}
                  </span>
                </button>

                <Link
                  href="/sales"
                  className="block w-full text-center py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </Link>
              </div>
            </div>
          </form>
        </main>
      </div>

      <QuickPosModal isOpen={isPosOpen} onClose={() => setIsPosOpen(false)} />
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onOpenPos={() => setIsPosOpen(true)}
      />
    </div>
  );
}

export default function NewOrderPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading order form...</div>}>
      <OrderFormContent />
    </Suspense>
  );
}
