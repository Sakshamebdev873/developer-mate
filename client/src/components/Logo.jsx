export default function Logo({ className = "", withName = true }) {
  return (
    <span className={`inline-flex items-center gap-2 font-extrabold tracking-tight text-ink ${className}`}>
      <svg viewBox="0 0 32 32" className="size-7 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill="#17264A" />
        <path d="M5 20.5h22v5H5z" fill="#FFE14D" />
        <path
          d="M12.5 8.5 7 14l5.5 5.5M19.5 8.5 25 14l-5.5 5.5"
          fill="none"
          stroke="#F6F8FC"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {withName && <span className="text-[19px]">Dev Mate</span>}
    </span>
  );
}
