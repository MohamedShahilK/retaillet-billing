/**
 * @fileoverview Fast Customer Selector & On-the-fly Customer Creation Component
 * @module components/billing/CustomerSelector
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Toggles between Walk-in Customer (instant checkout) and Existing/Corporate Customers
 * - Live search by customer name, mobile number, GSTIN, or company
 * - Place of Supply detection: dynamically flags Intra-State (CGST+SGST) vs Inter-State (IGST)
 * - Includes "+ Quick Add Customer" modal for uninterrupted billing flow
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useMemo } from "react";
import {
  User,
  Search,
  Plus,
  Check,
  Building2,
  Phone,
  MapPin,
  FileCheck2,
  Wallet,
  X,
  CreditCard,
  Sparkles,
} from "lucide-react";
import { CustomerSummary, IndianState } from "@/types/billing-management";
import { DEFAULT_WALK_IN_CUSTOMER, INDIAN_STATES } from "@/lib/gst";
import { cn } from "@/lib/utils";

export interface CustomerSelectorProps {
  /** Currently selected customer */
  selectedCustomer: CustomerSummary;
  /** Callback when customer changes */
  onSelectCustomer: (customer: CustomerSummary) => void;
  /** Business state code for tax comparison (e.g., "27") */
  businessStateCode?: string;
  /** Available customer directory */
  customers: CustomerSummary[];
  /** Callback when a new customer is registered */
  onAddNewCustomer: (newCustomer: CustomerSummary) => void;
}

/**
 * CustomerSelector Component
 */
export function CustomerSelector({
  selectedCustomer,
  onSelectCustomer,
  businessStateCode = "27",
  customers,
  onAddNewCustomer,
}: CustomerSelectorProps) {
  // --- 1. State Hooks ---
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // New Customer Form State
  const [formData, setFormData] = useState({
    name: "",
    mobile: "",
    email: "",
    gstin: "",
    pan: "",
    billingAddress: "",
    city: "Mumbai",
    stateCode: "27",
    pincode: "400001",
  });
  const [formError, setFormError] = useState<string | null>(null);

  // --- 2. Derived State & Computations ---
  const isInterState = selectedCustomer.stateCode !== businessStateCode;

  const filteredCustomers = useMemo(() => {
    if (!searchQuery.trim()) return customers;
    const q = searchQuery.toLowerCase();
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.mobile.includes(q) ||
        (c.gstin && c.gstin.toLowerCase().includes(q)) ||
        c.city.toLowerCase().includes(q)
    );
  }, [customers, searchQuery]);

  // --- 3. Event Handlers ---
  const handleSelect = (customer: CustomerSummary) => {
    onSelectCustomer(customer);
    setIsDropdownOpen(false);
    setSearchQuery("");
  };

  const handleCreateCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError("Customer name is required");
      return;
    }
    if (!formData.mobile.trim() || formData.mobile.length < 10) {
      setFormError("Valid 10-digit mobile number is required");
      return;
    }

    const stateObj = INDIAN_STATES.find((s) => s.code === formData.stateCode) || {
      code: "27",
      name: "Maharashtra",
    };

    const newCust: CustomerSummary = {
      id: `cust-${Date.now()}`,
      name: formData.name.trim(),
      mobile: formData.mobile.trim(),
      email: formData.email.trim() || undefined,
      gstin: formData.gstin.trim().toUpperCase() || undefined,
      pan: formData.pan.trim().toUpperCase() || undefined,
      billingAddress: formData.billingAddress.trim() || `${formData.city}, ${stateObj.name}`,
      city: formData.city.trim() || "Mumbai",
      state: stateObj.name,
      stateCode: stateObj.code,
      pincode: formData.pincode.trim() || "400001",
      creditBalance: 0,
      isWalkIn: false,
    };

    onAddNewCustomer(newCust);
    onSelectCustomer(newCust);
    setIsAddModalOpen(false);
    setIsDropdownOpen(false);
    setFormError(null);
    setFormData({
      name: "",
      mobile: "",
      email: "",
      gstin: "",
      pan: "",
      billingAddress: "",
      city: "Mumbai",
      stateCode: "27",
      pincode: "400001",
    });
  };

  return (
    <div className="relative bg-white rounded-xl border border-slate-200 p-3 shadow-xs">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center font-bold">
            <User className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              Customer & Place of Supply
            </span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-800">
                {selectedCustomer.name}
              </span>
              {selectedCustomer.isWalkIn ? (
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-600 rounded-md">
                  Counter Sale
                </span>
              ) : (
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md flex items-center gap-1">
                  <Building2 className="w-3 h-3" /> Registered
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Change / Search Trigger */}
        <div className="flex items-center gap-1.5">
          {selectedCustomer.id !== DEFAULT_WALK_IN_CUSTOMER.id && (
            <button
              onClick={() => onSelectCustomer(DEFAULT_WALK_IN_CUSTOMER)}
              className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-orange-600 hover:bg-orange-50 border border-slate-200 rounded-lg transition-colors"
              title="Reset to Walk-in customer"
            >
              Walk-in
            </button>
          )}

          <button
            onClick={() => setIsDropdownOpen((prev) => !prev)}
            className="px-3 py-1 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg flex items-center gap-1 shadow-xs transition-colors"
          >
            <Search className="w-3.5 h-3.5" />
            <span>{isDropdownOpen ? "Close" : "Change"}</span>
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="p-1 text-orange-600 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors"
            title="Quick Add Customer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Customer Meta Pill / Tax Indicator */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
        <div className="flex items-center gap-1 text-slate-600">
          <Phone className="w-3 h-3 text-slate-400" />
          <span>{selectedCustomer.mobile || "No Mobile"}</span>
        </div>

        <div className="flex items-center gap-1 text-slate-600">
          <MapPin className="w-3 h-3 text-slate-400" />
          <span>
            {selectedCustomer.city}, {selectedCustomer.state} ({selectedCustomer.stateCode})
          </span>
        </div>

        {selectedCustomer.gstin && (
          <div className="flex items-center gap-1 font-mono font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
            <FileCheck2 className="w-3 h-3 text-emerald-600" />
            <span>GSTIN: {selectedCustomer.gstin}</span>
          </div>
        )}

        {/* Dynamic Tax Regime Pill */}
        <div className="ml-auto">
          {isInterState ? (
            <span className="px-2.5 py-0.5 font-bold text-[11px] rounded-full bg-blue-100 text-blue-800 border border-blue-200">
              Inter-State (IGST 100%)
            </span>
          ) : (
            <span className="px-2.5 py-0.5 font-bold text-[11px] rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
              Intra-State (CGST 50% + SGST 50%)
            </span>
          )}
        </div>
      </div>

      {/* Search / Selection Dropdown Panel */}
      {isDropdownOpen && (
        <div className="absolute left-0 right-0 top-full mt-2 z-40 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                autoFocus
                placeholder="Search by customer name, mobile, GSTIN..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <button
              onClick={() => {
                setIsDropdownOpen(false);
                setIsAddModalOpen(true);
              }}
              className="px-2.5 py-1.5 text-xs font-semibold text-white bg-orange-500 hover:bg-orange-600 rounded-lg flex items-center gap-1 shadow-xs shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Customer</span>
            </button>
          </div>

          <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
            {filteredCustomers.length === 0 ? (
              <div className="p-6 text-center text-slate-500 text-xs">
                No matching customer found.
              </div>
            ) : (
              filteredCustomers.map((cust) => {
                const isSelected = cust.id === selectedCustomer.id;
                const isInter = cust.stateCode !== businessStateCode;

                return (
                  <div
                    key={cust.id}
                    onClick={() => handleSelect(cust)}
                    className={cn(
                      "p-3 flex items-center justify-between cursor-pointer transition-colors text-xs hover:bg-orange-50/60",
                      isSelected && "bg-orange-50/90 font-medium"
                    )}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800 text-sm">
                          {cust.name}
                        </span>
                        {cust.isWalkIn ? (
                          <span className="px-1.5 py-0.2 text-[10px] bg-slate-200 text-slate-700 rounded font-semibold">
                            Walk-In
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500">
                            ({cust.mobile})
                          </span>
                        )}
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-orange-600 ml-1" />
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-slate-500 text-[11px]">
                        <span>
                          {cust.city}, {cust.state} (Code: {cust.stateCode})
                        </span>
                        {cust.gstin && (
                          <span className="font-mono text-slate-600 bg-slate-100 px-1 rounded">
                            {cust.gstin}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <span
                        className={cn(
                          "px-2 py-0.5 text-[10px] font-bold rounded-full",
                          isInter
                            ? "bg-blue-100 text-blue-700"
                            : "bg-emerald-100 text-emerald-700"
                        )}
                      >
                        {isInter ? "IGST" : "CGST+SGST"}
                      </span>
                      {cust.creditBalance > 0 && (
                        <div className="text-[11px] text-amber-600 font-semibold mt-0.5">
                          Bal: ₹{cust.creditBalance.toLocaleString("en-IN")}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Quick Add Customer Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-orange-500 rounded-lg text-white">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-base">Quick Add Customer</h3>
                  <p className="text-xs text-slate-300">
                    Instantly save and apply to current invoice
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomer} className="p-5 space-y-4">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Customer / Business Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Acme Tech Solutions"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile Number * (10 Digits)
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    placeholder="e.g. 9820012345"
                    value={formData.mobile}
                    onChange={(e) =>
                      setFormData({ ...formData, mobile: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Customer GSTIN (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={15}
                    placeholder="e.g. 27AAACS1284K1Z3"
                    value={formData.gstin}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase();
                      const prefix = val.substring(0, 2);
                      const matchingState = INDIAN_STATES.find(
                        (s) => s.code === prefix
                      );
                      setFormData({
                        ...formData,
                        gstin: val,
                        stateCode: matchingState ? prefix : formData.stateCode,
                      });
                    }}
                    className="w-full px-3 py-2 text-xs font-mono uppercase border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    State & Place of Supply *
                  </label>
                  <select
                    value={formData.stateCode}
                    onChange={(e) =>
                      setFormData({ ...formData, stateCode: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
                  >
                    {INDIAN_STATES.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.code} - {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Mumbai"
                    value={formData.city}
                    onChange={(e) =>
                      setFormData({ ...formData, city: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="e.g. contact@acme.com"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Billing Address
                </label>
                <textarea
                  rows={2}
                  placeholder="Street address, building, area..."
                  value={formData.billingAddress}
                  onChange={(e) =>
                    setFormData({ ...formData, billingAddress: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-orange-500 hover:bg-orange-600 rounded-lg shadow-sm transition-colors"
                >
                  Save & Apply Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
