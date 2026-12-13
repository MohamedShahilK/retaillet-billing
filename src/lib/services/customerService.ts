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

export interface CustomerRecord {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  gstin?: string;
  outstandingBalance: number;
  totalPurchases: number;
  isArchived?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export async function getCustomers(includeArchived = false): Promise<CustomerRecord[]> {
  const all = await queryDocuments<CustomerRecord>(
    COLLECTIONS.CUSTOMERS,
    orderBy("name", "asc")
  );
  if (includeArchived) return all;
  return all.filter((c) => !c.isArchived);
}

export async function getCustomerById(id: string): Promise<CustomerRecord | null> {
  return getDocument<CustomerRecord>(COLLECTIONS.CUSTOMERS, id);
}

export async function createCustomer(
  data: Omit<CustomerRecord, "id" | "outstandingBalance" | "totalPurchases">
): Promise<string> {
  return createDocument(COLLECTIONS.CUSTOMERS, {
    ...data,
    outstandingBalance: 0,
    totalPurchases: 0,
    isArchived: false,
  });
}

export async function updateCustomer(
  id: string,
  data: Partial<CustomerRecord>
): Promise<void> {
  await updateDocument(COLLECTIONS.CUSTOMERS, id, data);
}

export async function archiveCustomer(id: string): Promise<void> {
  await updateDocument(COLLECTIONS.CUSTOMERS, id, { isArchived: true });
}

export async function deleteCustomer(id: string): Promise<void> {
  await deleteDocument(COLLECTIONS.CUSTOMERS, id);
}

export async function recordCustomerPayment(params: {
  customerId: string;
  amount: number;
  paymentMethod: string;
  notes?: string;
}): Promise<void> {
  const db = getFirebaseDb();
  const custRef = getDocRef(COLLECTIONS.CUSTOMERS, params.customerId);
  const paymentRef = doc(collection(db, COLLECTIONS.PAYMENTS));

  await executeTransaction(async (tx) => {
    const custSnap = await tx.get(custRef);
    if (!custSnap.exists()) throw new Error("Customer not found");

    const prevDue = Number(custSnap.data().outstandingBalance ?? 0);
    const newDue = Math.max(0, prevDue - params.amount);

    tx.update(custRef, {
      outstandingBalance: newDue,
      updatedAt: serverTimestamp(),
    });

    tx.set(paymentRef, {
      partyType: "CUSTOMER",
      partyId: params.customerId,
      amount: params.amount,
      paymentMethod: params.paymentMethod,
      notes: params.notes || "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
}
