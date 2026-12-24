-- Longer family codes. Run once in Supabase (SQL Editor > New query > paste > Run) BEFORE the app update goes live.
-- It never deletes or rewrites a collection. Phones still on the old app and the old code carry on exactly as before.
-- Safe to run twice. There are no codes or keys in this file.
--
-- Old codes: three words and four digits (about 138 million possible, few enough to guess by computer).
-- New codes: 16 random letters and digits, like 0000-0000-0000-0000 (80 bits, far too many to guess).
--   1. pokedex_move      puts the collection under a new code. The old code stays as a second way in.
--   2. pokedex_close_old switches the old code off, once every phone has the new one. The collection stays.
-- Old style codes can no longer start a new collection, so a phone left on a closed code can't bring it back.
begin;
create extension if not exists pgcrypto with schema extensions;

-- old codes that still open a collection which has moved. used_at = when a phone last came in that way
create table if not exists public.pokedex_old (
  old_hash text primary key,
  code_hash text not null references public.pokedex_sync(code_hash) on update cascade on delete cascade,
  used_at timestamptz
);
create index if not exists pokedex_old_code on public.pokedex_old(code_hash);
alter table public.pokedex_old enable row level security;
revoke all on public.pokedex_old from public, anon, authenticated;

create or replace function public.pokedex_hash(p_code text)
returns text language sql immutable set search_path = public, extensions as $$
  select encode(digest(p_code, 'sha256'), 'hex') $$;

-- is this a new, long code? A few old ones (char-char-abra-1234) have the same shape, so they are ruled out by name
create or replace function public.pokedex_long(p_code text)
returns boolean language sql immutable set search_path = public, extensions as $$
  select coalesce(p_code ~ '^[0-9a-hjkmnp-tv-z]{4}(-[0-9a-hjkmnp-tv-z]{4}){3}$' and p_code !~ '^[a-z]+-[a-z]+-[a-z]+-[0-9]{4}$', false) $$;

-- "old" is only there while an old code still opens this collection
create or replace function public.pokedex_get(p_code text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare h text := pokedex_hash(p_code); r jsonb;
begin
  if length(coalesce(p_code, '')) < 12 then return null; end if;
  update pokedex_old set used_at = now() where old_hash = h returning code_hash into h;
  if not found then h := pokedex_hash(p_code); end if;
  select jsonb_build_object('data', s.data, 'updated_at', s.updated_at)
    || coalesce((select jsonb_build_object('old', jsonb_build_object('used_at', max(o.used_at))) from pokedex_old o where o.code_hash = s.code_hash having count(*) > 0), '{}')
  into r from pokedex_sync s where s.code_hash = h;
  return r;
end $$;

create or replace function public.pokedex_put(p_code text, p_data jsonb)
returns timestamptz language plpgsql security definer set search_path = public, extensions as $$
declare t timestamptz := now(); h text := pokedex_hash(p_code); k text;
begin
  if length(coalesce(p_code, '')) < 12 then raise exception 'code too short'; end if;
  if pg_column_size(p_data) > 2000000 then raise exception 'too big'; end if;
  for i in 1..2 loop -- twice, in case the collection moves to its new code while this is waiting
    k := coalesce((select code_hash from pokedex_old where old_hash = h), h);
    update pokedex_sync set data = p_data, updated_at = t where code_hash = k;
    if found then return t; end if;
  end loop;
  if not pokedex_long(p_code) then raise exception 'old code is off'; end if;
  insert into pokedex_sync(code_hash, data, updated_at) values (h, p_data, t)
  on conflict (code_hash) do update set data = excluded.data, updated_at = t;
  return t;
end $$;

-- 'ok' = moved (also when asked again after a lost answer), 'moved' = another phone already made the new code,
-- 'none' = nothing is saved under that code
create or replace function public.pokedex_move(p_old text, p_new text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare a text := pokedex_hash(p_old); b text := pokedex_hash(p_new); k text;
begin
  if pokedex_long(p_old) or not pokedex_long(p_new) then raise exception 'not a new code'; end if;
  perform 1 from pokedex_sync where code_hash = a for update; -- two phones at once: the second waits here
  select code_hash into k from pokedex_old where old_hash = a;
  if found then return case when k = b then 'ok' else 'moved' end; end if;
  update pokedex_sync set code_hash = b where code_hash = a;
  if not found then return 'none'; end if;
  insert into pokedex_old(old_hash, code_hash) values (a, b);
  return 'ok';
end $$;

-- needs the new code, so nobody who only has the old one can call it
create or replace function public.pokedex_close_old(p_code text)
returns void language sql security definer set search_path = public, extensions as $$
  delete from pokedex_old where code_hash = pokedex_hash(p_code) and pokedex_long(p_code) $$;

revoke all on function public.pokedex_hash(text), public.pokedex_long(text), public.pokedex_get(text), public.pokedex_put(text, jsonb),
  public.pokedex_move(text, text), public.pokedex_close_old(text) from public, anon, authenticated;
grant execute on function public.pokedex_get(text), public.pokedex_put(text, jsonb),
  public.pokedex_move(text, text), public.pokedex_close_old(text) to anon;
commit;
