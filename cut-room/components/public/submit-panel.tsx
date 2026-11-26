"use client";

import { ArcadeButton } from "@/components/ui/arcade-button";

export function SubmitPanel({
  disabled,
  expired,
  onRequestSubmit,
  submitted,
}: {
  disabled: boolean;
  expired: boolean;
  onRequestSubmit: () => void;
  submitted: boolean;
}) {
  if (submitted) return null;

  return (
    <div className="fixed bottom-4 right-4 z-30 hidden rounded-[22px] border border-white/10 bg-[#27251f]/95 p-3 shadow-[0_18px_45px_rgba(0,0,0,.45)] backdrop-blur xl:block">
      {expired ? <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-alert">Timer expired</p> : null}
      <ArcadeButton disabled={disabled} onClick={onRequestSubmit} type="button">
        Submit meme
      </ArcadeButton>
    </div>
  );
}
