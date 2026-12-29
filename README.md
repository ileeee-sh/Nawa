# Nawa

만날 날짜와 시간을 함께 정하는 웹서비스. Next.js(화면) + Supabase(로그인, 데이터베이스).

## 지금 되는 것

- 카카오·구글 로그인, 이름과 아이디, 집·직장 저장, 탈퇴
- 약속 만들기: 목적, 함께할 사람·그룹, 후보 날짜 최대 10일, 희망 지역(구·시까지)
- 시간: 날짜별 가능한 시간, 겹치는 시간 추천, 직접 정하기, 내 일정과 겹치면 알림
- 역 고르기: 전국 지하철역과 지하철이 없는 주요 도시를 이름·초성·노선·지역으로 검색하거나, 카카오 지도에 핀을 찍어 가까운 역을 고른다
- 위치: 버스정류장을 검색하거나, 주소를 찾아 지도에 핀을 찍고 이름을 붙여 저장한다. 카카오 검색 결과(이름·주소·좌표)는 약관상 저장할 수 없어 화면에만 보여준다
- 함께 정하기: 참여자 누구나 시간과 장소를 제안하고, 시각·가게·위치를 넣은 자기 추천 일정을 올리고, 투표한다. 만든 사람이 골라 담거나 더해서 확정한다. 일정은 시각 없이 순서만 정할 수도 있다. 확정한 뒤에는 모두가 동의해야 바뀐다
- 이동 방법: 출발지에서 만나는 곳, 일정 장소 사이를 구간마다 안내한다
- 가입: 개인정보 수집·이용 동의 체크, 만 14세 이상 확인, 동의자 성명을 모두 채워야 가입된다(데이터베이스에서도 확인)
- 장소: 가장 오래 걸리는 사람 기준 3곳 추천, 투표. 남의 출발지는 보이지 않고 이동 시간만 보인다
- 일정과 가게: 목적별 일정 추천, 문장으로 조건 찾기, 네이버 지도 연결, 예약 상태
- 날씨: 10일 안의 예보와 실내·피크닉 안내 (기상청)
- 인맥, 그룹, 차단, 캘린더(연·월·일), 구글 캘린더에 추가
- 관리자 대시보드(`/admin`)

## 기능명세서와 다른 점

- 기상청 인증키가 없거나 연결이 안 될 때는 Open-Meteo 날씨를 대신 보여준다.
- 가게는 네이버 검색 API 대신 네이버 지도 검색 링크로 연결한다. API 키를 받으면 앱 안에 목록을 보여줄 수 있다.
- 이동 시간은 역 사이 거리와 노선별 속도로 계산한 어림값이다(`data/network.json`). 길찾기 API를 고르면 바꾼다.
- 약속이 바뀌어도 자동 알림은 가지 않는다. 확정 화면의 "확정된 약속 알리기"로 직접 보낸다.

## 관리자 되기

Supabase SQL Editor에서 `내아이디`를 바꿔 실행하면 마이홈에 대시보드가 나타난다.

```sql
insert into private.admins select id from public.profiles where handle = '내아이디';
```

## 인터넷에 공개하기

### 1. Supabase 만들기

1. [supabase.com](https://supabase.com)에서 프로젝트를 만든다. 지역은 Seoul을 고른다.
2. **SQL Editor**에 `supabase/schema.sql` 내용을 전부 붙여 넣고 **Run**을 누른다(처음 한 번만). 이어서 `supabase/003_full.sql`, `supabase/004_update.sql`, `supabase/005_update.sql`을 차례로 실행한다. 005는 다시 실행해도 되지만, 005를 실행한 뒤에는 앞의 파일을 다시 실행하지 않는다.
3. 프로젝트의 **Connect** 창에서 Project URL을, **Settings > API Keys**에서 **Publishable key**를 복사해 둔다. **Secret key는 쓰지 않는다. 누구에게도 보내지 않는다.**

### 2. GitHub에 올리기

1. [github.com](https://github.com)에서 비공개(Private) 저장소를 만든다.
2. 이 폴더의 파일을 올린다. `node_modules`, `.next`, `.env.local`은 올리지 않는다(`.gitignore`에 이미 적혀 있다).

### 3. Vercel에 배포하기

1. [vercel.com](https://vercel.com)에서 방금 만든 저장소를 가져온다(Import).
2. **Environment Variables**에 아래 일곱 가지를 넣는다.

| 이름 | 값 |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key |
| `NEXT_PUBLIC_CONTACT_EMAIL` | 개인정보 문의를 받을 이메일 |
| `NEXT_PUBLIC_KAKAO_MAP_KEY` | 카카오 JavaScript 키 (7번) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | 구글 OAuth 클라이언트 ID (6번) |
| `KAKAO_REST_KEY` | 카카오 REST API 키, 비밀 값 (8번) |
| `KMA_SERVICE_KEY` | 공공데이터포털 일반 인증키 (단기예보·중기예보 활용신청 필요) |

3. **Deploy**를 누르면 `https://….vercel.app` 주소가 생긴다.

### 4. 돌아올 주소 등록하기

Supabase **Authentication > URL Configuration**에서

- **Site URL**: 위에서 생긴 주소
- **Redirect URLs**: `https://내주소.vercel.app/auth` 와 `http://localhost:3000/auth`

### 5. 카카오 로그인 켜기

1. [카카오 개발자](https://developers.kakao.com)에서 앱을 만든다.
2. **앱 설정 > 앱 > 플랫폼 키**의 REST API 키를 누르고, 카카오 로그인 Redirect URI에 `https://<프로젝트>.supabase.co/auth/v1/callback`을 넣는다. 같은 화면의 카카오 로그인 Client Secret도 켜고 복사한다.
3. **제품 설정 > 카카오 로그인 > 일반**에서 사용 상태를 ON으로 바꾼다.
4. **동의항목**에서 닉네임과 프로필 사진을 설정한다. 이메일은 비즈 앱으로 전환해야 받을 수 있다.
5. Supabase **Authentication > Sign In / Providers > Kakao**에 REST API 키(Client ID)와 Client Secret을 넣고 켠다. 이메일을 받지 않으면 **Allow users without an email**도 켠다.

로그인할 때 동의항목 오류가 나오면 4번 설정을 다시 확인한다.

### 6. 구글 로그인 켜기

1. [Google Cloud Console](https://console.cloud.google.com)에서 OAuth 클라이언트(웹 애플리케이션)를 만든다.
2. 승인된 리디렉션 URI에 `https://내주소.vercel.app/auth/google`과 `http://localhost:3000/auth/google`을 넣는다. 이 주소로 바로 돌아오기 때문에 구글 화면에 Supabase 주소가 나오지 않는다. `https://<프로젝트>.supabase.co/auth/v1/callback`도 예비로 넣어둔다.
3. Supabase **Providers > Google**에 Client ID와 Client Secret을 넣고 켠다.

4. 같은 Client ID를 `NEXT_PUBLIC_GOOGLE_CLIENT_ID`에 넣는다. 비워두면 Supabase 주소를 거치는 방식으로 로그인한다.

구글 화면에 사이트 주소 대신 "Nawa"를 보여주려면 Google Cloud의 브랜드 인증을 따로 받아야 한다.

### 7. 카카오 지도 켜기

1. 카카오 개발자의 같은 앱에서 **제품 설정 > 카카오맵**의 사용 설정을 ON으로 바꾼다.
2. **앱 설정 > 앱 > 플랫폼 키**의 JavaScript 키를 누르고 JavaScript SDK 도메인에 `https://내주소.vercel.app`과 `http://localhost:3000`을 넣는다.
3. JavaScript 키를 `NEXT_PUBLIC_KAKAO_MAP_KEY`에 넣는다. 비워두면 지도 버튼이 숨겨진다.

### 8. 버스 번호가 나오는 상세 경로 켜기

1. 카카오 개발자의 같은 앱에서 카카오맵이 ON인지 확인한다(7번).
2. **앱 설정 > 앱 > 플랫폼 키**의 REST API 키를 Vercel의 `KAKAO_REST_KEY`에 넣는다. 카카오맵 대중교통 경로 조회는 하루 1,000건까지 무료다.
3. 비워두면 도보·지하철 어림 경로와 카카오맵 길찾기 링크만 보인다.

카카오 하나만 먼저 켜도 된다. 그동안 구글 버튼은 오류가 나므로, 친구에게 보내기 전에 둘 다 확인한다.

## 내 컴퓨터에서 실행하기

[Node.js](https://nodejs.org) 22 이상이 필요하다.

```bash
npm install
cp .env.example .env.local   # 파일을 열어 값을 채운다
npm run dev                  # http://localhost:3000
```

`npm test`는 시간·장소·날씨·가게 계산을, `npm run typecheck`는 코드 오류를 확인한다.

## 구조

| 위치 | 내용 |
| --- | --- |
| `app/` | 화면. `new` 약속 만들기, `i/[token]` 초대장, `m/[id]` 약속 방, `people` 인맥·그룹, `calendar`, `me` 마이홈, `admin` |
| `components/` | 화면 조각. `room/`에 시간·장소·일정·확정 단계가 있다 |
| `lib/` | `time` 겹치는 시간, `stations`·`places` 역과 검색, `policy` 동의서 항목, `google` 구글 로그인, `kakao` 지도, `geo` 위치, `route` 도보·지하철 경로 계산, `transit` 상세 경로, `stops` 버스정류장 검색, `weather` 날씨, `shops` 가게 조건, `plan` 일정 |
| `lib/api.ts` | 데이터베이스 함수 호출과 오류 문구 |
| `supabase/` | 테이블과 함수, 접근 권한. `schema.sql`, `003_full.sql`, `004_update.sql`, `005_update.sql` 순서 |
| `data/` | 역·노선·역 사이 시간과 출처. 새 역이 생기면 `network.json`을 고치고 `node scripts/stations.mjs`를 실행한 뒤 `005_update.sql`을 다시 실행한다 |

브라우저는 테이블을 직접 읽거나 쓸 수 없고 `supabase/`의 함수만 부른다. 함수가 매번 로그인한 사람과 권한을 확인한다. 새 기능도 같은 방식으로 추가한다.

## 개인정보 동의서를 고칠 때

`lib/policy.ts`의 항목과 `POLICY` 날짜, `005_update.sql`의 `private.policy()` 날짜를 함께 바꾸면 모든 유저가 다음에 들어올 때 다시 동의한다.

## 공개 전에 확인할 것

- [ ] 친구와 휴대폰 두 대로 로그인부터 확정까지 해보기 (카카오톡에서 링크 열기 포함)
- [ ] `app/privacy/page.tsx`의 개인정보처리방침이 실제와 맞는지 확인하고 운영자 이름 넣기
- [ ] 카카오에서 연결을 끊은 회원의 정보를 지우는 웹훅 만들기
- [ ] "NAWA", "나와" 상표와 도메인 확인
