import type { CSSProperties, ReactNode } from "react";

export function Panel({
  label,
  children,
  className = "",
  style,
}: {
  label?: string;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <section className={`machine-panel p-4 sm:p-5 ${className}`} style={style}>
      {label ? <p className="machine-label mb-4">{label}</p> : null}
      {children}
    </section>
  );
}

export function StatusLamp({
  label,
  active = false,
}: {
  label: string;
  active?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-muted">
      <span
        className={`size-2 rounded-full ${active ? "bg-monitor shadow-[0_0_8px_#eab183]" : "bg-white/20"}`}
      />
      {label}
    </span>
  );
}
