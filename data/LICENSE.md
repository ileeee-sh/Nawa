# 역 자료의 출처

- 수도권: © OpenStreetMap contributors, [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). npm 패키지 korea-mcp 0.1.0의 `subway.json`(2026-10-14)을 고쳐 썼다.
- 부산·대구·대전·광주: KRIC 철도산업정보센터의 공개 자료를 정리한 [snu_visual](https://github.com/hyun2l/snu_visual)의 역 순서와 좌표.
- 양산선, 동해선 북울산역, GTX-A 성남역, 지하철이 없는 도시, 역 사이 시간은 직접 더하거나 계산했다.

`network.json`과 여기서 만든 `lib/stations.ts`를 따로 배포할 때는 같은 라이선스(ODbL)를 따라야 하고, 화면에 "© OpenStreetMap contributors"를 표시해야 한다.

`stops.txt.gz`: 국토교통부 「전국 버스정류장 위치정보」(2026-11-09, 227,102곳, 이용허락범위 제한 없음)를 정리한 [bus-stop](https://github.com/psy88620/bus-stop)의 자료. 150m 안에서 이름이 같은 정류장(길 양쪽)은 하나로 합쳐 124,524곳이다.
