-- HabitQuest online features: synced saves, friends and reminders.
--
-- Players can read only their own rows. Nothing is written to a
-- table directly: every change goes through a function that checks it.

create extension if not exists pg_cron;
create extension if not exists pg_net;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;


-- TABLES

create table public.saves (
  user_id uuid primary key references auth.users on delete cascade,
  game jsonb not null,
  revision integer not null default 1,
  updated_at timestamptz not null default now()
);

create table public.profiles (
  user_id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 24),
  avatar text not null default 'mage' check (char_length(avatar) <= 20),
  level integer not null default 1,
  streak integer not null default 0,
  friend_code text not null unique,
  week date not null,
  weekly_xp integer not null default 0
);

create table public.friendships (
  user_a uuid not null references public.profiles on delete cascade,
  user_b uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_a, user_b),
  check (user_a < user_b)
);

create index friendships_user_b on public.friendships (user_b);

create table public.reminders (
  user_id uuid primary key references auth.users on delete cascade,
  enabled boolean not null default true,
  remind_at time not null,
  timezone text not null,
  last_sent date
);

-- The server posts to these addresses, so only real push services
-- are accepted.
create table public.push_devices (
  endpoint text primary key check (
    char_length(endpoint) <= 1000
    and endpoint ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)+push\.services\.mozilla\.com|([a-z0-9-]+\.)+notify\.windows\.com|([a-z0-9-]+\.)*push\.apple\.com)/'
  ),
  user_id uuid not null references auth.users on delete cascade,
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);

create index push_devices_user on public.push_devices (user_id);

-- One row: the secret the schedule uses, and the push keys, which the
-- reminder function makes for itself the first time it runs.
create table private.push_settings (
  id boolean primary key default true check (id),
  cron_secret text not null,
  public_key text,
  private_key text
);

insert into private.push_settings (cron_secret)
values (gen_random_uuid()::text || gen_random_uuid()::text);


-- ACCESS

alter table public.saves enable row level security;
alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.reminders enable row level security;
alter table public.push_devices enable row level security;
alter table private.push_settings enable row level security;

revoke all on public.saves, public.profiles, public.friendships,
  public.reminders, public.push_devices from public, anon, authenticated;

grant select on public.saves, public.profiles, public.reminders
  to authenticated;

create policy "Players read their own save" on public.saves
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Players read their own profile" on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Players read their own reminder" on public.reminders
  for select to authenticated using (user_id = (select auth.uid()));


-- HELPERS

-- Weeks start on Monday, Indian time, for everyone on the leaderboard.
create function private.current_week() returns date
language sql stable set search_path = ''
as $$
  select date_trunc('week', now() at time zone 'Asia/Kolkata')::date
$$;

create function private.signed_in_user() returns uuid
language plpgsql stable set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;

  return auth.uid();
end
$$;

-- XP of this week, counted here from the quest history. The app's own
-- totals are never used. A quest counts once a day, only for an amount
-- the game can give, never for a future day, and a day gives 500 at most.
create function private.count_weekly_xp(p_game jsonb) returns integer
language sql stable set search_path = ''
as $$
  with entries as (
    select distinct on (entry ->> 'questId', entry ->> 'date')
      entry ->> 'date' as day,
      (entry ->> 'xp')::numeric as xp
    from jsonb_array_elements(
      case when jsonb_typeof(p_game -> 'history') = 'array'
        then p_game -> 'history' else '[]'::jsonb end
    ) as entry
    where entry ->> 'date' between private.current_week()::text
        and least(
          private.current_week() + 6,
          (now() at time zone 'Pacific/Kiritimati')::date
        )::text
      and entry ->> 'xp' in ('10', '25', '50', '100')
    order by entry ->> 'questId', entry ->> 'date'
  ),
  days as (
    select least(500, sum(xp)) as xp from entries group by day
  )
  select coalesce(sum(xp), 0)::integer from days
$$;

-- A whole number from the save, or the fallback.
create function private.game_number(
  p_game jsonb, p_key text, p_fallback integer, p_max integer
) returns integer
language sql immutable set search_path = ''
as $$
  select case
    when jsonb_typeof(p_game -> p_key) = 'number'
      then greatest(
        p_fallback, least(p_max, floor((p_game ->> p_key)::numeric))
      )::integer
    else p_fallback
  end
$$;


-- SAVES

-- Stores the save when the device has seen the newest one. Otherwise
-- it returns the newest, and the app merges and tries again.
create function public.push_save(p_game jsonb, p_revision integer)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.signed_in_user();
  v_current public.saves;
  v_revision integer;
  v_name text;
begin
  if p_game is null
    or jsonb_typeof(p_game) <> 'object'
    or jsonb_typeof(p_game -> 'quests') is distinct from 'array'
    or octet_length(p_game::text) > 3000000
  then
    raise exception 'This save is not valid' using errcode = '22023';
  end if;

  -- Two devices saving at once wait for each other here.
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));

  select * into v_current from public.saves where user_id = v_user;

  if coalesce(v_current.revision, 0) is distinct from p_revision then
    return jsonb_build_object(
      'saved', false,
      'revision', coalesce(v_current.revision, 0),
      'game', v_current.game
    );
  end if;

  v_revision := p_revision + 1;

  insert into public.saves (user_id, game, revision)
  values (v_user, p_game, v_revision)
  on conflict (user_id) do update
    set game = excluded.game,
        revision = excluded.revision,
        updated_at = now();

  v_name := coalesce(
    nullif(left(btrim(p_game ->> 'playerName'), 24), ''), 'Adventurer'
  );

  insert into public.profiles as p (
    user_id, name, avatar, level, streak, friend_code, week, weekly_xp
  )
  values (
    v_user,
    v_name,
    left(coalesce(p_game ->> 'avatar', 'mage'), 20),
    private.game_number(p_game, 'level', 1, 999),
    private.game_number(p_game, 'currentStreak', 0, 9999),
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
    private.current_week(),
    private.count_weekly_xp(p_game)
  )
  on conflict (user_id) do update
    set name = excluded.name,
        avatar = excluded.avatar,
        level = excluded.level,
        streak = excluded.streak,
        week = excluded.week,
        weekly_xp = excluded.weekly_xp;

  return jsonb_build_object('saved', true, 'revision', v_revision);
end
$$;


-- FRIENDS

create function public.add_friend(p_code text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.signed_in_user();
  v_friend public.profiles;
begin
  select * into v_friend from public.profiles
  where friend_code =
    upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Za-z]', '', 'g'));

  if v_friend.user_id is null then
    return 'not-found';
  end if;

  if v_friend.user_id = v_user then
    return 'own-code';
  end if;

  if not exists (select 1 from public.profiles where user_id = v_user) then
    return 'no-profile';
  end if;

  if (
    select count(*) from public.friendships
    where v_user in (user_a, user_b)
  ) >= 100 or (
    select count(*) from public.friendships
    where v_friend.user_id in (user_a, user_b)
  ) >= 100 then
    return 'full';
  end if;

  insert into public.friendships (user_a, user_b)
  values (
    least(v_user, v_friend.user_id), greatest(v_user, v_friend.user_id)
  )
  on conflict do nothing;

  return 'added';
end
$$;

create function public.remove_friend(p_friend uuid) returns void
language sql security definer set search_path = ''
as $$
  delete from public.friendships
  where user_a = least(private.signed_in_user(), p_friend)
    and user_b = greatest(private.signed_in_user(), p_friend)
$$;

-- The player and their friends, best week first.
create function public.get_leaderboard()
returns table (
  id uuid, name text, avatar text, level integer,
  streak integer, weekly_xp integer, is_me boolean
)
language sql stable security definer set search_path = ''
as $$
  with me as (select private.signed_in_user() as id)
  select p.user_id, p.name, p.avatar, p.level, p.streak,
    case when p.week = private.current_week()
      then p.weekly_xp else 0 end as weekly_xp,
    p.user_id = me.id
  from me
  join public.profiles p
    on p.user_id = me.id
    or exists (
      select 1 from public.friendships f
      where f.user_a = least(me.id, p.user_id)
        and f.user_b = greatest(me.id, p.user_id)
    )
  order by weekly_xp desc, p.level desc, p.name
$$;


-- REMINDERS

create function public.set_reminder(
  p_enabled boolean, p_time time, p_timezone text
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from pg_catalog.pg_timezone_names where name = p_timezone
  ) then
    raise exception 'Unknown time zone' using errcode = '22023';
  end if;

  -- A time that has already passed starts tomorrow.
  insert into public.reminders as r (
    user_id, enabled, remind_at, timezone, last_sent
  )
  values (
    private.signed_in_user(), p_enabled, p_time, p_timezone,
    case when (now() at time zone p_timezone)::time >= p_time
      then (now() at time zone p_timezone)::date end
  )
  on conflict (user_id) do update
    set enabled = excluded.enabled,
        remind_at = excluded.remind_at,
        timezone = excluded.timezone,
        last_sent = excluded.last_sent;
end
$$;

create function public.save_push_device(
  p_endpoint text, p_p256dh text, p_auth text
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := private.signed_in_user();
begin
  insert into public.push_devices (endpoint, user_id, p256dh, auth)
  values (p_endpoint, v_user, p_p256dh, p_auth)
  on conflict (endpoint) do update
    set user_id = excluded.user_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        created_at = now();

  -- The ten newest devices are kept.
  delete from public.push_devices
  where user_id = v_user and endpoint not in (
    select endpoint from public.push_devices
    where user_id = v_user order by created_at desc limit 10
  );
end
$$;

create function public.remove_push_device(p_endpoint text) returns void
language sql security definer set search_path = ''
as $$
  delete from public.push_devices
  where endpoint = p_endpoint and user_id = private.signed_in_user()
$$;

create function public.get_push_key() returns text
language sql stable security definer set search_path = ''
as $$
  select public_key from private.push_settings
$$;

-- Quests still open on this day. Weekly quests do not count. A broken
-- save gives 0, so it can never stop the reminders of other players.
create function private.count_open_quests(p_game jsonb, p_day date)
returns integer
language plpgsql stable set search_path = ''
as $$
declare
  v_weekday integer := extract(dow from p_day);
begin
  return (
    select count(*)
    from jsonb_array_elements(p_game -> 'quests') as quest
    where not (
        coalesce((quest ->> 'completed')::boolean, false)
        and quest ->> 'lastCompletedDate' = p_day::text
      )
      and case quest ->> 'frequency'
        when 'Daily' then true
        when 'Weekdays' then v_weekday between 1 and 5
        when 'Weekends' then v_weekday in (0, 6)
        when 'Custom' then quest -> 'days' @> to_jsonb(v_weekday)
        else false
      end
  );
exception when others then
  return 0;
end
$$;

-- For the reminder function only. Marks what is due as sent, so a
-- player gets one reminder a day, and returns who to notify.
create function public.claim_reminders(p_secret text)
returns table (
  endpoint text, p256dh text, auth text,
  open_quests integer, streak integer, language text
)
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  if not exists (
    select 1 from private.push_settings where cron_secret = p_secret
  ) then
    raise exception 'Wrong secret' using errcode = '42501';
  end if;

  return query
  with due as (
    update public.reminders r
    set last_sent = (now() at time zone r.timezone)::date
    where r.enabled
      and (now() at time zone r.timezone)::time >= r.remind_at
      and r.last_sent is distinct from
        (now() at time zone r.timezone)::date
    returning r.user_id, r.last_sent as day
  ),
  open as (
    select due.user_id,
      private.count_open_quests(s.game, due.day) as quests,
      private.game_number(s.game, 'currentStreak', 0, 9999) as streak,
      s.game ->> 'language' as language
    from due join public.saves s on s.user_id = due.user_id
  )
  select d.endpoint, d.p256dh, d.auth,
    open.quests, open.streak, open.language
  from open join public.push_devices d on d.user_id = open.user_id
  where open.quests > 0;
end
$$;

-- Returns the push keys. The first caller's keys are kept.
create function public.load_push_keys(p_public text, p_private text)
returns table (public_key text, private_key text)
language sql security definer set search_path = ''
as $$
  update private.push_settings
  set public_key = coalesce(public_key, p_public),
      private_key = coalesce(private_key, p_private)
  returning public_key, private_key
$$;

create function public.forget_push_devices(p_endpoints text[])
returns void
language sql security definer set search_path = ''
as $$
  delete from public.push_devices where endpoint = any (p_endpoints)
$$;


-- ACCOUNT

-- Every table above is emptied for the player by "on delete cascade".
create function public.delete_account() returns void
language sql security definer set search_path = ''
as $$
  delete from auth.users where id = private.signed_in_user()
$$;


-- WHO MAY CALL WHAT

revoke all on all functions in schema private
  from public, anon, authenticated;

revoke all on function
  public.push_save(jsonb, integer),
  public.add_friend(text),
  public.remove_friend(uuid),
  public.get_leaderboard(),
  public.set_reminder(boolean, time, text),
  public.save_push_device(text, text, text),
  public.remove_push_device(text),
  public.get_push_key(),
  public.delete_account(),
  public.claim_reminders(text),
  public.load_push_keys(text, text),
  public.forget_push_devices(text[])
from public, anon, authenticated;

grant execute on function
  public.push_save(jsonb, integer),
  public.add_friend(text),
  public.remove_friend(uuid),
  public.get_leaderboard(),
  public.set_reminder(boolean, time, text),
  public.save_push_device(text, text, text),
  public.remove_push_device(text),
  public.get_push_key(),
  public.delete_account()
to authenticated;

grant execute on function
  public.claim_reminders(text),
  public.load_push_keys(text, text),
  public.forget_push_devices(text[])
to service_role;
