import type { ReactNode } from "react";

export const Label = ({ side, dot, children }: { side: "left" | "right"; dot?: boolean; children: ReactNode }) => <span className={`label ${side}`}>{dot && <i />}{children}</span>;

export const Ribbon = ({ items }: { items: string[] }) => <ol className="ribbon">{items.map((t, i) => <li key={t} className={`r${i}`}>{t}</li>)}</ol>;

export function Head({ title, one, two, touch }: { title: string; one: string; two: string[]; touch?: string }) {
  return <header className="head"><h1>{title}<i aria-hidden /></h1><div><p>{one}</p><p className={touch ? "mint mouse" : "mint"}>{two.map((t, i) => <span key={t}>{i > 0 && <em> · </em>}{t}</span>)}</p>{touch && <p className="mint touch">{touch}</p>}</div></header>;
}

const smile = <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round"><path d="M32 52q7-9 14 0" /><path d="M54 52q7-9 14 0" /></g>;
/** The little smiling shapes, here as our own set: drop, sugar cube, tablet, capsule, clover, dot. */
export const Friends = () => (
  <div className="friends" aria-hidden>
    {[["#62c6d2", <path key="a" d="M50 6C70 34 84 48 84 64a34 32 0 0 1-68 0C16 48 30 34 50 6z" />], ["#e8c063", <rect key="b" x="16" y="16" width="68" height="68" rx="14" />], ["#a57fe6", <path key="c" d="M50 14a19 19 0 0 1 33 14 20 20 0 0 1 2 36 20 20 0 0 1-35 20 20 20 0 0 1-35-20 20 20 0 0 1 2-36 19 19 0 0 1 33-14z" />],
      ["#7a94ff", <circle key="d" cx="50" cy="50" r="36" />], ["#f2946b", <rect key="e" x="8" y="24" width="84" height="52" rx="26" />], ["#7ae08c", <ellipse key="f" cx="50" cy="50" rx="42" ry="33" />]].map(([c, s], i) => <svg key={i} viewBox="0 0 100 100" fill={c as string}>{s}{smile}</svg>)}
  </div>
);
