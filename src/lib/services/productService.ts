import {
  COLLECTIONS,
  createDocument,
  deleteDocument,
  getDocument,
  orderBy,
  queryDocuments,
  updateDocument,
  where,
} from "@/lib/firebase/firestore";
import { uploadProductImage } from "@/lib/firebase/storage";
import type { Product } from "@/types/product-management";

export async function getProducts(includeArchived = false): Promise<Product[]> {
  const all = await queryDocuments<Product>(
    COLLECTIONS.PRODUCTS,
    orderBy("name", "asc")
  );
  if (includeArchived) return all;
  return all.filter((p) => !("isArchived" in p && (p as Record<string, unknown>).isArchived));
}

export async function getProductById(id: string): Promise<Product | null> {
  return getDocument<Product>(COLLECTIONS.PRODUCTS, id);
}

export async function searchProducts(term: string): Promise<Product[]> {
  const lower = term.trim().toLowerCase();
  const products = await getProducts();
  if (!lower) return products;
  return products.filter((p) => {
    const categoryName =
      typeof p.category === "string" ? p.category : p.category?.name;
    const brandName = typeof p.brand === "string" ? p.brand : p.brand?.name;
    return (
      p.name?.toLowerCase().includes(lower) ||
      p.sku?.toLowerCase().includes(lower) ||
      p.barcode?.toLowerCase().includes(lower) ||
      categoryName?.toLowerCase().includes(lower) ||
      brandName?.toLowerCase().includes(lower)
    );
  });
}

export async function getLowStockProducts(): Promise<Product[]> {
  const products = await getProducts();
  return products.filter((p) => {
    const rec = p as unknown as Record<string, unknown>;
    const stock = Number(rec.stockQuantity ?? rec.stock ?? 0);
    const minStock = Number(rec.minStockLevel ?? rec.minStock ?? 5);
    return stock <= minStock;
  });
}

export async function createProduct(
  data: Omit<Product, "id">,
  imageFile?: File
): Promise<string> {
  const id = await createDocument(COLLECTIONS.PRODUCTS, {
    ...data,
    isArchived: false,
  });

  if (imageFile) {
    const imageUrl = await uploadProductImage(id, imageFile);
    await updateDocument(COLLECTIONS.PRODUCTS, id, { imageUrl });
  }

  return id;
}

export async function updateProduct(
  id: string,
  data: Partial<Product>,
  imageFile?: File
): Promise<void> {
  const updates: Partial<Product> & Record<string, unknown> = { ...data };
  if (imageFile) {
    updates.imageUrl = await uploadProductImage(id, imageFile);
  }
  await updateDocument(COLLECTIONS.PRODUCTS, id, updates);
}

export async function archiveProduct(id: string): Promise<void> {
  await updateDocument(COLLECTIONS.PRODUCTS, id, {
    isArchived: true,
  } as Record<string, unknown>);
}

export async function deleteProduct(id: string): Promise<void> {
  await deleteDocument(COLLECTIONS.PRODUCTS, id);
}

export async function getCategories(): Promise<Array<{ id: string; name: string }>> {
  return queryDocuments<{ name: string }>(
    COLLECTIONS.CATEGORIES,
    orderBy("name", "asc")
  );
}

export async function createCategory(name: string): Promise<string> {
  return createDocument(COLLECTIONS.CATEGORIES, { name });
}

export async function updateCategory(id: string, name: string): Promise<void> {
  await updateDocument(COLLECTIONS.CATEGORIES, id, { name });
}

export async function deleteCategory(id: string): Promise<void> {
  await deleteDocument(COLLECTIONS.CATEGORIES, id);
}

export async function getBrands(): Promise<Array<{ id: string; name: string }>> {
  return queryDocuments<{ name: string }>(
    COLLECTIONS.BRANDS,
    orderBy("name", "asc")
  );
}

export async function createBrand(name: string): Promise<string> {
  return createDocument(COLLECTIONS.BRANDS, { name });
}

export async function updateBrand(id: string, name: string): Promise<void> {
  await updateDocument(COLLECTIONS.BRANDS, id, { name });
}

export async function deleteBrand(id: string): Promise<void> {
  await deleteDocument(COLLECTIONS.BRANDS, id);
}

export async function getUnits(): Promise<
  Array<{ id: string; name: string; shortCode?: string; allowDecimals?: boolean }>
> {
  return queryDocuments<{ name: string; shortCode?: string; allowDecimals?: boolean }>(
    "units",
    orderBy("name", "asc")
  );
}

export async function createUnit(
  name: string,
  shortCode: string,
  allowDecimals = false
): Promise<string> {
  return createDocument("units", { name, shortCode, allowDecimals });
}

export async function updateUnit(
  id: string,
  data: { name: string; shortCode: string; allowDecimals?: boolean }
): Promise<void> {
  await updateDocument("units", id, data);
}

export async function deleteUnit(id: string): Promise<void> {
  await deleteDocument("units", id);
}

export interface SubTax {
  name: string;
  value: number;
}

export interface TaxConfigRecord {
  id: string;
  taxName: string;
  taxValue: number;
  taxType: "SINGLE" | "COMPOSITE";
  subTaxes?: SubTax[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export async function getTaxes(): Promise<TaxConfigRecord[]> {
  return queryDocuments<TaxConfigRecord>("taxes", orderBy("taxValue", "asc"));
}

export async function createTax(data: {
  taxName: string;
  taxValue: number;
  taxType: "SINGLE" | "COMPOSITE";
  subTaxes?: SubTax[];
}): Promise<string> {
  return createDocument("taxes", {
    taxName: data.taxName,
    taxValue: data.taxValue,
    taxType: data.taxType,
    subTaxes: data.taxType === "COMPOSITE" ? data.subTaxes || [] : [],
  });
}

export async function updateTax(
  id: string,
  data: {
    taxName: string;
    taxValue: number;
    taxType: "SINGLE" | "COMPOSITE";
    subTaxes?: SubTax[];
  }
): Promise<void> {
  await updateDocument("taxes", id, {
    taxName: data.taxName,
    taxValue: data.taxValue,
    taxType: data.taxType,
    subTaxes: data.taxType === "COMPOSITE" ? data.subTaxes || [] : [],
  });
}

export async function deleteTax(id: string): Promise<void> {
  await deleteDocument("taxes", id);
}

export async function getProductByBarcode(barcode: string): Promise<Product | null> {
  const matches = await queryDocuments<Product>(
    COLLECTIONS.PRODUCTS,
    where("barcode", "==", barcode)
  );
  return matches[0] || null;
}
