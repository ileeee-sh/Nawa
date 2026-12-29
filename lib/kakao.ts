"use client";
/** 카카오 지도 불러오기. 키가 없으면 지도 버튼을 보여주지 않는다. */
export const mapKey = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY?.trim();
let loading: Promise<any> | null = null;
export function kakaoMaps(): Promise<any> {
  return (loading ??= new Promise<any>((done, fail) => {
    const s = document.createElement("script"), stop = () => { s.remove(); loading = null; fail(new Error("map")); }, t = setTimeout(stop, 10000);
    s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(mapKey!)}&libraries=services&autoload=false`;
    s.referrerPolicy = "strict-origin";
    s.onerror = () => { clearTimeout(t); stop(); };
    s.onload = () => { const m = (window as any).kakao?.maps; if (!m) { clearTimeout(t); return stop(); } m.load(() => { clearTimeout(t); done(m); }); };
    document.head.append(s);
  }));
}
