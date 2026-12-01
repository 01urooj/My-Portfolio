import type { ReactNode } from "react";

export default function PageHeader({ index, label, title, children }: { index: string; label: string; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="page-header reveal">
      <div className="eyebrow"><span className="eyebrow-line" />{index} <i>/</i> {label}</div>
      <h1>{title}</h1>
      {children && <p className="lead">{children}</p>}
    </header>
  );
}
