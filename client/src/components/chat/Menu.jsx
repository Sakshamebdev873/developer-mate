import { useEffect, useRef, useState } from "react";

/**
 * A small popover menu. `trigger` gets ({ open, toggle, props }); items close the menu when chosen.
 * Keyboard: Escape closes and returns focus to the trigger; arrows, Home and End move between items.
 */
export default function Menu({ trigger, items, align = "right", placement = "below" }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const menuRef = useRef(null);
  const openedByKeyRef = useRef(false);

  const menuItems = () => [...(menuRef.current?.querySelectorAll('[role="menuitem"]') ?? [])];
  const focusTrigger = () => rootRef.current?.querySelector("[aria-haspopup]")?.focus();

  useEffect(() => {
    if (!open) return;
    // Keyboard users land on the first item; pointer users keep focus where it was.
    if (openedByKeyRef.current) menuItems()[0]?.focus();
    const onPointer = (e) => !rootRef.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
      focusTrigger();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  const onMenuKey = (e) => {
    const list = menuItems();
    const index = list.indexOf(document.activeElement);
    let next = null;
    if (e.key === "ArrowDown") next = (index + 1) % list.length;
    if (e.key === "ArrowUp") next = (index - 1 + list.length) % list.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = list.length - 1;
    if (e.key === "Tab") setOpen(false);
    if (next === null) return;
    e.preventDefault();
    list[next]?.focus();
  };

  return (
    <div ref={rootRef} className="relative">
      {trigger({
        open,
        toggle: (e) => {
          // A click from Enter/Space has detail 0.
          openedByKeyRef.current = e?.detail === 0;
          setOpen((o) => !o);
        },
        props: { "aria-haspopup": "menu", "aria-expanded": open },
      })}
      {open && (
        <div
          ref={menuRef}
          role="menu"
          onKeyDown={onMenuKey}
          className={`absolute z-30 ${items.some((i) => i?.description) ? "w-72" : "min-w-44"} max-w-[calc(100vw-2rem)] rounded-lg border border-line-strong bg-surface p-1 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.6)] ${
            align === "right" ? "right-0" : "left-0"
          } ${placement === "above" ? "bottom-full mb-1.5" : "top-full mt-1"}`}
        >
          {items.filter(Boolean).map(({ label, description, icon: Icon, onSelect, danger }) => (
            <button
              key={label}
              type="button"
              role="menuitem"
              tabIndex={-1}
              onClick={() => {
                setOpen(false);
                onSelect();
              }}
              className={`flex w-full items-center gap-2.5 rounded-md px-2.5 text-left text-sm transition-colors ${description ? "min-h-9 py-1.5" : "h-9"} duration-[120ms] focus-visible:outline-offset-0 ${
                danger
                  ? "text-alert hover:bg-alert-soft focus:bg-alert-soft"
                  : "text-text-soft hover:bg-raised hover:text-text focus:bg-raised focus:text-text [&_svg]:text-muted"
              }`}
            >
              {Icon && <Icon aria-hidden="true" className="size-4 shrink-0" />}
              {description ? (
                <span className="min-w-0">
                  <span className="block">{label}</span>
                  <span className="block text-xs text-muted">{description}</span>
                </span>
              ) : (
                label
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
