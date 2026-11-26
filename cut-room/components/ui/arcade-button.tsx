import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "quiet";

const styles: Record<Variant, string> = {
  primary:
    "border-[#eab183] bg-[#eab183] text-[#181715] hover:bg-[#f4c59e] hover:border-[#f4c59e] shadow-[4px_4px_0_#8e684e]",
  secondary:
    "border-[#cb9973]/60 bg-[#cb9973]/15 text-[#e1c5a5] hover:border-[#eab183] hover:text-[#eab183] shadow-[4px_4px_0_#171614]",
  quiet: "border-white/10 bg-white/[.03] text-white/60 hover:bg-white/[.07] hover:text-white hover:border-white/20",
};

const shared =
  "pixel-edge inline-flex min-h-11 items-center justify-center border px-5 py-3 text-xs font-black uppercase tracking-[0.12em] transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45";

export function ArcadeButton({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button className={`${shared} ${styles[variant]} ${className}`} {...props} />;
}

export function ArcadeLink({
  href,
  children,
  variant = "primary",
  className = "",
}: {
  href: string;
  children: ReactNode;
  variant?: Variant;
  className?: string;
}) {
  return (
    <Link href={href} className={`${shared} ${styles[variant]} ${className}`}>
      {children}
    </Link>
  );
}
