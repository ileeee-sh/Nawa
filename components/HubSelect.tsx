import { PLACES } from "@/lib/hubs";
import { hubName, hubsOf } from "@/lib/places";
/** 전국의 역과 도시에서 하나를 고른다. */
export default function HubSelect({ id, value, onChange, empty = "골라주세요", disabled }: { id: string; value: string; onChange: (v: string) => void; empty?: string; disabled?: boolean }) {
  return (
    <select className="in" id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
      <option value="">{empty}</option>
      {Object.keys(PLACES).map((k) => <optgroup key={k} label={k}>{hubsOf(k).map((h) => <option key={h} value={h}>{hubName(h)}</option>)}</optgroup>)}
    </select>
  );
}
