/**
 * @fileoverview Modal Dialog for Creating New Orders and Advance Bookings
 * @module components/sales/NewOrderModal
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Multi-step order creation: Customer selection, channel & delivery scheduling,
 *   catalog item selection with real-time stock checks, deposit & payment configuration.
 * - Auto-computes taxes, line discounts, shipping, deposits, and balances due.
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  X,
  Plus,
  Trash2,
  Calendar,
  Clock,
  User,
  Building,
  Truck,
  CreditCard,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Search,
  Box,
  Layers,
  MapPin,
  FileText,
} from "lucide-react";
import {
  Order,
  OrderItem,
  OrderType,
  PaymentMethod,
  CustomerInfo,
  CatalogProduct,
} from "@/types/sales-management";
import { retailletApi } from "@/lib/api";
import { formatCurrency, cn } from "@/lib/utils";

export interface NewOrderModalProps {
  /** Whether modal is visible */
  isOpen: boolean;
  /** Close callback */
  onClose: () => void;
  /** Order created callback */
  onOrderCreated: (order: Order) => void;
}

interface DraftLineItem {
  productId: string;
  name: string;
  sku: string;
  category: string;
  unitPrice: number;
  availableStock: number;
  quantity: number;
  taxRate: number;
  discount: number;
}

/**
 * New Order Creation Modal Component
 */
export function NewOrderModal({
  isOpen,
  onClose,
  onOrderCreated,
}: NewOrderModalProps) {
  // --- 1. Customer State ---
  const [customers, setCustomers] = useState<CustomerInfo[]>([]);
  const [catalog, setCatalog] = useState<CatalogProduct[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [isNewCustomer, setIsNewCustomer] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customEmail, setCustomEmail] = useState("");
  const [customPhone, setCustomPhone] = useState("");
  const [customCompany, setCustomCompany] = useState("");
  const [customAddress, setCustomAddress] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    async function loadCustomersAndCatalog() {
      try {
        const [custRes, prodRes] = await Promise.all([
          retailletApi.getCustomers(),
          retailletApi.getProducts({ limit: 100 }),
        ]);

        if (isMounted) {
          if (custRes.data && custRes.data.length > 0) {
            const mappedCusts: CustomerInfo[] = custRes.data.map((c) => ({
              id: c.id,
              name: c.name,
              email: c.email || "",
              phone: c.phone || "",
              company: "",
              customerType: "retail",
              shippingAddress: c.address
                ? {
                    street: c.address,
                    city: "",
                    state: "",
                    zipCode: "",
                    country: "India",
                  }
                : undefined,
            }));
            setCustomers(mappedCusts);
            setSelectedCustomerId(mappedCusts[0].id);
            setIsNewCustomer(false);
          } else {
            setIsNewCustomer(true);
          }

          if (prodRes.data && prodRes.data.length > 0) {
            const mappedCatalog: CatalogProduct[] = prodRes.data.map((p) => ({
              id: p.id,
              name: p.name,
              sku: p.sku,
              category: p.category?.name || "General",
              unitPrice: Number(p.selling_price) || 0,
              availableStock: Number(p.current_stock) || 0,
              taxRate: (Number(p.tax_rate) || 18) / 100,
            }));
            setCatalog(mappedCatalog);
          }
        }
      } catch {
        // Safe offline
      }
    }

    loadCustomersAndCatalog();
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  // --- 2. Order Metadata & Logistics State ---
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

  // --- 3. Line Items State ---
  const [productSearch, setProductSearch] = useState("");
  const [lineItems, setLineItems] = useState<DraftLineItem[]>([]);

  // --- 4. Payment & Deposit State ---
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("credit_card");
  const [depositAmount, setDepositAmount] = useState<number>(0);
  const [notes, setNotes] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // --- Computed Financial Totals ---
  const totals = useMemo(() => {
    let subtotal = 0;
    let taxTotal = 0;
    let discountTotal = 0;

    lineItems.forEach((item) => {
      const itemGross = item.unitPrice * item.quantity;
      const itemNet = Math.max(0, itemGross - item.discount);
      const itemTax = itemNet * item.taxRate;

      subtotal += itemNet;
      taxTotal += itemTax;
      discountTotal += item.discount;
    });

    const fee = shippingMethod === "store_pickup" ? 0 : shippingFee;
    const totalAmount = subtotal + taxTotal + fee;
    const balanceDue = Math.max(0, totalAmount - depositAmount);

    return {
      subtotal,
      taxTotal,
      discountTotal,
      fee,
      totalAmount,
      balanceDue,
    };
  }, [lineItems, shippingFee, shippingMethod, depositAmount]);

  // Filter Catalog for Adding Items
  const filteredCatalog = useMemo(() => {
    if (!productSearch.trim()) return catalog;
    const q = productSearch.toLowerCase();
    return catalog.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [productSearch, catalog]);

  if (!isOpen) return null;

  // Add Item Handler
  const handleAddProduct = (prod: CatalogProduct) => {
    const existingIndex = lineItems.findIndex((i) => i.productId === prod.id);
    if (existingIndex >= 0) {
      setLineItems((prev) =>
        prev.map((item, idx) =>
          idx === existingIndex
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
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

  // Quantity Change Handler
  const handleQuantityChange = (index: number, newQty: number) => {
    if (newQty <= 0) {
      handleRemoveItem(index);
      return;
    }
    setLineItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, quantity: newQty } : item))
    );
  };

  // Line Discount Change Handler
  const handleDiscountChange = (index: number, discount: number) => {
    setLineItems((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, discount: Math.max(0, discount) } : item
      )
    );
  };

  // Remove Line Item
  const handleRemoveItem = (index: number) => {
    setLineItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Handle Form Submission
  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (lineItems.length === 0) {
      setErrorMessage("Please add at least one line item to the order.");
      return;
    }

    // Resolve Customer
    let customer: CustomerInfo;
    if (isNewCustomer) {
      if (!customName.trim()) {
        setErrorMessage("Please enter customer name.");
        return;
      }
      customer = {
        id: `cust-${Date.now().toString().slice(-4)}`,
        name: customName.trim(),
        email: customEmail.trim() || "walkin@retaillet.local",
        phone: customPhone.trim() || "+1 (555) 000-0000",
        company: customCompany.trim() || undefined,
        shippingAddress: {
          street: customAddress.trim() || "Local Storefront Delivery",
          city: "Springfield",
          state: "IL",
          zipCode: "62704",
          country: "United States",
        },
      };
    } else {
      const found = customers.find((c) => c.id === selectedCustomerId);
      if (!found) {
        setErrorMessage("Please select a valid customer.");
        return;
      }
      customer = found;
    }

    // Generate Order Number
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `ORD-2026-${randomSuffix}`;
    const nowIso = new Date().toISOString();

    // Map Order Items
    const finalItems: OrderItem[] = lineItems.map((item, idx) => {
      const gross = item.unitPrice * item.quantity;
      const net = Math.max(0, gross - item.discount);
      const taxAmount = net * item.taxRate;
      return {
        id: `item-${randomSuffix}-${idx + 1}`,
        productId: item.productId,
        sku: item.sku,
        name: item.name,
        category: item.category,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        taxRate: item.taxRate,
        discount: item.discount,
        subtotal: net,
        taxAmount,
        total: net + taxAmount,
        reservedStock: item.quantity,
        stockStatus: "reserved",
      };
    });

    const isFullyPaid = depositAmount >= totals.totalAmount;
    const isUnpaid = depositAmount <= 0;
    const paymentStatus = isFullyPaid
      ? "paid"
      : isUnpaid
      ? "unpaid"
      : "partially_paid";

    const newOrder: Order = {
      id: `ord-${randomSuffix}`,
      orderNumber,
      customer,
      items: finalItems,
      status: "pending",
      orderType,
      orderDate: nowIso,
      deliveryDate: deliveryDate ? `${deliveryDate}T12:00:00Z` : undefined,
      shippingMethod,
      shippingAddress: shippingAddress.trim() || undefined,
      billingAddress: shippingAddress.trim() || undefined,
      subtotal: totals.subtotal,
      taxTotal: totals.taxTotal,
      discountTotal: totals.discountTotal,
      shippingFee: totals.fee,
      totalAmount: totals.totalAmount,
      depositAmount: Math.min(depositAmount, totals.totalAmount),
      balanceDue: totals.balanceDue,
      paymentStatus,
      paymentMethod,
      trackingSteps: [
        {
          stage: "placed",
          label: "Order Placed & Booked",
          completed: true,
          current: false,
          timestamp: new Date().toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }),
          note: `Order booked with ${formatCurrency(depositAmount)} advance deposit`,
        },
        {
          stage: "payment_verified",
          label: "Payment Verification",
          completed: depositAmount > 0,
          current: depositAmount <= 0,
          timestamp: depositAmount > 0 ? "Deposit Verified" : undefined,
          note: depositAmount > 0 ? `${paymentMethod.replace("_", " ").toUpperCase()} verified` : "Awaiting payment verification",
        },
        {
          stage: "packed",
          label: "Packing & Quality Inspection",
          completed: false,
          current: depositAmount > 0,
          note: "Reserved stock allocated in inventory ledger",
        },
        {
          stage: "dispatched",
          label: "Dispatched / Logistics Handover",
          completed: false,
          current: false,
        },
        {
          stage: "delivered",
          label: "Delivered & Converted to Invoice",
          completed: false,
          current: false,
        },
      ],
      notes: notes.trim() || undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    onOrderCreated(newOrder);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-orange-500 text-white shadow-sm shadow-orange-500/20">
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Create New Sales Order</h2>
              <p className="text-xs text-slate-500">
                Configure advance bookings, delivery schedules, reserved stock, and deposit billing.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/60 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmitOrder} className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMessage && (
            <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* SECTION 1: Customer & Channel Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-slate-50/60 rounded-xl border border-slate-200/80">
            {/* Customer Column */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-orange-500" />
                  Customer Information
                </label>
                <button
                  type="button"
                  onClick={() => setIsNewCustomer(!isNewCustomer)}
                  className="text-xs font-semibold text-orange-600 hover:text-orange-700"
                >
                  {isNewCustomer ? "Select Existing" : "+ New Customer"}
                </button>
              </div>

              {isNewCustomer ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder="Full Name *"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    required
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Phone Number"
                      value={customPhone}
                      onChange={(e) => setCustomPhone(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                    <input
                      type="email"
                      placeholder="Email Address"
                      value={customEmail}
                      onChange={(e) => setCustomEmail(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Company / Business Name (Optional)"
                    value={customCompany}
                    onChange={(e) => setCustomCompany(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              ) : (
                <div>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => {
                      setSelectedCustomerId(e.target.value);
                      const cust = customers.find((c) => c.id === e.target.value);
                      if (cust?.shippingAddress) {
                        setShippingAddress(
                          `${cust.shippingAddress.street}, ${cust.shippingAddress.city}, ${cust.shippingAddress.state} ${cust.shippingAddress.zipCode}`
                        );
                      }
                    }}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 font-medium focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  >
                    {customers.map((cust) => (
                      <option key={cust.id} value={cust.id}>
                        {cust.name} {cust.company ? `(${cust.company})` : ""} - {cust.phone}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Channel & Scheduling Column */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-orange-500" />
                Channel & Delivery Schedule
              </label>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-medium text-slate-500 block mb-1">
                    Order Type
                  </label>
                  <select
                    value={orderType}
                    onChange={(e) => setOrderType(e.target.value as OrderType)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700"
                  >
                    <option value="advance_booking">Advance Booking</option>
                    <option value="b2b_wholesale">B2B Wholesale</option>
                    <option value="online">Online Delivery</option>
                    <option value="phone_booking">Phone Booking</option>
                    <option value="walk_in">Walk-in POS</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-medium text-slate-500 block mb-1">
                    Delivery Date
                  </label>
                  <input
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-medium text-slate-500 block mb-1">
                    Logistics Mode
                  </label>
                  <select
                    value={shippingMethod}
                    onChange={(e) => {
                      const method = e.target.value as any;
                      setShippingMethod(method);
                      if (method === "store_pickup") setShippingFee(0);
                      else if (method === "express_courier") setShippingFee(25);
                      else if (method === "freight_cargo") setShippingFee(50);
                      else setShippingFee(15);
                    }}
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700"
                  >
                    <option value="standard_delivery">Standard Delivery ($15)</option>
                    <option value="express_courier">Express Courier ($25)</option>
                    <option value="store_pickup">Store Pickup ($0)</option>
                    <option value="freight_cargo">Freight Cargo ($50)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-medium text-slate-500 block mb-1">
                    Delivery Destination
                  </label>
                  <input
                    type="text"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Shipping Address..."
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-700"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 2: Catalog Item Selection */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Box className="w-3.5 h-3.5 text-orange-500" />
                Line Items & Inventory Reservation
              </label>
              <span className="text-xs text-slate-500">
                {lineItems.length} {lineItems.length === 1 ? "item added" : "items added"}
              </span>
            </div>

            {/* Product Quick-Add Search Bar */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Type product name, SKU or category to add to order..."
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
              {/* Autocomplete Dropdown */}
              {productSearch.trim() && (
                <div className="absolute top-full left-0 right-0 z-20 mt-1 max-h-48 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg divide-y divide-slate-100">
                  {filteredCatalog.length === 0 ? (
                    <div className="p-3 text-xs text-slate-400 text-center">
                      No matching products found
                    </div>
                  ) : (
                    filteredCatalog.map((prod) => (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => handleAddProduct(prod)}
                        className="w-full px-3 py-2 text-left hover:bg-orange-50/60 flex items-center justify-between transition-colors"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-800">{prod.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono">
                            {prod.sku} • {prod.category}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-bold text-slate-900">
                            {formatCurrency(prod.unitPrice)}
                          </p>
                          <p
                            className={cn(
                              "text-[10px] font-medium",
                              prod.availableStock > 5
                                ? "text-emerald-600"
                                : "text-amber-600"
                            )}
                          >
                            {prod.availableStock} in stock
                          </p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Line Items Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200 uppercase tracking-wide">
                  <tr>
                    <th className="py-2.5 px-3">Product Description</th>
                    <th className="py-2.5 px-3">Unit Price</th>
                    <th className="py-2.5 px-3 text-center">Qty</th>
                    <th className="py-2.5 px-3">Tax %</th>
                    <th className="py-2.5 px-3">Line Discount ($)</th>
                    <th className="py-2.5 px-3 text-right">Line Total</th>
                    <th className="py-2.5 px-2 text-center w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lineItems.map((item, idx) => {
                    const lineGross = item.unitPrice * item.quantity;
                    const lineNet = Math.max(0, lineGross - item.discount);
                    const lineTotal = lineNet * (1 + item.taxRate);
                    const isExceedingStock = item.quantity > item.availableStock;

                    return (
                      <tr key={idx} className="hover:bg-slate-50/60">
                        {/* Name & SKU */}
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-800">{item.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1.5">
                            <span>{item.sku}</span>
                            <span
                              className={cn(
                                "px-1.5 py-0.2 rounded font-sans",
                                isExceedingStock
                                  ? "bg-rose-100 text-rose-700"
                                  : "bg-emerald-50 text-emerald-700"
                              )}
                            >
                              {item.availableStock} in stock
                            </span>
                          </div>
                        </td>

                        {/* Unit Price */}
                        <td className="py-2.5 px-3 font-medium text-slate-700">
                          {formatCurrency(item.unitPrice)}
                        </td>

                        {/* Quantity Spinner */}
                        <td className="py-2.5 px-3 text-center">
                          <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(idx, item.quantity - 1)}
                              className="px-2 py-1 text-slate-500 hover:bg-slate-100 font-bold"
                            >
                              -
                            </button>
                            <span className="px-2.5 py-1 text-xs font-bold text-slate-800 min-w-[28px] text-center">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleQuantityChange(idx, item.quantity + 1)}
                              className="px-2 py-1 text-slate-500 hover:bg-slate-100 font-bold"
                            >
                              +
                            </button>
                          </div>
                        </td>

                        {/* Tax Rate */}
                        <td className="py-2.5 px-3 text-slate-500">
                          {(item.taxRate * 100).toFixed(0)}%
                        </td>

                        {/* Line Discount */}
                        <td className="py-2.5 px-3">
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={item.discount || ""}
                            onChange={(e) =>
                              handleDiscountChange(idx, parseFloat(e.target.value) || 0)
                            }
                            placeholder="0.00"
                            className="w-20 px-2 py-1 bg-white border border-slate-200 rounded text-xs"
                          />
                        </td>

                        {/* Line Total */}
                        <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                          {formatCurrency(lineTotal, true)}
                        </td>

                        {/* Remove */}
                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            className="p-1 text-slate-400 hover:text-rose-600 rounded transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* SECTION 3: Payment, Advance Deposit & Settlement Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 bg-slate-50/80 rounded-xl border border-slate-200">
            {/* Payment & Deposit Mode */}
            <div className="space-y-3">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-orange-500" />
                Deposit & Payment Method
              </label>

              <div>
                <label className="text-[11px] font-medium text-slate-500 block mb-1">
                  Payment Mode
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["credit_card", "bank_transfer", "cash", "upi", "debit_card"] as PaymentMethod[]).map(
                    (m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPaymentMethod(m)}
                        className={cn(
                          "px-2.5 py-1.5 rounded-lg border text-xs font-semibold capitalize transition-all",
                          paymentMethod === m
                            ? "bg-orange-500 text-white border-orange-500 shadow-xs"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                        )}
                      >
                        {m.replace("_", " ")}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-medium text-slate-500 block mb-1">
                  Advance Deposit Paid ($)
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={depositAmount || ""}
                    onChange={(e) => setDepositAmount(parseFloat(e.target.value) || 0)}
                    placeholder="Enter deposit amount..."
                    className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-800"
                  />
                </div>
                <div className="flex items-center gap-2 mt-1.5">
                  <button
                    type="button"
                    onClick={() => setDepositAmount(0)}
                    className="text-[10px] font-medium text-slate-500 hover:text-slate-800 underline"
                  >
                    No Deposit ($0)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDepositAmount(Math.round(totals.totalAmount * 0.5))}
                    className="text-[10px] font-medium text-slate-500 hover:text-slate-800 underline"
                  >
                    50% Deposit ({formatCurrency(totals.totalAmount * 0.5)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setDepositAmount(totals.totalAmount)}
                    className="text-[10px] font-medium text-slate-500 hover:text-slate-800 underline"
                  >
                    Paid in Full ({formatCurrency(totals.totalAmount)})
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-medium text-slate-500 block mb-1">
                  Order Notes / Handling Instructions
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Call before delivery, fragile packing requested..."
                  rows={2}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                />
              </div>
            </div>

            {/* Financial Summary Box */}
            <div className="flex flex-col justify-between p-4 bg-white rounded-xl border border-slate-200/90 shadow-xs">
              <div className="space-y-2 text-xs">
                <h4 className="font-bold text-slate-800 uppercase tracking-wider mb-2">
                  Invoice Financial Summary
                </h4>
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal Net:</span>
                  <span className="font-semibold">{formatCurrency(totals.subtotal, true)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Calculated Tax:</span>
                  <span className="font-semibold">{formatCurrency(totals.taxTotal, true)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Logistics & Shipping:</span>
                  <span className="font-semibold">{formatCurrency(totals.fee, true)}</span>
                </div>
                {totals.discountTotal > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Total Discount:</span>
                    <span className="font-semibold">-{formatCurrency(totals.discountTotal, true)}</span>
                  </div>
                )}
                <div className="border-t border-slate-100 pt-2 flex justify-between text-sm font-bold text-slate-900">
                  <span>Grand Total:</span>
                  <span className="text-base text-orange-600">
                    {formatCurrency(totals.totalAmount, true)}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-amber-700 bg-amber-50 p-2 rounded-lg font-medium">
                  <span>Advance Deposit Paid:</span>
                  <span>{formatCurrency(depositAmount, true)}</span>
                </div>
                <div className="flex justify-between text-xs font-bold text-slate-800 bg-slate-100 p-2 rounded-lg">
                  <span>Remaining Balance Due:</span>
                  <span className={totals.balanceDue > 0 ? "text-rose-600" : "text-emerald-600"}>
                    {formatCurrency(totals.balanceDue, true)}
                  </span>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold shadow-sm shadow-orange-500/20 transition-all flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Confirm & Book Order
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
