import type { Row } from "@/lib/policy";
export default function PolicyTable({ rows, label }: { rows: Row[]; label: string }) {
  return (
    <div className="policy" role="list" aria-label={label}>{rows.map((r) => (
      <dl role="listitem" key={r.when}><dt>구분</dt><dd><b>{r.when}</b></dd><dt>수집 항목</dt><dd>{r.items}</dd><dt>이용 목적</dt><dd>{r.why}</dd><dt>보유 기간</dt><dd>{r.keep}</dd></dl>
    ))}</div>
  );
}
