ALTER TABLE public.albums
  ADD COLUMN IF NOT EXISTS description_en text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS description_hi text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS cover_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS cover_storage_path text;

ALTER TABLE public.photos
  ADD COLUMN IF NOT EXISTS caption_bn text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS description_bn text NOT NULL DEFAULT '';

ALTER TABLE public.videos
  ADD COLUMN IF NOT EXISTS album_id uuid REFERENCES public.albums(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS videos_album_id_idx ON public.videos (album_id);