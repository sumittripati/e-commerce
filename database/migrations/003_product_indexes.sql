CREATE INDEX IF NOT EXISTS idx_products_created_id
ON products (created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_products_price_created_id
ON products (price, created_at DESC, id DESC);