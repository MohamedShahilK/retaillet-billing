"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  Layers,
  Award,
  Scale,
  Percent,
  Plus,
  Trash2,
  Check,
  Pencil,
  AlertCircle,
} from "lucide-react";
import {
  ProductCategory,
  ProductBrand,
  ProductUnit,
} from "@/types/product-management";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getBrands,
  createBrand,
  updateBrand,
  deleteBrand,
  getUnits,
  createUnit,
  updateUnit,
  deleteUnit,
  getTaxes,
  createTax,
  updateTax,
  deleteTax,
  type TaxConfigRecord,
  type SubTax,
} from "@/lib/services/productService";

export interface CategoryBrandUnitManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: ProductCategory[];
  brands: ProductBrand[];
  units: ProductUnit[];
  onUpdateCategories: (categories: ProductCategory[]) => void;
  onUpdateBrands: (brands: ProductBrand[]) => void;
  onUpdateUnits: (units: ProductUnit[]) => void;
  defaultTab?: "categories" | "brands" | "units" | "taxes";
}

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
  const [activeTab, setActiveTab] = useState<
    "categories" | "brands" | "units" | "taxes"
  >(defaultTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [taxes, setTaxes] = useState<TaxConfigRecord[]>([]);

  // Create form state
  const [catName, setCatName] = useState("");
  const [brandName, setBrandName] = useState("");
  const [unitName, setUnitName] = useState("");
  const [unitCode, setUnitCode] = useState("");

  const [taxName, setTaxName] = useState("");
  const [taxValue, setTaxValue] = useState("");
  const [taxType, setTaxType] = useState<"SINGLE" | "COMPOSITE">("COMPOSITE");
  const [subTaxes, setSubTaxes] = useState<SubTax[]>([
    { name: "CGST", value: 9 },
    { name: "SGST", value: 9 },
  ]);

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editCode, setEditCode] = useState("");
  const [editTaxValue, setEditTaxValue] = useState("");
  const [editTaxType, setEditTaxType] = useState<"SINGLE" | "COMPOSITE">(
    "COMPOSITE"
  );
  const [editSubTaxes, setEditSubTaxes] = useState<SubTax[]>([]);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [c, b, u, t] = await Promise.all([
        getCategories(),
        getBrands(),
        getUnits(),
        getTaxes(),
      ]);
      onUpdateCategories(
        c.map((item) => ({
          id: item.id,
          name: item.name,
          code: item.name.slice(0, 3).toUpperCase(),
          isActive: true,
        }))
      );
      onUpdateBrands(
        b.map((item) => ({
          id: item.id,
          name: item.name,
          code: item.name.slice(0, 3).toUpperCase(),
          isActive: true,
        }))
      );
      onUpdateUnits(
        u.map((item) => ({
          id: item.id,
          name: item.name,
          shortCode: item.shortCode || item.name.slice(0, 3).toLowerCase(),
          allowDecimals: Boolean(item.allowDecimals),
          isActive: true,
        }))
      );
      setTaxes(t);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to load collections"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadAll();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const tabs = [
    {
      id: "categories" as const,
      label: "Categories",
      count: categories.length,
      Icon: Layers,
    },
    { id: "brands" as const, label: "Brands", count: brands.length, Icon: Award },
    { id: "units" as const, label: "Units", count: units.length, Icon: Scale },
    { id: "taxes" as const, label: "Tax Rates", count: taxes.length, Icon: Percent },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Catalog & Tax Master
            </h2>
            <p className="text-xs text-slate-500">
              Manage categories, brands, units, and single or composite tax rates in Firestore.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 px-6 py-3 border-b border-slate-100 bg-white">
          {tabs.map(({ id, label, count, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setEditingId(null);
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                  active
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                    active ? "bg-white/20 text-white" : "bg-white text-slate-500"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Categories */}
          {activeTab === "categories" && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!catName.trim()) return;
                  await createCategory(catName.trim());
                  setCatName("");
                  await loadAll();
                }}
                className="flex gap-2.5"
              >
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Enter category name (e.g., Electronics)"
                  className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add</span>
                </button>
              </form>

              <div className="divide-y divide-slate-100">
                {loading ? (
                  <p className="text-xs text-slate-400 py-3">Loading...</p>
                ) : categories.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3">No categories yet.</p>
                ) : (
                  categories.map((c) => (
                    <div key={c.id} className="py-2.5 flex items-center justify-between gap-3">
                      {editingId === c.id ? (
                        <div className="flex-1 flex items-center gap-2">
                          <input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              await updateCategory(c.id, editName.trim());
                              setEditingId(null);
                              await loadAll();
                            }}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="text-sm font-medium text-slate-800">{c.name}</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(c.id);
                                setEditName(c.name);
                              }}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteCategory(c.id);
                                await loadAll();
                              }}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Brands */}
          {activeTab === "brands" && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!brandName.trim()) return;
                  await createBrand(brandName.trim());
                  setBrandName("");
                  await loadAll();
                }}
                className="flex gap-2.5"
              >
                <input
                  type="text"
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="Enter brand name (e.g., Samsung)"
                  className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add</span>
                </button>
              </form>

              <div className="divide-y divide-slate-100">
                {loading ? (
                  <p className="text-xs text-slate-400 py-3">Loading...</p>
                ) : brands.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3">No brands yet.</p>
                ) : (
                  brands.map((b) => (
                    <div key={b.id} className="py-2.5 flex items-center justify-between gap-3">
                      {editingId === b.id ? (
                        <div className="flex-1 flex items-center gap-2">
                          <input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              await updateBrand(b.id, editName.trim());
                              setEditingId(null);
                              await loadAll();
                            }}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <span className="text-sm font-medium text-slate-800">{b.name}</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(b.id);
                                setEditName(b.name);
                              }}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteBrand(b.id);
                                await loadAll();
                              }}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Units */}
          {activeTab === "units" && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!unitName.trim() || !unitCode.trim()) return;
                  await createUnit(unitName.trim(), unitCode.trim());
                  setUnitName("");
                  setUnitCode("");
                  await loadAll();
                }}
                className="grid sm:grid-cols-4 gap-2.5"
              >
                <input
                  type="text"
                  required
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  placeholder="Unit name (Kilogram)"
                  className="sm:col-span-2 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                />
                <input
                  type="text"
                  required
                  value={unitCode}
                  onChange={(e) => setUnitCode(e.target.value)}
                  placeholder="Code (kg)"
                  className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add</span>
                </button>
              </form>

              <div className="divide-y divide-slate-100">
                {loading ? (
                  <p className="text-xs text-slate-400 py-3">Loading...</p>
                ) : units.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3">No units yet.</p>
                ) : (
                  units.map((u) => (
                    <div key={u.id} className="py-2.5 flex items-center justify-between gap-3">
                      {editingId === u.id ? (
                        <div className="flex-1 flex items-center gap-2">
                          <input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                          />
                          <input
                            value={editCode}
                            onChange={(e) => setEditCode(e.target.value)}
                            className="w-24 px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              await updateUnit(u.id, {
                                name: editName.trim(),
                                shortCode: editCode.trim(),
                              });
                              setEditingId(null);
                              await loadAll();
                            }}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-slate-800">{u.name}</span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-mono">
                              {u.shortCode}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(u.id);
                                setEditName(u.name);
                                setEditCode(u.shortCode);
                              }}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteUnit(u.id);
                                await loadAll();
                              }}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Taxes */}
          {activeTab === "taxes" && (
            <div className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!taxName.trim()) return;
                  const validSubs = subTaxes.filter((s) => s.name.trim() !== "");
                  const total =
                    taxType === "COMPOSITE"
                      ? validSubs.reduce((sum, s) => sum + (Number(s.value) || 0), 0)
                      : Number(taxValue);
                  if (taxType === "SINGLE" && taxValue === "") return;

                  await createTax({
                    taxName: taxName.trim(),
                    taxValue: total,
                    taxType,
                    subTaxes: taxType === "COMPOSITE" ? validSubs : [],
                  });
                  setTaxName("");
                  setTaxValue("");
                  setTaxType("COMPOSITE");
                  setSubTaxes([
                    { name: "CGST", value: 9 },
                    { name: "SGST", value: 9 },
                  ]);
                  await loadAll();
                }}
                className="space-y-3"
              >
                <div className="grid sm:grid-cols-4 gap-2.5 items-start">
                  <input
                    type="text"
                    required
                    value={taxName}
                    onChange={(e) => setTaxName(e.target.value)}
                    placeholder="Tax name (GST 18%)"
                    className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                  <input
                    type="number"
                    required={taxType === "SINGLE"}
                    disabled={taxType === "COMPOSITE"}
                    step="0.01"
                    value={
                      taxType === "COMPOSITE"
                        ? subTaxes.reduce((sum, s) => sum + (Number(s.value) || 0), 0)
                        : taxValue
                    }
                    onChange={(e) => setTaxValue(e.target.value)}
                    placeholder="Tax %"
                    className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm disabled:opacity-70"
                  />
                  <SelectDropdown
                    value={taxType}
                    onChange={(val) =>
                      setTaxType((val || "COMPOSITE") as "SINGLE" | "COMPOSITE")
                    }
                    placeholder="Tax type..."
                    clearLabel="Reset to Composite"
                    options={[
                      { value: "COMPOSITE", label: "Composite", hint: "Sub-taxes" },
                      { value: "SINGLE", label: "Single", hint: "Flat / IGST" },
                    ]}
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 h-[42px]"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Tax</span>
                  </button>
                </div>

                {taxType === "COMPOSITE" && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Sub-Taxes (Total:{" "}
                        {subTaxes.reduce((sum, s) => sum + (Number(s.value) || 0), 0)}%)
                      </span>
                      <button
                        type="button"
                        onClick={() => setSubTaxes([...subTaxes, { name: "", value: 0 }])}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        + Add Sub-Tax
                      </button>
                    </div>
                    {subTaxes.map((sub, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          required
                          value={sub.name}
                          onChange={(e) => {
                            const next = [...subTaxes];
                            next[idx] = { ...next[idx], name: e.target.value };
                            setSubTaxes(next);
                          }}
                          placeholder="Sub-tax name"
                          className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                        <input
                          type="number"
                          required
                          step="0.01"
                          value={sub.value}
                          onChange={(e) => {
                            const next = [...subTaxes];
                            next[idx] = { ...next[idx], value: Number(e.target.value) };
                            setSubTaxes(next);
                          }}
                          placeholder="%"
                          className="w-24 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                        {subTaxes.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setSubTaxes(subTaxes.filter((_, i) => i !== idx))
                            }
                            className="p-1 text-slate-400 hover:text-red-600"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </form>

              <div className="divide-y divide-slate-100">
                {loading ? (
                  <p className="text-xs text-slate-400 py-3">Loading...</p>
                ) : taxes.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3">No tax rates yet.</p>
                ) : (
                  taxes.map((t) => (
                    <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                      {editingId === t.id ? (
                        <div className="flex-1 space-y-2">
                          <div className="grid sm:grid-cols-4 gap-2 items-center">
                            <input
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                            />
                            <input
                              type="number"
                              step="0.01"
                              disabled={editTaxType === "COMPOSITE"}
                              value={
                                editTaxType === "COMPOSITE"
                                  ? editSubTaxes.reduce(
                                      (sum, s) => sum + (Number(s.value) || 0),
                                      0
                                    )
                                  : editTaxValue
                              }
                              onChange={(e) => setEditTaxValue(e.target.value)}
                              className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm disabled:opacity-60"
                            />
                            <select
                              value={editTaxType}
                              onChange={(e) =>
                                setEditTaxType(e.target.value as "SINGLE" | "COMPOSITE")
                              }
                              className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm"
                            >
                              <option value="COMPOSITE">Composite</option>
                              <option value="SINGLE">Single</option>
                            </select>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={async () => {
                                  const total =
                                    editTaxType === "COMPOSITE"
                                      ? editSubTaxes.reduce(
                                          (sum, s) => sum + (Number(s.value) || 0),
                                          0
                                        )
                                      : Number(editTaxValue);
                                  await updateTax(t.id, {
                                    taxName: editName.trim(),
                                    taxValue: total,
                                    taxType: editTaxType,
                                    subTaxes:
                                      editTaxType === "COMPOSITE"
                                        ? editSubTaxes
                                        : [],
                                  });
                                  setEditingId(null);
                                  await loadAll();
                                }}
                                className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {editTaxType === "COMPOSITE" && (
                            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                              {editSubTaxes.map((sub, idx) => (
                                <div key={idx} className="flex items-center gap-2">
                                  <input
                                    value={sub.name}
                                    onChange={(e) => {
                                      const next = [...editSubTaxes];
                                      next[idx] = { ...next[idx], name: e.target.value };
                                      setEditSubTaxes(next);
                                    }}
                                    className="flex-1 px-2.5 py-1 bg-white border border-slate-200 rounded text-xs"
                                  />
                                  <input
                                    type="number"
                                    step="0.01"
                                    value={sub.value}
                                    onChange={(e) => {
                                      const next = [...editSubTaxes];
                                      next[idx] = {
                                        ...next[idx],
                                        value: Number(e.target.value),
                                      };
                                      setEditSubTaxes(next);
                                    }}
                                    className="w-20 px-2.5 py-1 bg-white border border-slate-200 rounded text-xs"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditSubTaxes(
                                        editSubTaxes.filter((_, i) => i !== idx)
                                      )
                                    }
                                    className="p-1 text-slate-400 hover:text-red-600"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  setEditSubTaxes([
                                    ...editSubTaxes,
                                    { name: "", value: 0 },
                                  ])
                                }
                                className="text-[11px] font-semibold text-indigo-600"
                              >
                                + Add Sub-Tax
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-slate-800">
                              {t.taxName}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
                              {t.taxValue}%
                            </span>
                            {t.taxType === "COMPOSITE" ? (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                                Composite:{" "}
                                {(t.subTaxes || [])
                                  .map((s) => `${s.name} ${s.value}%`)
                                  .join(" + ") || `${t.taxValue}%`}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                                Single
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(t.id);
                                setEditName(t.taxName);
                                setEditTaxValue(String(t.taxValue));
                                setEditTaxType(t.taxType);
                                setEditSubTaxes(
                                  t.subTaxes && t.subTaxes.length > 0
                                    ? t.subTaxes
                                    : [
                                        { name: "CGST", value: t.taxValue / 2 },
                                        { name: "SGST", value: t.taxValue / 2 },
                                      ]
                                );
                              }}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteTax(t.id);
                                await loadAll();
                              }}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
