-- 0007_align_fee_structures.sql
-- Aligns legacy fee_structures columns with the /fees server actions and UI.

ALTER TABLE public.fee_structures
  ADD COLUMN IF NOT EXISTS term_label text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS amount_ugx bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

UPDATE public.fee_structures
SET amount_ugx = total_amount::bigint
WHERE amount_ugx = 0 AND total_amount IS NOT NULL;
