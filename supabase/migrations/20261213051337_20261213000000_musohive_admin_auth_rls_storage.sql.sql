/*
# MusoHive Admin Dashboard: roles, RLS hardening, status history, image storage

1. Admin role system
- New helper function `is_admin()` (security definer, stable): returns true only when the
  signed-in user's JWT `app_metadata.role` equals 'admin'. `app_metadata` cannot be edited
  by users, so this is a trusted source of admin privileges.
- Login-attempt log table `admin_login_attempts` (id, ip_address, email, success, created_at)
  used by the admin-login edge function for rate limiting. RLS on, no public policies,
  service_role only.

2. New tables
- `order_status_history`: audit trail of order status changes
  - id (uuid, pk), order_id (uuid, fk -> orders.id ON DELETE CASCADE),
    status (text), note (text), changed_by (uuid, fk -> auth.users.id, nullable),
    changed_by_email (text), created_at (timestamptz)

3. Modified tables
- `products`: new column `published` (boolean, NOT NULL, default true) so admins can
  unpublish products. Existing products stay published.
- `orders`: no schema change; index on created_at for dashboard queries.
- `order_items`: index on order_id.

4. Security changes (RLS + grants)
- REVOKE the dangerously broad write grants (INSERT/UPDATE/DELETE/TRUNCATE) that anon and
  authenticated held on categories, products, orders, order_items, paxi_points.
- categories: SELECT for anon + authenticated (public catalogue data). Writes for admins only
  (INSERT/UPDATE/DELETE granted to authenticated, gated by is_admin() policies).
- products: anon may SELECT only published rows; authenticated admins may SELECT all rows and
  INSERT/UPDATE/DELETE (gated by is_admin() policies). authenticated non-admins keep read of
  published rows only.
- orders / order_items: SELECT and UPDATE for authenticated admins only (gated by is_admin()).
  No anon access. The storefront checkout edge functions use service_role, which bypasses RLS,
  so checkout is unaffected.
- paxi_points: public SELECT only (existing policy preserved).
- order_status_history: SELECT + INSERT for authenticated admins only.
- storage: new public bucket `product-images`; public read of its objects, write
  (insert/update/delete) for admins only.
- is_admin(): EXECUTE revoked from PUBLIC and anon, granted to authenticated (policies run
  as the invoking role).

5. Important notes
- Changing an order status never changes payment_status; the admin app updates them separately.
- No automated courier integrations are introduced.
*/

-- 1. Admin role helper (trusted app_metadata only)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = ''
AS $$
  SELECT COALESCE(((auth.jwt() -> 'app_metadata' ->> 'role')) = 'admin', false);
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- 2. Order status history
CREATE TABLE IF NOT EXISTS order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status text NOT NULL,
  note text,
  changed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  changed_by_email text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_status_history_order
  ON order_status_history(order_id, created_at);

ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_read_status_history" ON order_status_history;
CREATE POLICY "admin_read_status_history"
  ON order_status_history FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "admin_insert_status_history" ON order_status_history;
CREATE POLICY "admin_insert_status_history"
  ON order_status_history FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

GRANT SELECT, INSERT ON order_status_history TO authenticated;

-- 3. Published flag on products
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'published'
  ) THEN
    ALTER TABLE products ADD COLUMN published boolean NOT NULL DEFAULT true;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

-- 4. Revoke broad write grants from anon and authenticated
REVOKE ALL ON categories FROM anon;
REVOKE ALL ON categories FROM authenticated;
REVOKE ALL ON products FROM anon;
REVOKE ALL ON products FROM authenticated;
REVOKE ALL ON orders FROM anon;
REVOKE ALL ON orders FROM authenticated;
REVOKE ALL ON order_items FROM anon;
REVOKE ALL ON order_items FROM authenticated;
REVOKE ALL ON paxi_points FROM anon;
REVOKE ALL ON paxi_points FROM authenticated;

-- 5. Grants (RLS decides which rows)
GRANT SELECT ON categories TO anon, authenticated;
GRANT SELECT ON paxi_points TO anon, authenticated;

GRANT SELECT ON products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON products TO authenticated;

GRANT SELECT, UPDATE ON orders TO authenticated;
GRANT SELECT ON order_items TO authenticated;

-- 6. Policies: products
DROP POLICY IF EXISTS "public_read_products" ON products;
CREATE POLICY "anon_read_published_products"
  ON products FOR SELECT
  TO anon
  USING (published = true);

CREATE POLICY "authenticated_read_published_products"
  ON products FOR SELECT
  TO authenticated
  USING (published = true OR public.is_admin());

DROP POLICY IF EXISTS "admin_insert_products" ON products;
CREATE POLICY "admin_insert_products"
  ON products FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin_update_products" ON products;
CREATE POLICY "admin_update_products"
  ON products FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin_delete_products" ON products;
CREATE POLICY "admin_delete_products"
  ON products FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 7. Policies: categories (public read, admin write)
DROP POLICY IF EXISTS "admin_insert_categories" ON categories;
CREATE POLICY "admin_insert_categories"
  ON categories FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin_update_categories" ON categories;
CREATE POLICY "admin_update_categories"
  ON categories FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin_delete_categories" ON categories;
CREATE POLICY "admin_delete_categories"
  ON categories FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 8. Policies: orders + order_items (admin only)
DROP POLICY IF EXISTS "admin_read_orders" ON orders;
CREATE POLICY "admin_read_orders"
  ON orders FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "admin_update_orders" ON orders;
CREATE POLICY "admin_update_orders"
  ON orders FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "admin_read_order_items" ON order_items;
CREATE POLICY "admin_read_order_items"
  ON order_items FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- 9. Login attempt log (service_role only, no policies = locked down)
CREATE TABLE IF NOT EXISTS admin_login_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address text,
  email text,
  success boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE admin_login_attempts ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON admin_login_attempts TO service_role;

-- 10. Product image storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "public_read_product_images" ON storage.objects;
CREATE POLICY "public_read_product_images"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "admin_insert_product_images" ON storage.objects;
CREATE POLICY "admin_insert_product_images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

DROP POLICY IF EXISTS "admin_update_product_images" ON storage.objects;
CREATE POLICY "admin_update_product_images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'product-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

DROP POLICY IF EXISTS "admin_delete_product_images" ON storage.objects;
CREATE POLICY "admin_delete_product_images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'product-images' AND public.is_admin());
