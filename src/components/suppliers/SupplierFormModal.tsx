/**
 * @fileoverview Supplier Creation and Modification Modal Dialog
 * @module components/suppliers/SupplierFormModal
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Comprehensive form validation for corporate contact, statutory GSTIN,
 *   banking information, and commercial credit terms.
 * - Accessible modal dialog with keyboard navigation and focus management.
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Building2,
  User,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  FileText,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from "lucide-react";
import {
  Supplier,
  PaymentTerms,
  SupplierStatus,
} from "@/types/supplier-management";
import { validateGSTIN, GST_STATE_CODES } from "@/data/mock-suppliers";
import { cn } from "@/lib/utils";

/**
 * Props definition for SupplierFormModal
 */
export interface SupplierFormModalProps {
  /** Whether the modal is visibly rendered */
  isOpen: boolean;
  /** Callback to close the modal */
  onClose: () => void;
  /** Callback invoked on successful form submission */
  onSave: (supplierData: Omit<Supplier, "id" | "createdAt" | "updatedAt"> & { id?: string }) => void;
  /** Existing supplier record to prefill when editing (null for new creation) */
  initialSupplier?: Supplier | null;
}

const PAYMENT_TERMS_OPTIONS: PaymentTerms[] = [
  "Net 15",
  "Net 30",
  "Net 45",
  "Net 60",
  "Cash on Delivery",
  "Due on Receipt",
  "Advance",
];

const CATEGORY_OPTIONS = [
  "FMCG & Groceries",
  "Dairy & Frozen",
  "Hardware & POS Terminals",
  "Packaging & Logistics",
  "Beverages & Syrups",
  "Store Supplies & Paper",
  "Organic Spices & Condiments",
  "Fresh Farm Produce",
  "Store Fixtures & Shelving",
  "General Merchandise",
];

/**
 * Supplier Create & Edit Modal Dialog
 */
export function SupplierFormModal({
  isOpen,
  onClose,
  onSave,
  initialSupplier,
}: SupplierFormModalProps) {
  // --- 1. Form State Hooks ---
  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState("FMCG & Groceries");
  const [status, setStatus] = useState<SupplierStatus>("Active");

  // Address
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("Maharashtra");
  const [postalCode, setPostalCode] = useState("");
  const [country, setCountry] = useState("India");

  // Statutory Tax (GSTIN)
  const [gstin, setGstin] = useState("");
  const [gstinFeedback, setGstinFeedback] = useState<{
    isValid: boolean;
    stateName?: string;
    errorMessage?: string;
  } | null>(null);

  // Commercial Terms
  const [paymentTerms, setPaymentTerms] = useState<PaymentTerms>("Net 30");
  const [notes, setNotes] = useState("");

  // Bank Details
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [ifscOrSwiftCode, setIfscOrSwiftCode] = useState("");
  const [accountHolderName, setAccountHolderName] = useState("");
  const [accountType, setAccountType] = useState<"Current" | "Savings">("Current");
  const [branchName, setBranchName] = useState("");

  // Validation Errors
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Prefill state on initialSupplier change
  useEffect(() => {
    if (initialSupplier) {
      setCompanyName(initialSupplier.companyName);
      setContactPerson(initialSupplier.contactPerson);
      setPhone(initialSupplier.phone);
      setMobileNumber(initialSupplier.mobileNumber || "");
      setEmail(initialSupplier.email);
      setCategory(initialSupplier.category || "FMCG & Groceries");
      setStatus(initialSupplier.status);

      setStreet(initialSupplier.address.street);
      setCity(initialSupplier.address.city);
      setState(initialSupplier.address.state);
      setPostalCode(initialSupplier.address.postalCode);
      setCountry(initialSupplier.address.country);

      setGstin(initialSupplier.gstin);
      setPaymentTerms(initialSupplier.paymentTerms);
      setNotes(initialSupplier.notes || "");

      setBankName(initialSupplier.bankDetails.bankName);
      setAccountNumber(initialSupplier.bankDetails.accountNumber);
      setIfscOrSwiftCode(initialSupplier.bankDetails.ifscOrSwiftCode);
      setAccountHolderName(initialSupplier.bankDetails.accountHolderName);
      setAccountType(initialSupplier.bankDetails.accountType);
      setBranchName(initialSupplier.bankDetails.branchName || "");

      const gstinVal = validateGSTIN(initialSupplier.gstin);
      setGstinFeedback(gstinVal);
    } else {
      // Reset form
      setCompanyName("");
      setContactPerson("");
      setPhone("");
      setMobileNumber("");
      setEmail("");
      setCategory("FMCG & Groceries");
      setStatus("Active");
      setStreet("");
      setCity("");
      setState("Maharashtra");
      setPostalCode("");
      setCountry("India");
      setGstin("");
      setGstinFeedback(null);
      setPaymentTerms("Net 30");
      setNotes("");
      setBankName("");
      setAccountNumber("");
      setIfscOrSwiftCode("");
      setAccountHolderName("");
      setAccountType("Current");
      setBranchName("");
    }
    setErrors({});
  }, [initialSupplier, isOpen]);

  // Handle GSTIN live change and formatting
  const handleGstinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 15);
    setGstin(rawVal);
    if (rawVal.length > 0) {
      const result = validateGSTIN(rawVal);
      setGstinFeedback(result);
    } else {
      setGstinFeedback(null);
    }
    if (errors.gstin) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.gstin;
        return copy;
      });
    }
  };

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Validate entire form before submission
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!companyName.trim() || companyName.trim().length < 2) {
      newErrors.companyName = "Company / Supplier name must be at least 2 characters.";
    }

    if (!contactPerson.trim()) {
      newErrors.contactPerson = "Contact person name is required.";
    }

    if (!phone.trim()) {
      newErrors.phone = "Primary phone number is required.";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      newErrors.email = "Valid corporate email address is required.";
    }

    // GSTIN Validation
    const gstinValidation = validateGSTIN(gstin);
    if (!gstinValidation.isValid) {
      newErrors.gstin = gstinValidation.errorMessage || "Valid 15-character statutory GSTIN is required.";
    }

    // Address
    if (!street.trim()) {
      newErrors.street = "Street address is required.";
    }
    if (!city.trim()) {
      newErrors.city = "City is required.";
    }
    if (!postalCode.trim()) {
      newErrors.postalCode = "Postal / PIN code is required.";
    }

    // Bank Validation
    if (!bankName.trim()) {
      newErrors.bankName = "Bank name is required.";
    }
    if (!accountNumber.trim()) {
      newErrors.accountNumber = "Account number is required.";
    }
    if (!ifscOrSwiftCode.trim()) {
      newErrors.ifscOrSwiftCode = "IFSC or SWIFT code is required.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);

    try {
      onSave({
        id: initialSupplier?.id,
        companyName: companyName.trim(),
        contactPerson: contactPerson.trim(),
        phone: phone.trim(),
        mobileNumber: mobileNumber.trim() || undefined,
        email: email.trim().toLowerCase(),
        category,
        status,
        address: {
          street: street.trim(),
          city: city.trim(),
          state: state.trim(),
          postalCode: postalCode.trim(),
          country: country.trim(),
        },
        gstin: gstin.trim().toUpperCase(),
        paymentTerms,
        totalPurchases: initialSupplier ? initialSupplier.totalPurchases : 0,
        pendingBalance: initialSupplier ? initialSupplier.pendingBalance : 0,
        bankDetails: {
          bankName: bankName.trim(),
          accountNumber: accountNumber.trim(),
          ifscOrSwiftCode: ifscOrSwiftCode.trim().toUpperCase(),
          accountHolderName: (accountHolderName.trim() || companyName.trim()),
          accountType,
          branchName: branchName.trim() || undefined,
        },
        notes: notes.trim() || undefined,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {initialSupplier ? "Edit Supplier Record" : "Add New Supplier"}
              </h2>
              <p className="text-xs text-slate-500">
                {initialSupplier
                  ? `Update commercial and banking details for ${initialSupplier.companyName}`
                  : "Register a wholesale distributor or vendor partner for inventory procurement"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Section 1: Corporate Details */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-orange-500" />
              1. Corporate & Contact Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Supplier / Company Legal Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Hindustan Agro Foods Pvt Ltd"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className={cn(
                    "w-full px-3.5 py-2 text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 transition-all",
                    errors.companyName
                      ? "border-rose-300 focus:ring-rose-200"
                      : "border-slate-200 focus:ring-orange-100 focus:border-orange-500"
                  )}
                />
                {errors.companyName && (
                  <p className="text-xs text-rose-500 mt-1">{errors.companyName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Primary Contact Person <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Rajesh Sharma"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  className={cn(
                    "w-full px-3.5 py-2 text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 transition-all",
                    errors.contactPerson
                      ? "border-rose-300 focus:ring-rose-200"
                      : "border-slate-200 focus:ring-orange-100 focus:border-orange-500"
                  )}
                />
                {errors.contactPerson && (
                  <p className="text-xs text-rose-500 mt-1">{errors.contactPerson}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Procurement Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  placeholder="e.g. billing@vendorcorp.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={cn(
                    "w-full px-3.5 py-2 text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 transition-all",
                    errors.email
                      ? "border-rose-300 focus:ring-rose-200"
                      : "border-slate-200 focus:ring-orange-100 focus:border-orange-500"
                  )}
                />
                {errors.email && (
                  <p className="text-xs text-rose-500 mt-1">{errors.email}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Primary Phone <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    placeholder="+91 22 2834 1234"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={cn(
                      "w-full px-3 py-2 text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 transition-all",
                      errors.phone
                        ? "border-rose-300 focus:ring-rose-200"
                        : "border-slate-200 focus:ring-orange-100 focus:border-orange-500"
                    )}
                  />
                  {errors.phone && (
                    <p className="text-xs text-rose-500 mt-1">{errors.phone}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile / WhatsApp
                  </label>
                  <input
                    type="tel"
                    placeholder="+91 98201 12345"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Product / Industry Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-500"
                >
                  {CATEGORY_OPTIONS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Supplier Operational Status
                </label>
                <div className="flex items-center gap-4 mt-2">
                  <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      checked={status === "Active"}
                      onChange={() => setStatus("Active")}
                      className="text-orange-500 focus:ring-orange-400"
                    />
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Active (Eligible for Orders)
                    </span>
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="status"
                      checked={status === "Inactive"}
                      onChange={() => setStatus("Inactive")}
                      className="text-orange-500 focus:ring-orange-400"
                    />
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-200">
                      Inactive
                    </span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Statutory Tax & GSTIN Registration */}
          <div className="pt-2 border-t border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
              <FileText className="w-4 h-4 text-orange-500" />
              2. Statutory GST Identification Number (GSTIN)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    15-Character Supplier GSTIN <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] font-mono text-slate-400">
                    {gstin.length}/15 chars
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    maxLength={15}
                    placeholder="e.g. 27AABCH1234F1Z8"
                    value={gstin}
                    onChange={handleGstinChange}
                    className={cn(
                      "w-full px-3.5 py-2 font-mono uppercase tracking-wider text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 transition-all",
                      errors.gstin
                        ? "border-rose-300 focus:ring-rose-200"
                        : gstinFeedback?.isValid
                        ? "border-emerald-400 focus:ring-emerald-100"
                        : "border-slate-200 focus:ring-orange-100 focus:border-orange-500"
                    )}
                  />
                  {gstinFeedback?.isValid && (
                    <div className="absolute right-3 top-2.5 text-emerald-600">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                  )}
                </div>

                {errors.gstin ? (
                  <p className="text-xs text-rose-500 mt-1">{errors.gstin}</p>
                ) : gstinFeedback?.isValid ? (
                  <p className="text-xs text-emerald-600 font-medium mt-1 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 inline" />
                    Verified GSTIN — Registered in {gstinFeedback.stateName}
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-500 mt-1">
                    Format: 2-digit state code + 10-char PAN + 1 entity + &apos;Z&apos; + 1 check digit.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Payment Terms Agreed <span className="text-rose-500">*</span>
                </label>
                <select
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(e.target.value as PaymentTerms)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-500"
                >
                  {PAYMENT_TERMS_OPTIONS.map((term) => (
                    <option key={term} value={term}>
                      {term}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500 mt-1">
                  Determines accounts payable due date calculation on incoming purchase bills.
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: Registered Business Address */}
          <div className="pt-2 border-t border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-orange-500" />
              3. Registered Business Address
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Street Address & Industrial Area <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Plot 42, MIDC Industrial Area, Andheri East"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className={cn(
                    "w-full px-3.5 py-2 text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 transition-all",
                    errors.street
                      ? "border-rose-300 focus:ring-rose-200"
                      : "border-slate-200 focus:ring-orange-100 focus:border-orange-500"
                  )}
                />
                {errors.street && (
                  <p className="text-xs text-rose-500 mt-1">{errors.street}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  City / Municipality <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Mumbai"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className={cn(
                    "w-full px-3.5 py-2 text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 transition-all",
                    errors.city
                      ? "border-rose-300 focus:ring-rose-200"
                      : "border-slate-200 focus:ring-orange-100 focus:border-orange-500"
                  )}
                />
                {errors.city && <p className="text-xs text-rose-500 mt-1">{errors.city}</p>}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    State / Territory <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Maharashtra"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Postal / PIN Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 400093"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className={cn(
                      "w-full px-3 py-2 text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 transition-all",
                      errors.postalCode
                        ? "border-rose-300 focus:ring-rose-200"
                        : "border-slate-200 focus:ring-orange-100 focus:border-orange-500"
                    )}
                  />
                  {errors.postalCode && (
                    <p className="text-xs text-rose-500 mt-1">{errors.postalCode}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Banking & Wire Settlement Details */}
          <div className="pt-2 border-t border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-orange-500" />
              4. Bank Account Details (Disbursements & Wire Transfers)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Bank Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. HDFC Bank / State Bank of India"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className={cn(
                    "w-full px-3.5 py-2 text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 transition-all",
                    errors.bankName
                      ? "border-rose-300 focus:ring-rose-200"
                      : "border-slate-200 focus:ring-orange-100 focus:border-orange-500"
                  )}
                />
                {errors.bankName && (
                  <p className="text-xs text-rose-500 mt-1">{errors.bankName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Account Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. 50200012345678"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className={cn(
                    "w-full px-3.5 py-2 font-mono text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 transition-all",
                    errors.accountNumber
                      ? "border-rose-300 focus:ring-rose-200"
                      : "border-slate-200 focus:ring-orange-100 focus:border-orange-500"
                  )}
                />
                {errors.accountNumber && (
                  <p className="text-xs text-rose-500 mt-1">{errors.accountNumber}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    IFSC / SWIFT Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. HDFC0000042"
                    value={ifscOrSwiftCode}
                    onChange={(e) => setIfscOrSwiftCode(e.target.value.toUpperCase())}
                    className={cn(
                      "w-full px-3 py-2 font-mono uppercase text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 transition-all",
                      errors.ifscOrSwiftCode
                        ? "border-rose-300 focus:ring-rose-200"
                        : "border-slate-200 focus:ring-orange-100 focus:border-orange-500"
                    )}
                  />
                  {errors.ifscOrSwiftCode && (
                    <p className="text-xs text-rose-500 mt-1">{errors.ifscOrSwiftCode}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Account Type
                  </label>
                  <select
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value as "Current" | "Savings")}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-500"
                  >
                    <option value="Current">Current A/C</option>
                    <option value="Savings">Savings A/C</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Beneficiary Name as per Bank Records
                </label>
                <input
                  type="text"
                  placeholder="Defaults to company name if blank"
                  value={accountHolderName}
                  onChange={(e) => setAccountHolderName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Internal Procurement Memo / Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="Notes regarding delivery schedules, minimum order quantities, credit extensions..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-orange-100 focus:border-orange-500"
                />
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 sticky bottom-0 bg-white py-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2 text-sm font-semibold text-white bg-orange-500 hover:bg-orange-600 active:bg-orange-700 rounded-lg shadow-xs shadow-orange-500/20 disabled:opacity-50 transition-colors"
            >
              {isSubmitting
                ? "Saving Record..."
                : initialSupplier
                ? "Update Supplier"
                : "Register Supplier"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
