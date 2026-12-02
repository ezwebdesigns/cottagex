ALTER TABLE affiliatecottages
  ADD COLUMN IF NOT EXISTS city text;

COMMENT ON COLUMN affiliatecottages.city IS
  'City or town where the cottage is located.';
