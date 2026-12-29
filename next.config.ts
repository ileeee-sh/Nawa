import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // 상세 경로 키가 있는지만 화면에 알려준다. 키 자체는 서버에만 있다.
  env: { NEXT_PUBLIC_TRANSIT: process.env.KAKAO_REST_KEY?.trim() ? "1" : "" },
  // 버스정류장 자료를 서버 기능과 함께 배포한다.
  outputFileTracingIncludes: { "/api/stops": ["./data/stops.txt.gz"] },
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        // 초대 링크 주소가 다른 사이트로 새어 나가지 않게 사이트 이름만 보낸다. 카카오 지도가 사이트 이름을 확인하므로 no-referrer로 바꾸면 지도가 열리지 않는다.
        { key: "Referrer-Policy", value: "strict-origin" },
      ],
    }];
  },
};
export default config;
