"use client";

import React, { useEffect, useState } from "react";
import {
  Layers,
  Award,
  Scale,
  Percent,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  AlertCircle,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuickPosModal } from "@/components/pos/QuickPosModal";
import { CommandPaletteModal } from "@/components/dashboard/CommandPaletteModal";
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

type TabType = "categories" | "brands" | "units" | "taxes";

export default function TaxonomiesPage() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<TabType>("categories");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [brands, setBrands] = useState<Array<{ id: string; name: string }>>([]);
  const [units, setUnits] = useState<
    Array<{ id: string; name: string; shortCode?: string; allowDecimals?: boolean }>
  >([]);
  const [taxes, setTaxes] = useState<TaxConfigRecord[]>([]);

  // Form inputs
  const [catName, setCatName] = useState("");
  const [brandName, setBrandName] = useState("");
  const [unitName, setUnitName] = useState("");
  const [unitCode, setUnitCode] = useState("");
  const [unitDecimals, setUnitDecimals] = useState(false);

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
  const [editTaxType, setEditTaxType] = useState<"SINGLE" | "COMPOSITE">("COMPOSITE");
  const [editSubTaxes, setEditSubTaxes] = useState<SubTax[]>([]);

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
      setCategories(c);
      setBrands(b);
      setUnits(u);
      setTaxes(t);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load collections");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    await createCategory(catName.trim());
    setCatName("");
    await loadAll();
  };

  const handleAddBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandName.trim()) return;
    await createBrand(brandName.trim());
    setBrandName("");
    await loadAll();
  };

  const handleAddUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitName.trim() || !unitCode.trim()) return;
    await createUnit(unitName.trim(), unitCode.trim(), unitDecimals);
    setUnitName("");
    setUnitCode("");
    setUnitDecimals(false);
    await loadAll();
  };

  const handleAddTax = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taxName.trim()) return;
    const validSubs = subTaxes.filter((s) => s.name.trim() !== "");
    const computedTotal =
      taxType === "COMPOSITE"
        ? validSubs.reduce((sum, s) => sum + (Number(s.value) || 0), 0)
        : Number(taxValue);
    if (taxType === "SINGLE" && taxValue === "") return;

    await createTax({
      taxName: taxName.trim(),
      taxValue: computedTotal,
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
  };

  const tabs: Array<{ id: TabType; label: string; count: number; Icon: React.ElementType }> = [
    { id: "categories", label: "Categories", count: categories.length, Icon: Layers },
    { id: "brands", label: "Brands", count: brands.length, Icon: Award },
    { id: "units", label: "Units", count: units.length, Icon: Scale },
    { id: "taxes", label: "Tax Rates", count: taxes.length, Icon: Percent },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-slate-50 to-indigo-50/40 flex">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        isOpenMobile={isOpenMobile}
        onCloseMobile={() => setIsOpenMobile(false)}
        currentPath="/inventory/taxonomies"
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
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
              Catalog & Tax Master
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Manage product categories, brands, units, and single or composite tax rates in Firestore.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Tab Switcher */}
          <div className="flex flex-wrap gap-2">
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
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border transition-all ${
                    active
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                      active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Categories Tab */}
          {activeTab === "categories" && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-5">
              <form onSubmit={handleAddCategory} className="flex gap-3">
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Enter category name (e.g., Electronics)"
                  className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Category</span>
                </button>
              </form>

              <div className="divide-y divide-slate-100">
                {loading ? (
                  <p className="text-sm text-slate-400 py-4">Loading categories...</p>
                ) : categories.length === 0 ? (
                  <p className="text-sm text-slate-400 py-4">No categories saved yet.</p>
                ) : (
                  categories.map((c) => (
                    <div key={c.id} className="py-3 flex items-center justify-between gap-3">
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
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteCategory(c.id);
                                await loadAll();
                              }}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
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

          {/* Brands Tab */}
          {activeTab === "brands" && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-5">
              <form onSubmit={handleAddBrand} className="flex gap-3">
                <input
                  type="text"
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="Enter brand name (e.g., Samsung)"
                  className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Brand</span>
                </button>
              </form>

              <div className="divide-y divide-slate-100">
                {loading ? (
                  <p className="text-sm text-slate-400 py-4">Loading brands...</p>
                ) : brands.length === 0 ? (
                  <p className="text-sm text-slate-400 py-4">No brands saved yet.</p>
                ) : (
                  brands.map((b) => (
                    <div key={b.id} className="py-3 flex items-center justify-between gap-3">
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
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteBrand(b.id);
                                await loadAll();
                              }}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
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

          {/* Units Tab */}
          {activeTab === "units" && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-5">
              <form onSubmit={handleAddUnit} className="grid sm:grid-cols-4 gap-3 items-center">
                <input
                  type="text"
                  required
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  placeholder="Unit name (e.g., Kilogram)"
                  className="sm:col-span-2 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                />
                <input
                  type="text"
                  required
                  value={unitCode}
                  onChange={(e) => setUnitCode(e.target.value)}
                  placeholder="Short code (kg)"
                  className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Unit</span>
                </button>
              </form>

              <div className="divide-y divide-slate-100">
                {loading ? (
                  <p className="text-sm text-slate-400 py-4">Loading units...</p>
                ) : units.length === 0 ? (
                  <p className="text-sm text-slate-400 py-4">No units saved yet.</p>
                ) : (
                  units.map((u) => (
                    <div key={u.id} className="py-3 flex items-center justify-between gap-3">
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
                            {u.shortCode && (
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-mono">
                                {u.shortCode}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(u.id);
                                setEditName(u.name);
                                setEditCode(u.shortCode || "");
                              }}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteUnit(u.id);
                                await loadAll();
                              }}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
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

          {/* Taxes Tab */}
          {activeTab === "taxes" && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-5">
              <form onSubmit={handleAddTax} className="space-y-4">
                <div className="grid sm:grid-cols-4 gap-3 items-start">
                  <input
                    type="text"
                    required
                    value={taxName}
                    onChange={(e) => setTaxName(e.target.value)}
                    placeholder="Tax name (e.g., GST 18%)"
                    className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                  <input
                    type="number"
                    required={taxType === "SINGLE"}
                    disabled={taxType === "COMPOSITE"}
                    min="0"
                    max="100"
                    step="0.01"
                    value={
                      taxType === "COMPOSITE"
                        ? subTaxes.reduce((sum, s) => sum + (Number(s.value) || 0), 0)
                        : taxValue
                    }
                    onChange={(e) => setTaxValue(e.target.value)}
                    placeholder="Tax % (e.g., 18)"
                    className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm disabled:opacity-70"
                  />
                  <SelectDropdown
                    value={taxType}
                    onChange={(val) =>
                      setTaxType((val || "COMPOSITE") as "SINGLE" | "COMPOSITE")
                    }
                    placeholder="Select tax type..."
                    clearLabel="Reset to Composite"
                    options={[
                      {
                        value: "COMPOSITE",
                        label: "Composite",
                        hint: "Multiple sub-taxes (e.g. CGST + SGST)",
                      },
                      {
                        value: "SINGLE",
                        label: "Single",
                        hint: "Single flat/IGST rate",
                      },
                    ]}
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 h-[42px]"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Tax</span>
                  </button>
                </div>

                {taxType === "COMPOSITE" && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">
                        Sub-Taxes (Total:{" "}
                        {subTaxes.reduce((sum, s) => sum + (Number(s.value) || 0), 0)}%)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSubTaxes([...subTaxes, { name: "", value: 0 }])
                        }
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        + Add Sub-Tax
                      </button>
                    </div>
                    <div className="space-y-2">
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
                            placeholder="Sub-tax name (e.g., CGST)"
                            className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                          />
                          <input
                            type="number"
                            required
                            min="0"
                            max="100"
                            step="0.01"
                            value={sub.value}
                            onChange={(e) => {
                              const next = [...subTaxes];
                              next[idx] = {
                                ...next[idx],
                                value: Number(e.target.value),
                              };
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
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </form>

              <div className="divide-y divide-slate-100">
                {loading ? (
                  <p className="text-sm text-slate-400 py-4">Loading tax rates...</p>
                ) : taxes.length === 0 ? (
                  <p className="text-sm text-slate-400 py-4">No tax rates saved yet.</p>
                ) : (
                  taxes.map((t) => (
                    <div key={t.id} className="py-3 flex items-center justify-between gap-3">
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
                            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                              {editSubTaxes.map((sub, idx) => (
                                <div key={idx} className="flex items-center gap-2">
                                  <input
                                    value={sub.name}
                                    onChange={(e) => {
                                      const next = [...editSubTaxes];
                                      next[idx] = { ...next[idx], name: e.target.value };
                                      setEditSubTaxes(next);
                                    }}
                                    placeholder="Sub-tax name"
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
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteTax(t.id);
                                await loadAll();
                              }}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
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
        </main>
      </div>

      <QuickPosModal isOpen={isPosOpen} onClose={() => setIsPosOpen(false)} />
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
      />
    </div>
  );
}
