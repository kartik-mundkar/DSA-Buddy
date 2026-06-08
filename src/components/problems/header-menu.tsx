"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

const MENU_WIDTH = 184;
const OPEN_EVENT = "dsaprep:headermenu-open";

// Reusable popover shell for an interactive table-column header.
// Handles: open on hover + click, single-open coordination, dismissal
// (outside click / Escape / scroll / resize), and portal positioning so the
// menu isn't clipped by the table's overflow container.
export function HeaderMenu({
  label,
  title,
  align = "left",
  indicator,
  children,
}: {
  label: string;
  title?: string;
  align?: "left" | "right";
  indicator?: React.ReactNode;
  children: (close: () => void) => React.ReactNode;
}) {
  const id = useId();
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  function cancelClose() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }
  function scheduleClose() {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), 150);
  }
  function close() {
    cancelClose();
    setOpen(false);
  }
  function openMenu() {
    cancelClose();
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    const left =
      align === "right" ? Math.max(8, r.right - MENU_WIDTH) : Math.max(8, r.left);
    setPos({ top: r.bottom + 4, left });
    setOpen(true);
    window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: id }));
  }

  // Close when another header menu opens.
  useEffect(() => {
    function onOther(e: Event) {
      if ((e as CustomEvent).detail !== id) close();
    }
    window.addEventListener(OPEN_EVENT, onOther);
    return () => window.removeEventListener(OPEN_EVENT, onOther);
  }, [id]);

  // Dismiss on outside click / Escape / scroll / resize.
  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      close();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => (open ? close() : openMenu())}
        onMouseEnter={openMenu}
        onMouseLeave={scheduleClose}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex items-center gap-1 uppercase tracking-wide hover:text-zinc-900 dark:hover:text-zinc-100"
      >
        <span>{label}</span>
        {indicator}
        <span className="text-[10px] text-zinc-400">▾</span>
      </button>

      {open &&
        pos &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            onMouseEnter={cancelClose}
            onMouseLeave={scheduleClose}
            style={{ position: "fixed", top: pos.top, left: pos.left, width: MENU_WIDTH }}
            className="z-50 overflow-hidden rounded-md border border-zinc-200 bg-white py-1 text-sm font-normal normal-case tracking-normal text-zinc-700 shadow-lg dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
          >
            {title && (
              <div className="px-3 py-1 text-xs font-medium uppercase tracking-wide text-zinc-400">
                {title}
              </div>
            )}
            {children(close)}
          </div>,
          document.body,
        )}
    </>
  );
}

export function MenuItem({
  children,
  onClick,
  active = false,
  disabled = false,
  muted = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  muted?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      disabled={disabled}
      className={`flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent dark:hover:bg-zinc-800 ${
        active
          ? "font-medium text-indigo-600 dark:text-indigo-400"
          : muted
            ? "text-zinc-500"
            : ""
      }`}
    >
      <span>{children}</span>
      {active && <span aria-hidden>✓</span>}
    </button>
  );
}

export function MenuDivider() {
  return <div className="my-1 border-t border-zinc-100 dark:border-zinc-800" />;
}
