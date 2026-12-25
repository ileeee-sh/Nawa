-- Nawa 전체 기능: 지역, 출발지, 장소 추천, 투표, 일정, 인맥, 그룹, 캘린더, 대시보드.
-- schema.sql을 실행한 뒤에 실행합니다. 이미 만든 약속과 계정은 그대로 남고, 여러 번 실행해도 됩니다.
begin;
do $$ begin
  if to_regclass('private.consents') is not null then raise exception '이 데이터베이스는 이미 004_update.sql까지 실행했습니다. 003_full.sql은 다시 실행하지 마세요.'; end if;
end $$;

-- 1. 장소와 이동 시간(어림값) ------------------------------------------------
create table if not exists private.hubs (name text primary key, sido text not null, area text not null, popular boolean not null);
create table if not exists private.edges (a text not null, b text not null, minutes int not null);
create table if not exists private.travel (a text not null, b text not null, minutes int not null, primary key (a, b));
truncate private.hubs, private.edges, private.travel;
-- [장소 시작]
insert into private.hubs (name, sido, area, popular) values
  ('강남','서울','강남구',true),('삼성','서울','강남구',true),('신사','서울','강남구',false),('수서','서울','강남구',false),('천호','서울','강동구',false),('강동','서울','강동구',false),('미아사거리','서울','강북구',false),('수유','서울','강북구',false),
  ('발산','서울','강서구',false),('김포공항','서울','강서구',false),('서울대입구','서울','관악구',false),('신림','서울','관악구',false),('건대입구','서울','광진구',true),('강변','서울','광진구',false),('신도림','서울','구로구',true),('구로디지털단지','서울','구로구',false),
  ('가산디지털단지','서울','금천구',false),('노원','서울','노원구',false),('창동','서울','도봉구',false),('청량리','서울','동대문구',false),('회기','서울','동대문구',false),('사당','서울','동작구',true),('노량진','서울','동작구',false),('홍대입구','서울','마포구',true),
  ('합정','서울','마포구',true),('공덕','서울','마포구',false),('신촌','서울','서대문구',false),('고속터미널','서울','서초구',true),('교대','서울','서초구',false),('왕십리','서울','성동구',true),('성수','서울','성동구',true),('성신여대입구','서울','성북구',false),
  ('잠실','서울','송파구',true),('석촌','서울','송파구',false),('오목교','서울','양천구',false),('여의도','서울','영등포구',true),('영등포','서울','영등포구',false),('용산','서울','용산구',true),('이태원','서울','용산구',false),('연신내','서울','은평구',false),
  ('불광','서울','은평구',false),('종로3가','서울','종로구',true),('광화문','서울','종로구',false),('혜화','서울','종로구',false),('을지로3가','서울','중구',true),('명동','서울','중구',false),('서울역','서울','중구',true),('상봉','서울','중랑구',false),
  ('고양','경기','고양시',false),('과천','경기','과천시',false),('광명','경기','광명시',false),('광주(경기)','경기','광주시',false),('구리','경기','구리시',false),('군포','경기','군포시',false),('김포','경기','김포시',false),('남양주','경기','남양주시',false),
  ('동두천','경기','동두천시',false),('부천','경기','부천시',false),('판교','경기','성남시',true),('모란','경기','성남시',false),('수원','경기','수원시',true),('시흥','경기','시흥시',false),('안산','경기','안산시',false),('안성','경기','안성시',false),
  ('안양','경기','안양시',false),('양주','경기','양주시',false),('여주','경기','여주시',false),('오산','경기','오산시',false),('용인','경기','용인시',false),('의왕','경기','의왕시',false),('의정부','경기','의정부시',false),('이천','경기','이천시',false),
  ('파주','경기','파주시',false),('평택','경기','평택시',false),('포천','경기','포천시',false),('하남','경기','하남시',false),('동탄','경기','화성시',false),('부평','인천','부평구',true),('인천시청','인천','남동구',true),('인천대입구','인천','연수구',false),
  ('계양','인천','계양구',false),('검암','인천','서해구',false),('운서','인천','영종구',false),('검단사거리','인천','검단구',false),('주안','인천','미추홀구',false),('인천역','인천','제물포구',false),('강릉','강원','강릉시',true),('동해','강원','동해시',false),
  ('삼척','강원','삼척시',false),('속초','강원','속초시',true),('원주','강원','원주시',true),('춘천','강원','춘천시',true),('태백','강원','태백시',false),('세종','세종','',true),('대전역','대전','동구',true),('정부청사','대전','서구',false),
  ('유성온천','대전','유성구',false),('서대전네거리','대전','중구',false),('신탄진','대전','대덕구',false),('제천','충북','제천시',false),('청주','충북','청주시',true),('충주','충북','충주시',false),('계룡','충남','계룡시',false),('공주','충남','공주시',false),
  ('논산','충남','논산시',false),('당진','충남','당진시',false),('보령','충남','보령시',false),('서산','충남','서산시',false),('아산','충남','아산시',false),('천안','충남','천안시',true),('광주송정','광주','광산구',true),('상무','광주','서구',false),
  ('금남로4가','광주','동구',false),('전남대','광주','북구',false),('봉선동','광주','남구',false),('군산','전북','군산시',false),('김제','전북','김제시',false),('남원','전북','남원시',false),('익산','전북','익산시',true),('전주','전북','전주시',true),
  ('정읍','전북','정읍시',false),('광양','전남','광양시',false),('나주','전남','나주시',false),('목포','전남','목포시',true),('순천','전남','순천시',true),('여수','전남','여수시',true),('동대구','대구','동구',true),('반월당','대구','중구',false),
  ('범어','대구','수성구',false),('상인','대구','달서구',false),('대구역','대구','북구',false),('경산','경북','경산시',false),('경주','경북','경주시',true),('구미','경북','구미시',false),('김천','경북','김천시',false),('문경','경북','문경시',false),
  ('상주','경북','상주시',false),('안동','경북','안동시',true),('영주','경북','영주시',false),('영천','경북','영천시',false),('포항','경북','포항시',true),('부산역','부산','동구',true),('서면','부산','부산진구',true),('해운대','부산','해운대구',true),
  ('남포','부산','중구',false),('광안','부산','수영구',false),('동래','부산','동래구',false),('경성대부경대','부산','남구',false),('사상','부산','사상구',false),('덕천','부산','북구',false),('울산역','울산','울주군',true),('태화강','울산','남구',false),
  ('울산성남동','울산','중구',false),('거제','경남','거제시',false),('김해','경남','김해시',false),('밀양','경남','밀양시',false),('사천','경남','사천시',false),('양산','경남','양산시',false),('진주','경남','진주시',true),('창원','경남','창원시',true),
  ('통영','경남','통영시',false),('서귀포','제주','서귀포시',false),('제주','제주','제주시',true);
insert into private.edges (a, b, minutes) values
  ('회기','청량리',3),('청량리','왕십리',6),('청량리','종로3가',11),('왕십리','성수',5),('성수','건대입구',3),('왕십리','을지로3가',9),('을지로3가','종로3가',2),('을지로3가','서울역',6),
  ('서울역','홍대입구',13),('홍대입구','합정',2),('합정','신도림',10),('합정','여의도',9),('여의도','신도림',8),('여의도','고속터미널',11),('신도림','사당',17),('사당','강남',8),
  ('강남','삼성',6),('삼성','잠실',7),('잠실','건대입구',8),('건대입구','고속터미널',16),('고속터미널','종로3가',18),('고속터미널','강남',8),('왕십리','삼성',15),('서울역','용산',4),
  ('용산','신도림',11),('서울역','사당',17),('강남','판교',15),('노원','건대입구',22),('노원','서울역',29),('노원','회기',15),('서울역','천안',42),('천안','오송',12),
  ('오송','대전역',15),('오송','청주',25),('오송','익산',35),('용산','익산',75),('대전역','동대구',45),('동대구','부산역',50),('동대구','경주',20),('동대구','포항',35),
  ('경주','울산역',14),('울산역','부산역',24),('동대구','창원',65),('창원','진주',35),('창원','부산역',50),('익산','전주',17),('익산','광주송정',40),('광주송정','목포',35),
  ('전주','순천',55),('순천','여수',18),('청량리','원주',50),('원주','강릉',45),('청량리','춘천',65),('춘천','속초',90),('강릉','속초',70),('원주','안동',65),
  ('안동','경주',75),('서울역','수원',30),('수원','대전역',65),('판교','수원',40),('삼성','수서',15),('수서','동탄',20),('동탄','천안',20),('수서','천안',32),
  ('홍대입구','김포공항',25),('김포공항','제주',130),('부산역','제주',130),('광주송정','제주',120),('종로3가','광화문',3),('광화문','공덕',9),('종로3가','혜화',8),('혜화','성신여대입구',5),
  ('성신여대입구','미아사거리',5),('미아사거리','수유',4),('수유','창동',6),('창동','노원',3),('을지로3가','명동',5),('명동','혜화',9),('명동','서울역',4),('용산','이태원',12),
  ('이태원','공덕',9),('공덕','합정',7),('공덕','서울역',6),('공덕','홍대입구',4),('공덕','여의도',5),('건대입구','강변',4),('강변','잠실',5),('회기','상봉',6),
  ('상봉','건대입구',13),('상봉','노원',14),('종로3가','불광',17),('불광','연신내',2),('합정','연신내',16),('홍대입구','신촌',2),('신촌','을지로3가',11),('여의도','오목교',10),
  ('오목교','발산',13),('발산','김포공항',8),('신도림','구로디지털단지',4),('구로디지털단지','신림',4),('신림','서울대입구',4),('서울대입구','사당',5),('신도림','가산디지털단지',6),('여의도','노량진',4),
  ('노량진','고속터미널',9),('노량진','용산',4),('영등포','신도림',3),('영등포','노량진',6),('강남','교대',2),('교대','사당',6),('교대','고속터미널',3),('신사','고속터미널',4),
  ('신사','강남',4),('신사','종로3가',14),('잠실','천호',8),('천호','강동',2),('천호','왕십리',17),('잠실','석촌',2),('석촌','고속터미널',16),('신도림','부평',25),
  ('부평','인천시청',12),('인천시청','인천대입구',25),('판교','모란',12),('모란','수서',14),('모란','수원',35),('의정부','창동',12),('양주','의정부',10),('동두천','양주',18),
  ('포천','의정부',45),('안양','영등포',18),('안양','수원',18),('군포','안양',8),('군포','수원',14),('의왕','군포',6),('의왕','수원',10),('과천','사당',12),
  ('과천','안양',12),('광명','서울역',20),('광명','천안',22),('광명','가산디지털단지',12),('부천','신도림',16),('부천','부평',9),('안산','군포',18),('시흥','안산',12),
  ('시흥','부천',25),('고양','연신내',18),('고양','홍대입구',28),('파주','고양',22),('구리','상봉',9),('남양주','구리',16),('하남','강동',16),('용인','수원',30),
  ('용인','판교',30),('광주(경기)','판교',16),('이천','광주(경기)',18),('여주','이천',14),('여주','원주',30),('김포','김포공항',22),('오산','수원',14),('평택','오산',14),
  ('평택','천안',16),('안성','평택',30),('안성','천안',35),('동탄','오산',18),('강릉','동해',35),('동해','삼척',15),('태백','삼척',60),('태백','제천',95),
  ('제천','원주',25),('충주','판교',70),('충주','이천',40),('충주','문경',25),('충주','청주',60),('충주','제천',45),('제천','영주',35),('영주','안동',20),
  ('세종','오송',20),('세종','정부청사',35),('공주','세종',30),('공주','천안',55),('아산','천안',12),('아산','당진',45),('당진','서산',30),('보령','아산',65),
  ('보령','군산',50),('논산','대전역',40),('논산','익산',20),('계룡','대전역',20),('계룡','논산',15),('군산','익산',20),('김제','익산',12),('김제','정읍',14),
  ('정읍','익산',16),('정읍','광주송정',22),('남원','전주',30),('남원','순천',35),('나주','광주송정',9),('나주','목포',26),('광양','순천',12),('광양','진주',45),
  ('김천','대전역',24),('김천','구미',15),('구미','동대구',28),('김천','동대구',25),('영천','동대구',30),('영천','경주',30),('경산','동대구',10),('상주','김천',40),
  ('상주','문경',30),('문경','안동',55),('사천','진주',25),('통영','사천',45),('통영','거제',30),('거제','부산역',70),('통영','창원',60),('김해','서면',35),
  ('김해','창원',35),('밀양','동대구',35),('밀양','부산역',45),('밀양','창원',25),('양산','서면',40),('양산','울산역',25),('제주','서귀포',60),('부산역','서면',14),
  ('서면','해운대',24),('부산역','해운대',35),('해운대','태화강',40),('울산역','태화강',35),('동대구','반월당',10),('대전역','정부청사',14),('정부청사','유성온천',12),('광주송정','상무',12),
  ('상무','금남로4가',14),('부산역','남포',4),('서면','광안',15),('광안','해운대',12),('서면','동래',12),('서면','경성대부경대',10),('경성대부경대','광안',6),('서면','사상',14),
  ('서면','덕천',20),('덕천','사상',12),('동대구','범어',8),('범어','반월당',7),('반월당','상인',16),('동대구','대구역',7),('대구역','반월당',6),('부평','계양',14),
  ('계양','김포공항',8),('계양','검암',6),('검암','운서',17),('검암','검단사거리',15),('부평','주안',9),('주안','인천시청',10),('주안','인천역',11),('대전역','서대전네거리',9),
  ('서대전네거리','정부청사',14),('대전역','신탄진',20),('금남로4가','전남대',14),('금남로4가','봉선동',15),('태화강','울산성남동',15);
-- [장소 끝]
do $$
declare n int;
begin
  insert into private.travel select x, x, 0 from (select a x from private.edges union select b from private.edges) t;
  insert into private.travel select a, b, min(minutes) from (select a, b, minutes from private.edges union all select b, a, minutes from private.edges) t group by a, b on conflict do nothing;
  loop
    -- 한 번 돌 때마다 더 먼 경로까지 가장 짧은 시간을 찾는다.
    insert into private.travel as t select x.a, y.b, min(x.minutes + y.minutes) from private.travel x join private.travel y on y.a = x.b group by x.a, y.b
    on conflict (a, b) do update set minutes = excluded.minutes where excluded.minutes < t.minutes;
    get diagnostics n = row_count;
    exit when n = 0;
  end loop;
end $$;

-- 2. 테이블 ------------------------------------------------------------------
alter table public.profiles add column if not exists home text, add column if not exists work text;
alter table public.meetups add column if not exists areas text[] not null default '{}',
  add column if not exists draft_date date, add column if not exists draft_start smallint,
  add column if not exists hub text, add column if not exists plan jsonb;
alter table public.meetups drop constraint if exists meetups_areas_check;
alter table public.meetups add constraint meetups_areas_check check (cardinality(areas) <= 30 and (region is not null or areas = '{}') and array_to_string(areas, ',', '?') ~ '^([가-힣]{1,6}(,[가-힣]{1,6})*)?$');
alter table public.participants add column if not exists origin text, add column if not exists vote text;
alter table public.events add column if not exists source text;
alter table public.events drop constraint if exists events_name_check;
alter table public.events add constraint events_name_check check (name in ('visit','invite_open','signup','create','join','decline','answer','origin','vote','confirm'));

create table if not exists public.requests (
  from_id uuid not null references public.profiles(id) on delete cascade,
  to_id uuid not null references public.profiles(id) on delete cascade,
  rel text not null check (rel in ('친구','연인','가족','직장','기타')),
  created_at timestamptz not null default now(),
  primary key (from_id, to_id), check (from_id <> to_id)
);
create index if not exists requests_to on public.requests (to_id);
create table if not exists public.contacts (
  owner uuid not null references public.profiles(id) on delete cascade,
  other uuid not null references public.profiles(id) on delete cascade,
  rel text not null check (rel in ('친구','연인','가족','직장','기타')),
  primary key (owner, other), check (owner <> other)
);
create index if not exists contacts_other on public.contacts (other);
create table if not exists public.blocks (
  owner uuid not null references public.profiles(id) on delete cascade,
  other uuid not null references public.profiles(id) on delete cascade,
  primary key (owner, other), check (owner <> other)
);
create index if not exists blocks_other on public.blocks (other);
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 20),
  created_at timestamptz not null default now(),
  unique (owner, name)
);
create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (group_id, user_id)
);
create index if not exists group_members_user on public.group_members (user_id);
-- end_min은 자정을 넘기면 1440보다 크다(다음 날 오전 1시 = 1500).
create table if not exists public.schedules (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 30),
  day date not null check (day between '2000-01-01' and '2100-12-31'),
  start_min smallint not null check (start_min between 0 and 1439),
  end_min smallint not null check (end_min > start_min and end_min <= start_min + 1439),
  kind text not null check (kind in ('약속','업무','학교','개인'))
);
create index if not exists schedules_owner on public.schedules (owner, day);
create table if not exists private.admins (user_id uuid primary key references public.profiles(id) on delete cascade);

alter table public.requests enable row level security;
alter table public.contacts enable row level security;
alter table public.blocks enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.schedules enable row level security;
revoke all on public.requests, public.contacts, public.blocks, public.groups, public.group_members, public.schedules from anon, authenticated;

-- 3. 내 정보 -----------------------------------------------------------------
create or replace function private.hub(p text) returns text language plpgsql stable set search_path = '' as $$
begin
  if nullif(p, '') is null then return null; end if;
  if not exists (select 1 from private.hubs where name = p) then raise exception 'bad_hub'; end if;
  return p;
end $$;

create or replace function public.me() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', id, 'handle', handle, 'name', name, 'home', home, 'work', work,
    'admin', exists (select 1 from private.admins a where a.user_id = p.id),
    'requests', (select count(*) from public.requests r where r.to_id = p.id))
  from public.profiles p where id = auth.uid()
$$;

create or replace function public.save_addresses(p_home text, p_work text) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set home = private.hub(p_home), work = private.hub(p_work) where id = private.uid();
end $$;

-- 4. 약속 --------------------------------------------------------------------
drop function if exists public.create_meetup(text,text,text,date[]);
drop function if exists public.create_meetup(text,text,text,date[],text[]);
create or replace function public.create_meetup(p_title text, p_purpose text, p_region text, p_areas text[], p_dates date[], p_people uuid[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid := private.uid(); v_id uuid;
begin
  if (select count(*) from public.meetups where host_id = v and created_at > now() - interval '1 day') >= 30 then raise exception 'too_many'; end if;
  if (select count(distinct x) from unnest(p_people) x) > 19 then raise exception 'full'; end if;
  -- 서로 수락한 인맥만 바로 초대할 수 있다.
  if exists (select 1 from unnest(p_people) x where not exists (select 1 from public.contacts c where c.owner = v and c.other = x)) then raise exception 'not_contact'; end if;
  insert into public.meetups (host_id, title, purpose, region, areas, dates)
  values (v, trim(p_title), p_purpose, p_region, coalesce(p_areas, '{}'), private.check_dates(p_dates)) returning id into v_id;
  insert into public.participants (meetup_id, user_id, origin) values (v_id, v, (select home from public.profiles where id = v));
  insert into public.participants (meetup_id, user_id) select distinct v_id, x from unnest(p_people) x;
  insert into public.events (name, user_id, meetup_id) values ('create', v, v_id);
  return v_id;
exception when check_violation then raise exception 'bad_meetup';
end $$;

-- 가장 오래 걸리는 사람의 시간이 짧은 순서로 3곳. 출발지는 돌려주지 않고 5분 단위 시간만 돌려준다.
create or replace function private.places(m public.meetups) returns jsonb language sql stable set search_path = '' as $$
  with o as (select user_id, origin from public.participants where meetup_id = m.id and not declined and origin is not null),
  c as (select h.name from private.hubs h where case when m.region is null then h.popular else h.sido = m.region and
      (not exists (select 1 from private.hubs x where x.sido = m.region and x.area = any(m.areas)) or h.area = any(m.areas)) end),
  t as (select c.name, o.user_id, greatest(10, (ceil((r.minutes + 5) / 5.0) * 5)::int) mins from c cross join o join private.travel r on r.a = o.origin and r.b = c.name),
  s as (select name, max(mins) mx, sum(mins) sm, jsonb_object_agg(user_id, mins) trips from t group by name order by 2, 3, 1 limit 3)
  select case when (select count(*) from o) < 2 then '[]'::jsonb else coalesce(jsonb_agg(jsonb_build_object('hub', name, 'max', mx, 'trips', trips) order by mx, sm, name), '[]'::jsonb) end from s
$$;

create or replace function public.get_meetup(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare m public.meetups := private.member(p_id, false); v uuid := auth.uid(); v_origin text;
begin
  select origin into v_origin from public.participants where meetup_id = m.id and user_id = v;
  return jsonb_build_object('id', m.id, 'title', m.title, 'purpose', m.purpose, 'region', m.region, 'areas', m.areas, 'dates', m.dates,
    'invite_token', m.invite_token, 'is_host', m.host_id = v, 'me', v,
    'confirmed_date', m.confirmed_date, 'confirmed_start', m.confirmed_start, 'place', m.place,
    'draft_date', m.draft_date, 'draft_start', m.draft_start, 'hub', m.hub, 'plan', m.plan, 'my_origin', v_origin,
    'my_trip', (select greatest(10, (ceil((r.minutes + 5) / 5.0) * 5)::int) from private.travel r where r.a = v_origin and r.b = m.hub),
    'places', case when v_origin is null then '[]'::jsonb else private.places(m) end,
    'people', (select jsonb_agg(jsonb_build_object('id', p.user_id, 'name', f.name, 'is_host', p.user_id = m.host_id,
        'answered', p.answered_at is not null, 'has_origin', p.origin is not null, 'vote', p.vote,
        'days', coalesce((select jsonb_object_agg(a.day, case when a.start_min is null then null else jsonb_build_array(a.start_min, a.end_min) end)
          from public.availabilities a where a.meetup_id = m.id and a.user_id = p.user_id and a.day = any(m.dates)), '{}'::jsonb))
      order by p.user_id <> m.host_id, p.joined_at, f.name)
      from public.participants p join public.profiles f on f.id = p.user_id where p.meetup_id = m.id and not p.declined));
end $$;

create or replace function public.my_meetups() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v uuid := private.uid();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', m.id, 'title', m.title, 'purpose', m.purpose, 'is_host', m.host_id = v, 'dates', m.dates,
      'confirmed_date', m.confirmed_date, 'confirmed_start', m.confirmed_start, 'place', m.place, 'hub', m.hub,
      'answered', p.answered_at is not null, 'host', h.name,
      'people', (select count(*) from public.participants q where q.meetup_id = m.id and not q.declined)
    ) order by m.created_at desc)
    from public.participants p join public.meetups m on m.id = p.meetup_id join public.profiles h on h.id = m.host_id
    where p.user_id = v and not p.declined), '[]'::jsonb);
end $$;

create or replace function public.set_origin(p_id uuid, p_hub text) returns void language plpgsql security definer set search_path = '' as $$
declare m public.meetups := private.member(p_id, false);
begin
  if m.confirmed_date is not null then raise exception 'already_confirmed'; end if;
  update public.participants set origin = private.hub(p_hub) where meetup_id = m.id and user_id = auth.uid();
  insert into public.events (name, user_id, meetup_id) values ('origin', auth.uid(), m.id);
end $$;

create or replace function public.vote_place(p_id uuid, p_hub text) returns void language plpgsql security definer set search_path = '' as $$
declare m public.meetups := private.member(p_id, false);
begin
  if m.confirmed_date is not null then raise exception 'already_confirmed'; end if;
  update public.participants set vote = private.hub(p_hub) where meetup_id = m.id and user_id = auth.uid();
  insert into public.events (name, user_id, meetup_id) values ('vote', auth.uid(), m.id);
end $$;

-- 일정: [{"n":"식사","d":0,"s":{"n":"가게","u":"https://naver.me/..","r":"q","h":"성수"}}]. d는 만나는 시각부터 센 분.
create or replace function private.check_plan(p jsonb) returns jsonb language plpgsql stable set search_path = '' as $$
declare x jsonb; s jsonb; v jsonb := '[]'::jsonb; d int;
begin
  if p is null or jsonb_typeof(p) = 'null' then return null; end if;
  if jsonb_typeof(p) <> 'array' or jsonb_array_length(p) > 10 then raise exception 'bad_plan'; end if;
  for x in select * from jsonb_array_elements(p) loop
    d := (x->>'d')::int; s := x->'s';
    if char_length(trim(x->>'n')) between 1 and 20 and d between -720 and 1440 then null; else raise exception 'bad_plan'; end if;
    if s is not null and jsonb_typeof(s) <> 'null' then
      if char_length(trim(s->>'n')) between 1 and 40 and s->>'r' in ('q','y','n','d') and char_length(s->>'h') <= 20
        and (s->>'u' = '' or (s->>'u' ~ '^https://([a-z0-9-]+\.)*naver\.(com|me)(/|$)' and char_length(s->>'u') <= 500)) then null; else raise exception 'bad_plan'; end if;
      v := v || jsonb_build_object('n', trim(x->>'n'), 'd', d, 's', jsonb_build_object('n', trim(s->>'n'), 'u', s->>'u', 'r', s->>'r', 'h', s->>'h'));
    else v := v || jsonb_build_object('n', trim(x->>'n'), 'd', d);
    end if;
  end loop;
  return v;
exception when invalid_text_representation or numeric_value_out_of_range then raise exception 'bad_plan';
end $$;

-- 만든 사람이 고르고 있는 시간, 장소, 일정. 확정한 뒤에는 일정(예약 상태)만 바꿀 수 있다.
create or replace function public.save_draft(p_id uuid, p_date date, p_start int, p_hub text, p_plan jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare m public.meetups := private.member(p_id, true);
begin
  if p_start not between 0 and 1439 or p_date not between private.today() - 1 and private.today() + 366 then raise exception 'bad_time'; end if;
  update public.meetups set plan = private.check_plan(p_plan),
    draft_date = case when confirmed_date is null then p_date else draft_date end,
    draft_start = case when confirmed_date is null then p_start else draft_start end,
    hub = case when confirmed_date is null then private.hub(p_hub) else hub end where id = m.id;
end $$;

drop function if exists public.confirm_meetup(uuid,date,int,text);
create or replace function public.confirm_meetup(p_id uuid, p_date date, p_start int, p_place text, p_hub text) returns void language plpgsql security definer set search_path = '' as $$
declare m public.meetups := private.member(p_id, true);
begin
  if p_date is null or p_start is null or p_start not between 0 and 1439
    or p_date + make_interval(mins => p_start) <= now() at time zone 'Asia/Seoul' or p_date > private.today() + 366 then raise exception 'bad_time'; end if;
  update public.meetups set confirmed_date = p_date, confirmed_start = p_start, draft_date = p_date, draft_start = p_start,
    place = nullif(trim(p_place), ''), hub = private.hub(p_hub) where id = m.id;
  insert into public.events (name, user_id, meetup_id) values ('confirm', auth.uid(), m.id);
exception when check_violation then raise exception 'bad_place';
end $$;

-- 5. 인맥과 그룹 -------------------------------------------------------------
create or replace function private.blocked(a uuid, b uuid) returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from public.blocks where (owner = a and other = b) or (owner = b and other = a))
$$;

create or replace function public.people() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v uuid := private.uid();
begin
  return jsonb_build_object(
    'contacts', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'handle', p.handle, 'rel', c.rel) order by p.name) from public.contacts c join public.profiles p on p.id = c.other where c.owner = v), '[]'::jsonb),
    'received', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'handle', p.handle) order by r.created_at) from public.requests r join public.profiles p on p.id = r.from_id where r.to_id = v), '[]'::jsonb),
    'sent', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'handle', p.handle) order by r.created_at) from public.requests r join public.profiles p on p.id = r.to_id where r.from_id = v), '[]'::jsonb),
    'blocked', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'handle', p.handle) order by p.name) from public.blocks b join public.profiles p on p.id = b.other where b.owner = v), '[]'::jsonb),
    'groups', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'members', (select coalesce(jsonb_agg(gm.user_id), '[]'::jsonb) from public.group_members gm where gm.group_id = g.id)) order by g.created_at) from public.groups g where g.owner = v), '[]'::jsonb));
end $$;

-- 아이디가 정확히 같을 때만 찾는다. 차단한 사이에서는 서로 찾을 수 없다.
create or replace function public.find_person(p_handle text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v uuid := private.uid();
begin
  return (select jsonb_build_object('id', id, 'name', name, 'handle', handle) from public.profiles where handle = lower(trim(p_handle)) and not private.blocked(v, id));
end $$;

create or replace function public.request_person(p_id uuid, p_rel text) returns void language plpgsql security definer set search_path = '' as $$
declare v uuid := private.uid();
begin
  if p_id = v or not exists (select 1 from public.profiles where id = p_id) or private.blocked(v, p_id) then raise exception 'no_person'; end if;
  if exists (select 1 from public.contacts where owner = v and other = p_id) then return; end if;
  if exists (select 1 from public.requests where from_id = p_id and to_id = v) then perform public.answer_request(p_id, true, p_rel); return; end if;
  if (select count(*) from public.requests where from_id = v) >= 50 then raise exception 'too_many_requests'; end if;
  insert into public.requests (from_id, to_id, rel) values (v, p_id, p_rel) on conflict (from_id, to_id) do update set rel = excluded.rel;
exception when check_violation or not_null_violation then raise exception 'bad_rel';
end $$;

create or replace function public.answer_request(p_id uuid, p_yes boolean, p_rel text) returns void language plpgsql security definer set search_path = '' as $$
declare v uuid := private.uid(); v_rel text;
begin
  delete from public.requests where from_id = p_id and to_id = v returning rel into v_rel;
  if v_rel is null then raise exception 'no_request'; end if;
  if p_yes is true then
    insert into public.contacts (owner, other, rel) values (p_id, v, v_rel), (v, p_id, p_rel) on conflict do nothing;
    delete from public.requests where from_id = v and to_id = p_id;
  end if;
exception when check_violation or not_null_violation then raise exception 'bad_rel';
end $$;

create or replace function public.cancel_request(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin delete from public.requests where from_id = private.uid() and to_id = p_id; end $$;

create or replace function public.set_rel(p_id uuid, p_rel text) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.contacts set rel = p_rel where owner = private.uid() and other = p_id;
exception when check_violation or not_null_violation then raise exception 'bad_rel';
end $$;

create or replace function public.remove_person(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v uuid := private.uid();
begin
  delete from public.contacts where (owner = v and other = p_id) or (owner = p_id and other = v);
  delete from public.group_members gm using public.groups g where g.id = gm.group_id and ((g.owner = v and gm.user_id = p_id) or (g.owner = p_id and gm.user_id = v));
end $$;

create or replace function public.block_person(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v uuid := private.uid();
begin
  if p_id = v or not exists (select 1 from public.profiles where id = p_id) then raise exception 'no_person'; end if;
  perform public.remove_person(p_id);
  delete from public.requests where (from_id = v and to_id = p_id) or (from_id = p_id and to_id = v);
  insert into public.blocks (owner, other) values (v, p_id) on conflict do nothing;
end $$;

create or replace function public.unblock_person(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin delete from public.blocks where owner = private.uid() and other = p_id; end $$;

create or replace function public.save_group(p_id uuid, p_name text, p_members uuid[]) returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid := private.uid(); v_id uuid := p_id;
begin
  if coalesce(cardinality(p_members), 0) not between 1 and 19 then raise exception 'bad_group'; end if;
  if exists (select 1 from unnest(p_members) x where not exists (select 1 from public.contacts c where c.owner = v and c.other = x)) then raise exception 'not_contact'; end if;
  if v_id is null then
    if (select count(*) from public.groups where owner = v) >= 50 then raise exception 'bad_group'; end if;
    insert into public.groups (owner, name) values (v, trim(p_name)) returning id into v_id;
  else
    update public.groups set name = trim(p_name) where id = v_id and owner = v;
    if not found then raise exception 'bad_group'; end if;
    delete from public.group_members where group_id = v_id;
  end if;
  insert into public.group_members (group_id, user_id) select distinct v_id, x from unnest(p_members) x;
  return v_id;
exception
  when unique_violation then raise exception 'group_taken';
  when check_violation or not_null_violation then raise exception 'bad_group';
end $$;

create or replace function public.delete_group(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin delete from public.groups where id = p_id and owner = private.uid(); end $$;

-- 6. 캘린더: 내 일정과 확정된 약속 -------------------------------------------
create or replace function public.my_calendar() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v uuid := private.uid();
begin
  return jsonb_build_object(
    'schedules', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'title', title, 'day', day, 'start', start_min, 'end', end_min, 'kind', kind)) from public.schedules where owner = v), '[]'::jsonb),
    'meetups', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'title', m.title, 'day', m.confirmed_date, 'start', m.confirmed_start, 'place', m.place, 'hub', m.hub, 'plan', m.plan,
        'people', (select jsonb_agg(f.name order by q.user_id <> m.host_id, q.joined_at) from public.participants q join public.profiles f on f.id = q.user_id where q.meetup_id = m.id and not q.declined)))
      from public.participants p join public.meetups m on m.id = p.meetup_id where p.user_id = v and not p.declined and m.confirmed_date is not null), '[]'::jsonb));
end $$;

create or replace function public.save_schedule(p_id uuid, p_title text, p_day date, p_start int, p_end int, p_kind text) returns uuid language plpgsql security definer set search_path = '' as $$
declare v uuid := private.uid(); v_id uuid := p_id;
begin
  if v_id is null then
    if (select count(*) from public.schedules where owner = v) >= 3000 then raise exception 'bad_schedule'; end if;
    insert into public.schedules (owner, title, day, start_min, end_min, kind) values (v, trim(p_title), p_day, p_start, p_end, p_kind) returning id into v_id;
  else
    update public.schedules set title = trim(p_title), day = p_day, start_min = p_start, end_min = p_end, kind = p_kind where id = v_id and owner = v;
    if not found then raise exception 'bad_schedule'; end if;
  end if;
  return v_id;
exception when check_violation or not_null_violation or numeric_value_out_of_range then raise exception 'bad_schedule';
end $$;

create or replace function public.delete_schedule(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin delete from public.schedules where id = p_id and owner = private.uid(); end $$;

-- 7. 기록과 관리자 대시보드. 합계만 돌려주고 이름이나 약속 내용은 돌려주지 않는다. --------
drop function if exists public.log_visit(text);
create or replace function public.log_visit(p_name text, p_source text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_name in ('visit','invite_open') then
    insert into public.events (name, user_id, source) values (p_name, (select id from public.profiles where id = auth.uid()),
      case when p_source in ('카카오톡','인스타그램','네이버','구글','초대 링크','직접 방문') then p_source else '기타' end);
  end if;
end $$;

create or replace function public.admin_stats(p_days int) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v uuid := private.uid(); n int := least(greatest(coalesce(p_days, 30), 1), 365); f date := private.today() - (n - 1);
begin
  if not exists (select 1 from private.admins where user_id = v) then raise exception 'admin_only'; end if;
  return (with e as (select *, (created_at at time zone 'Asia/Seoul')::date d from public.events where created_at >= (f::timestamp at time zone 'Asia/Seoul')),
    mk as (select m.id, m.confirmed_date is not null done, (select count(*) from public.participants p where p.meetup_id = m.id and not p.declined) joined,
        (select count(*) from public.participants p where p.meetup_id = m.id and not p.declined and p.answered_at is not null) answered,
        (select count(*) from public.participants p where p.meetup_id = m.id and not p.declined and p.origin is not null) origins,
        (select count(*) from public.participants p where p.meetup_id = m.id and not p.declined and p.vote is not null) votes
      from public.meetups m where (m.created_at at time zone 'Asia/Seoul')::date >= f),
    hosts as (select user_id, count(distinct d) days, count(*) c from e where name = 'create' and user_id is not null group by user_id),
    act as (select user_id, count(distinct d) days from e where user_id is not null group by user_id)
    select jsonb_build_object('users', (select count(*) from public.profiles), 'meetups', (select count(*) from public.meetups),
      'counts', (select coalesce(jsonb_object_agg(name, c), '{}'::jsonb) from (select name, count(*) c from e group by name) t),
      'daily', (select jsonb_agg(jsonb_build_object('day', g::date, 'visit', (select count(*) from e where d = g::date and name in ('visit','invite_open')),
          'signup', (select count(*) from e where d = g::date and name = 'signup'), 'create', (select count(*) from e where d = g::date and name = 'create'),
          'confirm', (select count(distinct meetup_id) from e where d = g::date and name = 'confirm')) order by g) from generate_series(f, private.today(), interval '1 day') g),
      'funnel', (select jsonb_build_array(count(*), count(*) filter (where joined > 1), count(*) filter (where answered > 1), count(*) filter (where origins > 1), count(*) filter (where votes > 0), count(*) filter (where done)) from mk),
      'invited', (select count(*) from public.participants p join mk on mk.id = p.meetup_id join public.meetups m on m.id = mk.id where p.user_id <> m.host_id),
      'finished', (select count(*) from public.participants p join mk on mk.id = p.meetup_id join public.meetups m on m.id = mk.id where p.user_id <> m.host_id and p.answered_at is not null),
      'hosts', (select count(*) from hosts), 'repeat_hosts', (select count(*) from hosts where c > 1),
      'active', (select count(*) from act), 'returning', (select count(*) from act where days > 1),
      'sources', (select coalesce(jsonb_agg(jsonb_build_object('name', s, 'n', c) order by c desc, s), '[]'::jsonb) from (select coalesce(source, '기록 전') s, count(*) c from e where name in ('visit','invite_open') group by 1) t)));
end $$;

-- 8. 실행 권한 ---------------------------------------------------------------
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function public.invite_preview(text), public.log_visit(text,text), public.me() to anon, authenticated;
grant execute on function public.save_profile(text,text,boolean), public.delete_me(), public.save_addresses(text,text),
  public.my_meetups(), public.create_meetup(text,text,text,text[],date[],uuid[]), public.join_meetup(text), public.get_meetup(uuid),
  public.save_availability(uuid,jsonb), public.decline_meetup(uuid), public.set_dates(uuid,date[]), public.set_origin(uuid,text), public.vote_place(uuid,text),
  public.save_draft(uuid,date,int,text,jsonb), public.confirm_meetup(uuid,date,int,text,text), public.reopen_meetup(uuid), public.delete_meetup(uuid),
  public.people(), public.find_person(text), public.request_person(uuid,text), public.answer_request(uuid,boolean,text), public.cancel_request(uuid),
  public.set_rel(uuid,text), public.remove_person(uuid), public.block_person(uuid), public.unblock_person(uuid), public.save_group(uuid,text,uuid[]), public.delete_group(uuid),
  public.my_calendar(), public.save_schedule(uuid,text,date,int,int,text), public.delete_schedule(uuid), public.admin_stats(int) to authenticated;

commit;
notify pgrst, 'reload schema';
