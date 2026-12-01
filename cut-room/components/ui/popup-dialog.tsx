"use client";

import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";

type Props = {
  label: string;
  onDismiss: () => void;
  children: ReactNode;
  className?: string;
  anchor?: RefObject<HTMLButtonElement | null>;
  align?: "center" | "end";
};

export function PopupDialog({ label, onDismiss, children, className = "", anchor, align = "end" }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const contents = useRef<HTMLDivElement>(null);
  const downOnBackdrop = useRef<number | null>(null);
  const upOnBackdrop = useRef(false);

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-popup-focus]")?.focus({ preventScroll: true });
    if (!anchor) return () => dialog.close();

    const place = () => {
      const trigger = anchor.current;
      const panel = contents.current;
      if (!trigger || !panel) return;
      const button = trigger.getBoundingClientRect();
      const {width, height} = panel.getBoundingClientRect();
      const left = align === "end" ? button.right - width : button.left + (button.width - width) / 2;
      const top = button.top >= height + 8 ? button.top - height - 6 : button.bottom + 6;
      panel.style.left = Math.max(8, Math.min(dialog.clientWidth - width - 8, left)) + "px";
      panel.style.top = Math.max(8, Math.min(dialog.clientHeight - height - 8, top)) + "px";
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(dialog);
    observer.observe(contents.current!);
    window.addEventListener("scroll", place, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", place, true);
      dialog.close();
    };
  }, [anchor, align]);

  return (
    <dialog
      aria-label={label}
      className={`fixed inset-0 m-0 h-full max-h-none w-full max-w-none border-0 text-inherit backdrop:bg-transparent ${anchor ? "bg-transparent p-0" : className}`}
      onCancel={event => { event.preventDefault(); onDismiss(); }}
      onPointerDown={event => {
        downOnBackdrop.current = event.isPrimary && event.button === 0 && event.target === event.currentTarget ? event.pointerId : null;
        upOnBackdrop.current = false;
      }}
      onPointerUp={event => {
        const dialog = event.currentTarget;
        upOnBackdrop.current = event.pointerId === downOnBackdrop.current && event.target === dialog
          && dialog.ownerDocument.elementFromPoint(event.clientX, event.clientY) === dialog;
      }}
      onPointerCancel={() => { downOnBackdrop.current = null; upOnBackdrop.current = false; }}
      onClick={event => {
        if (upOnBackdrop.current && event.target === event.currentTarget) onDismiss();
        upOnBackdrop.current = false;
      }}
      ref={ref}
    >
      {anchor
        ? <div className="fixed w-max max-w-[calc(100%-1rem)] max-h-[calc(100%-1rem)] overflow-auto" ref={contents}>{children}</div>
        : children}
    </dialog>
  );
}
