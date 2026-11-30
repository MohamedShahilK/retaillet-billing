/**
 * @fileoverview Customer calculations and analytics utilities
 * @module lib/customer-utils
 */

import {
  Customer,
  CustomerPurchaseRecord,
  CustomerLifetimeKPIs,
  OutstandingDuesSummary,
} from "@/types/customer-management";

/**
 * Computes 360-degree Lifetime KPIs for a specified customer.
 *
 * @param customer - Target customer profile
 * @param purchases - Array of historical purchases
 * @returns Computed CustomerLifetimeKPIs
 */
export function calculateCustomerKPIs(
  customer: Customer,
  purchases: CustomerPurchaseRecord[] = []
): CustomerLifetimeKPIs {
  const totalOrders = purchases.length;
  const lifetimeSpend = customer.totalPurchases || 0;
  const unpaidBalance = customer.outstandingBalance || 0;
  const averageOrderValue = totalOrders > 0 ? lifetimeSpend / totalOrders : 0;
  const creditLimit = customer.creditLimit || 0;
  const availableCredit = Math.max(0, creditLimit - unpaidBalance);
  const creditUtilizationPercentage =
    creditLimit > 0 ? Math.min(100, (unpaidBalance / creditLimit) * 100) : 0;

  return {
    totalOrders,
    averageOrderValue,
    lifetimeSpend,
    unpaidBalance,
    creditLimit,
    availableCredit,
    creditUtilizationPercentage,
    loyaltyPoints: customer.loyaltyPoints || 0,
  };
}

/**
 * Computes aggregated accounts receivable and debt aging analytics.
 *
 * @param customers - List of all customer records
 * @returns Detailed OutstandingDuesSummary
 */
export function calculateOutstandingDuesSummary(
  customers: Customer[] = []
): OutstandingDuesSummary {
  let totalReceivables = 0;
  let customersWithDuesCount = 0;
  let overdueCount = 0;

  let current = 0;
  let aging30to60 = 0;
  let aging60to90 = 0;
  let aging90Plus = 0;

  customers.forEach((c) => {
    if (c.outstandingBalance > 0) {
      totalReceivables += c.outstandingBalance;
      customersWithDuesCount += 1;
      current += c.outstandingBalance;
    }
  });

  return {
    totalReceivables,
    customersWithDuesCount,
    overdueCount,
    agingBuckets: {
      current,
      aging30to60,
      aging60to90,
      aging90Plus,
    },
  };
}
