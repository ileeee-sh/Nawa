"use client";
import { useEffect, useRef } from "react";
/** 아래에서 올라오는 창. 뒤로 가기 대신 닫기, Esc, 바깥 누르기로 닫는다. */
export default function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = ""; }; }, []);
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="sheet"><div className="mon"><h2 style={{ margin: 0 }}>{title}</h2><button type="button" className="x" aria-label="닫기" onClick={onClose}>×</button></div>{children}</div>
    </dialog>
  );
}
