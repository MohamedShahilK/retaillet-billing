"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Box,
  Sparkles,
  Save,
  Upload,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Loader2,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { QuickPosModal } from "@/components/pos/QuickPosModal";
import { CommandPaletteModal } from "@/components/dashboard/CommandPaletteModal";
import { SelectDropdown } from "@/components/common/SelectDropdown";
import {
  createProduct,
  getCategories,
  getBrands,
  getUnits,
  getTaxes,
  createCategory,
  createBrand,
  createUnit,
  type TaxConfigRecord,
} from "@/lib/services/productService";
import { TaxRateBracket, ItemStatus, Product } from "@/types/product-management";
import { formatCurrency } from "@/lib/utils";

interface TaxonomyOption {
  id: string;
  name: string;
  shortCode?: string;
}

export default function NewProductPage() {
  const router = useRouter();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  const [categories, setCategories] = useState<TaxonomyOption[]>([]);
  const [brands, setBrands] = useState<TaxonomyOption[]>([]);
  const [units, setUnits] = useState<TaxonomyOption[]>([]);
  const [taxes, setTaxes] = useState<TaxConfigRecord[]>([]);
  const [loadingTaxonomies, setLoadingTaxonomies] = useState(true);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [selectedTaxId, setSelectedTaxId] = useState("");

  React.useEffect(() => {
    Promise.all([getCategories(), getBrands(), getUnits(), getTaxes()])
      .then(([cats, brs, uns, txs]) => {
        setCategories(cats);
        setBrands(brs);
        setUnits(uns);
        setTaxes(txs);
        if (cats[0]) setCategoryId(cats[0].id);
        if (brs[0]) setBrandId(brs[0].id);
        if (uns[0]) setUnitId(uns[0].id);
        if (txs[0]) setSelectedTaxId(txs[0].id);
      })
      .catch(() => {})
      .finally(() => setLoadingTaxonomies(false));
  }, []);
  const [purchasePrice, setPurchasePrice] = useState<string>("0");
  const [sellingPrice, setSellingPrice] = useState<string>("0");
  const [hsnCode, setHsnCode] = useState("8517");
  const [currentStock, setCurrentStock] = useState<string>("0");
  const [minStock, setMinStock] = useState<string>("5");
  const [status, setStatus] = useState<ItemStatus>("active");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | undefined>(undefined);
  const [imagePreview, setImagePreview] = useState<string>("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const costNum = Number(purchasePrice) || 0;
  const sellNum = Number(sellingPrice) || 0;
  const marginAmount = sellNum - costNum;
  const marginPct = sellNum > 0 ? ((marginAmount / sellNum) * 100).toFixed(1) : "0.0";

  const generateSku = () => {
    const prefix = (name.trim().slice(0, 3) || "PRD").toUpperCase().replace(/[^A-Z0-9]/g, "X");
    setSku(`${prefix}-${Math.floor(1000 + Math.random() * 9000)}`);
  };

  const generateBarcode = () => {
    setBarcode(`890${Math.floor(1000000000 + Math.random() * 9000000000)}`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!name.trim()) {
      setError("Product name is required.");
      return;
    }

    setSaving(true);
    try {
      const cat = categories.find((c) => c.id === categoryId);
      const br = brands.find((b) => b.id === brandId);
      const un = units.find((u) => u.id === unitId);

      if (!cat || !br || !un) {
        setError("Please select or add a category, brand, and unit from Firestore.");
        setSaving(false);
        return;
      }

      const selectedTax = taxes.find((t) => t.id === selectedTaxId);

      const productPayload: Omit<Product, "id"> & Record<string, unknown> = {
        name: name.trim(),
        sku: sku.trim() || `SKU-${Date.now().toString().slice(-6)}`,
        barcode: barcode.trim() || `890${Math.floor(1000000000 + Math.random() * 9000000000)}`,
        category: { id: cat.id, name: cat.name, code: cat.name.slice(0, 3).toUpperCase(), isActive: true },
        brand: { id: br.id, name: br.name, code: br.name.slice(0, 3).toUpperCase(), isActive: true },
        unit: {
          id: un.id,
          name: un.name,
          shortCode: un.shortCode || un.name.slice(0, 3).toLowerCase(),
          allowDecimals: false,
          isActive: true,
        },
        purchasePrice: costNum,
        sellingPrice: sellNum,
        costPrice: costNum,
        taxRate: (selectedTax ? selectedTax.taxValue : 0) as TaxRateBracket,
        taxId: selectedTax ? selectedTax.id : null,
        taxName: selectedTax ? selectedTax.taxName : null,
        taxType: selectedTax ? selectedTax.taxType : null,
        subTaxes: selectedTax?.subTaxes || [],
        hsnCode: hsnCode.trim() || "8517",
        currentStock: Number(currentStock) || 0,
        stockQuantity: Number(currentStock) || 0,
        minStock: Number(minStock) || 5,
        minStockLevel: Number(minStock) || 5,
        status,
        description: description.trim(),
        imageUrl: imageUrl.trim() || undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await createProduct(productPayload, imageFile);
      setSuccess(`"${name.trim()}" saved to Firestore products collection.`);
      setTimeout(() => router.push("/inventory/products"), 900);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save product");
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
        currentPath="/inventory/products"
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
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <Link
                href="/inventory/products"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Product Catalog</span>
              </Link>
              <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-indigo-600 text-white shadow-xs">
                  <Box className="w-5 h-5" />
                </span>
                <span>Add New Product</span>
              </h1>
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

          <form onSubmit={handleSubmit} className="grid lg:grid-cols-3 gap-6">
            {/* Left 2 Columns: Product Details & Pricing */}
            <div className="lg:col-span-2 space-y-6">
              {/* Basic Information */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  Basic Information
                </h2>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Wireless Barcode Scanner"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      SKU Code
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={sku}
                        onChange={(e) => setSku(e.target.value)}
                        placeholder="PRD-1001"
                        className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={generateSku}
                        className="px-3 py-2 text-xs font-semibold bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-xl flex items-center gap-1"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Auto
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Barcode (EAN/UPC)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={barcode}
                        onChange={(e) => setBarcode(e.target.value)}
                        placeholder="8901234567890"
                        className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={generateBarcode}
                        className="px-3 py-2 text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl"
                      >
                        Gen
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-slate-600">
                        Category
                      </label>
                      <button
                        type="button"
                        onClick={async () => {
                          const n = window.prompt("New category name:");
                          if (!n?.trim()) return;
                          const id = await createCategory(n.trim());
                          const updated = await getCategories();
                          setCategories(updated);
                          setCategoryId(id);
                        }}
                        className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        + Add
                      </button>
                    </div>
                    <SelectDropdown
                      value={categoryId}
                      onChange={setCategoryId}
                      disabled={loadingTaxonomies}
                      placeholder="Select category..."
                      clearLabel="Clear category"
                      options={categories.map((c) => ({
                        value: c.id,
                        label: c.name,
                      }))}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-slate-600">
                        Brand
                      </label>
                      <button
                        type="button"
                        onClick={async () => {
                          const n = window.prompt("New brand name:");
                          if (!n?.trim()) return;
                          const id = await createBrand(n.trim());
                          const updated = await getBrands();
                          setBrands(updated);
                          setBrandId(id);
                        }}
                        className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        + Add
                      </button>
                    </div>
                    <SelectDropdown
                      value={brandId}
                      onChange={setBrandId}
                      disabled={loadingTaxonomies}
                      placeholder="Select brand..."
                      clearLabel="Clear brand"
                      options={brands.map((b) => ({
                        value: b.id,
                        label: b.name,
                      }))}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-slate-600">
                        Unit
                      </label>
                      <button
                        type="button"
                        onClick={async () => {
                          const n = window.prompt("New unit name (e.g. Piece):");
                          if (!n?.trim()) return;
                          const code = window.prompt("Short code (e.g. pcs):") || n.trim().slice(0, 3).toLowerCase();
                          const id = await createUnit(n.trim(), code.trim());
                          const updated = await getUnits();
                          setUnits(updated);
                          setUnitId(id);
                        }}
                        className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        + Add
                      </button>
                    </div>
                    <SelectDropdown
                      value={unitId}
                      onChange={setUnitId}
                      disabled={loadingTaxonomies}
                      placeholder="Select unit..."
                      clearLabel="Clear unit"
                      options={units.map((u) => ({
                        value: u.id,
                        label: u.shortCode ? `${u.name} (${u.shortCode})` : u.name,
                      }))}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Optional product notes or specifications..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Pricing & GST */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                    Pricing & GST
                  </h2>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                    <TrendingUp className="w-3.5 h-3.5" />
                    Margin: {formatCurrency(marginAmount)} ({marginPct}%)
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Purchase / Cost Price (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={purchasePrice}
                      onChange={(e) => setPurchasePrice(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      Selling Price (₹) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      value={sellingPrice}
                      onChange={(e) => setSellingPrice(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-slate-600">
                        Tax Rate
                      </label>
                      <Link
                        href="/inventory/taxonomies"
                        className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        Manage Taxes
                      </Link>
                    </div>
                    <SelectDropdown
                      value={selectedTaxId}
                      onChange={setSelectedTaxId}
                      disabled={loadingTaxonomies}
                      placeholder={
                        taxes.length === 0
                          ? "No taxes configured"
                          : "Select tax rate..."
                      }
                      clearLabel="No tax (0%)"
                      options={taxes.map((t) => ({
                        value: t.id,
                        label: `${t.taxName} (${t.taxValue}%)`,
                        hint:
                          t.taxType === "COMPOSITE"
                            ? (t.subTaxes || [])
                                .map((s) => `${s.name} ${s.value}%`)
                                .join(" + ")
                            : "Single rate",
                      }))}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                      HSN Code
                    </label>
                    <input
                      type="text"
                      value={hsnCode}
                      onChange={(e) => setHsnCode(e.target.value)}
                      placeholder="8517"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Inventory, Image & Save */}
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  Inventory & Status
                </h2>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Opening Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={currentStock}
                    onChange={(e) => setCurrentStock(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Low Stock Alert Threshold
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Status
                  </label>
                  <SelectDropdown
                    value={status}
                    onChange={(val) => setStatus((val || "active") as ItemStatus)}
                    placeholder="Select status..."
                    clearLabel="Reset to Active"
                    options={[
                      { value: "active", label: "Active", hint: "Visible in POS and catalog" },
                      { value: "inactive", label: "Inactive", hint: "Hidden from POS checkout" },
                    ]}
                  />
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
                <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  Product Image
                </h2>

                {(imagePreview || imageUrl) && (
                  <img
                    src={imagePreview || imageUrl}
                    alt="Preview"
                    className="w-full h-36 object-cover rounded-xl border border-slate-200"
                  />
                )}

                <label className="flex items-center justify-center gap-2 w-full py-2.5 px-4 border border-dashed border-slate-300 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer">
                  <Upload className="w-4 h-4 text-indigo-600" />
                  <span>{imageFile ? imageFile.name : "Upload Image File"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>

                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Or paste image URL..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold rounded-2xl text-sm shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2 transition-all"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>{saving ? "Saving to Firestore..." : "Save Product"}</span>
              </button>
            </div>
          </form>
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
