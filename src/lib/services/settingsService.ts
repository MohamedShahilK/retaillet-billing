import {
  COLLECTIONS,
  getDocument,
  setDocument,
} from "@/lib/firebase/firestore";

export interface BusinessSettings {
  shopName: string;
  gstin?: string;
  address?: string;
  phone?: string;
  email?: string;
  stateCode?: string;
  invoicePrefix?: string;
}

const SETTINGS_DOC_ID = "default";

export async function getBusinessSettings(): Promise<BusinessSettings | null> {
  return getDocument<BusinessSettings>(
    COLLECTIONS.BUSINESS_SETTINGS,
    SETTINGS_DOC_ID
  );
}

export async function saveBusinessSettings(
  settings: BusinessSettings
): Promise<void> {
  await setDocument(COLLECTIONS.BUSINESS_SETTINGS, SETTINGS_DOC_ID, settings);
}
