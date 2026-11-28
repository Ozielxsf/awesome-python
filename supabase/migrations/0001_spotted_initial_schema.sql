-- Spotted initial schema. Applied to the Supabase project "Spotted".
-- Tables are locked (RLS on, no grants). The app's server calls the
-- spotted_* functions, and every one of them requires the server key.
-- After applying, store the key's hash:
--   insert into private.app_config (id, server_key_hash)
--   values (1, encode(extensions.digest('<SPOTTED_SERVER_KEY>', 'sha256'), 'hex'));

create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.app_config (
  id int primary key default 1 check (id = 1),
  server_key_hash text not null
);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  nickname text not null check (char_length(nickname) between 2 and 20),
  created_at timestamptz not null default now()
);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index attempts_player_created_idx on public.attempts (player_id, created_at desc);
create index attempts_created_idx on public.attempts (created_at desc);

create table public.spots (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  attempt_id uuid unique references public.attempts(id) on delete set null,
  make text not null,
  model text not null,
  year_range text not null default '',
  body_style text not null default '',
  rarity text not null check (rarity in ('common','uncommon','rare','epic','legendary')),
  points int not null check (points >= 0),
  confidence text not null check (confidence in ('high','medium','low')),
  fun_fact text not null default '',
  thumbnail text not null check (char_length(thumbnail) < 300000),
  created_at timestamptz not null default now()
);
create index spots_player_created_idx on public.spots (player_id, created_at desc);

alter table public.players enable row level security;
alter table public.attempts enable row level security;
alter table public.spots enable row level security;
revoke all on public.players, public.attempts, public.spots from anon, authenticated;

create function private.check_key(p_key text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_key is null or not exists (
    select 1 from private.app_config
    where server_key_hash = encode(extensions.digest(p_key, 'sha256'), 'hex')
  ) then
    raise exception 'unauthorized' using errcode = '42501';
  end if;
end $$;

create function private.player_id(p_token_hash text) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.players where token_hash = p_token_hash
$$;

revoke all on all functions in schema private from public, anon, authenticated;

create function public.spotted_register(p_key text, p_token_hash text, p_nickname text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_player public.players;
begin
  perform private.check_key(p_key);
  insert into public.players (token_hash, nickname)
  values (p_token_hash, btrim(p_nickname))
  on conflict (token_hash) do update set nickname = excluded.nickname
  returning * into v_player;
  return json_build_object('id', v_player.id, 'nickname', v_player.nickname);
end $$;

create function public.spotted_me(p_key text, p_token_hash text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_result json;
begin
  perform private.check_key(p_key);
  v_id := private.player_id(p_token_hash);
  if v_id is null then return null; end if;
  select json_build_object(
    'id', p.id,
    'nickname', p.nickname,
    'points', coalesce((select sum(points) from public.spots where player_id = p.id), 0),
    'spot_count', (select count(*) from public.spots where player_id = p.id),
    'attempts_today', (select count(*) from public.attempts
                       where player_id = p.id and created_at > now() - interval '24 hours')
  ) into v_result
  from public.players p where p.id = v_id;
  return v_result;
end $$;

create function public.spotted_begin_attempt(
  p_key text, p_token_hash text, p_player_limit int, p_global_limit int
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_attempt uuid;
begin
  perform private.check_key(p_key);
  v_id := private.player_id(p_token_hash);
  if v_id is null then raise exception 'no_player'; end if;
  perform pg_advisory_xact_lock(hashtext('spotted_attempts'));
  if (select count(*) from public.attempts
      where player_id = v_id and created_at > now() - interval '24 hours') >= p_player_limit then
    raise exception 'player_limit';
  end if;
  if (select count(*) from public.attempts
      where created_at > now() - interval '24 hours') >= p_global_limit then
    raise exception 'global_limit';
  end if;
  insert into public.attempts (player_id) values (v_id) returning id into v_attempt;
  return v_attempt;
end $$;

create function public.spotted_add_spot(
  p_key text, p_token_hash text, p_attempt_id uuid,
  p_make text, p_model text, p_year_range text, p_body_style text,
  p_rarity text, p_points int, p_confidence text, p_fun_fact text, p_thumbnail text
) returns json
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_spot public.spots;
begin
  perform private.check_key(p_key);
  v_id := private.player_id(p_token_hash);
  if v_id is null then raise exception 'no_player'; end if;
  if not exists (select 1 from public.attempts where id = p_attempt_id and player_id = v_id) then
    raise exception 'bad_attempt';
  end if;
  insert into public.spots (player_id, attempt_id, make, model, year_range, body_style,
                            rarity, points, confidence, fun_fact, thumbnail)
  values (v_id, p_attempt_id, left(p_make, 60), left(p_model, 80), left(p_year_range, 40),
          left(p_body_style, 40), p_rarity, p_points, p_confidence, left(p_fun_fact, 400), p_thumbnail)
  returning * into v_spot;
  return json_build_object(
    'id', v_spot.id, 'make', v_spot.make, 'model', v_spot.model,
    'year_range', v_spot.year_range, 'body_style', v_spot.body_style,
    'rarity', v_spot.rarity, 'points', v_spot.points, 'confidence', v_spot.confidence,
    'fun_fact', v_spot.fun_fact, 'thumbnail', v_spot.thumbnail, 'created_at', v_spot.created_at
  );
end $$;

create function public.spotted_list_spots(p_key text, p_token_hash text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform private.check_key(p_key);
  v_id := private.player_id(p_token_hash);
  if v_id is null then return '[]'::json; end if;
  return coalesce((
    select json_agg(json_build_object(
      'id', s.id, 'make', s.make, 'model', s.model, 'year_range', s.year_range,
      'body_style', s.body_style, 'rarity', s.rarity, 'points', s.points,
      'confidence', s.confidence, 'fun_fact', s.fun_fact, 'thumbnail', s.thumbnail,
      'created_at', s.created_at
    ) order by s.created_at desc)
    from public.spots s where s.player_id = v_id
  ), '[]'::json);
end $$;

create function public.spotted_leaderboard(p_key text) returns json
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_key(p_key);
  return coalesce((
    select json_agg(row_to_json(t))
    from (
      select p.nickname, sum(s.points)::int as points, count(s.id)::int as spot_count
      from public.players p join public.spots s on s.player_id = p.id
      group by p.id, p.nickname
      order by sum(s.points) desc, count(s.id) desc
      limit 25
    ) t
  ), '[]'::json);
end $$;

revoke all on function public.spotted_register(text, text, text) from public, authenticated;
revoke all on function public.spotted_me(text, text) from public, authenticated;
revoke all on function public.spotted_begin_attempt(text, text, int, int) from public, authenticated;
revoke all on function public.spotted_add_spot(text, text, uuid, text, text, text, text, text, int, text, text, text) from public, authenticated;
revoke all on function public.spotted_list_spots(text, text) from public, authenticated;
revoke all on function public.spotted_leaderboard(text) from public, authenticated;
grant execute on function public.spotted_register(text, text, text) to anon;
grant execute on function public.spotted_me(text, text) to anon;
grant execute on function public.spotted_begin_attempt(text, text, int, int) to anon;
grant execute on function public.spotted_add_spot(text, text, uuid, text, text, text, text, text, int, text, text, text) to anon;
grant execute on function public.spotted_list_spots(text, text) to anon;
grant execute on function public.spotted_leaderboard(text) to anon;
