ALTER TABLE affiliatecottages
  ADD COLUMN IF NOT EXISTS categories jsonb NOT NULL DEFAULT '[]'::jsonb;

COMMENT ON COLUMN affiliatecottages.categories IS
  'Curated category tags used by cottage filters and shortcodes.';
