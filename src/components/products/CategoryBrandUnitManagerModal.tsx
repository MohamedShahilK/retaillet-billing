/**
 * @fileoverview Modal Manager for Categories, Brands, and Units of Measure
 * @module components/products/CategoryBrandUnitManagerModal
 *
 * Requirements & Standards:
 * - Conforms to Retaillet UI Standards v1.2.0 (STANDARDS.md)
 * - Quick administrative control over taxonomies (Categories, Brands, Units)
 * - Add, toggle status, and inspect catalog associations
 *
 * @author Senior Development Team
 */

"use client";

import React, { useState } from "react";
import {
  X,
  Layers,
  Award,
  Scale,
  Plus,
  Trash2,
  Check,
  Edit2,
  AlertCircle,
  Tag,
  Building,
} from "lucide-react";
import {
  ProductCategory,
  ProductBrand,
  ProductUnit,
} from "@/types/product-management";
import { cn } from "@/lib/utils";

export interface CategoryBrandUnitManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: ProductCategory[];
  brands: ProductBrand[];
  units: ProductUnit[];
  onUpdateCategories: (categories: ProductCategory[]) => void;
  onUpdateBrands: (brands: ProductBrand[]) => void;
  onUpdateUnits: (units: ProductUnit[]) => void;
  defaultTab?: "categories" | "brands" | "units";
}

/**
 * Fast Category, Brand & Unit Quick-Manager Modal
 */
export function CategoryBrandUnitManagerModal({
  isOpen,
  onClose,
  categories,
  brands,
  units,
  onUpdateCategories,
  onUpdateBrands,
  onUpdateUnits,
  defaultTab = "categories",
}: CategoryBrandUnitManagerModalProps) {
  const [activeTab, setActiveTab] = useState<"categories" | "brands" | "units">(defaultTab);

  // New Category Form State
  const [newCatName, setNewCatName] = useState("");
  const [newCatCode, setNewCatCode] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");
  const [newCatColor, setNewCatColor] = useState("#3B82F6");

  // New Brand Form State
  const [newBrandName, setNewBrandName] = useState("");
  const [newBrandCode, setNewBrandCode] = useState("");
  const [newBrandOrigin, setNewBrandOrigin] = useState("");

  // New Unit Form State
  const [newUnitName, setNewUnitName] = useState("");
  const [newUnitShortCode, setNewUnitShortCode] = useState("");
  const [newUnitAllowDecimals, setNewUnitAllowDecimals] = useState(false);

  // Errors / feedback
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const showNotification = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 3000);
  };

  // --- Handlers for Categories ---
  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    const code =
      newCatCode.trim() ||
      newCatName.trim().slice(0, 4).toUpperCase().replace(/\s+/g, "");

    const newCategory: ProductCategory = {
      id: `cat-${Date.now()}`,
      name: newCatName.trim(),
      code,
      description: newCatDesc.trim() || undefined,
      colorHex: newCatColor,
      productCount: 0,
      isActive: true,
    };

    onUpdateCategories([...categories, newCategory]);
    setNewCatName("");
    setNewCatCode("");
    setNewCatDesc("");
    showNotification(`Category "${newCategory.name}" added successfully`);
  };

  const handleToggleCategory = (id: string) => {
    onUpdateCategories(
      categories.map((c) => (c.id === id ? { ...c, isActive: !c.isActive } : c))
    );
  };

  const handleDeleteCategory = (id: string) => {
    const target = categories.find((c) => c.id === id);
    if (target?.productCount && target.productCount > 0) {
      alert(`Cannot delete category with ${target.productCount} active products.`);
      return;
    }
    onUpdateCategories(categories.filter((c) => c.id !== id));
    showNotification("Category removed");
  };

  // --- Handlers for Brands ---
  const handleAddBrand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrandName.trim()) return;

    const code =
      newBrandCode.trim() ||
      newBrandName.trim().slice(0, 4).toUpperCase().replace(/\s+/g, "");

    const newBrand: ProductBrand = {
      id: `brand-${Date.now()}`,
      name: newBrandName.trim(),
      code,
      origin: newBrandOrigin.trim() || "Global",
      productCount: 0,
      isActive: true,
    };

    onUpdateBrands([...brands, newBrand]);
    setNewBrandName("");
    setNewBrandCode("");
    setNewBrandOrigin("");
    showNotification(`Brand "${newBrand.name}" added successfully`);
  };

  const handleToggleBrand = (id: string) => {
    onUpdateBrands(
      brands.map((b) => (b.id === id ? { ...b, isActive: !b.isActive } : b))
    );
  };

  const handleDeleteBrand = (id: string) => {
    const target = brands.find((b) => b.id === id);
    if (target?.productCount && target.productCount > 0) {
      alert(`Cannot delete brand with ${target.productCount} active products.`);
      return;
    }
    onUpdateBrands(brands.filter((b) => b.id !== id));
    showNotification("Brand removed");
  };

  // --- Handlers for Units ---
  const handleAddUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUnitName.trim() || !newUnitShortCode.trim()) return;

    const newUnit: ProductUnit = {
      id: `unit-${Date.now()}`,
      name: newUnitName.trim(),
      shortCode: newUnitShortCode.trim().toLowerCase(),
      allowDecimals: newUnitAllowDecimals,
      isActive: true,
    };

    onUpdateUnits([...units, newUnit]);
    setNewUnitName("");
    setNewUnitShortCode("");
    setNewUnitAllowDecimals(false);
    showNotification(`Unit "${newUnit.name} (${newUnit.shortCode})" created`);
  };

  const handleToggleUnit = (id: string) => {
    onUpdateUnits(
      units.map((u) => (u.id === id ? { ...u, isActive: !u.isActive } : u))
    );
  };

  const handleDeleteUnit = (id: string) => {
    onUpdateUnits(units.filter((u) => u.id !== id));
    showNotification("Unit removed");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-orange-50 text-orange-600 rounded-xl border border-orange-200">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Catalog Taxonomies & Master Data
              </h3>
              <p className="text-xs text-slate-500">
                Manage Categories, Brands, and Measurement Units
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

        {/* Tab Selection */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-100 bg-white">
          <button
            onClick={() => setActiveTab("categories")}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer",
              activeTab === "categories"
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            <Layers className="w-4 h-4" />
            <span>Categories ({categories.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("brands")}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer",
              activeTab === "brands"
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            <Award className="w-4 h-4" />
            <span>Brands ({brands.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("units")}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all cursor-pointer",
              activeTab === "units"
                ? "border-orange-500 text-orange-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            <Scale className="w-4 h-4" />
            <span>Units of Measure ({units.length})</span>
          </button>
        </div>

        {/* Feedback Alert */}
        {feedbackMsg && (
          <div className="px-6 py-2 bg-emerald-50 border-b border-emerald-100 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <Check className="w-3.5 h-3.5 text-emerald-600" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: CATEGORIES */}
          {activeTab === "categories" && (
            <div className="space-y-6">
              {/* Add New Category Quick Form */}
              <form
                onSubmit={handleAddCategory}
                className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-3"
              >
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-orange-500" />
                  <span>Add New Product Category</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Category Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Frozen Foods, Footwear"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      required
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Code (Auto if empty)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. FROZ"
                      value={newCatCode}
                      onChange={(e) => setNewCatCode(e.target.value.toUpperCase())}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 uppercase"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3">
                  <input
                    type="text"
                    placeholder="Short description (optional)"
                    value={newCatDesc}
                    onChange={(e) => setNewCatDesc(e.target.value)}
                    className="flex-1 w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                  />
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <label className="text-[11px] text-slate-500 font-semibold">Badge:</label>
                    <input
                      type="color"
                      value={newCatColor}
                      onChange={(e) => setNewCatColor(e.target.value)}
                      className="w-7 h-7 p-0.5 rounded cursor-pointer border border-slate-200"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-lg shadow-2xs transition-colors cursor-pointer"
                    >
                      Save Category
                    </button>
                  </div>
                </div>
              </form>

              {/* List Categories */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Existing Categories ({categories.length})
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                  {categories.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between p-3 hover:bg-slate-50/60 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: cat.colorHex || "#F97316" }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {cat.name}
                            </span>
                            <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-slate-100 text-slate-600 rounded">
                              {cat.code}
                            </span>
                            {!cat.isActive && (
                              <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-rose-50 text-rose-600 rounded">
                                Inactive
                              </span>
                            )}
                          </div>
                          {cat.description && (
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {cat.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 ml-4">
                        <span className="text-xs text-slate-400 font-medium hidden sm:inline">
                          {cat.productCount ?? 0} products
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleCategory(cat.id)}
                          className={cn(
                            "px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer",
                            cat.isActive
                              ? "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                              : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                          )}
                        >
                          {cat.isActive ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete category"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: BRANDS */}
          {activeTab === "brands" && (
            <div className="space-y-6">
              {/* Add New Brand Quick Form */}
              <form
                onSubmit={handleAddBrand}
                className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-3"
              >
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-orange-500" />
                  <span>Add New Brand / Manufacturer</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Brand Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. LG, Unilever, Puma"
                      value={newBrandName}
                      onChange={(e) => setNewBrandName(e.target.value)}
                      required
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Code (Auto if empty)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. LG"
                      value={newBrandCode}
                      onChange={(e) => setNewBrandCode(e.target.value.toUpperCase())}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Origin / Headquarters
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Japan, USA"
                      value={newBrandOrigin}
                      onChange={(e) => setNewBrandOrigin(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-lg shadow-2xs transition-colors cursor-pointer"
                  >
                    Save Brand
                  </button>
                </div>
              </form>

              {/* List Brands */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Existing Brands ({brands.length})
                </div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                  {brands.map((brand) => (
                    <div
                      key={brand.id}
                      className="flex items-center justify-between p-3 hover:bg-slate-50/60 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600 font-bold text-xs shrink-0">
                          {brand.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {brand.name}
                            </span>
                            <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-slate-100 text-slate-600 rounded">
                              {brand.code}
                            </span>
                            {!brand.isActive && (
                              <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-rose-50 text-rose-600 rounded">
                                Inactive
                              </span>
                            )}
                          </div>
                          {brand.origin && (
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              Origin: {brand.origin}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 ml-4">
                        <span className="text-xs text-slate-400 font-medium hidden sm:inline">
                          {brand.productCount ?? 0} products
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleBrand(brand.id)}
                          className={cn(
                            "px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-colors cursor-pointer",
                            brand.isActive
                              ? "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                              : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                          )}
                        >
                          {brand.isActive ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBrand(brand.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete brand"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: UNITS */}
          {activeTab === "units" && (
            <div className="space-y-6">
              {/* Add New Unit Quick Form */}
              <form
                onSubmit={handleAddUnit}
                className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-3"
              >
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-orange-500" />
                  <span>Add New Unit of Measurement</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Meter, Gallon"
                      value={newUnitName}
                      onChange={(e) => setNewUnitName(e.target.value)}
                      required
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Short Code <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. m, gal"
                      value={newUnitShortCode}
                      onChange={(e) => setNewUnitShortCode(e.target.value)}
                      required
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                    />
                  </div>
                  <div className="flex items-center sm:pt-6">
                    <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 font-medium">
                      <input
                        type="checkbox"
                        checked={newUnitAllowDecimals}
                        onChange={(e) => setNewUnitAllowDecimals(e.target.checked)}
                        className="rounded border-slate-300 text-orange-500 focus:ring-orange-500"
                      />
                      <span>Allow fractional decimals (e.g. 1.5)</span>
                    </label>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold rounded-lg shadow-2xs transition-colors cursor-pointer"
                  >
                    Save Unit
                  </button>
                </div>
              </form>

              {/* List Units */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Configured Units ({units.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {units.map((unit) => (
                    <div
                      key={unit.id}
                      className="flex items-center justify-between p-3 border border-slate-200 rounded-xl bg-white hover:bg-slate-50/60 transition-colors"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">
                            {unit.name}
                          </span>
                          <span className="px-2 py-0.5 text-xs font-mono font-bold bg-orange-50 text-orange-600 rounded-md border border-orange-200">
                            {unit.shortCode}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400 block mt-0.5">
                          {unit.allowDecimals ? "Supports decimals" : "Integer count only"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleUnit(unit.id)}
                          className={cn(
                            "px-2 py-0.5 text-[10px] font-semibold rounded border transition-colors cursor-pointer",
                            unit.isActive
                              ? "bg-slate-50 border-slate-200 text-slate-600"
                              : "bg-emerald-50 border-emerald-200 text-emerald-700"
                          )}
                        >
                          {unit.isActive ? "Active" : "Off"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteUnit(unit.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                          title="Delete unit"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
