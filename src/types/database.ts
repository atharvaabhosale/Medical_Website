/**
 * Typed database models for the Supabase schema in `supabase/migrations/`.
 *
 * Table rows include internal columns. Public code must not read these tables
 * directly: it uses the service functions in `src/lib/services/`, which read
 * the `public_products` view for catalogue data.
 */

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | { [key: string]: JsonValue | undefined }
  | JsonValue[];

export type AdminRole = 'owner' | 'admin' | 'staff';
export type StockStatusValue = 'in_stock' | 'low_stock' | 'out_of_stock' | 'discontinued';
export type AdjustmentType =
  | 'opening'
  | 'purchase'
  | 'return'
  | 'correction'
  | 'damage'
  | 'expired'
  | 'write_off'
  | 'other';
export type ImportType = 'products' | 'categories' | 'inventory_batches';
export type ImportStatus = 'pending' | 'processing' | 'completed' | 'partial' | 'failed';
export type AuditAction = 'INSERT' | 'UPDATE' | 'DELETE';

/* ---------- Table rows ---------- */

export type AdminUserRow = {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type CategoryRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  sort_order: number;
  is_archived: boolean;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export type ProductRow = {
  id: string;
  slug: string;
  sku: string | null;
  name: string;
  brand: string;
  generic_name: string | null;
  barcode: string | null;
  low_stock_threshold: number;
  pack_size: string;
  category_id: string | null;
  description: string;
  price: number | null;
  show_price: boolean;
  cost_price: number | null;
  stock_status: StockStatusValue;
  is_approved: boolean;
  is_featured: boolean;
  is_archived: boolean;
  archived_at: string | null;
  image_url: string | null;
  image_alt: string | null;
  created_at: string;
  updated_at: string;
}

export type InventoryBatchRow = {
  id: string;
  product_id: string;
  batch_number: string;
  expiry_date: string;
  manufacturing_date: string | null;
  quantity_received: number;
  quantity_available: number;
  purchase_price: number | null;
  mrp: number | null;
  supplier: string;
  notes: string;
  is_archived: boolean;
  archived_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export type StockAdjustmentRow = {
  id: string;
  batch_id: string;
  product_id: string;
  adjustment_type: AdjustmentType;
  quantity_change: number;
  quantity_after: number;
  reason: string;
  created_by: string | null;
  created_at: string;
}

export type ImportHistoryRow = {
  id: string;
  file_name: string;
  import_type: ImportType;
  status: ImportStatus;
  total_rows: number;
  inserted_rows: number;
  updated_rows: number;
  skipped_rows: number;
  failed_rows: number;
  error_summary: string | null;
  imported_by: string | null;
  started_at: string;
  completed_at: string | null;
  created_at: string;
}

export type ShopSettingRow = {
  id: string;
  key: string;
  value: JsonValue;
  description: string;
  is_public: boolean;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

/** Row of the `public_shop_settings` view. Public settings only. */
export type PublicShopSettingRow = {
  key: string;
  value: JsonValue;
  updated_at: string;
};

export type AuditLogRow = {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  action: AuditAction;
  table_name: string;
  record_id: string | null;
  old_data: JsonValue | null;
  new_data: JsonValue | null;
  created_at: string;
}

/** Row of the `public_products` view. Public catalogue columns only. */
export type PublicProductRow = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  generic_name: string | null;
  pack_size: string;
  category_id: string | null;
  category_slug: string | null;
  category_name: string | null;
  description: string;
  price: number | null;
  show_price: boolean;
  stock_status: StockStatusValue;
  is_featured: boolean;
  image_url: string | null;
  image_alt: string | null;
  created_at: string;
  updated_at: string;
}

/* ---------- Insert and update types ---------- */

type InsertShape<Row, Required extends keyof Row> = Pick<Row, Required> &
  Partial<Omit<Row, Required>>;

export type AdminUserInsert = InsertShape<AdminUserRow, 'user_id' | 'email'>;
export type AdminUserUpdate = Partial<AdminUserInsert>;

export type CategoryInsert = InsertShape<CategoryRow, 'slug' | 'name'>;
export type CategoryUpdate = Partial<CategoryInsert>;

export type ProductInsert = InsertShape<ProductRow, 'slug' | 'name' | 'brand' | 'pack_size'>;
export type ProductUpdate = Partial<ProductInsert>;

export type InventoryBatchInsert = InsertShape<
  InventoryBatchRow,
  'product_id' | 'batch_number' | 'expiry_date' | 'quantity_received' | 'quantity_available'
>;
export type InventoryBatchUpdate = Partial<InventoryBatchInsert>;

export type StockAdjustmentInsert = InsertShape<
  StockAdjustmentRow,
  'batch_id' | 'adjustment_type' | 'quantity_change' | 'reason'
> &
  Partial<Pick<StockAdjustmentRow, 'product_id' | 'quantity_after'>>;
export type StockAdjustmentUpdate = never;

export type ImportHistoryInsert = InsertShape<ImportHistoryRow, 'file_name' | 'import_type'>;
export type ImportHistoryUpdate = Partial<ImportHistoryInsert>;

export type ShopSettingInsert = InsertShape<ShopSettingRow, 'key'>;
export type ShopSettingUpdate = Partial<ShopSettingInsert>;

export type AuditLogInsert = InsertShape<
  AuditLogRow,
  'action' | 'table_name'
>;
export type AuditLogUpdate = never;

/* ---------- Supabase client schema type ---------- */

interface TableDefinition<Row, Insert, Update> {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
}

interface ViewDefinition<Row> {
  Row: Row;
  Relationships: [];
}

export type Database = {
  public: {
    Tables: {
      admin_users: TableDefinition<AdminUserRow, AdminUserInsert, AdminUserUpdate>;
      categories: TableDefinition<CategoryRow, CategoryInsert, CategoryUpdate>;
      products: TableDefinition<ProductRow, ProductInsert, ProductUpdate>;
      inventory_batches: TableDefinition<
        InventoryBatchRow,
        InventoryBatchInsert,
        InventoryBatchUpdate
      >;
      stock_adjustments: TableDefinition<
        StockAdjustmentRow,
        StockAdjustmentInsert,
        StockAdjustmentUpdate
      >;
      import_history: TableDefinition<ImportHistoryRow, ImportHistoryInsert, ImportHistoryUpdate>;
      shop_settings: TableDefinition<ShopSettingRow, ShopSettingInsert, ShopSettingUpdate>;
      audit_logs: TableDefinition<AuditLogRow, AuditLogInsert, AuditLogUpdate>;
    };
    Views: {
      public_products: ViewDefinition<PublicProductRow>;
      public_shop_settings: ViewDefinition<PublicShopSettingRow>;
    };
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
