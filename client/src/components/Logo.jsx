const MARK_SIZES = {
  sm: "text-[11px] px-[5px] py-px", // 20px tall, in message headers
  md: "text-[13px] px-[7px] py-[2px]", // next to the wordmark
  lg: "text-[17px] px-[9px] py-[3px]", // 32px tall, on the 404 and loading screens
};

/** `>_` on an amber block, then `devmate`. The mark is decorative: give the parent an aria-label. */
export default function Logo({ withName = true, size = "md", className = "" }) {
  return (
    <span className={`inline-flex items-center gap-2.5 font-mono font-bold ${className}`}>
      <span
        aria-hidden="true"
        className={`inline-block rounded-sm bg-amber leading-[1.45] text-on-amber ${MARK_SIZES[size]}`}
      >
        &gt;_
      </span>
      {withName && <span className="text-[17px] leading-none text-text">devmate</span>}
    </span>
  );
}
