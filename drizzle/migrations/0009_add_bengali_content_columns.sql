ALTER TABLE public.albums
  ADD COLUMN IF NOT EXISTS name_bn text,
  ADD COLUMN IF NOT EXISTS description_bn text;

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS name_bn text;

ALTER TABLE public.quotes
  ADD COLUMN IF NOT EXISTS text_bn text;

ALTER TABLE public.videos
  ADD COLUMN IF NOT EXISTS title_bn text,
  ADD COLUMN IF NOT EXISTS description_bn text,
  ADD COLUMN IF NOT EXISTS category_en text,
  ADD COLUMN IF NOT EXISTS category_hi text,
  ADD COLUMN IF NOT EXISTS category_bn text;

UPDATE public.videos
SET category_en = category
WHERE (category_en IS NULL OR btrim(category_en) = '')
  AND category IS NOT NULL;