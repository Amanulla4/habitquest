-- Supabase refuses an update without "where" from its API.
create or replace function public.load_push_keys(
  p_public text, p_private text
)
returns table (public_key text, private_key text)
language sql security definer set search_path = ''
as $$
  update private.push_settings
  set public_key = coalesce(public_key, p_public),
      private_key = coalesce(private_key, p_private)
  where id
  returning public_key, private_key
$$;
