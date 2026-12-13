import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  runTransaction,
  writeBatch,
  type QueryConstraint,
  type DocumentData,
  type Transaction,
  type WriteBatch,
} from "firebase/firestore";
import { getFirebaseAuth, getFirebaseDb } from "./firebase";

export function getCurrentUserId(): string | null {
  try {
    return getFirebaseAuth().currentUser?.uid ?? null;
  } catch {
    return null;
  }
}

type MutationListener = (isMutating: boolean) => void;
const mutationListeners = new Set<MutationListener>();
let activeMutations = 0;

export function subscribeToMutations(listener: MutationListener): () => void {
  mutationListeners.add(listener);
  listener(activeMutations > 0);
  return () => {
    mutationListeners.delete(listener);
  };
}

async function trackMutation<T>(fn: () => Promise<T>): Promise<T> {
  activeMutations += 1;
  if (activeMutations === 1) {
    mutationListeners.forEach((l) => l(true));
  }
  try {
    return await fn();
  } finally {
    activeMutations = Math.max(0, activeMutations - 1);
    if (activeMutations === 0) {
      mutationListeners.forEach((l) => l(false));
    }
  }
}

export const COLLECTIONS = {
  USERS: "users",
  BUSINESS_SETTINGS: "businessSettings",
  PRODUCTS: "products",
  CATEGORIES: "categories",
  BRANDS: "brands",
  CUSTOMERS: "customers",
  SUPPLIERS: "suppliers",
  SALES: "sales",
  PURCHASES: "purchases",
  ORDERS: "orders",
  EXPENSES: "expenses",
  STOCK_MOVEMENTS: "stockMovements",
  PAYMENTS: "payments",
  RETURNS: "returns",
  INVOICE_COUNTERS: "invoiceCounters",
} as const;

export function getCollectionRef(collectionName: string) {
  return collection(getFirebaseDb(), collectionName);
}

export function getDocRef(collectionName: string, id: string) {
  return doc(getFirebaseDb(), collectionName, id);
}

export async function getDocument<T = DocumentData>(
  collectionName: string,
  id: string
): Promise<(T & { id: string }) | null> {
  const snap = await getDoc(getDocRef(collectionName, id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as T) };
}

export async function queryDocuments<T = DocumentData>(
  collectionName: string,
  ...constraints: QueryConstraint[]
): Promise<Array<T & { id: string }>> {
  const q = query(getCollectionRef(collectionName), ...constraints);
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      clean[k] = v;
    }
  }
  return clean;
}

export async function createDocument<T extends DocumentData>(
  collectionName: string,
  data: T
): Promise<string> {
  return trackMutation(async () => {
    const uid = getCurrentUserId();
    const ref = await addDoc(getCollectionRef(collectionName), {
      ...stripUndefined(data),
      createdBy: uid,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  });
}

export async function setDocument<T extends DocumentData>(
  collectionName: string,
  id: string,
  data: T,
  merge = true
): Promise<void> {
  return trackMutation(async () => {
    const uid = getCurrentUserId();
    await setDoc(
      getDocRef(collectionName, id),
      {
        ...stripUndefined(data),
        updatedBy: uid,
        updatedAt: serverTimestamp(),
      },
      { merge }
    );
  });
}

export async function updateDocument<T extends DocumentData>(
  collectionName: string,
  id: string,
  data: Partial<T>
): Promise<void> {
  return trackMutation(async () => {
    const uid = getCurrentUserId();
    await updateDoc(getDocRef(collectionName, id), {
      ...stripUndefined(data as Record<string, unknown>),
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function deleteDocument(
  collectionName: string,
  id: string
): Promise<void> {
  return trackMutation(async () => {
    await deleteDoc(getDocRef(collectionName, id));
  });
}

export async function executeTransaction<T>(
  updateFunction: (transaction: Transaction) => Promise<T>
): Promise<T> {
  return trackMutation(() => runTransaction(getFirebaseDb(), updateFunction));
}

export function createBatch(): WriteBatch {
  return writeBatch(getFirebaseDb());
}

export { where, orderBy, limit, serverTimestamp };
