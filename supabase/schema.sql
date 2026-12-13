-- Run this once in the Supabase SQL editor (Project > SQL Editor > New query).

-- Replaces the old single-table schema (one row per invite, with an
-- anonymous `party_size`/`attending_count`) with two related tables: a
-- `parties` row is the invite itself (keyed by `token`), and each party has
-- any number of named `guests`, each with their own attending status and
-- allergy tags.
--
-- DANGER: the line below deletes every guest and RSVP answer. It was only
-- needed for the one-time migration from the old schema; it's commented out
-- so re-running this file on a live database can't wipe real responses.
-- drop table if exists guests;

create table if not exists parties (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  note text,
  transport boolean,
  responded_at timestamptz,
  created_at timestamptz not null default now()
);

-- Run this alone if `parties` already exists in your database (e.g. you ran
-- this script before `transport` was added) — it won't touch existing rows.
alter table parties add column if not exists transport boolean;

-- Admin-only label for a party (e.g. "Anna's family"). Never selected by the
-- guest-facing RSVP page, so guests can't see it. Safe to run on a live
-- database — existing parties just get no name.
alter table parties add column if not exists name text;

create table if not exists guests (
  id uuid primary key default gen_random_uuid(),
  party_id uuid not null references parties(id) on delete cascade,
  name text not null,
  attending boolean,
  allergy_tags text[] not null default '{}',
  allergy_note text,
  created_at timestamptz not null default now()
);

create index if not exists guests_party_id_idx on guests(party_id);

-- Locks both tables to the service role key only (no anon/public access).
-- The app never talks to Supabase from the browser, so this is intentional.
alter table parties enable row level security;
alter table guests enable row level security;

-- ---------------------------------------------------------------------------
-- Production hardening. Safe to run on a live database at any time (every
-- statement is idempotent and touches no existing rows). The app keeps
-- working without these, but falls back to less safe behaviour and logs an
-- error until they exist.
-- ---------------------------------------------------------------------------

-- Saves a whole party's RSVP in one transaction. `for update` locks the party
-- row, so when two people in the same party submit at the same moment their
-- saves run one after the other instead of interleaving into a mix of both
-- answers. Only guests that belong to this party are ever touched.
create or replace function submit_rsvp(
  p_token text,
  p_guests jsonb,
  p_note text,
  p_transport boolean
) returns boolean
language plpgsql
set search_path = public
as $$
declare
  v_party_id uuid;
begin
  select id into v_party_id from parties where token = p_token for update;
  if v_party_id is null then
    return false;
  end if;

  update guests g
  set attending = (x ->> 'attending')::boolean,
      allergy_tags = array(select jsonb_array_elements_text(x -> 'allergy_tags')),
      allergy_note = x ->> 'allergy_note'
  from jsonb_array_elements(p_guests) as x
  where g.id = (x ->> 'id')::uuid
    and g.party_id = v_party_id;

  update parties
  set note = p_note,
      transport = p_transport,
      responded_at = now()
  where id = v_party_id;

  return true;
end;
$$;

-- Fixed-window rate limiter used to slow down guessing of invite codes and
-- the admin password. Returns true while `p_key` is still under `p_max` hits
-- in the current window. With `p_increment` false it only checks.
create table if not exists rate_limits (
  key text primary key,
  window_start timestamptz not null,
  count integer not null
);
alter table rate_limits enable row level security;

create or replace function rate_limit(
  p_key text,
  p_max integer,
  p_window_seconds integer,
  p_increment boolean
) returns boolean
language plpgsql
set search_path = public
as $$
declare
  v_window interval := make_interval(secs => p_window_seconds);
  v_count integer;
begin
  if not p_increment then
    select count into v_count from rate_limits
    where key = p_key and window_start > now() - v_window;
    return coalesce(v_count, 0) < p_max;
  end if;

  insert into rate_limits as r (key, window_start, count)
  values (p_key, now(), 1)
  on conflict (key) do update
  set count = case when r.window_start <= now() - v_window then 1 else r.count + 1 end,
      window_start = case when r.window_start <= now() - v_window then now() else r.window_start end
  returning count into v_count;

  -- Occasionally sweep out stale entries so the table stays tiny.
  if random() < 0.01 then
    delete from rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_count <= p_max;
end;
$$;

-- Postgres lets everyone execute new functions by default, and Supabase
-- exposes them over its public API — restrict both to the server's key.
revoke execute on function submit_rsvp(text, jsonb, text, boolean) from public, anon, authenticated;
revoke execute on function rate_limit(text, integer, integer, boolean) from public, anon, authenticated;
grant execute on function submit_rsvp(text, jsonb, text, boolean) to service_role;
grant execute on function rate_limit(text, integer, integer, boolean) to service_role;

-- ---------------------------------------------------------------------------
-- Keep-alive. Free Supabase projects pause after a week without activity; the
-- GitHub workflow in .github/workflows/keep_alive.yml reads this table every
-- few days with the publishable key. It holds one dummy row and nothing else,
-- so the ping never touches real data. Safe to run on a live database.
-- ---------------------------------------------------------------------------
create table if not exists keep_alive (
  id integer primary key,
  note text not null
);
insert into keep_alive (id, note) values (1, 'ping')
on conflict (id) do nothing;

-- Read-only for the publishable (anon) key; no writes allowed.
alter table keep_alive enable row level security;
revoke all on keep_alive from anon, authenticated;
grant select on keep_alive to anon;
drop policy if exists "keep_alive is readable" on keep_alive;
create policy "keep_alive is readable" on keep_alive
  for select to anon using (true);

-- Add parties (and their guests) from the /admin page rather than here — it
-- generates each party's short, easy-to-remember invite code for you. Their
-- link is: https://your-site.example.com/rsvp/<token>
