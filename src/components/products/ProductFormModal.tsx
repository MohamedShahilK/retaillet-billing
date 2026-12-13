/**
 * @fileoverview Complete Creation & Edit Modal Drawer for Product Catalog
 * @module components/products/ProductFormModal
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Real-time Gross Margin ($) and Profit Margin (%) calculations
 * - One-click Auto-SKU & Auto-Barcode generator helpers
 * - Complete input validation for all pricing, taxonomy, and stock fields
 * - Thumbnail image live preview with presets or custom URL
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Box,
  Sparkles,
  Barcode as BarcodeIcon,
  Calculator,
  Percent,
  TrendingUp,
  AlertCircle,
  Check,
  ImageIcon,
  Plus,
  Layers,
  Scale,
  Award,
  Upload,
} from "lucide-react";
import {
  Product,
  ProductCategory,
  ProductBrand,
  ProductUnit,
  TaxRateBracket,
  ItemStatus,
  ProductFormData,
} from "@/types/product-management";
import { cn, formatCurrency } from "@/lib/utils";

export interface ProductFormModalProps {
  /** Whether dialog is open */
  isOpen: boolean;
  /** Product being edited, or null when creating new */
  productToEdit: Product | null;
  /** Available categories */
  categories: ProductCategory[];
  /** Available brands */
  brands: ProductBrand[];
  /** Available units */
  units: ProductUnit[];
  /** Close callback */
  onClose: () => void;
  /** Submit product callback */
  onSubmit: (formData: ProductFormData) => void;
  /** Callback to open Category/Brand manager if user wants to add taxonomy on the fly */
  onOpenTaxonomyManager?: (tab: "categories" | "brands" | "units") => void;
}

const TAX_BRACKETS: TaxRateBracket[] = [0, 5, 12, 18, 28];

const PRESET_SAMPLE_IMAGES = [
  {
    label: "Tech / Phone",
    url: "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=300&auto=format&fit=crop&q=80",
  },
  {
    label: "Beverage / Can",
    url: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=300&auto=format&fit=crop&q=80",
  },
  {
    label: "Grocery / Pack",
    url: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=300&auto=format&fit=crop&q=80",
  },
  {
    label: "Bakery / Bread",
    url: "https://images.unsplash.com/photo-1586444248902-2f64eddc13df?w=300&auto=format&fit=crop&q=80",
  },
  {
    label: "Apparel / Clothes",
    url: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=300&auto=format&fit=crop&q=80",
  },
];

/**
 * Product Creation and Modification Dialog
 */
export function ProductFormModal({
  isOpen,
  productToEdit,
  categories,
  brands,
  units,
  onClose,
  onSubmit,
  onOpenTaxonomyManager,
}: ProductFormModalProps) {
  // Form State
  const [name, setName] = useState("");
  const [brandId, setBrandId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [hsnCode, setHsnCode] = useState("");
  const [purchasePrice, setPurchasePrice] = useState<number | string>(0);
  const [sellingPrice, setSellingPrice] = useState<number | string>(0);
  const [taxRate, setTaxRate] = useState<TaxRateBracket>(18);
  const [currentStock, setCurrentStock] = useState<number | string>(10);
  const [minStock, setMinStock] = useState<number | string>(5);
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | undefined>(undefined);
  const [imagePreview, setImagePreview] = useState("");
  const [status, setStatus] = useState<ItemStatus>("active");
  const [description, setDescription] = useState("");

  // Validation errors
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [activeSection, setActiveSection] = useState<"general" | "pricing" | "inventory">("general");

  // Populate or reset form when modal opens or editing changes
  useEffect(() => {
    if (productToEdit) {
      setName(productToEdit.name);
      setBrandId(productToEdit.brand.id);
      setCategoryId(productToEdit.category.id);
      setUnitId(productToEdit.unit.id);
      setSku(productToEdit.sku);
      setBarcode(productToEdit.barcode);
      setHsnCode(productToEdit.hsnCode);
      setPurchasePrice(productToEdit.purchasePrice);
      setSellingPrice(productToEdit.sellingPrice);
      setTaxRate(productToEdit.taxRate);
      setCurrentStock(productToEdit.currentStock);
      setMinStock(productToEdit.minStock);
      setImageUrl(productToEdit.imageUrl || "");
      setImageFile(undefined);
      setImagePreview("");
      setStatus(productToEdit.status);
      setDescription(productToEdit.description || "");
    } else {
      // Default initial states for new creation
      setName("");
      setBrandId(brands[0]?.id || "");
      setCategoryId(categories[0]?.id || "");
      setUnitId(units[0]?.id || "");
      setSku("");
      setBarcode("");
      setHsnCode("8517");
      setPurchasePrice("");
      setSellingPrice("");
      setTaxRate(18);
      setCurrentStock(10);
      setMinStock(5);
      setImageUrl("");
      setImageFile(undefined);
      setImagePreview("");
      setStatus("active");
      setDescription("");
    }
    setErrors({});
    setActiveSection("general");
  }, [productToEdit, isOpen, brands, categories, units]);

  if (!isOpen) return null;

  // --- Calculations for Profit Margin ---
  const numCost = Number(purchasePrice) || 0;
  const numSell = Number(sellingPrice) || 0;
  const grossProfit = numSell - numCost;
  const profitMarginPercent = numSell > 0 ? ((grossProfit / numSell) * 100).toFixed(1) : "0.0";
  const markupPercent = numCost > 0 ? ((grossProfit / numCost) * 100).toFixed(1) : "0.0";
  const isLoss = grossProfit < 0;

  // --- Auto-SKU Generator Helper ---
  const handleGenerateSku = () => {
    const selectedBrand = brands.find((b) => b.id === brandId);
    const selectedCat = categories.find((c) => c.id === categoryId);

    const brandPart = (selectedBrand?.code || "GEN").slice(0, 4).toUpperCase();
    const catPart = (selectedCat?.code || "ITEM").slice(0, 4).toUpperCase();

    // Clean first word of product name
    const namePart = name
      ? name
          .replace(/[^a-zA-Z0-9]/g, "")
          .slice(0, 4)
          .toUpperCase()
      : "PRD";

    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const generated = `${brandPart}-${catPart}-${namePart}-${randomSuffix}`;
    setSku(generated);
    if (errors.sku) {
      setErrors((prev) => ({ ...prev, sku: "" }));
    }
  };

  // --- Auto-Barcode Generator Helper (EAN-13 structure) ---
  const handleGenerateBarcode = () => {
    // Generate valid 13-digit EAN style number starting with 890 (India GS1 prefix)
    const randomMiddle = Math.floor(100000000 + Math.random() * 900000000).toString();
    const raw12 = `890${randomMiddle.slice(0, 9)}`;

    // Calculate EAN check digit
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      const digit = parseInt(raw12[i], 10);
      sum += i % 2 === 0 ? digit : digit * 3;
    }
    const checkDigit = (10 - (sum % 10)) % 10;
    const generatedBarcode = `${raw12}${checkDigit}`;

    setBarcode(generatedBarcode);
    if (errors.barcode) {
      setErrors((prev) => ({ ...prev, barcode: "" }));
    }
  };

  // --- Validation & Submit ---
  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) newErrors.name = "Product name is required.";
    if (!sku.trim()) newErrors.sku = "SKU code is required.";
    if (!barcode.trim()) newErrors.barcode = "Barcode is required.";
    if (!brandId) newErrors.brandId = "Please select a brand.";
    if (!categoryId) newErrors.categoryId = "Please select a category.";
    if (!unitId) newErrors.unitId = "Please select a unit of measure.";

    if (purchasePrice === "" || Number(purchasePrice) < 0) {
      newErrors.purchasePrice = "Purchase cost must be a positive number.";
    }
    if (sellingPrice === "" || Number(sellingPrice) < 0) {
      newErrors.sellingPrice = "Selling price must be a positive number.";
    }
    if (Number(sellingPrice) < Number(purchasePrice)) {
      newErrors.sellingPrice = "Selling price is lower than purchase cost (Selling at a loss).";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      return;
    }

    onSubmit({
      id: productToEdit ? productToEdit.id : undefined,
      name: name.trim(),
      brandId,
      categoryId,
      sku: sku.trim().toUpperCase(),
      barcode: barcode.trim(),
      unitId,
      purchasePrice: Number(purchasePrice),
      sellingPrice: Number(sellingPrice),
      taxRate,
      hsnCode: hsnCode.trim() || "8517",
      minStock: Number(minStock) || 0,
      currentStock: Number(currentStock) || 0,
      imageUrl: imageUrl.trim() || undefined,
      imageFile,
      status,
      description: description.trim() || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-orange-500 text-white rounded-xl shadow-xs">
              <Box className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {productToEdit ? "Edit Product Details" : "Create New Inventory Product"}
              </h2>
              <p className="text-xs text-slate-500">
                {productToEdit
                  ? `Updating SKU: ${productToEdit.sku}`
                  : "Fill in catalog specifications, GST tax brackets, and pricing margins"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-100 bg-white">
          <button
            type="button"
            onClick={() => setActiveSection("general")}
            className={cn(
              "px-4 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer",
              activeSection === "general"
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            1. General Info & Taxonomy
          </button>

          <button
            type="button"
            onClick={() => setActiveSection("pricing")}
            className={cn(
              "px-4 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5",
              activeSection === "pricing"
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            <span>2. Pricing, Margin & Tax</span>
            {numSell > 0 && (
              <span
                className={cn(
                  "px-1.5 py-0.2 text-[10px] rounded font-bold",
                  isLoss
                    ? "bg-rose-100 text-rose-700"
                    : "bg-emerald-100 text-emerald-800"
                )}
              >
                {profitMarginPercent}%
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveSection("inventory")}
            className={cn(
              "px-4 py-2 text-xs font-bold border-b-2 transition-all cursor-pointer",
              activeSection === "inventory"
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            3. Stock, Barcode & Media
          </button>
        </div>

        {/* Form Container */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* SECTION 1: GENERAL INFO */}
            {activeSection === "general" && (
              <div className="space-y-4">
                {/* Product Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Product Title / Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Apple iPhone 15 Pro 128GB, Amul Pure Butter 500g"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
                    }}
                    required
                    className={cn(
                      "w-full px-3.5 py-2.5 text-xs bg-white border rounded-xl focus:outline-none focus:ring-2 transition-all",
                      errors.name
                        ? "border-rose-400 focus:ring-rose-500/20"
                        : "border-slate-200 focus:ring-orange-500/20 focus:border-orange-500"
                    )}
                  />
                  {errors.name && (
                    <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1 font-medium">
                      <AlertCircle className="w-3 h-3" />
                      {errors.name}
                    </p>
                  )}
                </div>

                {/* Taxonomies Grid: Category, Brand, Unit */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Category */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        Category <span className="text-rose-500">*</span>
                      </label>
                      {onOpenTaxonomyManager && (
                        <button
                          type="button"
                          onClick={() => onOpenTaxonomyManager("categories")}
                          className="text-[10px] text-orange-600 hover:text-orange-700 font-semibold flex items-center gap-0.5 cursor-pointer"
                        >
                          <Plus className="w-2.5 h-2.5" />
                          <span>New</span>
                        </button>
                      )}
                    </div>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-slate-800"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Brand */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        Brand <span className="text-rose-500">*</span>
                      </label>
                      {onOpenTaxonomyManager && (
                        <button
                          type="button"
                          onClick={() => onOpenTaxonomyManager("brands")}
                          className="text-[10px] text-orange-600 hover:text-orange-700 font-semibold flex items-center gap-0.5 cursor-pointer"
                        >
                          <Plus className="w-2.5 h-2.5" />
                          <span>New</span>
                        </button>
                      )}
                    </div>
                    <select
                      value={brandId}
                      onChange={(e) => setBrandId(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-slate-800"
                    >
                      {brands.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Unit */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold text-slate-700">
                        Unit <span className="text-rose-500">*</span>
                      </label>
                      {onOpenTaxonomyManager && (
                        <button
                          type="button"
                          onClick={() => onOpenTaxonomyManager("units")}
                          className="text-[10px] text-orange-600 hover:text-orange-700 font-semibold flex items-center gap-0.5 cursor-pointer"
                        >
                          <Plus className="w-2.5 h-2.5" />
                          <span>New</span>
                        </button>
                      )}
                    </div>
                    <select
                      value={unitId}
                      onChange={(e) => setUnitId(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-slate-800"
                    >
                      {units.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.shortCode})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Status Toggle & HSN Code */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      HSN / SAC Code
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 8517, 0401, 2202"
                      value={hsnCode}
                      onChange={(e) => setHsnCode(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 uppercase font-mono"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Harmonized System Nomenclature for GST invoices
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Catalog Status
                    </label>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setStatus("active")}
                        className={cn(
                          "flex-1 py-2 px-3 text-xs font-bold rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1.5",
                          status === "active"
                            ? "bg-emerald-50 border-emerald-300 text-emerald-800 shadow-2xs"
                            : "bg-white border-slate-200 text-slate-500"
                        )}
                      >
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Active</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setStatus("inactive")}
                        className={cn(
                          "flex-1 py-2 px-3 text-xs font-bold rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1.5",
                          status === "inactive"
                            ? "bg-slate-100 border-slate-300 text-slate-800 shadow-2xs"
                            : "bg-white border-slate-200 text-slate-500"
                        )}
                      >
                        <span>Inactive</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Product Description (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Provide customer-facing specifications or internal stock notes..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 text-slate-800 resize-none"
                  />
                </div>
              </div>
            )}

            {/* SECTION 2: PRICING, MARGIN & TAX */}
            {activeSection === "pricing" && (
              <div className="space-y-5">
                {/* Cost and Selling Price Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Purchase Price */}
                  <div className="bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Purchase Cost Price ($) <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] text-slate-400 block mb-2">
                      Cost paid to vendor / supplier
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={purchasePrice}
                      onChange={(e) => setPurchasePrice(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 text-sm font-bold bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    />
                    {errors.purchasePrice && (
                      <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        {errors.purchasePrice}
                      </p>
                    )}
                  </div>

                  {/* Selling Price */}
                  <div className="bg-orange-50/40 p-4 rounded-xl border border-orange-200/80">
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Selling Retail Price ($) <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[11px] text-slate-500 block mb-2">
                      Customer retail price at POS
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={sellingPrice}
                      onChange={(e) => setSellingPrice(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 text-sm font-bold bg-white border border-orange-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                    />
                    {errors.sellingPrice && (
                      <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1 font-semibold">
                        <AlertCircle className="w-3 h-3" />
                        {errors.sellingPrice}
                      </p>
                    )}
                  </div>
                </div>

                {/* Profit Margin Analytical Display Card */}
                <div
                  className={cn(
                    "p-4 rounded-2xl border transition-all",
                    isLoss
                      ? "bg-rose-50 border-rose-200 text-rose-900"
                      : "bg-emerald-50/80 border-emerald-200/80 text-emerald-950"
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Calculator className="w-4 h-4 text-emerald-700" />
                      <h4 className="text-xs font-bold uppercase tracking-wider">
                        Live Profit Margin Analysis
                      </h4>
                    </div>
                    {isLoss ? (
                      <span className="text-xs font-bold text-rose-700 bg-rose-100 px-2.5 py-0.5 rounded-full">
                        Negative Margin (Selling at Loss)
                      </span>
                    ) : (
                      <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        Healthy Margin
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-slate-200/60">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">
                        Gross Profit / Unit
                      </span>
                      <span
                        className={cn(
                          "text-base font-extrabold",
                          isLoss ? "text-rose-600" : "text-emerald-700"
                        )}
                      >
                        {formatCurrency(grossProfit, true)}
                      </span>
                    </div>

                    <div className="border-x border-slate-200 px-1">
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">
                        Profit Margin (%)
                      </span>
                      <span
                        className={cn(
                          "text-base font-extrabold",
                          isLoss ? "text-rose-600" : "text-emerald-700"
                        )}
                      >
                        {profitMarginPercent}%
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-500 block">
                        Markup on Cost (%)
                      </span>
                      <span
                        className={cn(
                          "text-base font-extrabold",
                          isLoss ? "text-rose-600" : "text-emerald-700"
                        )}
                      >
                        {markupPercent}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Tax Rate GST Brackets */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Applicable GST / VAT Tax Bracket <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {TAX_BRACKETS.map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setTaxRate(rate)}
                        className={cn(
                          "py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer flex flex-col items-center gap-0.5",
                          taxRate === rate
                            ? "bg-orange-500 text-white border-orange-600 shadow-xs ring-1 ring-orange-500"
                            : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                        )}
                      >
                        <span className="text-sm">{rate}%</span>
                        <span
                          className={cn(
                            "text-[10px] font-normal",
                            taxRate === rate ? "text-orange-100" : "text-slate-400"
                          )}
                        >
                          {rate === 0 ? "Exempt" : "GST Bracket"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 3: STOCK, BARCODE & MEDIA */}
            {activeSection === "inventory" && (
              <div className="space-y-5">
                {/* SKU Code with Auto Generator */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Stock Keeping Unit (SKU) <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleGenerateSku}
                      className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Auto-Generate SKU</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="e.g. APPL-IP15P-128NT"
                    value={sku}
                    onChange={(e) => {
                      setSku(e.target.value.toUpperCase());
                      if (errors.sku) setErrors((prev) => ({ ...prev, sku: "" }));
                    }}
                    required
                    className={cn(
                      "w-full px-3.5 py-2 text-xs bg-white border rounded-xl focus:outline-none focus:ring-2 font-mono uppercase font-semibold",
                      errors.sku
                        ? "border-rose-400 focus:ring-rose-500/20"
                        : "border-slate-200 focus:ring-orange-500/20 focus:border-orange-500"
                    )}
                  />
                  {errors.sku && (
                    <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.sku}
                    </p>
                  )}
                </div>

                {/* Barcode with Auto Generator */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Barcode (EAN-13 / Code-128) <span className="text-rose-500">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={handleGenerateBarcode}
                      className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:text-orange-700 cursor-pointer"
                    >
                      <BarcodeIcon className="w-3.5 h-3.5" />
                      <span>Generate EAN-13 Barcode</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="e.g. 8901234560012"
                    value={barcode}
                    onChange={(e) => {
                      setBarcode(e.target.value);
                      if (errors.barcode) setErrors((prev) => ({ ...prev, barcode: "" }));
                    }}
                    required
                    className={cn(
                      "w-full px-3.5 py-2 text-xs bg-white border rounded-xl focus:outline-none focus:ring-2 font-mono font-semibold",
                      errors.barcode
                        ? "border-rose-400 focus:ring-rose-500/20"
                        : "border-slate-200 focus:ring-orange-500/20 focus:border-orange-500"
                    )}
                  />
                  {errors.barcode && (
                    <p className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {errors.barcode}
                    </p>
                  )}
                </div>

                {/* Stock Quantities: Current & Minimum Threshold */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Initial On-Hand Stock <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={currentStock}
                      onChange={(e) => setCurrentStock(e.target.value)}
                      required
                      className="w-full px-3.5 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Low-Stock Warning Threshold <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={minStock}
                      onChange={(e) => setMinStock(e.target.value)}
                      required
                      className="w-full px-3.5 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    />
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      Triggers low-inventory alert when stock falls below this number
                    </span>
                  </div>
                </div>

                {/* Product Image URL & Live Thumbnail Preview */}
                <div className="pt-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Product Image (URL / Presets)
                  </label>
                  <div className="flex gap-3 items-start">
                    {/* Thumbnail Preview Box */}
                    <div className="w-16 h-16 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
                      {imagePreview || imageUrl ? (
                        <img
                          src={imagePreview || imageUrl}
                          alt="Product preview"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "";
                          }}
                        />
                      ) : (
                        <ImageIcon className="w-6 h-6 text-slate-300" />
                      )}
                    </div>

                    <div className="flex-1 space-y-2">
                      <label className="flex items-center justify-center gap-2 w-full py-2 px-3 border border-dashed border-indigo-300 bg-indigo-50/40 rounded-xl text-xs font-semibold text-indigo-700 hover:bg-indigo-50 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{imageFile ? imageFile.name : "Upload Image (Vercel Blob)"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setImageFile(f);
                            setImagePreview(URL.createObjectURL(f));
                          }}
                          className="hidden"
                        />
                      </label>

                      <input
                        type="url"
                        placeholder="Or paste image URL..."
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
                      />

                      {/* Quick Presets */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] text-slate-400 font-semibold">Presets:</span>
                        {PRESET_SAMPLE_IMAGES.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setImageUrl(preset.url)}
                            className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Modal Footer Controls */}
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
            {/* Section Stepper Buttons */}
            <div className="flex items-center gap-2">
              {activeSection !== "general" && (
                <button
                  type="button"
                  onClick={() =>
                    setActiveSection(
                      activeSection === "inventory" ? "pricing" : "general"
                    )
                  }
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Previous
                </button>
              )}
              {activeSection !== "inventory" && (
                <button
                  type="button"
                  onClick={() =>
                    setActiveSection(
                      activeSection === "general" ? "pricing" : "inventory"
                    )
                  }
                  className="px-3 py-1.5 text-xs font-semibold text-orange-600 bg-orange-50 border border-orange-200 rounded-lg hover:bg-orange-100 transition-colors cursor-pointer"
                >
                  Next: {activeSection === "general" ? "Pricing & Margin" : "Stock & Barcode"}
                </button>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{productToEdit ? "Save Changes" : "Save Product"}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
