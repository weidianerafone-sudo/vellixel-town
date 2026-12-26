import { useEffect, useRef } from "react";
import { tr } from "../i18n";
import css from "./hud.module.css";

export interface Question {
  title: string;
  text: string;
  answers: { label: string; act: () => void; disabled?: boolean }[];
}

/** A question that has to be answered before anything is taken away. */
export default function Ask({ q, close }: { q: Question; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
  }, []);
  return (
    <dialog ref={ref} className={css.ask} aria-labelledby="ask-title" onClose={close} onClick={(e) => e.target === ref.current && ref.current.close()}>
      <div>
        <h2 id="ask-title">{q.title}</h2>
        <p>{q.text}</p>
        {q.answers.map((a) => (
          <button key={a.label} type="button" className={css.danger} disabled={a.disabled} onClick={() => (a.act(), ref.current!.close())}>
            {a.label}
          </button>
        ))}
        <button type="button" autoFocus onClick={() => ref.current!.close()}>{tr("Cancel")}</button>
      </div>
    </dialog>
  );
}
