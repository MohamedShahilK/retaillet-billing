import {
  COLLECTIONS,
  createDocument,
  deleteDocument,
  orderBy,
  queryDocuments,
  updateDocument,
} from "@/lib/firebase/firestore";

export interface ExpenseRecord {
  id: string;
  category: string;
  amount: number;
  paymentMethod: string;
  date: string;
  description?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export async function getExpenses(): Promise<ExpenseRecord[]> {
  return queryDocuments<ExpenseRecord>(
    COLLECTIONS.EXPENSES,
    orderBy("date", "desc")
  );
}

export async function createExpense(
  data: Omit<ExpenseRecord, "id">
): Promise<string> {
  return createDocument(COLLECTIONS.EXPENSES, data);
}

export async function updateExpense(
  id: string,
  data: Partial<ExpenseRecord>
): Promise<void> {
  await updateDocument(COLLECTIONS.EXPENSES, id, data);
}

export async function deleteExpense(id: string): Promise<void> {
  await deleteDocument(COLLECTIONS.EXPENSES, id);
}
