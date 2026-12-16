/**
 * DEVELOPMENT FIXTURES for the admin dashboard.
 *
 * These values are sample data only. The dashboard uses them in development
 * when the new database schema is not applied yet, and shows a clear notice.
 * Do not import this file from public pages or from production data paths.
 */
import type { DashboardOverview } from '@/lib/services/dashboard';

function dateOnly(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function timestamp(hoursAgo: number): string {
  return new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
}

export function createDashboardFixtures(): DashboardOverview {
  return {
    summary: {
      totalProducts: 32,
      activeProducts: 29,
      categories: 7,
      availableStockUnits: 486,
      lowStockProducts: 3,
      outOfStockProducts: 2,
      nearExpiryBatches: 3,
      expiredBatches: 1,
    },
    lowStockProducts: [
      {
        id: 'fx-prod-1',
        name: 'Vitamin D3 1000 IU Tablets',
        sku: 'VIT-D3-1000',
        brand: 'Wellness Co.',
        stockStatus: 'low_stock',
        categoryName: 'Vitamins & Supplements',
      },
      {
        id: 'fx-prod-2',
        name: 'Gentle Moisturising Lotion',
        sku: 'SKIN-LOT-200',
        brand: 'CarePlus',
        stockStatus: 'low_stock',
        categoryName: 'Skin Care',
      },
      {
        id: 'fx-prod-3',
        name: 'Digital Thermometer',
        sku: 'DEV-THERM-01',
        brand: 'MediTech',
        stockStatus: 'low_stock',
        categoryName: 'Health Devices',
      },
    ],
    upcomingExpiries: [
      {
        id: 'fx-batch-1',
        productId: 'fx-prod-1',
        productName: 'Vitamin D3 1000 IU Tablets',
        batchNumber: 'B-2401',
        expiryDate: dateOnly(9),
        quantityAvailable: 6,
      },
      {
        id: 'fx-batch-2',
        productId: 'fx-prod-2',
        productName: 'Gentle Moisturising Lotion',
        batchNumber: 'B-2388',
        expiryDate: dateOnly(24),
        quantityAvailable: 4,
      },
      {
        id: 'fx-batch-3',
        productId: 'fx-prod-3',
        productName: 'Hand Wash Refill',
        batchNumber: 'B-2352',
        expiryDate: dateOnly(58),
        quantityAvailable: 12,
      },
    ],
    recentlyModifiedProducts: [
      {
        id: 'fx-prod-1',
        slug: 'vitamin-d3-1000-iu-tablets',
        name: 'Vitamin D3 1000 IU Tablets',
        sku: 'VIT-D3-1000',
        stockStatus: 'low_stock',
        updatedAt: timestamp(1),
      },
      {
        id: 'fx-prod-4',
        slug: 'hand-wash-refill',
        name: 'Hand Wash Refill',
        sku: 'HYG-HW-500',
        stockStatus: 'in_stock',
        updatedAt: timestamp(5),
      },
      {
        id: 'fx-prod-2',
        slug: 'gentle-moisturising-lotion',
        name: 'Gentle Moisturising Lotion',
        sku: 'SKIN-LOT-200',
        stockStatus: 'low_stock',
        updatedAt: timestamp(20),
      },
      {
        id: 'fx-prod-5',
        slug: 'multivitamin-tablets',
        name: 'Multivitamin Tablets',
        sku: 'VIT-MULTI-30',
        stockStatus: 'in_stock',
        updatedAt: timestamp(30),
      },
      {
        id: 'fx-prod-6',
        slug: 'digital-thermometer',
        name: 'Digital Thermometer',
        sku: 'DEV-THERM-01',
        stockStatus: 'low_stock',
        updatedAt: timestamp(52),
      },
    ],
    recentAdjustments: [
      {
        id: 'fx-adj-1',
        productName: 'Multivitamin Tablets',
        batchNumber: 'B-2402',
        adjustmentType: 'purchase',
        quantityChange: 24,
        quantityAfter: 30,
        reason: 'New batch received from supplier',
        createdAt: timestamp(2),
      },
      {
        id: 'fx-adj-2',
        productName: 'Hand Wash Refill',
        batchNumber: 'B-2352',
        adjustmentType: 'damage',
        quantityChange: -2,
        quantityAfter: 12,
        reason: 'Bottles leaked in storage',
        createdAt: timestamp(6),
      },
      {
        id: 'fx-adj-3',
        productName: 'Gentle Moisturising Lotion',
        batchNumber: 'B-2388',
        adjustmentType: 'correction',
        quantityChange: -1,
        quantityAfter: 4,
        reason: 'Stock count correction',
        createdAt: timestamp(26),
      },
      {
        id: 'fx-adj-4',
        productName: 'Vitamin D3 1000 IU Tablets',
        batchNumber: 'B-2401',
        adjustmentType: 'return',
        quantityChange: 1,
        quantityAfter: 6,
        reason: 'Customer return, pack sealed',
        createdAt: timestamp(40),
      },
      {
        id: 'fx-adj-5',
        productName: 'Digital Thermometer',
        batchNumber: 'B-2290',
        adjustmentType: 'opening',
        quantityChange: 8,
        quantityAfter: 5,
        reason: 'Opening stock entry',
        createdAt: timestamp(70),
      },
    ],
  };
}
