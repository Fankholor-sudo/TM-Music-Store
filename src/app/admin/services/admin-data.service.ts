import { Injectable, inject } from '@angular/core';
import { SupabaseService } from '@/app/services/supabase.service';
import { Product, Category } from '@/app/models/product.model';

export interface AdminOrderRow {
  id: string;
  reference: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  shipping_method: 'pep_store' | 'door_delivery';
  pep_store_location: string | null;
  paxi_point_name: string | null;
  paxi_point_code: string | null;
  paxi_point_address: string | null;
  paxi_point_province: string | null;
  delivery_address: string | null;
  delivery_city: string | null;
  delivery_postal_code: string | null;
  delivery_latitude: number | null;
  delivery_longitude: number | null;
  subtotal: number;
  shipping_cost: number;
  total: number;
  payment_status: string;
  order_status: string;
  paystack_reference: string | null;
  items_json: {
    product_id: string;
    product_name: string;
    product_image: string;
    unit_price: number;
    quantity: number;
    line_total: number;
  }[];
  created_at: string;
}

export interface OrderStatusHistoryRow {
  id: string;
  order_id: string;
  status: string;
  note: string | null;
  changed_by_email: string | null;
  created_at: string;
}

export const ORDER_STATUSES = [
  'pending',
  'processing',
  'ready_for_collection',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  processing: 'Processing',
  ready_for_collection: 'Ready for collection',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  paid: 'Paid',
  failed: 'Failed',
  abandoned: 'Abandoned',
  refunded: 'Refunded',
};

export interface DashboardStats {
  totalProducts: number;
  totalOrders: number;
  pendingOrders: number;
  processingOrders: number;
  deliveredOrders: number;
}

@Injectable({ providedIn: 'root' })
export class AdminDataService {
  private supabase = inject(SupabaseService).supabase;

  // ---- Dashboard ----

  async getDashboardStats(): Promise<DashboardStats> {
    const [products, orders, pending, processing, delivered] = await Promise.all([
      this.supabase.from('products').select('id', { count: 'exact', head: true }),
      this.supabase.from('orders').select('id', { count: 'exact', head: true }),
      this.supabase.from('orders').select('id', { count: 'exact', head: true }).eq('order_status', 'pending'),
      this.supabase.from('orders').select('id', { count: 'exact', head: true }).eq('order_status', 'processing'),
      this.supabase.from('orders').select('id', { count: 'exact', head: true }).eq('order_status', 'delivered'),
    ]);
    const throwIfError = (e: { message?: string } | null) => {
      if (e) throw new Error(e.message ?? 'Query failed');
    };
    throwIfError(products.error);
    throwIfError(orders.error);
    throwIfError(pending.error);
    throwIfError(processing.error);
    throwIfError(delivered.error);
    return {
      totalProducts: products.count ?? 0,
      totalOrders: orders.count ?? 0,
      pendingOrders: pending.count ?? 0,
      processingOrders: processing.count ?? 0,
      deliveredOrders: delivered.count ?? 0,
    };
  }

  async getRecentOrders(limit = 8): Promise<AdminOrderRow[]> {
    const { data, error } = await this.supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminOrderRow[];
  }

  // ---- Products ----

  async getProducts(options: {
    search?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{ rows: Product[]; total: number }> {
    const page = options.page ?? 0;
    const pageSize = options.pageSize ?? 20;
    let query = this.supabase
      .from('products')
      .select('*, category:categories(*)', { count: 'exact' })
      .order('created_at', { ascending: false });
    if (options.search?.trim()) {
      const term = options.search.trim().replace(/[%,()]/g, '');
      query = query.or(`name.ilike.%${term}%,brand.ilike.%${term}%`);
    }
    query = query.range(page * pageSize, page * pageSize + pageSize - 1);
    const { data, error, count } = await query;
    if (error) throw new Error(error.message);
    return { rows: (data ?? []) as Product[], total: count ?? 0 };
  }

  async getProduct(id: string): Promise<Product | null> {
    const { data, error } = await this.supabase
      .from('products')
      .select('*, category:categories(*)')
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Product) ?? null;
  }

  async getCategories(): Promise<Category[]> {
    const { data, error } = await this.supabase
      .from('categories')
      .select('*')
      .order('display_order', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as Category[];
  }

  async createProduct(
    values: Partial<Product> & { name: string; slug: string; brand: string; description: string; price: number; image_url: string },
  ): Promise<Product> {
    const { data, error } = await this.supabase.from('products').insert(values).select().single();
    if (error) throw new Error(error.message);
    return data as Product;
  }

  async updateProduct(id: string, values: Partial<Product>): Promise<void> {
    const { error } = await this.supabase.from('products').update(values).eq('id', id);
    if (error) throw new Error(error.message);
  }

  async deleteProduct(id: string): Promise<void> {
    const { error } = await this.supabase.from('products').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }

  slugify(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  // ---- Images ----

  async uploadProductImage(file: File): Promise<string> {
    const ext = file.name.split('.').pop() ?? 'jpg';
    const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
    const { error } = await this.supabase.storage
      .from('product-images')
      .upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw new Error(error.message);
    return this.supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl;
  }

  // ---- Orders ----

  async getOrders(options: {
    status?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{ rows: AdminOrderRow[]; total: number }> {
    const page = options.page ?? 0;
    const pageSize = options.pageSize ?? 20;
    let query = this.supabase
      .from('orders')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false });
    if (options.status && options.status !== 'all') {
      query = query.eq('order_status', options.status);
    }
    if (options.search?.trim()) {
      const term = options.search.trim().replace(/[%,()]/g, '');
      query = query.or(`reference.ilike.%${term}%,email.ilike.%${term}%,first_name.ilike.%${term}%,last_name.ilike.%${term}%`);
    }
    query = query.range(page * pageSize, page * pageSize + pageSize - 1);
    const { data, error, count } = await query;
    if (error) throw new Error(error.message);
    return { rows: (data ?? []) as AdminOrderRow[], total: count ?? 0 };
  }

  async getOrder(id: string): Promise<AdminOrderRow | null> {
    const { data, error } = await this.supabase
      .from('orders')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as AdminOrderRow) ?? null;
  }

  async updateOrderStatus(id: string, status: string, adminEmail: string,note?: string): Promise<void> {
    const {data: { user }, error: userError} = await this.supabase.auth.getUser();

    if (userError || !user) {
      throw new Error('Could not identify the authenticated administrator.');
    }

    const { data: updatedOrder, error: orderError } = await this.supabase
      .from('orders')
      .update({ order_status: status })
      .eq('id', id)
      .select('id, order_status')
      .maybeSingle();

    if (orderError) throw new Error(orderError.message);

    if (!updatedOrder) {
      throw new Error(
        'Order status was not updated. The order may not exist or your admin permissions may not allow this update.',
      );
    }

    // 2. Insert status history
    const { error: historyError } = await this.supabase
      .from('order_status_history')
      .insert({
        order_id: id,
        status,
        note: note?.trim() || null,
        changed_by: user.id,
        changed_by_email: adminEmail,
      });

    if (historyError) throw new Error(historyError.message);
  }

  async getStatusHistory(orderId: string): Promise<OrderStatusHistoryRow[]> {
    const { data, error } = await this.supabase
      .from('order_status_history')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as OrderStatusHistoryRow[];
  }
}
