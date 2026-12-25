import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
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
