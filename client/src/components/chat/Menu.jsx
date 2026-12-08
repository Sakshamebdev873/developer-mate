import { useEffect, useRef, useState } from "react";

/** A small popover menu. `trigger` gets ({ open, toggle, props }); items close the menu when chosen. */
export default function Menu({ trigger, items, align = "right", placement = "below" }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e) => !rootRef.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      {trigger({
        open,
        toggle: () => setOpen((o) => !o),
        props: { "aria-haspopup": "menu", "aria-expanded": open },
      })}
      {open && (
        <div
          role="menu"
          className={`absolute z-30 min-w-44 rounded-xl border border-line bg-sheet p-1 shadow-[0_16px_40px_-12px_rgba(23,38,74,0.35)] ${
            align === "right" ? "right-0" : "left-0"
          } ${placement === "above" ? "bottom-full mb-1.5" : "top-full mt-1"}`}
        >
          {items.filter(Boolean).map(({ label, icon: Icon, onSelect, danger }) => (
            <button
              key={label}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onSelect();
              }}
              className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors ${
                danger ? "text-alert hover:bg-alert-soft" : "text-ink hover:bg-grid"
              }`}
            >
              {Icon && <Icon aria-hidden="true" className="size-4 shrink-0" />}
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
