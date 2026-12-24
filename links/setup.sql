-- Friend links. Run once in Supabase: SQL Editor > New query > paste > Run.
-- It adds two new tables and five new functions. It does not touch family sync (pokedex_sync, pokedex_get, pokedex_put).
-- The last result is Matt's private address for making links. It is shown once and only a hash of its key is kept.
-- Running this again keeps every friend's link but makes a new private address, and the old one stops working.
-- What is kept about a friend: the nickname typed in, a random code, opened yes/no, switched on yes/no. Nothing else.
create extension if not exists pgcrypto;

create table if not exists public.friend_links (
  id bigint generated always as identity primary key,
  code text not null unique,
  name text not null check (char_length(name) between 1 and 20),
  live boolean not null default true,
  opened boolean not null default false
);
create table if not exists public.friend_admin (one boolean primary key default true check (one), key_hash text not null);
alter table public.friend_links enable row level security;
alter table public.friend_admin enable row level security;
revoke all on public.friend_links, public.friend_admin from public, anon, authenticated;

-- The friend's app asks: is this link switched on? It gets yes or no, never a name.
create or replace function public.friend_open(p_code text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  update public.friend_links set opened = true where code = p_code and live and not opened;
  return exists (select 1 from public.friend_links where code = p_code and live);
end $$;

-- Everything below needs the private key. This check is not callable from outside.
create or replace function public.friend_check(p_key text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  if not exists (select 1 from public.friend_admin where key_hash = encode(digest(coalesce(p_key, ''), 'sha256'), 'hex')) then
    raise exception 'wrong key' using errcode = '28000';
  end if;
end $$;

create or replace function public.friend_list(p_key text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public.friend_check(p_key);
  return coalesce((select jsonb_agg(jsonb_build_object('code', code, 'name', name, 'live', live, 'opened', opened) order by id desc)
    from public.friend_links), '[]'::jsonb);
end $$;

create or replace function public.friend_new(p_key text, p_name text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare c text := encode(gen_random_bytes(8), 'hex');
begin
  perform public.friend_check(p_key);
  if (select count(*) from public.friend_links) >= 200 then raise exception 'too many links'; end if;
  insert into public.friend_links(code, name) values (c, left(trim(p_name), 20));
  return c;
end $$;

-- p_do: 'on', 'off' or 'delete'
create or replace function public.friend_set(p_key text, p_code text, p_do text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public.friend_check(p_key);
  if p_do = 'delete' then delete from public.friend_links where code = p_code;
  elsif p_do in ('on', 'off') then update public.friend_links set live = (p_do = 'on') where code = p_code;
  else raise exception 'unknown action'; end if;
end $$;

revoke all on function public.friend_open(text), public.friend_check(text), public.friend_list(text),
  public.friend_new(text, text), public.friend_set(text, text, text) from public, anon, authenticated;
grant execute on function public.friend_open(text), public.friend_list(text),
  public.friend_new(text, text), public.friend_set(text, text, text) to anon;

-- Make the private address and show it.
with k as materialized (select encode(extensions.gen_random_bytes(16), 'hex') as v),
saved as (insert into public.friend_admin(one, key_hash)
  select true, encode(extensions.digest(v, 'sha256'), 'hex') from k
  on conflict (one) do update set key_hash = excluded.key_hash returning 1)
select 'https://yftj6sw69j-blip.github.io/pokedex/links/#k=' || v as "Your private address: keep it to yourself" from k, saved;
