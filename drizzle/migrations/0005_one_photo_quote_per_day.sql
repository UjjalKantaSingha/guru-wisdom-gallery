DROP INDEX IF EXISTS public.photo_quotes_quote_date_idx;
CREATE UNIQUE INDEX photo_quotes_one_per_day ON public.photo_quotes (quote_date);