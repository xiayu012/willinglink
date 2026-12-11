"use client";

import styles from "./home.module.css";

// 2026-12-11 jimmy：草稿里要用户填什么、在哪填，要显眼；而且不填也能直接发。
// 所以要填的东西都放在这个醒目的框里，信由它们生成：填了就写进去，没填的整句省掉，信里不留 [方括号]。
export type Field = { key: string; label: string; multiline?: boolean; type?: string };

export function FillIn({ fields, values, onChange, title = "Fill in (anything left blank is simply left out)" }: {
  fields: Field[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  title?: string;
}) {
  return (
    <fieldset className={styles.fillIn}>
      <legend>{title}</legend>
      {fields.map((f) => (
        <label key={f.key}>
          <span>{f.label}</span>
          {f.multiline ? (
            <textarea rows={3} value={values[f.key] ?? ""} onChange={(e) => onChange(f.key, e.target.value)} />
          ) : (
            <input type={f.type || "text"} value={values[f.key] ?? ""} onChange={(e) => onChange(f.key, e.target.value)} />
          )}
        </label>
      ))}
    </fieldset>
  );
}
