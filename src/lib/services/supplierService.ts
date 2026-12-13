import {
  COLLECTIONS,
  createDocument,
  deleteDocument,
  executeTransaction,
  getDocRef,
  getDocument,
  orderBy,
  queryDocuments,
  serverTimestamp,
  updateDocument,
} from "@/lib/firebase/firestore";
import { collection, doc } from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase/firebase";

export interface SupplierRecord {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  gstin?: string;
  outstandingPayable: number;
  isArchived?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export async function getSuppliers(includeArchived = false): Promise<SupplierRecord[]> {
  const all = await queryDocuments<SupplierRecord>(
    COLLECTIONS.SUPPLIERS,
    orderBy("name", "asc")
  );
  if (includeArchived) return all;
  return all.filter((s) => !s.isArchived);
}

export async function getSupplierById(id: string): Promise<SupplierRecord | null> {
  return getDocument<SupplierRecord>(COLLECTIONS.SUPPLIERS, id);
}

export async function createSupplier(
  data: Omit<SupplierRecord, "id" | "outstandingPayable">
): Promise<string> {
  return createDocument(COLLECTIONS.SUPPLIERS, {
    ...data,
    outstandingPayable: 0,
    isArchived: false,
  });
}

export async function updateSupplier(
  id: string,
  data: Partial<SupplierRecord>
): Promise<void> {
  await updateDocument(COLLECTIONS.SUPPLIERS, id, data);
}

export async function deleteSupplier(id: string): Promise<void> {
  await deleteDocument(COLLECTIONS.SUPPLIERS, id);
}

export async function recordSupplierPayment(params: {
  supplierId: string;
  amount: number;
  paymentMethod: string;
  notes?: string;
}): Promise<void> {
  const db = getFirebaseDb();
  const supRef = getDocRef(COLLECTIONS.SUPPLIERS, params.supplierId);
  const paymentRef = doc(collection(db, COLLECTIONS.PAYMENTS));

  await executeTransaction(async (tx) => {
    const supSnap = await tx.get(supRef);
    if (!supSnap.exists()) throw new Error("Supplier not found");

    const prevPayable = Number(supSnap.data().outstandingPayable ?? 0);
    const newPayable = Math.max(0, prevPayable - params.amount);

    tx.update(supRef, {
      outstandingPayable: newPayable,
      updatedAt: serverTimestamp(),
    });

    tx.set(paymentRef, {
      partyType: "SUPPLIER",
      partyId: params.supplierId,
      amount: params.amount,
      paymentMethod: params.paymentMethod,
      notes: params.notes || "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
}
