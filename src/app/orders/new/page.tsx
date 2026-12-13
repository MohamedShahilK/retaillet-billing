/**
 * @fileoverview Standalone Order Placement Page for Direct and Advance Orders
 * @module app/orders/new/page
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Full page order creation flow redirecting to /sales dashboard upon submission
 * - Complete customer selection, line items catalog, and delivery scheduling
 *
 * @author Senior Development Team
 */

"use client";

import React, { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ShoppingBag,
  Plus,
  Trash2,
  Calendar,
  Truck,
  CreditCard,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Search,
  User,
  Building,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuickPosModal } from "@/components/pos/QuickPosModal";
import { CommandPaletteModal } from "@/components/dashboard/CommandPaletteModal";
import { OrderType, PaymentMethod, CustomerInfo, CatalogProduct } from "@/types/sales-management";
import { ServerOfflineView } from "@/components/common/ServerOfflineView";
import { useSystemHealth } from "@/context/SystemHealthContext";
import { retailletApi } from "@/lib/api";
import { createOrder, getOrderById, updateOrder } from "@/lib/services/orderService";
import { formatCurrency, cn } from "@/lib/utils";

function OrderFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");
  const isEditMode = Boolean(editId);
  const { isFullyConnected } = useSystemHealth();

  // --- Layout State ---
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  // --- Customer State ---
  const [customers, setCustomers] = useState<CustomerInfo[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<CatalogProduct[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [isNewCustomer, setIsNewCustomer] = useState(true);
  const [customName, setCustomName] = useState("");
  const [customEmail, setCustomEmail] = useState("");
  const [customPhone, setCustomPhone] = useState("");
  const [customCompany, setCustomCompany] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        const [custRes, prodRes] = await Promise.all([
          retailletApi.getCustomers(),
          retailletApi.getProducts({ limit: 100 }),
        ]);

        if (custRes.data && custRes.data.length > 0) {
          const mappedCusts: CustomerInfo[] = custRes.data.map((c) => ({
            id: c.id,
            name: c.name,
            email: c.email || "",
            phone: c.phone || "",
            company: "",
            customerType: "retail",
          }));
          setCustomers(mappedCusts);
          setSelectedCustomerId(mappedCusts[0].id);
          setIsNewCustomer(false);
        }

        if (prodRes.data && prodRes.data.length > 0) {
          const mappedProds: CatalogProduct[] = prodRes.data.map((p) => {
            const raw = p as unknown as Record<string, unknown>;
            return {
              id: p.id,
              name: p.name,
              sku: p.sku || "",
              category: p.category?.name || "General",
              unitPrice: Number(raw.sellingPrice ?? p.selling_price) || 0,
              availableStock: Number(raw.currentStock ?? raw.stockQuantity ?? p.current_stock) || 0,
              taxRate: Number(raw.taxRate ?? p.tax_rate) || 0,
            };
          });
          setCatalogProducts(mappedProds);
        }

        if (editId) {
          const existing = await getOrderById(editId);
          if (existing) {
            setCustomName(existing.customerName || "");
            if (existing.customerId) {
              setSelectedCustomerId(existing.customerId);
              setIsNewCustomer(false);
            }
            setNotes(existing.notes || "");
            setLineItems(
              (existing.items || []).map((it) => ({
                productId: it.productId,
                name: it.productName,
                sku: it.sku || "",
                category: "General",
                unitPrice: it.unitPrice,
                availableStock: 999,
                quantity: it.quantity,
                taxRate: it.gstRate,
                discount: it.discountAmount || 0,
              }))
            );
          }
        }
      } catch {
        // Handle offline cleanly
      }
    }
    loadData();
  }, [editId]);

  // --- Order Metadata ---
  const [orderType, setOrderType] = useState<OrderType>("advance_booking");
  const [deliveryDate, setDeliveryDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split("T")[0];
  });
  const [shippingMethod, setShippingMethod] = useState<
    "standard_delivery" | "express_courier" | "store_pickup" | "freight_cargo"
  >("standard_delivery");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingFee, setShippingFee] = useState<number>(0);

  // --- Line Items State ---
  const [productSearch, setProductSearch] = useState("");
  const [lineItems, setLineItems] = useState<
    Array<{
      productId: string;
      name: string;
      sku: string;
      category: string;
      unitPrice: number;
      availableStock: number;
      quantity: number;
      taxRate: number;
      discount: number;
    }>
  >([]);

  // --- Payment & Deposit ---
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("credit_card");
  const [depositAmount, setDepositAmount] = useState<number>(0);
  const [notes, setNotes] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Computed Totals
  const totals = React.useMemo(() => {
    let subtotal = 0;
    let taxTotal = 0;
    let discountTotal = 0;

    lineItems.forEach((item) => {
      const gross = item.unitPrice * item.quantity;
      const net = Math.max(0, gross - item.discount);
      const tax = net * item.taxRate;

      subtotal += net;
      taxTotal += tax;
      discountTotal += item.discount;
    });

    const fee = shippingMethod === "store_pickup" ? 0 : shippingFee;
    const totalAmount = subtotal + taxTotal + fee;
    const balanceDue = Math.max(0, totalAmount - depositAmount);

    return { subtotal, taxTotal, discountTotal, fee, totalAmount, balanceDue };
  }, [lineItems, shippingFee, shippingMethod, depositAmount]);

  const handleAddProduct = (prod: CatalogProduct) => {
    const existingIndex = lineItems.findIndex((i) => i.productId === prod.id);
    if (existingIndex >= 0) {
      setLineItems((prev) =>
        prev.map((i, idx) => (idx === existingIndex ? { ...i, quantity: i.quantity + 1 } : i))
      );
    } else {
      setLineItems((prev) => [
        ...prev,
        {
          productId: prod.id,
          name: prod.name,
          sku: prod.sku,
          category: prod.category,
          unitPrice: prod.unitPrice,
          availableStock: prod.availableStock,
          quantity: 1,
          taxRate: prod.taxRate,
          discount: 0,
        },
      ]);
    }
    setProductSearch("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (lineItems.length === 0) {
      setErrorMessage("Please add at least one line item.");
      return;
    }

    const selectedCust = customers.find((c) => c.id === selectedCustomerId);
    const customerName = isNewCustomer
      ? customName.trim() || "Walk-in Customer"
      : selectedCust?.name || "Walk-in Customer";

    const itemsPayload = lineItems.map((i) => ({
      productId: i.productId,
      productName: i.name,
      sku: i.sku,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      gstRate: i.taxRate,
      discountAmount: i.discount,
    }));

    try {
      if (editId) {
        await updateOrder(editId, {
          customerId: isNewCustomer ? null : selectedCustomerId || null,
          customerName,
          items: itemsPayload,
          totalAmount: totals.totalAmount,
          notes,
        });
      } else {
        await createOrder({
          customerId: isNewCustomer ? null : selectedCustomerId || null,
          customerName,
          items: itemsPayload,
          totalAmount: totals.totalAmount,
          notes,
        });
      }
      setIsSubmitted(true);
      setTimeout(() => {
        router.push("/sales");
      }, 900);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to save order"
      );
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 selection:bg-orange-500 selection:text-white">
      {/* Sidebar Navigation */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isOpenMobile={isOpenMobile}
        onCloseMobile={() => setIsOpenMobile(false)}
        currentPath="/sales"
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto transition-all duration-300">
        <Header
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          isCollapsed={isSidebarCollapsed}
          onOpenMobile={() => setIsOpenMobile(true)}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
          onOpenPos={() => setIsPosOpen(true)}
        />

        {!isFullyConnected ? (
          <ServerOfflineView pageTitle="Create New Order" />
        ) : (
          <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-5xl w-full mx-auto space-y-6">
            {/* Breadcrumb & Navigation */}
          <div className="flex items-center gap-3">
            <Link
              href="/sales"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors shadow-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Sales & Orders
            </Link>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                {isEditMode ? "Edit Order" : "Create New Order"}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure advance bookings, delivery destinations, reserved inventory, and deposits.
              </p>
            </div>
          </div>

          {isSubmitted && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800 text-sm font-semibold animate-in fade-in">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>
                Order successfully booked! Reserved stock recorded in inventory ledger. Redirecting to
                sales dashboard...
              </span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Form Container */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Customer & Delivery Card */}
            <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <User className="w-4 h-4 text-orange-500" />
                Customer & Fulfillment Details
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Customer Column */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-600">Select Customer</label>
                    <button
                      type="button"
                      onClick={() => setIsNewCustomer(!isNewCustomer)}
                      className="text-xs text-orange-600 hover:text-orange-700 font-semibold"
                    >
                      {isNewCustomer ? "Choose Existing" : "+ New Customer"}
                    </button>
                  </div>

                  {isNewCustomer ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        placeholder="Customer Name *"
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                        required
                      />
                      <input
                        type="text"
                        placeholder="Phone Number"
                        value={customPhone}
                        onChange={(e) => setCustomPhone(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                      />
                    </div>
                  ) : (
                    <select
                      value={selectedCustomerId}
                      onChange={(e) => setSelectedCustomerId(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 font-medium"
                    >
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} {c.company ? `(${c.company})` : ""} - {c.phone}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Logistics Column */}
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-xs font-semibold text-slate-600 block mb-1">
                        Order Channel
                      </label>
                      <select
                        value={orderType}
                        onChange={(e) => setOrderType(e.target.value as OrderType)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium"
                      >
                        <option value="advance_booking">Advance Booking</option>
                        <option value="b2b_wholesale">B2B Wholesale</option>
                        <option value="online">Online Delivery</option>
                        <option value="phone_booking">Phone Booking</option>
                        <option value="walk_in">Walk-in POS</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-600 block mb-1">
                        Delivery Date
                      </label>
                      <input
                        type="date"
                        value={deliveryDate}
                        onChange={(e) => setDeliveryDate(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">
                      Shipping Destination Address
                    </label>
                    <input
                      type="text"
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Line Items Card */}
            <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-orange-500" />
                  Order Line Items
                </h2>
                <span className="text-xs text-slate-500">{lineItems.length} items</span>
              </div>

              {/* Product Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search catalog to add item..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
                {productSearch.trim() && (
                  <div className="absolute top-full left-0 right-0 z-20 mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg divide-y divide-slate-100">
                    {catalogProducts.filter((p) =>
                      p.name.toLowerCase().includes(productSearch.toLowerCase())
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleAddProduct(p)}
                        className="w-full px-4 py-2.5 text-left hover:bg-orange-50/60 flex items-center justify-between text-xs"
                      >
                        <span className="font-semibold text-slate-800">{p.name}</span>
                        <span className="font-bold text-slate-900">{formatCurrency(p.unitPrice)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Items List */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Product</th>
                      <th className="py-2.5 px-3">Price</th>
                      <th className="py-2.5 px-3 text-center">Qty</th>
                      <th className="py-2.5 px-3 text-right">Total</th>
                      <th className="py-2.5 px-2 w-10"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {lineItems.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="py-2.5 px-3">
                          <p className="font-semibold text-slate-800">{item.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{item.sku}</p>
                        </td>
                        <td className="py-2.5 px-3 font-medium text-slate-700">
                          {formatCurrency(item.unitPrice)}
                        </td>
                        <td className="py-2.5 px-3 text-center font-bold text-slate-800">
                          {item.quantity}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                          {formatCurrency(item.unitPrice * item.quantity * (1 + item.taxRate), true)}
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => setLineItems((prev) => prev.filter((_, i) => i !== idx))}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Financial Summary & Submit */}
            <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-1 text-xs text-slate-600 w-full md:w-auto">
                <div>
                  Subtotal: <span className="font-semibold text-slate-900">{formatCurrency(totals.subtotal, true)}</span>
                </div>
                <div>
                  Tax & Shipping: <span className="font-semibold text-slate-900">{formatCurrency(totals.taxTotal + totals.fee, true)}</span>
                </div>
                <div className="text-base font-bold text-slate-900 pt-1">
                  Total Amount: <span className="text-orange-600">{formatCurrency(totals.totalAmount, true)}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full md:w-auto justify-end">
                <Link
                  href="/sales"
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={isSubmitted}
                  className="px-6 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold shadow-sm shadow-orange-500/20 transition-all flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Save & Place Order
                </button>
              </div>
            </div>
          </form>
        </main>
        )}
      </div>

      {/* POS Modal & Command Palette */}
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
