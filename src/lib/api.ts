/**
 * @fileoverview Typed API Client for Retaillet FastAPI Backend
 * @module lib/api
 *
 * Requirements & Standards:
 * - Conforms to Retaillet Engineering Standards v1.2.0 (STANDARDS.md)
 * - Connects Next.js frontend to FastAPI backend endpoints (/api/v1)
 * - Pure live REST client with zero mock or fallback data
 * - Zero uncaught runtime exceptions
 *
 * @author Senior Development Team
 */

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api/v1";

/**
 * Common headers for JSON requests
 */
const DEFAULT_HEADERS = {
  "Content-Type": "application/json",
  Accept: "application/json",
};

/**
 * Detailed System Health Probe (FastAPI Backend & PostgreSQL Database)
 */
export interface SystemHealthStatus {
  isBackendConnected: boolean;
  isDatabaseConnected: boolean;
  service?: string;
  version?: string;
  environment?: string;
  databaseError?: string | null;
  checkedAt: Date;
}

/**
 * Backend Healthcheck Response from /health
 */
export interface HealthResponse {
  status: "healthy" | "degraded" | string;
  backend: "connected" | "disconnected" | string;
  database: "connected" | "disconnected" | string;
  database_error?: string | null;
  service: string;
  version: string;
  environment: string;
}

/**
 * Dashboard KPI Response from GET /api/v1/dashboard/metrics
 */
export interface BackendDashboardKPIs {
  total_sales: string | number;
  total_purchase: string | number;
  sales_return: string | number;
  purchase_return: string | number;
  net_sales: string | number;
  net_purchase: string | number;
  gross_profit: string | number;
  invoice_due: string | number;
}

/**
 * Time-series point from GET /api/v1/dashboard/sales-purchase
 */
export interface BackendSalesPurchasePoint {
  label: string;
  sales: string | number;
  purchase: string | number;
}

export interface BackendSalesPurchaseResponse {
  period: string;
  data: BackendSalesPurchasePoint[];
}

/**
 * Overall stats from GET /api/v1/dashboard/overall-info
 */
export interface BackendOverallInfo {
  total_products: number;
  total_customers: number;
  total_suppliers: number;
  total_invoices: number;
  low_stock_count: number;
}

/**
 * Customer overview from GET /api/v1/dashboard/customer-overview
 */
export interface BackendCustomerSegment {
  label: string;
  count: number;
  percentage: number;
}

export interface BackendCustomerOverview {
  total_customers: number;
  active_customers: number;
  new_customers_this_month: number;
  repeat_customer_rate: number;
  segments: BackendCustomerSegment[];
}

/**
 * Product Item from GET /api/v1/products
 */
export interface BackendProduct {
  id: string;
  store_id?: string;
  sku: string;
  barcode?: string;
  name: string;
  description?: string;
  cost_price: string | number;
  selling_price: string | number;
  tax_rate: string | number;
  current_stock: string | number;
  low_stock_threshold: string | number;
  is_active: boolean;
  category?: {
    id: string;
    name: string;
    code: string;
  };
  brand?: {
    id: string;
    name: string;
    code: string;
  };
  unit?: {
    id: string;
    name: string;
    short_code: string;
  };
}

/**
 * POS Checkout Payload for POST /api/v1/invoices/checkout
 */
export interface CheckoutItemPayload {
  product_id: string;
  quantity: number;
  unit_selling_price?: number;
  discount_amount?: number;
}

export interface CheckoutRequestPayload {
  store_id?: string;
  customer_id?: string;
  discount_amount?: number;
  payment_method?: string;
  amount_paid?: number;
  invoice_type?: string;
  notes?: string;
  items: CheckoutItemPayload[];
}

/**
 * Invoice Checkout Response
 */
export interface CheckoutResponse {
  id: string;
  invoice_number: string;
  store_id: string;
  customer_id?: string;
  subtotal: string | number;
  tax_amount: string | number;
  discount_amount: string | number;
  total_amount: string | number;
  amount_paid: string | number;
  amount_due: string | number;
  payment_status: string;
  payment_method: string;
  invoice_type: string;
  notes?: string;
  created_at: string;
  items: Array<{
    id: string;
    product_id: string;
    quantity: string | number;
    unit_selling_price: string | number;
    total_price: string | number;
  }>;
  payments: Array<{
    id: string;
    amount: string | number;
    payment_method: string;
    transaction_reference?: string;
  }>;
}

/**
 * Generic safe fetch wrapper with timeout
 */
async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {},
  timeoutMs: number = 4000
): Promise<{ data: T | null; error: string | null; isLive: boolean }> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const url = `${API_BASE_URL}${endpoint}`;

  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        ...DEFAULT_HEADERS,
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text();
      return {
        data: null,
        error: `API ${response.status}: ${errorText || response.statusText}`,
        isLive: false,
      };
    }

    const data = (await response.json()) as T;
    return { data, error: null, isLive: true };
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    const message = err instanceof Error ? err.message : "Network error";
    return {
      data: null,
      error: `Connection to backend failed (${url}): ${message}`,
      isLive: false,
    };
  }
}

/**
 * Retaillet API Client Service
 */
export const retailletApi = {
  /**
   * Comprehensive Healthcheck probe validating both FastAPI backend and PostgreSQL database
   */
  async checkHealth(): Promise<SystemHealthStatus> {
    const backendRoot =
      process.env.NEXT_PUBLIC_BACKEND_URL || "http://127.0.0.1:8000";
    try {
      const res = await fetch(`${backendRoot}/health`, {
        signal: AbortSignal.timeout(2500),
      });

      if (!res.ok && res.status !== 207) {
        return {
          isBackendConnected: false,
          isDatabaseConnected: false,
          checkedAt: new Date(),
        };
      }

      const data: HealthResponse = await res.json();
      const isDb = data.database === "connected";
      if (typeof window !== "undefined") {
        console.log(
          `%c[Retaillet Status]%c Backend: CONNECTED | PostgreSQL: ${isDb ? "CONNECTED" : "DISCONNECTED"}`,
          "background: #F97316; color: white; padding: 2px 6px; border-radius: 4px; font-weight: bold;",
          isDb ? "color: #10B981; font-weight: bold;" : "color: #EF4444; font-weight: bold;"
        );
      }
      return {
        isBackendConnected: true,
        isDatabaseConnected: isDb,
        service: data.service,
        version: data.version,
        environment: data.environment,
        databaseError: data.database_error,
        checkedAt: new Date(),
      };
    } catch {
      if (typeof window !== "undefined") {
        console.warn("[Retaillet Status] FastAPI Backend: OFFLINE (Operating in local standalone mode)");
      }
      return {
        isBackendConnected: false,
        isDatabaseConnected: false,
        checkedAt: new Date(),
      };
    }
  },

  /**
   * Fetch Consolidated Executive KPIs
   */
  async getDashboardKPIs(storeId?: string) {
    const query = storeId ? `?store_id=${storeId}` : "";
    return apiFetch<BackendDashboardKPIs>(`/dashboard/metrics${query}`);
  },

  /**
   * Fetch Monthly Sales vs Purchase Chart Data
   */
  async getSalesPurchaseAnalytics(period: string = "year", storeId?: string) {
    const params = new URLSearchParams({ period });
    if (storeId) params.append("store_id", storeId);
    return apiFetch<BackendSalesPurchaseResponse>(
      `/dashboard/sales-purchase?${params.toString()}`
    );
  },

  /**
   * Fetch System Overall Information (Products, Customers, Suppliers, Invoices, Low Stocks)
   */
  async getOverallInfo(storeId?: string) {
    const query = storeId ? `?store_id=${storeId}` : "";
    return apiFetch<BackendOverallInfo>(`/dashboard/overall-info${query}`);
  },

  /**
   * Fetch Customer Overview Analytics (Retention and Cohorts)
   */
  async getCustomerOverview(storeId?: string) {
    const query = storeId ? `?store_id=${storeId}` : "";
    return apiFetch<BackendCustomerOverview>(
      `/dashboard/customer-overview${query}`
    );
  },

  /**
   * Fetch Products Catalog
   */
  async getProducts(params?: {
    search?: string;
    categoryId?: string;
    skip?: number;
    limit?: number;
  }) {
    const q = new URLSearchParams();
    if (params?.search) q.append("search", params.search);
    if (params?.categoryId) q.append("category_id", params.categoryId);
    if (params?.skip !== undefined) q.append("skip", String(params.skip));
    if (params?.limit !== undefined) q.append("limit", String(params.limit));

    const qs = q.toString() ? `?${q.toString()}` : "";
    return apiFetch<BackendProduct[]>(`/products${qs}`);
  },

  /**
   * Fetch Low-Stock Products
   */
  async getLowStockProducts(storeId?: string) {
    const query = storeId ? `?store_id=${storeId}` : "";
    return apiFetch<BackendProduct[]>(`/products/low-stock${query}`);
  },

  /**
   * Execute POS Checkout Transaction
   */
  async checkout(payload: CheckoutRequestPayload) {
    return apiFetch<CheckoutResponse>("/invoices/checkout", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /**
   * Fetch Registered Customers
   */
  async getCustomers(search?: string) {
    const query = search ? `?search=${encodeURIComponent(search)}` : "";
    return apiFetch<
      Array<{
        id: string;
        name: string;
        email?: string;
        phone?: string;
        address?: string;
        tax_id?: string;
        credit_limit?: string | number;
        current_balance: string | number;
        is_active?: boolean;
      }>
    >(`/customers${query}`);
  },

  /**
   * Create a new customer profile
   */
  async createCustomer(payload: Record<string, unknown>) {
    return apiFetch<Record<string, unknown>>("/customers", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /**
   * Fetch Historical Invoices
   */
  async getInvoices(params?: {
    skip?: number;
    limit?: number;
    payment_status?: string;
    invoice_type?: string;
    customer_id?: string;
  }) {
    const q = new URLSearchParams();
    if (params?.skip !== undefined) q.append("skip", String(params.skip));
    if (params?.limit !== undefined) q.append("limit", String(params.limit));
    if (params?.payment_status) q.append("payment_status", params.payment_status);
    if (params?.invoice_type) q.append("invoice_type", params.invoice_type);
    if (params?.customer_id) q.append("customer_id", params.customer_id);

    const qs = q.toString() ? `?${q.toString()}` : "";
    return apiFetch<CheckoutResponse[]>(`/invoices${qs}`);
  },

  /**
   * Fetch Single Invoice
   */
  async getInvoice(id: string) {
    return apiFetch<CheckoutResponse>(`/invoices/${id}`);
  },

  /**
   * Create a new catalog product
   */
  async createProduct(payload: Record<string, unknown>) {
    return apiFetch<BackendProduct>("/products", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /**
   * Record Stock Adjustment
   */
  async createStockAdjustment(payload: {
    product_id: string;
    quantity_adjusted: number;
    reason: string;
    notes?: string;
    adjusted_by?: string;
  }) {
    return apiFetch<Record<string, unknown>>("/stock/adjustments", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
