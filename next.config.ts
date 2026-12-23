import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        // 초대 링크 주소가 다른 사이트로 새어 나가지 않게 한다.
        { key: "Referrer-Policy", value: "no-referrer" },
      ],
    }];
  },
};
export default config;
