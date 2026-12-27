-- Live links between two friends' Pokédexes. Run once in Supabase: SQL Editor > New query > paste > Run. Safe to run again.
-- It adds three new tables and their functions. It does not touch family sync (pokedex_sync, pokedex_get, pokedex_put) or friend links.
-- What is kept, and only for a Pokédex whose owner has connected with somebody: a nickname, the player card, the list of cards
-- with a guide price, the wish list, and pretend packs sent. Never a full name, birthday, photo, address or email.
-- Who can read it: only a friend who was sent an invitation and said yes to. Every app proves itself with a random key made on that
-- device; only a hash of it is kept here. Turning Connect off in the app deletes the row and every link to it.
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.live_dex (
  id text primary key check (id ~ '^[0-9a-f]{16}$'),
  key_hash text not null,
  data jsonb not null default '{}'::jsonb,
  at timestamptz not null default now()
);
-- one row each way: viewer may read owner. ok = false: the owner has not said yes yet
create table if not exists public.live_link (
  owner text not null references public.live_dex(id) on delete cascade,
  viewer text not null references public.live_dex(id) on delete cascade,
  ok boolean not null default false,
  primary key (owner, viewer)
);
create table if not exists public.live_invite (
  code_hash text primary key,
  owner text not null references public.live_dex(id) on delete cascade,
  ends timestamptz not null default now() + interval '30 days'
);
create index if not exists live_link_viewer on public.live_link(viewer);
create index if not exists live_invite_owner on public.live_invite(owner);
alter table public.live_dex enable row level security;
alter table public.live_link enable row level security;
alter table public.live_invite enable row level security;
revoke all on public.live_dex, public.live_link, public.live_invite from public, anon, authenticated;

-- not callable from outside
create or replace function public.live_check(p_id text, p_key text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  if not exists (select 1 from public.live_dex where id = p_id and key_hash = encode(digest(coalesce(p_key, ''), 'sha256'), 'hex')) then
    raise exception 'wrong key' using errcode = '28000';
  end if;
end $$;

-- save my cards. The first save makes the row
create or replace function public.live_put(p_id text, p_key text, p_data jsonb)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if p_id !~ '^[0-9a-f]{16}$' or coalesce(p_key, '') !~ '^[0-9a-f]{32}$' or jsonb_typeof(p_data) is distinct from 'object' then raise exception 'bad request'; end if;
  if octet_length(p_data::text) > 250000 then raise exception 'too big'; end if;
  if exists (select 1 from public.live_dex where id = p_id) then
    perform public.live_check(p_id, p_key);
    update public.live_dex set data = p_data, at = clock_timestamp() where id = p_id;
  else
    if (select count(*) from public.live_dex) >= 400 then
      delete from public.live_dex d where d.at < now() - interval '30 days' and not exists (select 1 from public.live_link l where l.owner = d.id or l.viewer = d.id);
      if (select count(*) from public.live_dex) >= 400 then raise exception 'full'; end if;
    end if;
    insert into public.live_dex(id, key_hash, data) values (p_id, encode(digest(p_key, 'sha256'), 'hex'), p_data);
  end if;
  return true;
end $$;

-- an invitation: works once, for 30 days
create or replace function public.live_invite(p_id text, p_key text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare c text := encode(gen_random_bytes(12), 'hex');
begin
  perform public.live_check(p_id, p_key);
  delete from public.live_invite where ends < now();
  delete from public.live_invite where code_hash in (select code_hash from public.live_invite where owner = p_id order by ends desc offset 19);
  insert into public.live_invite(code_hash, owner) values (encode(digest(c, 'sha256'), 'hex'), p_id);
  return c;
end $$;

-- use an invitation. Neither can see the other until the one who sent it says yes. Gives their id, or null
create or replace function public.live_join(p_id text, p_key text, p_code text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare o text;
begin
  perform public.live_check(p_id, p_key);
  select owner into o from public.live_invite where code_hash = encode(digest(coalesce(p_code, ''), 'sha256'), 'hex') and ends > now() for update;
  if o is null or o = p_id then return null; end if;
  if (select count(*) from public.live_link where viewer = p_id) >= 20 or (select count(*) from public.live_link where owner = o) >= 20 then raise exception 'too many friends'; end if;
  delete from public.live_invite where code_hash = encode(digest(p_code, 'sha256'), 'hex');
  insert into public.live_link(owner, viewer, ok) values (o, p_id, true) on conflict do nothing;
  insert into public.live_link(owner, viewer, ok) values (p_id, o, false) on conflict do nothing;
  return o;
end $$;

-- p_have: {friend id: the time I already have}. Only what changed comes back.
-- links: the friends I may see now. ask: people who used my invitation and wait for my yes (nickname only)
create or replace function public.live_get(p_id text, p_key text, p_have jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public.live_check(p_id, p_key);
  return jsonb_build_object(
    'links', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'at', d.at::text) || case when d.at::text is distinct from p_have->>d.id then jsonb_build_object('data', d.data) else '{}'::jsonb end)
      from public.live_link l join public.live_dex d on d.id = l.owner where l.viewer = p_id and l.ok and exists (select 1 from public.live_link b where b.owner = p_id and b.viewer = d.id and b.ok)), '[]'::jsonb),
    'ask', coalesce((select jsonb_agg(jsonb_build_object('id', d.id, 'name', left(d.data->>'nick', 24)))
      from public.live_link l join public.live_dex d on d.id = l.viewer where l.owner = p_id and l.ok
        and exists (select 1 from public.live_link b where b.owner = d.id and b.viewer = p_id and not b.ok)), '[]'::jsonb));
end $$;

-- yes: we can both see each other. no, or later on unlink: neither can
create or replace function public.live_answer(p_id text, p_key text, p_who text, p_yes boolean)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  perform public.live_check(p_id, p_key);
  if p_yes then
    -- only the one who sent the invitation can say yes: they already own the row that is ok
    update public.live_link set ok = true where owner = p_who and viewer = p_id and exists (select 1 from public.live_link b where b.owner = p_id and b.viewer = p_who and b.ok);
  else delete from public.live_link where (owner = p_who and viewer = p_id) or (owner = p_id and viewer = p_who); end if;
  return true;
end $$;

-- turn it off: my row, my links and my invitations are deleted
create or replace function public.live_off(p_id text, p_key text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin perform public.live_check(p_id, p_key); delete from public.live_dex where id = p_id; return true; end $$;

revoke all on function public.live_check(text, text), public.live_put(text, text, jsonb), public.live_invite(text, text), public.live_join(text, text, text),
  public.live_get(text, text, jsonb), public.live_answer(text, text, text, boolean), public.live_off(text, text) from public, anon, authenticated;
grant execute on function public.live_put(text, text, jsonb), public.live_invite(text, text), public.live_join(text, text, text),
  public.live_get(text, text, jsonb), public.live_answer(text, text, text, boolean), public.live_off(text, text) to anon;
