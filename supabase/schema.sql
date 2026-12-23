-- Nawa 데이터베이스. Supabase 대시보드의 SQL Editor에 전체를 붙여 넣고 Run을 누르세요.
-- 화면은 테이블을 직접 읽지 않고 아래 함수만 부릅니다. 함수마다 "누가 부르는지"를 확인합니다.
begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-z0-9][a-z0-9._]{2,19}$'),
  name text not null check (char_length(name) between 1 and 20),
  consented_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table public.meetups (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 30),
  purpose text not null check (purpose in ('친구','데이트','가족','회식','스터디')),
  region text check (region in ('서울','경기','인천','강원','세종','대전','충북','충남','광주','전북','전남','대구','경북','부산','울산','경남','제주')),
  areas text[] not null default '{}',
  dates date[] not null check (cardinality(dates) between 1 and 10),
  invite_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  confirmed_date date,
  confirmed_start smallint check (confirmed_start between 0 and 1439),
  place text check (char_length(place) <= 60),
  created_at timestamptz not null default now(),
  constraint meetups_areas_check check (cardinality(areas) <= 30 and (region is not null or areas = '{}') and array_to_string(areas, ',', '?') ~ '^([가-힣]{1,6}(,[가-힣]{1,6})*)?$'),
  check ((confirmed_date is null) = (confirmed_start is null))
);

create table public.participants (
  meetup_id uuid not null references public.meetups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  declined boolean not null default false,
  answered_at timestamptz,
  joined_at timestamptz not null default now(),
  primary key (meetup_id, user_id)
);
create index on public.participants (user_id);

-- start_min이 비어 있으면 "이 날은 안 돼요". 시간은 자정부터 센 분(오후 2시 = 840)입니다.
create table public.availabilities (
  meetup_id uuid not null,
  user_id uuid not null,
  day date not null,
  start_min smallint,
  end_min smallint,
  primary key (meetup_id, user_id, day),
  foreign key (meetup_id, user_id) references public.participants(meetup_id, user_id) on delete cascade,
  check ((start_min is null) = (end_min is null)),
  check (start_min is null or (start_min >= 0 and end_min <= 1440 and end_min - start_min >= 120 and start_min % 30 = 0 and end_min % 30 = 0))
);

-- 관리자 대시보드에 쓸 이용 기록. 이름이나 일정 내용은 남기지 않습니다.
create table public.events (
  id bigint generated always as identity primary key,
  name text not null check (name in ('visit','invite_open','signup','create','join','decline','answer','confirm')),
  user_id uuid references public.profiles(id) on delete set null,
  meetup_id uuid references public.meetups(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.events (created_at);

-- 테이블 직접 접근은 모두 막습니다.
alter table public.profiles enable row level security;
alter table public.meetups enable row level security;
alter table public.participants enable row level security;
alter table public.availabilities enable row level security;
alter table public.events enable row level security;
revoke all on public.profiles, public.meetups, public.participants, public.availabilities, public.events from anon, authenticated;

create schema if not exists private;
revoke all on schema private from public;

create function private.today() returns date language sql stable set search_path = '' as
$$ select (now() at time zone 'Asia/Seoul')::date $$;

-- 로그인하고 가입까지 마친 유저의 id
create function private.uid() returns uuid language plpgsql stable set search_path = '' as $$
declare v uuid := auth.uid();
begin
  if v is null then raise exception 'login_required'; end if;
  if not exists (select 1 from public.profiles where id = v) then raise exception 'profile_required'; end if;
  return v;
end $$;

create function private.check_dates(p date[]) returns date[] language plpgsql stable set search_path = '' as $$
declare v date[];
begin
  select array_agg(distinct d order by d) into v from unnest(p) d where d is not null;
  if v is null or cardinality(v) > 10 then raise exception 'bad_dates'; end if;
  if v[1] < private.today() or v[cardinality(v)] > private.today() + 366 then raise exception 'bad_dates'; end if;
  return v;
end $$;

create function public.me() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', id, 'handle', handle, 'name', name) from public.profiles where id = auth.uid()
$$;

create function public.save_profile(p_handle text, p_name text, p_consent boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v uuid := auth.uid(); v_new boolean;
begin
  if v is null then raise exception 'login_required'; end if;
  v_new := not exists (select 1 from public.profiles where id = v);
  if v_new and p_consent is not true then raise exception 'consent_required'; end if;
  insert into public.profiles (id, handle, name, consented_at)
  values (v, lower(trim(p_handle)), trim(p_name), now())
  on conflict (id) do update set handle = excluded.handle, name = excluded.name;
  if v_new then insert into public.events (name, user_id) values ('signup', v); end if;
  return public.me();
exception
  when unique_violation then raise exception 'handle_taken';
  when check_violation then raise exception 'bad_profile';
end $$;

-- 탈퇴: 계정과 내가 만든 약속, 답변을 모두 지웁니다.
create function public.delete_me() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'login_required'; end if;
  delete from auth.users where id = auth.uid();
end $$;

create function public.my_meetups() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v uuid := private.uid();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', m.id, 'title', m.title, 'purpose', m.purpose, 'is_host', m.host_id = v, 'dates', m.dates,
      'confirmed_date', m.confirmed_date, 'confirmed_start', m.confirmed_start, 'place', m.place,
      'answered', p.answered_at is not null,
      'people', (select count(*) from public.participants q where q.meetup_id = m.id and not q.declined)
    ) order by m.created_at desc)
    from public.participants p join public.meetups m on m.id = p.meetup_id
    where p.user_id = v and not p.declined), '[]'::jsonb);
end $$;

create function public.create_meetup(p_title text, p_purpose text, p_region text, p_dates date[], p_areas text[] default '{}') returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid := private.uid(); v_id uuid;
begin
  if (select count(*) from public.meetups where host_id = v and created_at > now() - interval '1 day') >= 30 then raise exception 'too_many'; end if;
  insert into public.meetups (host_id, title, purpose, region, areas, dates)
  values (v, trim(p_title), p_purpose, p_region, coalesce(p_areas, '{}'), private.check_dates(p_dates)) returning id into v_id;
  insert into public.participants (meetup_id, user_id) values (v_id, v);
  insert into public.events (name, user_id, meetup_id) values ('create', v, v_id);
  return v_id;
exception when check_violation then raise exception 'bad_meetup';
end $$;

-- 링크를 가진 사람은 로그인 전에도 약속 이름과 초대한 사람 이름을 볼 수 있습니다.
create function public.invite_preview(p_token text) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('title', m.title, 'purpose', m.purpose, 'host', h.name, 'dates', m.dates,
    'confirmed', m.confirmed_date is not null,
    'people', (select count(*) from public.participants q where q.meetup_id = m.id and not q.declined),
    'meetup_id', (select p.meetup_id from public.participants p where p.meetup_id = m.id and p.user_id = auth.uid() and not p.declined))
  from public.meetups m join public.profiles h on h.id = m.host_id where m.invite_token = p_token
$$;

create function public.join_meetup(p_token text) returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid := private.uid(); m public.meetups; v_was boolean;
begin
  select * into m from public.meetups where invite_token = p_token for update;
  if m.id is null then raise exception 'not_found'; end if;
  select declined into v_was from public.participants where meetup_id = m.id and user_id = v;
  if v_was is false then return m.id; end if;
  if (select count(*) from public.participants where meetup_id = m.id and not declined) >= 20 then raise exception 'full'; end if;
  insert into public.participants (meetup_id, user_id) values (m.id, v)
  on conflict (meetup_id, user_id) do update set declined = false;
  insert into public.events (name, user_id, meetup_id) values ('join', v, m.id);
  return m.id;
end $$;

create function private.member(p_id uuid, p_host boolean) returns public.meetups language plpgsql stable set search_path = '' as $$
declare v uuid := private.uid(); m public.meetups;
begin
  select x.* into m from public.meetups x join public.participants p on p.meetup_id = x.id
  where x.id = p_id and p.user_id = v and not p.declined;
  if m.id is null then raise exception 'not_found'; end if;
  if p_host and m.host_id <> v then raise exception 'host_only'; end if;
  return m;
end $$;

create function public.get_meetup(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare m public.meetups := private.member(p_id, false);
begin
  return jsonb_build_object('id', m.id, 'title', m.title, 'purpose', m.purpose, 'region', m.region, 'areas', m.areas, 'dates', m.dates,
    'invite_token', m.invite_token, 'is_host', m.host_id = auth.uid(), 'me', auth.uid(),
    'confirmed_date', m.confirmed_date, 'confirmed_start', m.confirmed_start, 'place', m.place,
    'people', (select jsonb_agg(jsonb_build_object('id', p.user_id, 'name', f.name, 'is_host', p.user_id = m.host_id,
        'answered', p.answered_at is not null,
        'days', coalesce((select jsonb_object_agg(a.day, case when a.start_min is null then null else jsonb_build_array(a.start_min, a.end_min) end)
          from public.availabilities a where a.meetup_id = m.id and a.user_id = p.user_id and a.day = any(m.dates)), '{}'::jsonb))
      order by p.user_id <> m.host_id, p.joined_at)
      from public.participants p join public.profiles f on f.id = p.user_id where p.meetup_id = m.id and not p.declined));
end $$;

-- p_days 예: {"2026-12-26": [840, 1140], "2026-12-27": null}
create function public.save_availability(p_id uuid, p_days jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare v uuid := private.uid(); m public.meetups; k text; x jsonb;
begin
  m := private.member(p_id, false);
  perform 1 from public.meetups where id = m.id for update;
  if m.confirmed_date is not null then raise exception 'already_confirmed'; end if;
  if jsonb_typeof(p_days) is distinct from 'object' then raise exception 'bad_time'; end if;
  delete from public.availabilities where meetup_id = m.id and user_id = v;
  for k, x in select * from jsonb_each(p_days) loop
    if not k::date = any(m.dates) then continue; end if;
    if jsonb_typeof(x) = 'null' then
      insert into public.availabilities (meetup_id, user_id, day) values (m.id, v, k::date);
    else
      insert into public.availabilities values (m.id, v, k::date, (x->>0)::smallint, (x->>1)::smallint);
    end if;
  end loop;
  update public.participants set answered_at = now() where meetup_id = m.id and user_id = v;
  insert into public.events (name, user_id, meetup_id) values ('answer', v, m.id);
exception
  when check_violation or invalid_text_representation or numeric_value_out_of_range or invalid_datetime_format or datetime_field_overflow then raise exception 'bad_time';
end $$;

create function public.decline_meetup(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v uuid := private.uid(); m public.meetups := private.member(p_id, false);
begin
  if m.host_id = v then raise exception 'host_cannot_leave'; end if;
  update public.participants set declined = true, answered_at = null where meetup_id = m.id and user_id = v;
  delete from public.availabilities where meetup_id = m.id and user_id = v;
  insert into public.events (name, user_id, meetup_id) values ('decline', v, m.id);
end $$;

create function public.set_dates(p_id uuid, p_dates date[]) returns void language plpgsql security definer set search_path = '' as $$
declare m public.meetups := private.member(p_id, true);
begin
  if m.confirmed_date is not null then raise exception 'already_confirmed'; end if;
  update public.meetups set dates = private.check_dates(p_dates) where id = m.id;
end $$;

create function public.confirm_meetup(p_id uuid, p_date date, p_start int, p_place text) returns void language plpgsql security definer set search_path = '' as $$
declare m public.meetups := private.member(p_id, true);
begin
  if p_date is null or p_start is null or p_start not between 0 and 1439
    or p_date + make_interval(mins => p_start) <= now() at time zone 'Asia/Seoul' or p_date > private.today() + 366 then raise exception 'bad_time'; end if;
  update public.meetups set confirmed_date = p_date, confirmed_start = p_start, place = nullif(trim(p_place), '') where id = m.id;
  insert into public.events (name, user_id, meetup_id) values ('confirm', auth.uid(), m.id);
exception when check_violation then raise exception 'bad_place';
end $$;

create function public.reopen_meetup(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare m public.meetups := private.member(p_id, true);
begin
  update public.meetups set confirmed_date = null, confirmed_start = null where id = m.id;
end $$;

create function public.delete_meetup(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare m public.meetups := private.member(p_id, true);
begin
  delete from public.meetups where id = m.id;
end $$;

-- 로그인 전 화면에서 남기는 기록은 두 가지만 받습니다. 나머지는 위 함수들이 직접 남깁니다.
create function public.log_visit(p_name text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_name in ('visit','invite_open') then
    insert into public.events (name, user_id) values (p_name, (select id from public.profiles where id = auth.uid()));
  end if;
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function public.invite_preview(text), public.log_visit(text), public.me() to anon, authenticated;
grant execute on function public.save_profile(text,text,boolean), public.delete_me(), public.my_meetups(), public.create_meetup(text,text,text,date[],text[]),
  public.join_meetup(text), public.get_meetup(uuid), public.save_availability(uuid,jsonb), public.decline_meetup(uuid), public.set_dates(uuid,date[]),
  public.confirm_meetup(uuid,date,int,text), public.reopen_meetup(uuid), public.delete_meetup(uuid) to authenticated;

commit;
