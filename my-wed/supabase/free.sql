-- Thiệp miễn phí (web/): schema for the public "make your own invitation" site.
-- Run once in Supabase → SQL Editor, after schema.sql. Safe to re-run.
--
-- Kept apart from the shop's own invitations (public.invitations) on purpose: strangers write here without
-- logging in, nobody checks their photos, so these cards must never open inside the Zalo Mini App.
--
-- Access model (all through the functions below; the tables themselves are closed to the anon key)
--   * anyone:              make a card, open ONE published card by its code, send an RSVP
--   * who has the edit key: change or delete the card, add photos, read its RSVPs. Only a hash of the key is stored.
--   * shop admin:          everything. To take a card down: set hidden = true on its row.

-- ---------- tables ----------
create table if not exists public.free_invitations (
  code         text primary key check (code ~ '^[a-z0-9-]{8,64}$'),
  key_hash     text not null,
  template_id  text not null check (template_id ~ '^t[0-9]{2}$'),
  data         jsonb not null default '{}',
  published    boolean not null default false,  -- true once its photos are in and the data is complete
  hidden       boolean not null default false,  -- taken down by the shop
  expires_at   timestamptz not null,
  ip_hash      text,                            -- hash of address + day, only for the daily limit
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists free_invitations_created_idx on public.free_invitations (created_at);
alter table public.free_invitations
  add column if not exists views     int not null default 0,              -- opened by guests
  add column if not exists seen_at   timestamptz,                         -- last opened, by anyone
  add column if not exists active_at timestamptz not null default now(),  -- last saved, or its edit link opened
  add column if not exists closed_at timestamptz,                         -- closed by itself, see free_due
  -- what the couple writes in the transfer, so the money finds its card
  add column if not exists pay_code  text not null default 'TC' || lpad(floor(random() * 1e8)::int::text, 8, '0'),
  add column if not exists paid_at   timestamptz,
  add column if not exists couple    text[];                              -- the names it was paid for, see free_save
create unique index if not exists free_invitations_pay_code_idx on public.free_invitations (pay_code);

-- What the site charges: one row. While starts_at is empty everything is free, and a card made before it stays free
-- for good. The bank's push service (SePay) proves itself with a key; only its hash is kept.
create table if not exists public.free_plan (
  one        boolean primary key default true check (one),
  starts_at  timestamptz,
  price      int not null default 29000 check (price > 0),
  trial_days int not null default 7 check (trial_days > 0),
  bank       text,           -- name people read
  bin        text check (bin ~ '^[0-9]{6}$'),
  account    text check (account ~ '^[0-9A-Za-z]{4,19}$'),
  holder     text,
  hook_hash  text,
  check (starts_at is null or (bank is not null and bin is not null and account is not null
                               and holder is not null and hook_hash is not null))
);
insert into public.free_plan default values on conflict do nothing;

-- Transfers that carry a card's code. Never the sender's name or what else they wrote.
create table if not exists public.free_payments (
  id       text primary key,  -- the push service's own number: the same transfer told twice counts once
  code     text references public.free_invitations (code) on delete set null,
  pay_code text not null,
  amount   int not null check (amount > 0),
  at       timestamptz not null default now()
);
create index if not exists free_payments_code_idx on public.free_payments (code);

create table if not exists public.free_rsvps (
  id          bigint generated always as identity primary key,
  code        text not null references public.free_invitations (code) on delete cascade,
  guest_name  text not null check (char_length(guest_name) between 1 and 80),
  attending   boolean not null,
  party_size  smallint not null check (party_size between 1 and 20),
  side        text check (side in ('groom', 'bride')),
  message     text check (char_length(message) <= 1000),
  consent     boolean not null check (consent),
  created_at  timestamptz not null default now()
);
create index if not exists free_rsvps_code_idx on public.free_rsvps (code, created_at);

-- Every file name is handed out here first; storage refuses any other name.
create table if not exists public.free_files (
  path       text primary key,
  code       text not null,
  doomed     boolean not null default false,  -- no longer used by the card: may be deleted
  created_at timestamptz not null default now()
);
create index if not exists free_files_code_idx on public.free_files (code);

-- How many visits a day (web/api/hit.js): totals only, nothing about any one visitor.
create table if not exists public.free_visits (
  day     date not null default (now() at time zone 'Asia/Ho_Chi_Minh')::date,
  page    text not null check (page ~ '^/[a-z0-9/-]{0,60}$'),
  country text not null check (country ~ '^([A-Z]{2}|\?\?)$'),
  device  text not null check (char_length(device) <= 20),
  os      text not null check (char_length(os) <= 20),
  browser text not null check (char_length(browser) <= 20),
  source  text not null check (source ~ '^[a-z0-9.:-]{0,80}$'),
  views   int not null default 0,
  visits  int not null default 0,  -- tabs opened, however many pages each looked at
  primary key (day, page, country, device, os, browser, source)
);

alter table public.free_invitations enable row level security;
alter table public.free_rsvps       enable row level security;
alter table public.free_files       enable row level security;
alter table public.free_plan        enable row level security;
alter table public.free_visits      enable row level security;
alter table public.free_payments    enable row level security;

drop policy if exists free_invitations_admin on public.free_invitations;
create policy free_invitations_admin on public.free_invitations for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists free_rsvps_admin on public.free_rsvps;
create policy free_rsvps_admin on public.free_rsvps for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists free_files_admin on public.free_files;
create policy free_files_admin on public.free_files for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists free_plan_admin on public.free_plan;
create policy free_plan_admin on public.free_plan for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists free_payments_admin on public.free_payments;
create policy free_payments_admin on public.free_payments for select to authenticated using (public.is_admin());

-- ---------- internal helpers (not callable from the web) ----------
create or replace function public.free_hash(p text) returns text
language sql immutable set search_path = pg_catalog as $$
  select encode(sha256(convert_to(p, 'UTF8')), 'hex');
$$;

-- Stops with "not_found" unless the key belongs to the card.
create or replace function public.free_check_key(p_code text, p_key text) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (
    select 1 from free_invitations
    where code = p_code and key_hash = free_hash(p_key) and not hidden
  ) then
    raise exception 'not_found';
  end if;
end;
$$;

-- When the card closes: 30 days after the wedding. Refuses dates that make no sense.
create or replace function public.free_expiry(p_data jsonb) returns timestamptz
language plpgsql stable set search_path = public as $$
declare
  w timestamptz;
begin
  begin
    w := (p_data ->> 'weddingISO')::timestamptz;
  exception when others then
    raise exception 'bad_date';
  end;
  if w is null or w < now() - interval '1 day' or w > now() + interval '2 years' then
    raise exception 'bad_date';
  end if;
  return w + interval '30 days';
end;
$$;

-- Pictures must be files of this very card, the song one of the bundled ones: no links to elsewhere.
create or replace function public.free_check_data(p_code text, p_data jsonb) returns void
language plpgsql stable set search_path = public as $$
begin
  if jsonb_typeof(p_data) is distinct from 'object' or octet_length(p_data::text) > 40000 then
    raise exception 'bad_data';
  end if;
  if char_length(trim(coalesce(p_data ->> 'groom', ''))) not between 1 and 40
     or char_length(trim(coalesce(p_data ->> 'bride', ''))) not between 1 and 40
     or coalesce(p_data ->> 'music', '') !~ '^[a-z0-9-]{0,60}$'
     or coalesce(p_data ->> 'introImage', '') <> '' then
    raise exception 'bad_data';
  end if;
  if exists (
    select 1
    from (
      select jsonb_path_query(p_data, 'strict $.**.src') as v
      union all
      select jsonb_path_query(p_data, 'strict $.**.qr')
    ) x
    where jsonb_typeof(v) <> 'string'
       or (v #>> '{}' <> ''
           and v #>> '{}' !~ ('^https://[a-z0-9.-]+/storage/v1/object/public/free/' || p_code || '/[a-f0-9]{32}\.jpg$'))
  ) then
    raise exception 'bad_data';
  end if;
end;
$$;

-- Not a card to send yet: the names or the date are still the sample's, or the names are only keys pressed.
create or replace function public.free_unfinished(p_data jsonb) returns boolean
language sql immutable set search_path = pg_catalog as $$
  select coalesce(p_data #> '{web,sample}' ?| array['groom', 'bride', 'date'], false)
      or exists (
        select 1 from unnest(array[p_data ->> 'groom', p_data ->> 'bride']) n
        where lower(trim(n)) ~ '^([a-xz]|(test|demo|asd|qwe|abc|zxc).*|(.)\3{2,}|[^[:alpha:]]+)$');
$$;

-- The words of a name, small letters without accents: "Trần Đình Nam" is {tran,dinh,nam}.
create or replace function public.free_words(p_name text) returns text[]
language sql immutable set search_path = pg_catalog as $$
  select array_remove(regexp_split_to_array(
    replace(regexp_replace(lower(normalize(coalesce(p_name, ''), NFD)), '[\u0300-\u036f]', '', 'g'), 'đ', 'd'), '[^a-z0-9]+'), '');
$$;

-- One person: the given name, written last, of one is in the other ("Nam" and "Trần Đình Nam").
create or replace function public.free_same_name(a text, b text) returns boolean
language sql immutable set search_path = public as $$
  select coalesce(x[cardinality(x)] = any(y) or y[cardinality(y)] = any(x), false)
  from (select free_words(a) x, free_words(b) y) n;
$$;

-- When the free days of a card end: sooner when the wedding is, a day before it, though never within two hours of
-- making the card. Null: nothing to pay, or paid.
create or replace function public.free_trial(i public.free_invitations) returns timestamptz
language sql stable set search_path = public as $$
  select least(
    i.created_at + make_interval(days => p.trial_days),
    case when not coalesce(i.data #> '{web,sample}' ? 'date', false) then greatest(
      i.created_at + interval '2 hours',
      (date_trunc('day', (i.data ->> 'weddingISO')::timestamptz at time zone 'Asia/Ho_Chi_Minh') - interval '1 day') at time zone 'Asia/Ho_Chi_Minh')
    end) from free_plan p
  where i.paid_at is null and i.created_at >= p.starts_at;
$$;

-- When a card closes by itself: 7 days after the couple last touched an unfinished one, 90 days after anyone last
-- opened a finished one. Null: it stays until free_expiry, since it is paid, guests have answered or it is closed already.
create or replace function public.free_due(i public.free_invitations) returns timestamptz
language sql stable set search_path = public as $$
  select case
    when i.paid_at is not null or i.closed_at is not null or exists (select 1 from free_rsvps r where r.code = i.code) then null
    when free_unfinished(i.data) then i.active_at + interval '7 days'
    else greatest(i.active_at, i.seen_at) + interval '90 days'
  end;
$$;

-- Programs that name themselves: scripts, crawlers, AI agents, browsers without a screen.
create or replace function public.free_is_robot(p_agent text) returns boolean
language sql immutable set search_path = pg_catalog as $$
  select coalesce(p_agent, '') !~ '^Mozilla/'
      or p_agent ~* '(headless|phantomjs|selenium|puppeteer|playwright|python|scrapy|crawler|spider|bot[/;)]|gptbot|chatgpt|openai|oai-|claude|anthropic|perplexity|cohere|mistral|manus|bytespider|ccbot|meta-external)';
$$;

-- ---------- functions the web calls ----------
-- Reserves the code. The card opens to guests only after free_save.
create or replace function public.free_create(p_code text, p_key text, p_template text, p_data jsonb)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  h  json := nullif(current_setting('request.headers', true), '')::json;
  ip text := coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1), '');
  who text := free_hash(ip || current_date::text);
begin
  if free_is_robot(h ->> 'user-agent') then raise exception 'robot'; end if;
  if char_length(p_key) < 32 then raise exception 'bad_data'; end if;
  perform free_check_data(p_code, p_data);
  -- one at a time, so the limits below cannot be raced past
  perform pg_advisory_xact_lock(hashtext('free_create'));
  if (select count(*) from free_invitations where created_at > now() - interval '1 day') >= 300
     or (select count(*) from free_invitations where created_at > now() - interval '1 day' and ip_hash = who) >= 15 then
    raise exception 'too_many';
  end if;
  -- from one address (a family, an office, sometimes many phones on one mobile network)
  if (select count(*) from free_invitations where created_at > now() - interval '10 minutes' and ip_hash = who) >= 4 then
    raise exception 'too_fast';
  end if;
  if free_unfinished(p_data) and (
    select count(*) from free_invitations
    where created_at > now() - interval '1 day' and ip_hash = who and closed_at is null and free_unfinished(data)) >= 5 then
    raise exception 'too_many_blank';
  end if;
  insert into free_invitations (code, key_hash, template_id, data, expires_at, ip_hash)
  values (p_code, free_hash(p_key), p_template, p_data, free_expiry(p_data), who);
  return true;
end;
$$;

-- Hands out p_count new file names. At most 60 per card, replaced ones included.
create or replace function public.free_upload(p_code text, p_key text, p_count int) returns setof text
language plpgsql security definer set search_path = public as $$
begin
  perform free_check_key(p_code, p_key);
  perform 1 from free_invitations where code = p_code for update;
  if p_count not between 1 and 20
     or (select count(*) from free_files where code = p_code) + p_count > 60 then
    raise exception 'too_many_files';
  end if;
  return query
    insert into free_files (path, code)
    select p_code || '/' || replace(gen_random_uuid()::text, '-', '') || '.jpg', p_code
    from generate_series(1, p_count)
    returning path;
end;
$$;

-- Saves and publishes. Returns the files the card no longer uses, for the web to delete.
create or replace function public.free_save(p_code text, p_key text, p_template text, p_data jsonb)
returns setof text
language plpgsql security definer set search_path = public as $$
declare
  old free_invitations;
begin
  perform free_check_key(p_code, p_key);
  perform free_check_data(p_code, p_data);
  -- What is paid for stays with its couple: names may be put right, not both given to other people.
  select * into old from free_invitations where code = p_code for update;
  if old.paid_at is not null then
    if old.couple is null and not coalesce(old.data #> '{web,sample}' ?| array['groom', 'bride'], false) then
      old.couple := array[old.data ->> 'groom', old.data ->> 'bride'];
    end if;
    if old.couple is not null
       and not free_same_name(old.couple[1], p_data ->> 'groom') and not free_same_name(old.couple[2], p_data ->> 'bride')
       and not free_same_name(old.couple[1], p_data ->> 'bride') and not free_same_name(old.couple[2], p_data ->> 'groom') then
      raise exception 'paid_couple';
    end if;
  end if;
  update free_invitations
  set template_id = p_template, data = p_data, expires_at = free_expiry(p_data),
      published = true, updated_at = now(), active_at = now(), closed_at = null, couple = old.couple
  where code = p_code;
  update free_files set doomed = true
  where code = p_code and position(path in p_data::text) = 0;
  return query select path from free_files where code = p_code and doomed;
end;
$$;

-- What a guest sees; null when unknown, not published, expired, closed or taken down. "trial": not paid for yet;
-- "locked" and nothing else once the free days are over.
create or replace function public.free_get(p_code text) returns jsonb
language sql stable security definer set search_path = public as $$
  select case
    when free_trial(i) < now() then '{"locked": true}'::jsonb
    else jsonb_build_object('template_id', template_id, 'data', data)
         || case when free_trial(i) is null then '{}' else '{"trial": true}' end::jsonb
  end
  from free_invitations i
  where code = lower(p_code) and published and not hidden and closed_at is null and expires_at > now();
$$;

-- Told by the page when a card or its slideshow is opened. p_guest: not on the couple's own device.
create or replace function public.free_open(p_code text, p_guest boolean) returns boolean
language sql security definer set search_path = public as $$
  update free_invitations set seen_at = now(), views = views + coalesce(p_guest, true)::int
  where code = lower(p_code) and published and closed_at is null
  returning true;
$$;

-- What the couple sees: the card and its RSVPs. Coming back to a card that closed by itself opens it again.
create or replace function public.free_manage(p_code text, p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform free_check_key(p_code, p_key);
  update free_invitations set active_at = now(), closed_at = null where code = p_code;
  return (
    select jsonb_build_object(
      'template_id', i.template_id, 'data', i.data, 'expires_at', i.expires_at,
      'views', i.views, 'due', case when free_unfinished(i.data) then free_due(i) end,
      'pay', (
        select jsonb_build_object(
          'paid_at', i.paid_at, 'trial_ends', free_trial(i), 'locked', coalesce(free_trial(i) < now(), false),
          'price', p.price, 'bank', p.bank, 'bin', p.bin, 'account', p.account, 'holder', p.holder,
          'code', i.pay_code, 'got', (select coalesce(sum(amount), 0) from free_payments m where m.code = i.code))
        from free_plan p where i.created_at >= p.starts_at),
      'rsvps', coalesce((
        select jsonb_agg(jsonb_build_object(
          'name', r.guest_name, 'attending', r.attending, 'party', r.party_size,
          'side', r.side, 'message', r.message, 'at', r.created_at) order by r.created_at desc)
        from free_rsvps r where r.code = i.code), '[]'::jsonb))
    from free_invitations i where i.code = p_code);
end;
$$;

-- Asked every few seconds while the couple is paying.
create or replace function public.free_pay_state(p_code text, p_key text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform free_check_key(p_code, p_key);
  return (
    select jsonb_build_object('paid', i.paid_at is not null,
      'got', (select coalesce(sum(amount), 0) from free_payments m where m.code = i.code))
    from free_invitations i where i.code = p_code);
end;
$$;

-- Money has come in (web/api/pay.js). Opens the card once the whole price is there, in one transfer or several.
-- Tells what it did: "paid", "part", "again" (told before), "unknown" (no such card), "other" (not about a card).
create or replace function public.free_paid(p_secret text, p_id text, p_amount int, p_text text) returns text
language plpgsql security definer set search_path = public as $$
declare
  -- banks put their own words around it, and some drop or add spaces
  v_pay  text := substring(upper(regexp_replace(coalesce(p_text, ''), '\s', '', 'g')) from 'TC[0-9]{8}');
  v_code text;
begin
  if not exists (select 1 from free_plan where hook_hash = free_hash(p_secret)) then
    raise exception 'not_found';
  end if;
  if v_pay is null or coalesce(p_amount, 0) <= 0 then return 'other'; end if;
  select code into v_code from free_invitations where pay_code = v_pay for update;
  insert into free_payments (id, code, pay_code, amount) values (p_id, v_code, v_pay, p_amount) on conflict do nothing;
  if not found then return 'again'; end if;
  if v_code is null then return 'unknown'; end if;
  update free_invitations
  set paid_at = coalesce(paid_at, now()), active_at = now(), closed_at = null
  where code = v_code
    and (select sum(amount) from free_payments where code = v_code) >= (select price from free_plan);
  return case when found then 'paid' else 'part' end;
end;
$$;

-- Deletes the card and its RSVPs. Returns its files, for the web to delete.
create or replace function public.free_delete(p_code text, p_key text) returns setof text
language plpgsql security definer set search_path = public as $$
begin
  perform free_check_key(p_code, p_key);
  delete from free_invitations where code = p_code;
  update free_files set doomed = true where code = p_code;
  return query select path from free_files where code = p_code;
end;
$$;

-- Daily (web/api/clean.js): closes the cards nobody uses, erases the leftovers. Returns files for the caller to
-- delete from storage. Open to anyone, since it only ever does what is due.
create or replace function public.free_clean() returns setof text
language plpgsql security definer set search_path = public as $$
begin
  update free_invitations i set closed_at = now() where closed_at is null and free_due(i) < now();
  -- never published, or unfinished and closed for 30 days. A finished card is only closed, never erased here.
  with gone as (
    delete from free_invitations i
    where not hidden and paid_at is null and (
      (not published and created_at < now() - interval '1 day')
      or (closed_at < now() - interval '30 days' and free_unfinished(data)
          and not exists (select 1 from free_rsvps r where r.code = i.code)))
    returning code)
  update free_files f set doomed = true from gone where f.code = gone.code;
  delete from free_files f
  where doomed and created_at < now() - interval '1 hour'
    and not exists (select 1 from storage.objects o where o.bucket_id = 'free' and o.name = f.path);
  return query select path from free_files where doomed limit 100;
end;
$$;

-- One more look at a page. Anyone can call it, so a day holds at most 5000 different lines.
create or replace function public.free_hit(
  p_page text, p_country text, p_device text, p_os text, p_browser text, p_source text, p_new boolean
) returns void
language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if (select count(*) from free_visits where day = today) >= 5000 then return; end if;
  insert into free_visits as v (day, page, country, device, os, browser, source, views, visits)
  values (today, lower(p_page), p_country, p_device, p_os, p_browser, lower(p_source), 1, coalesce(p_new, false)::int)
  on conflict (day, page, country, device, os, browser, source)
  do update set views = v.views + 1, visits = v.visits + excluded.visits;
end;
$$;

-- For the admin web: the last p_days days, today included, each question with its answers, most first.
create or replace function public.free_visits_report(p_days int) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not_found'; end if;
  return (
    with v as (
      select * from free_visits where day > (now() at time zone 'Asia/Ho_Chi_Minh')::date - least(greatest(p_days, 1), 366)
    ), t as (
      select k, name, sum(views) views, sum(visits) visits
      from v, lateral (values ('day', day::text), ('page', page), ('country', country), ('device', device), ('os', os),
        ('browser', browser), ('source', case when visits > 0 then source end)) x (k, name)
      where name is not null group by k, name
    )
    select coalesce(jsonb_object_agg(k, rows), '{}'::jsonb) from (
      select k, jsonb_agg(jsonb_build_object('name', name, 'views', views, 'visits', visits)
        order by case when k = 'day' then name end desc, views desc) rows from t group by k) g);
end;
$$;

-- For the shop's admin web: every card and how it is doing.
create or replace function public.free_list() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not_found'; end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'code', i.code, 'template_id', i.template_id, 'groom', i.data ->> 'groom', 'bride', i.data ->> 'bride',
      'wedding', i.data ->> 'weddingISO', 'created_at', i.created_at, 'expires_at', i.expires_at,
      'views', i.views, 'seen_at', i.seen_at, 'due', free_due(i), 'closed_at', i.closed_at,
      'paid_at', i.paid_at, 'pay_code', i.pay_code, 'trial_ends', free_trial(i),
      'got', (select coalesce(sum(amount), 0) from free_payments m where m.code = i.code),
      'published', i.published, 'hidden', i.hidden, 'unfinished', free_unfinished(i.data),
      'rsvps', (select count(*) from free_rsvps r where r.code = i.code),
      'same_ip', (select count(*) from free_invitations o where o.ip_hash = i.ip_hash)
    ) order by i.created_at desc), '[]'::jsonb)
    from free_invitations i
    where i.created_at >= coalesce((select created_at from free_invitations order by created_at desc offset 500 limit 1), '-infinity'));
end;
$$;

create or replace function public.free_rsvp(
  p_code text, p_guest_name text, p_attending boolean, p_party_size int,
  p_side text, p_message text, p_consent boolean
) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if free_get(p_code) -> 'data' is null
     or (select count(*) from free_rsvps where code = lower(p_code)) >= 1000 then
    return false;
  end if;
  insert into free_rsvps (code, guest_name, attending, party_size, side, message, consent)
  values (lower(p_code), trim(p_guest_name), p_attending, greatest(1, least(coalesce(p_party_size, 1), 20)),
          nullif(p_side, ''), nullif(trim(p_message), ''), p_consent);
  return true;
end;
$$;

-- ---------- storage: photos of free cards ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('free', 'free', true, 2097152, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.free_can_upload(p_path text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from free_files
                 where path = p_path and not doomed and created_at > now() - interval '1 hour');
$$;
create or replace function public.free_can_delete(p_path text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from free_files where path = p_path and doomed);
$$;

drop policy if exists free_upload on storage.objects;
create policy free_upload on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'free' and public.free_can_upload(name));
-- deleting through the API needs select as well; only files already dropped from their card
drop policy if exists free_see_doomed on storage.objects;
create policy free_see_doomed on storage.objects for select to anon, authenticated
  using (bucket_id = 'free' and public.free_can_delete(name));
drop policy if exists free_remove_doomed on storage.objects;
create policy free_remove_doomed on storage.objects for delete to anon, authenticated
  using (bucket_id = 'free' and public.free_can_delete(name));
drop policy if exists free_admin on storage.objects;
create policy free_admin on storage.objects for all to authenticated
  using (bucket_id = 'free' and public.is_admin())
  with check (bucket_id = 'free' and public.is_admin());

-- ---------- who may call what ----------
-- Supabase grants every new function to anon by default, so the internal ones are closed by name.
do $$
declare f text;
begin
  foreach f in array array[
    'free_hash(text)', 'free_check_key(text, text)', 'free_expiry(jsonb)', 'free_check_data(text, jsonb)',
    'free_unfinished(jsonb)', 'free_due(public.free_invitations)', 'free_is_robot(text)',
    'free_trial(public.free_invitations)', 'free_words(text)', 'free_same_name(text, text)'
  ] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'free_create(text, text, text, jsonb)', 'free_upload(text, text, int)',
    'free_save(text, text, text, jsonb)', 'free_get(text)', 'free_manage(text, text)',
    'free_delete(text, text)', 'free_rsvp(text, text, boolean, int, text, text, boolean)',
    'free_pay_state(text, text)', 'free_paid(text, text, int, text)',
    'free_hit(text, text, text, text, text, text, boolean)', 'free_visits_report(int)',
    'free_open(text, boolean)', 'free_clean()', 'free_list()',
    'free_can_upload(text)', 'free_can_delete(text)'
  ] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;
