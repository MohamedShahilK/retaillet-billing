"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Box,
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
import { CategoryBrandUnitManagerModal } from "@/components/products/CategoryBrandUnitManagerModal";
import {
  createProduct,
  updateProduct,
  getProductById,
  getCategories,
  getBrands,
  getTaxes,
  createCategory,
  createBrand,
  type TaxConfigRecord,
} from "@/lib/services/productService";
import { getSuppliers, type SupplierRecord } from "@/lib/services/supplierService";
import { TaxRateBracket, ItemStatus, Product } from "@/types/product-management";
import { formatCurrency } from "@/lib/utils";

interface TaxonomyOption {
  id: string;
  name: string;
  shortCode?: string;
}

function ProductFormPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");
  const isEditMode = Boolean(editId);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isTaxModalOpen, setIsTaxModalOpen] = useState(false);

  const [categories, setCategories] = useState<TaxonomyOption[]>([]);
  const [brands, setBrands] = useState<TaxonomyOption[]>([]);
  const [taxes, setTaxes] = useState<TaxConfigRecord[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([]);
  const [loadingTaxonomies, setLoadingTaxonomies] = useState(true);

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [selectedTaxId, setSelectedTaxId] = useState("");

  const loadTaxonomies = () => {
    setLoadingTaxonomies(true);
    Promise.all([getCategories(), getBrands(), getTaxes(), getSuppliers()])
      .then(([cats, brs, txs, sups]) => {
        setCategories(cats);
        setBrands(brs);
        setTaxes(txs);
        setSuppliers(sups);
      })
      .catch(() => {})
      .finally(() => setLoadingTaxonomies(false));
  };

  React.useEffect(() => {
    loadTaxonomies();
  }, []);

  React.useEffect(() => {
    if (!editId) return;
    getProductById(editId)
      .then((prod) => {
        if (!prod) return;
        const raw = prod as unknown as Record<string, unknown>;
        setName(prod.name || "");
        if (prod.category?.id) setCategoryId(prod.category.id);
        if (prod.brand?.id) setBrandId(prod.brand.id);
        if (raw.supplierId) setSupplierId(String(raw.supplierId));
        if (raw.taxId) setSelectedTaxId(String(raw.taxId));
        setPurchasePrice(
          raw.purchasePrice !== undefined || raw.costPrice !== undefined
            ? String(raw.purchasePrice ?? raw.costPrice ?? "")
            : ""
        );
        setSellingPrice(
          raw.sellingPrice !== undefined ? String(raw.sellingPrice ?? "") : ""
        );
        setHsnCode(raw.hsnCode ? String(raw.hsnCode) : "");
        setCurrentStock(
          raw.currentStock !== undefined || raw.stockQuantity !== undefined
            ? String(raw.currentStock ?? raw.stockQuantity ?? "")
            : ""
        );
        setMinStock(
          raw.minStock !== undefined || raw.minStockLevel !== undefined
            ? String(raw.minStock ?? raw.minStockLevel ?? "")
            : ""
        );
        if (prod.status) setStatus(prod.status);
        if (prod.description) setDescription(prod.description);
        if (prod.imageUrl) setImageUrl(prod.imageUrl);
      })
      .catch(() => {});
  }, [editId]);
  const [purchasePrice, setPurchasePrice] = useState<string>("");
  const [sellingPrice, setSellingPrice] = useState<string>("");
  const [hsnCode, setHsnCode] = useState("");
  const [currentStock, setCurrentStock] = useState<string>("");
  const [minStock, setMinStock] = useState<string>("");
  const [status, setStatus] = useState<string>("");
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
      const sup = suppliers.find((s) => s.id === supplierId);
      const selectedTax = taxes.find((t) => t.id === selectedTaxId);

      const productPayload: Omit<Product, "id"> & Record<string, unknown> = {
        name: name.trim(),
        sku: "",
        barcode: "",
        supplierId: sup ? sup.id : undefined,
        supplierName: sup ? sup.name : undefined,
        category: cat
          ? { id: cat.id, name: cat.name, code: cat.name.slice(0, 3).toUpperCase(), isActive: true }
          : { id: "", name: "", code: "", isActive: true },
        brand: br
          ? { id: br.id, name: br.name, code: br.name.slice(0, 3).toUpperCase(), isActive: true }
          : { id: "", name: "", code: "", isActive: true },
        unit: {
          id: "qty",
          name: "Quantity",
          shortCode: "qty",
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
        minStock: Number(minStock) || 0,
        minStockLevel: Number(minStock) || 0,
        status: (status || "active") as ItemStatus,
        description: description.trim(),
        imageUrl: imageUrl.trim() || undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      if (editId) {
        await updateProduct(editId, productPayload, imageFile);
        setSuccess(`"${name.trim()}" updated in Firestore products collection.`);
      } else {
        await createProduct(productPayload, imageFile);
        setSuccess(`"${name.trim()}" saved to Firestore products collection.`);
      }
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
                <span>{isEditMode ? "Edit Product" : "Add New Product"}</span>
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
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Supplier
                  </label>
                  <SelectDropdown
                    value={supplierId}
                    onChange={setSupplierId}
                    disabled={loadingTaxonomies}
                    placeholder="Select supplier..."
                    clearLabel="Clear supplier"
                    options={suppliers.map((s) => ({
                      value: s.id,
                      label: s.name,
                      hint: s.gstin || s.phone || undefined,
                    }))}
                  />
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
                      Selling Price (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={sellingPrice}
                      onChange={(e) => setSellingPrice(e.target.value)}
                      placeholder="0.00"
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
                      <button
                        type="button"
                        onClick={() => setIsTaxModalOpen(true)}
                        className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        + Add / Edit Tax
                      </button>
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
                    Quantity
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={currentStock}
                    onChange={(e) => setCurrentStock(e.target.value.replace(/[^0-9.]/g, ""))}
                    placeholder="Enter quantity"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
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
                    onChange={(val) => setStatus(val)}
                    placeholder="Select status..."
                    clearLabel="Clear status"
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
                <span>
                  {saving
                    ? "Saving to Firestore..."
                    : isEditMode
                    ? "Update Product"
                    : "Save Product"}
                </span>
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
      <CategoryBrandUnitManagerModal
        isOpen={isTaxModalOpen}
        onClose={() => {
          setIsTaxModalOpen(false);
          loadTaxonomies();
        }}
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          code: c.name.slice(0, 3).toUpperCase(),
          isActive: true,
        }))}
        brands={brands.map((b) => ({
          id: b.id,
          name: b.name,
          code: b.name.slice(0, 3).toUpperCase(),
          isActive: true,
        }))}
        units={[]}
        onUpdateCategories={() => {}}
        onUpdateBrands={() => {}}
        onUpdateUnits={() => {}}
        defaultTab="taxes"
      />
    </div>
  );
}

export default function NewProductPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading product form...</div>}>
      <ProductFormPageContent />
    </Suspense>
  );
}
