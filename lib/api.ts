"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Loc, Spot } from "./geo";
import type { Item } from "./plan";
import { POLICY } from "./policy";
import type { Person, Range } from "./time";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export { configured } from "./env";

let client: SupabaseClient | null = null;
export function supabase() {
  if (!url || !anon) throw new Error("not_configured");
  return (client ??= createClient(url, anon, { auth: { flowType: "pkce" } }));
}

export type Profile = { id: string; handle: string; name: string; home: string | null; work: string | null; home_spot: Spot | null; work_spot: Spot | null; admin: boolean; requests: number; consent: boolean };
export type MeetupRow = { id: string; title: string; purpose: string; is_host: boolean; host: string; dates: string[]; confirmed_date: string | null; confirmed_start: number | null; place: string | null; hub: string | null; spot: Spot | null; answered: boolean; people: number; ask: boolean };
export type Member = Person & { has_origin: boolean };
/** 함께 올린 제안. kind가 plan이면 그 사람의 추천 일정이고, start는 일정 시각을 세는 기준. votes는 표를 준 사람의 id */
export type Proposal = { id: string; kind: "time" | "place" | "plan"; key: string; by: string | null; mine: boolean; day: string | null; start: number | null; hub: string | null; spot: Spot | null; plan: Item[] | null; votes: string[]; trips: Record<string, number> | null };
export type Change = { by: string; mine: boolean; day: string; start: number; hub: string | null; spot: Spot | null; place: string | null; no_by: string | null; late: boolean; yes: string[] };
export type Place = { hub: string; max: number; trips: Record<string, number> };
export type Meetup = Omit<MeetupRow, "people" | "answered" | "host" | "ask"> & {
  regions: string[]; invite_token: string; me: string; people: Member[];
  draft_date: string | null; draft_start: number | null; plan: Item[] | null; rev: number; my_origin: string | null; my_origin_spot: Spot | null; my_trip: number | null; places: Place[]; proposals: Proposal[]; change: Change | null;
};
export type Human = { id: string; name: string; handle: string };
export type Contact = Human & { rel: string };
export type Group = { id: string; name: string; members: string[] };
export type People = { contacts: Contact[]; received: Human[]; sent: Human[]; blocked: Human[]; groups: Group[] };
export type Schedule = { id: string; title: string; day: string; start: number; end: number; kind: string };
export type CalendarMeetup = { id: string; title: string; day: string; start: number; place: string | null; hub: string | null; spot: Spot | null; plan: Item[] | null; people: string[] };
export type MyCalendar = { schedules: Schedule[]; meetups: CalendarMeetup[] };
export type Stats = {
  users: number; meetups: number; counts: Record<string, number>; funnel: number[]; invited: number; finished: number; hosts: number; repeat_hosts: number; active: number; returning: number;
  daily: { day: string; visit: number; signup: number; create: number; confirm: number }[]; sources: { name: string; n: number }[];
};
export type Preview = { title: string; purpose: string; host: string; dates: string[]; confirmed: boolean; people: number; meetup_id: string | null };

const MSG: Record<string, string> = {
  login_required: "로그인이 필요해요.",
  profile_required: "이름과 아이디를 먼저 정해주세요.",
  consent_required: "개인정보 수집·이용 동의가 필요해요. 새로고침한 뒤 동의서를 확인해주세요.",
  old_policy: "동의서가 바뀌었어요. 새로고침한 뒤 다시 확인해주세요.",
  bad_signer: "동의자 성명을 2~20자로 적어주세요.",
  handle_taken: "이미 쓰고 있는 아이디예요. 다른 아이디를 적어주세요.",
  bad_profile: "아이디는 영어 소문자, 숫자, 밑줄, 마침표로 3~20자, 이름은 20자까지 쓸 수 있어요.",
  bad_dates: "오늘부터 1년 안의 날짜를 1~10일 골라주세요.",
  bad_meetup: "약속 이름은 1~30자로 적어주세요.",
  bad_time: "시간을 다시 확인해주세요. 지난 시각은 고를 수 없어요.",
  bad_place: "장소는 60자까지 적을 수 있어요.",
  not_found: "약속을 찾을 수 없어요. 삭제됐거나 링크가 잘못됐을 수 있어요.",
  host_only: "약속을 만든 사람만 할 수 있어요.",
  host_cannot_leave: "약속을 만든 사람은 나갈 수 없어요. 대신 약속을 삭제할 수 있어요.",
  already_confirmed: "이미 확정된 약속이라 바꿀 수 없어요.",
  too_many: "오늘 만들 수 있는 약속 수를 넘었어요. 내일 다시 만들어주세요.",
  bad_hub: "목록에 있는 곳을 골라주세요.",
  bad_spot: "위치 이름은 40자까지 적을 수 있고, 국내 위치만 고를 수 있어요.",
  too_many_proposals: "제안은 종류마다 10개까지 올릴 수 있어요.",
  no_proposal: "이미 지워진 제안이에요.",
  not_confirmed: "아직 확정되지 않은 약속이에요.",
  same_plan: "지금 약속과 똑같아요. 시간이나 장소를 바꿔주세요.",
  change_open: "이미 진행 중인 변경 요청이 있어요. 먼저 답해주세요.",
  no_change: "이미 끝났거나 취소된 요청이에요.",
  bad_plan: "일정을 저장하지 못했어요. 일정은 10개까지, 이름은 20자까지 적을 수 있어요.",
  plan_moved: "다른 화면에서 일정을 이미 고쳤어요. 새로 불러왔으니 확인하고 다시 고쳐주세요.",
  not_contact: "인맥에 있는 사람만 넣을 수 있어요.",
  no_person: "이 사람을 찾을 수 없어요.",
  no_request: "이미 처리됐거나 취소된 요청이에요.",
  too_many_requests: "보낸 요청이 너무 많아요. 답을 기다리는 요청을 정리해주세요.",
  bad_rel: "관계를 다시 골라주세요.",
  bad_group: "그룹 이름은 20자까지, 멤버는 1~19명까지 넣을 수 있어요.",
  group_taken: "같은 이름의 그룹이 있어요.",
  bad_schedule: "일정 이름과 시작·끝 시각을 확인해주세요.",
  admin_only: "관리자만 볼 수 있어요.",
  full: "한 약속에는 20명까지 참여할 수 있어요.",
};

export class ApiError extends Error {
  constructor(public code: string) { super(MSG[code] ?? "연결이 원활하지 않아요. 잠시 뒤에 다시 해주세요."); }
}

async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase().rpc(name, args);
  if (error) throw new ApiError(error.code === "22P02" ? "not_found" : error.message);
  return data as T;
}

export const RELATIONS = ["친구", "연인", "가족", "직장", "기타"];
export type Draft = { date: string | null; start: number | null; hub: string | null; spot: Spot | null; plan: Item[] | null };

/** 어디서 들어왔는지 (대시보드의 유입 경로) */
function source(name: string) {
  const ua = navigator.userAgent, r = document.referrer;
  if (/KAKAOTALK/i.test(ua)) return "카카오톡";
  if (/Instagram/i.test(ua) || /instagram\./.test(r)) return "인스타그램";
  if (/naver\./.test(r)) return "네이버";
  if (/google\./.test(r)) return "구글";
  return name === "invite_open" ? "초대 링크" : "직접 방문";
}

export const api = {
  me: () => rpc<Profile | null>("me"),
  signUp: (handle: string, name: string, agree: boolean, age: boolean, signer: string) => rpc<Profile>("sign_up", { p_handle: handle, p_name: name, p_agree: agree, p_age: age, p_signer: signer, p_version: POLICY }),
  agree: (agree: boolean, age: boolean, signer: string) => rpc<void>("agree", { p_agree: agree, p_age: age, p_signer: signer, p_version: POLICY }),
  saveProfile: (handle: string, name: string) => rpc<void>("save_profile", { p_handle: handle, p_name: name }),
  deleteMe: () => rpc<void>("delete_me"),
  list: () => rpc<MeetupRow[]>("my_meetups"),
  create: (title: string, purpose: string, regions: string[], dates: string[], people: string[]) =>
    rpc<string>("create_meetup", { p_title: title, p_purpose: purpose, p_regions: regions, p_dates: dates, p_people: people }),
  preview: (token: string) => rpc<Preview | null>("invite_preview", { p_token: token }),
  join: (token: string) => rpc<string>("join_meetup", { p_token: token }),
  get: (id: string) => rpc<Meetup>("get_meetup", { p_id: id }),
  answer: (id: string, days: Record<string, Range>) => rpc<void>("save_availability", { p_id: id, p_days: days }),
  decline: (id: string) => rpc<void>("decline_meetup", { p_id: id }),
  setDates: (id: string, dates: string[]) => rpc<void>("set_dates", { p_id: id, p_dates: dates }),
  setOrigin: (id: string, l: Loc) => rpc<void>("set_origin", { p_id: id, p_hub: l.hub, p_spot: l.spot }),
  propose: (id: string, kind: Proposal["kind"], v: { day?: string; start?: number; loc?: Loc; plan?: Item[] }) =>
    rpc<void>("propose", { p_id: id, p_kind: kind, p_day: v.day ?? null, p_start: v.start ?? null, p_hub: v.loc?.hub ?? null, p_spot: v.loc?.spot ?? null, p_plan: v.plan ?? null }),
  vote: (id: string, proposal: string, on: boolean) => rpc<void>("vote", { p_id: id, p_proposal: proposal, p_on: on }),
  removeProposal: (id: string, proposal: string) => rpc<void>("remove_proposal", { p_id: id, p_proposal: proposal }),
  /** 바꾼 것만 보낸다. rev는 내가 보고 있는 일정의 번호 */
  editDraft: (id: string, d: Partial<Draft>, rev: number) => rpc<number>("edit_draft", { p_id: id, p_set: d, p_rev: rev }),
  confirm: (id: string, date: string, start: number, place: string, l: Loc) => rpc<void>("confirm_meetup", { p_id: id, p_date: date, p_start: start, p_place: place, p_hub: l.hub, p_spot: l.spot }),
  requestChange: (id: string, date: string, start: number, place: string, l: Loc) => rpc<void>("request_change", { p_id: id, p_date: date, p_start: start, p_place: place, p_hub: l.hub, p_spot: l.spot }),
  answerChange: (id: string, yes: boolean, c: Change) => rpc<void>("answer_change", { p_id: id, p_yes: yes, p_day: c.day, p_start: c.start }),
  cancelChange: (id: string) => rpc<void>("cancel_change", { p_id: id }),
  remove: (id: string) => rpc<void>("delete_meetup", { p_id: id }),
  addresses: (home: Loc, work: Loc) => rpc<void>("save_addresses", { p_home: home.hub, p_work: work.hub, p_home_spot: home.spot, p_work_spot: work.spot }),
  people: () => rpc<People>("people"),
  find: (handle: string) => rpc<Human | null>("find_person", { p_handle: handle }),
  request: (id: string, rel: string) => rpc<void>("request_person", { p_id: id, p_rel: rel }),
  answerRequest: (id: string, yes: boolean, rel = "친구") => rpc<void>("answer_request", { p_id: id, p_yes: yes, p_rel: rel }),
  cancelRequest: (id: string) => rpc<void>("cancel_request", { p_id: id }),
  setRel: (id: string, rel: string) => rpc<void>("set_rel", { p_id: id, p_rel: rel }),
  removePerson: (id: string) => rpc<void>("remove_person", { p_id: id }),
  block: (id: string) => rpc<void>("block_person", { p_id: id }),
  unblock: (id: string) => rpc<void>("unblock_person", { p_id: id }),
  saveGroup: (id: string | null, name: string, members: string[]) => rpc<string>("save_group", { p_id: id, p_name: name, p_members: members }),
  deleteGroup: (id: string) => rpc<void>("delete_group", { p_id: id }),
  calendar: () => rpc<MyCalendar>("my_calendar"),
  saveSchedule: (id: string | null, s: Omit<Schedule, "id">) => rpc<string>("save_schedule", { p_id: id, p_title: s.title, p_day: s.day, p_start: s.start, p_end: s.end, p_kind: s.kind }),
  deleteSchedule: (id: string) => rpc<void>("delete_schedule", { p_id: id }),
  stats: (days: number) => rpc<Stats>("admin_stats", { p_days: days }),
  visit: (name: "visit" | "invite_open") => rpc<void>("log_visit", { p_name: name, p_source: source(name) }).catch(() => {}),
};
