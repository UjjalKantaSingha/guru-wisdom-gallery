ALTER TABLE public.photo_quotes
  ADD COLUMN language text NOT NULL DEFAULT 'en'
  CONSTRAINT photo_quotes_language_check CHECK (language IN ('en', 'hi', 'bn'));

-- One photo quote per date per language. The new rule is in place before the old one goes.
CREATE UNIQUE INDEX photo_quotes_one_per_day_language ON public.photo_quotes (quote_date, language);
DROP INDEX public.photo_quotes_one_per_day;