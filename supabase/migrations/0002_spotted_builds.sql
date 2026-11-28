-- Builds: owners showcase their own cars and mods. Same lockdown as 0001:
-- RLS on, no grants, and every function checks the server key.

-- Attempts get a kind so spots and build photo reviews have separate daily limits.
alter table public.attempts add column kind text not null default 'spot' check (kind in ('spot', 'build'));

create table public.builds (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  year int check (year between 1886 and 2100),
  make text not null check (char_length(make) between 1 and 40),
  model text not null check (char_length(model) between 1 and 60),
  power text not null default '' check (char_length(power) <= 40),
  story text not null default '' check (char_length(story) <= 1500),
  mods jsonb not null default '[]'::jsonb check (jsonb_typeof(mods) = 'array' and jsonb_array_length(mods) <= 40),
  cover_thumb text not null check (char_length(cover_thumb) < 250000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index builds_updated_idx on public.builds (updated_at desc);
create index builds_player_idx on public.builds (player_id);

create table public.build_photos (
  id uuid primary key default gen_random_uuid(),
  build_id uuid not null references public.builds(id) on delete cascade,
  position int not null,
  data text not null check (char_length(data) < 600000)
);
create index build_photos_build_idx on public.build_photos (build_id, position);

create table public.build_respects (
  build_id uuid not null references public.builds(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (build_id, player_id)
);

alter table public.builds enable row level security;
alter table public.build_photos enable row level security;
alter table public.build_respects enable row level security;
revoke all on public.builds, public.build_photos, public.build_respects from anon, authenticated;

drop function public.spotted_begin_attempt(text, text, int, int);
create function public.spotted_begin_attempt(
  p_key text, p_token_hash text, p_player_limit int, p_global_limit int, p_kind text default 'spot'
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_attempt uuid;
begin
  perform private.check_key(p_key);
  v_id := private.player_id(p_token_hash);
  if v_id is null then raise exception 'no_player'; end if;
  perform pg_advisory_xact_lock(hashtext('spotted_attempts'));
  if (select count(*) from public.attempts
      where player_id = v_id and kind = p_kind and created_at > now() - interval '24 hours') >= p_player_limit then
    raise exception 'player_limit';
  end if;
  if (select count(*) from public.attempts
      where created_at > now() - interval '24 hours') >= p_global_limit then
    raise exception 'global_limit';
  end if;
  insert into public.attempts (player_id, kind) values (v_id, p_kind) returning id into v_attempt;
  return v_attempt;
end $$;

create or replace function public.spotted_me(p_key text, p_token_hash text) returns json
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
                       where player_id = p.id and kind = 'spot' and created_at > now() - interval '24 hours'),
    'build_count', (select count(*) from public.builds where player_id = p.id)
  ) into v_result
  from public.players p where p.id = v_id;
  return v_result;
end $$;

-- Create (p_build_id null) or update a build. p_photos is an ordered array of
-- {"id": "<existing photo id>"} or {"data": "<data url>"}; the first is the cover.
create function public.spotted_save_build(
  p_key text, p_token_hash text, p_build_id uuid, p_max_builds int,
  p_title text, p_year int, p_make text, p_model text, p_power text, p_story text,
  p_mods jsonb, p_cover_thumb text, p_photos jsonb
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_build uuid; v_keep uuid[]; v_item jsonb; v_pos int := 0;
begin
  perform private.check_key(p_key);
  v_id := private.player_id(p_token_hash);
  if v_id is null then raise exception 'no_player'; end if;
  if jsonb_typeof(p_photos) <> 'array' or jsonb_array_length(p_photos) not between 1 and 6 then
    raise exception 'bad_photos';
  end if;

  if p_build_id is null then
    if (select count(*) from public.builds where player_id = v_id) >= p_max_builds then
      raise exception 'build_limit';
    end if;
    insert into public.builds (player_id, title, year, make, model, power, story, mods, cover_thumb)
    values (v_id, btrim(p_title), p_year, btrim(p_make), btrim(p_model), btrim(p_power), btrim(p_story), p_mods, p_cover_thumb)
    returning id into v_build;
  else
    update public.builds
    set title = btrim(p_title), year = p_year, make = btrim(p_make), model = btrim(p_model),
        power = btrim(p_power), story = btrim(p_story), mods = p_mods, cover_thumb = p_cover_thumb,
        updated_at = now()
    where id = p_build_id and player_id = v_id
    returning id into v_build;
    if v_build is null then raise exception 'not_owner'; end if;
  end if;

  select coalesce(array_agg((e->>'id')::uuid), '{}') into v_keep
  from jsonb_array_elements(p_photos) e where e ? 'id';
  delete from public.build_photos where build_id = v_build and not (id = any(v_keep));

  for v_item in select * from jsonb_array_elements(p_photos) loop
    if v_item ? 'id' then
      update public.build_photos set position = v_pos
      where id = (v_item->>'id')::uuid and build_id = v_build;
    else
      insert into public.build_photos (build_id, position, data) values (v_build, v_pos, v_item->>'data');
    end if;
    v_pos := v_pos + 1;
  end loop;
  return v_build;
end $$;

create function public.spotted_delete_build(p_key text, p_token_hash text, p_build_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform private.check_key(p_key);
  v_id := private.player_id(p_token_hash);
  delete from public.builds where id = p_build_id and player_id = v_id;
  return found;
end $$;

create function public.spotted_list_builds(p_key text, p_token_hash text) returns json
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform private.check_key(p_key);
  v_id := private.player_id(p_token_hash);
  return coalesce((
    select json_agg(row_to_json(t))
    from (
      select b.id, b.title, b.year, b.make, b.model, b.power, b.cover_thumb,
             p.nickname as owner, jsonb_array_length(b.mods) as mod_count,
             (select count(*) from public.build_respects r where r.build_id = b.id)::int as respect_count,
             (b.player_id = v_id) as is_mine
      from public.builds b join public.players p on p.id = b.player_id
      order by b.updated_at desc
      limit 60
    ) t
  ), '[]'::json);
end $$;

create function public.spotted_get_build(p_key text, p_token_hash text, p_build_id uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_result json;
begin
  perform private.check_key(p_key);
  v_id := private.player_id(p_token_hash);
  select json_build_object(
    'id', b.id, 'title', b.title, 'year', b.year, 'make', b.make, 'model', b.model,
    'power', b.power, 'story', b.story, 'mods', b.mods, 'owner', p.nickname,
    'created_at', b.created_at, 'updated_at', b.updated_at,
    'is_mine', (b.player_id = v_id),
    'respect_count', (select count(*) from public.build_respects r where r.build_id = b.id),
    'respected', exists (select 1 from public.build_respects r where r.build_id = b.id and r.player_id = v_id),
    'photos', coalesce((select json_agg(json_build_object('id', ph.id, 'data', ph.data) order by ph.position)
                        from public.build_photos ph where ph.build_id = b.id), '[]'::json)
  ) into v_result
  from public.builds b join public.players p on p.id = b.player_id
  where b.id = p_build_id;
  return v_result;
end $$;

create function public.spotted_toggle_respect(p_key text, p_token_hash text, p_build_id uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_owner uuid; v_respected boolean;
begin
  perform private.check_key(p_key);
  v_id := private.player_id(p_token_hash);
  if v_id is null then raise exception 'no_player'; end if;
  select player_id into v_owner from public.builds where id = p_build_id;
  if v_owner is null then raise exception 'not_found'; end if;
  if v_owner = v_id then raise exception 'own_build'; end if;
  delete from public.build_respects where build_id = p_build_id and player_id = v_id;
  if found then
    v_respected := false;
  else
    insert into public.build_respects (build_id, player_id) values (p_build_id, v_id);
    v_respected := true;
  end if;
  return json_build_object(
    'respected', v_respected,
    'count', (select count(*) from public.build_respects where build_id = p_build_id)
  );
end $$;

revoke all on function public.spotted_begin_attempt(text, text, int, int, text) from public, authenticated;
revoke all on function public.spotted_save_build(text, text, uuid, int, text, int, text, text, text, text, jsonb, text, jsonb) from public, authenticated;
revoke all on function public.spotted_delete_build(text, text, uuid) from public, authenticated;
revoke all on function public.spotted_list_builds(text, text) from public, authenticated;
revoke all on function public.spotted_get_build(text, text, uuid) from public, authenticated;
revoke all on function public.spotted_toggle_respect(text, text, uuid) from public, authenticated;
grant execute on function public.spotted_begin_attempt(text, text, int, int, text) to anon;
grant execute on function public.spotted_save_build(text, text, uuid, int, text, int, text, text, text, text, jsonb, text, jsonb) to anon;
grant execute on function public.spotted_delete_build(text, text, uuid) to anon;
grant execute on function public.spotted_list_builds(text, text) to anon;
grant execute on function public.spotted_get_build(text, text, uuid) to anon;
grant execute on function public.spotted_toggle_respect(text, text, uuid) to anon;
