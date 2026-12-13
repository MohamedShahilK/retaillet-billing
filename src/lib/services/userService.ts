import {
  COLLECTIONS,
  deleteDocument,
  orderBy,
  queryDocuments,
  setDocument,
  updateDocument,
  where,
} from "@/lib/firebase/firestore";
import { serverTimestamp } from "firebase/firestore";

export interface UserDoc {
  id: string;
  uid: string;
  displayName: string;
  email: string;
  role: "owner" | "staff" | "test";
  isTestUser: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export async function saveUserDoc(params: {
  uid: string;
  displayName: string;
  email: string;
  role?: "owner" | "staff" | "test";
  isTestUser?: boolean;
}): Promise<void> {
  await setDocument(
    COLLECTIONS.USERS,
    params.uid,
    {
      uid: params.uid,
      displayName: params.displayName,
      email: params.email,
      role: params.role ?? "owner",
      isTestUser: params.isTestUser ?? false,
      createdAt: serverTimestamp(),
    },
    true
  );
}

export async function getTestUsers(): Promise<UserDoc[]> {
  return queryDocuments<UserDoc>(
    COLLECTIONS.USERS,
    where("isTestUser", "==", true),
    orderBy("createdAt", "desc")
  );
}

export async function updateUserDoc(
  uid: string,
  data: Partial<Pick<UserDoc, "displayName" | "role">>
): Promise<void> {
  await updateDocument(COLLECTIONS.USERS, uid, data);
}

export async function deleteUserDoc(uid: string): Promise<void> {
  await deleteDocument(COLLECTIONS.USERS, uid);
}
