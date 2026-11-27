import { useId } from "react";

/**
 * Pure vector paths for the custom TG Attendance scan-check mark on a 32x32 grid.
 * Reusable inside both standalone `<BrandLogo />` and the gradient QR center badge.
 */
export function BrandMarkPaths({ stroke = "#ffffff" }: { stroke?: string }) {
  return (
    <g
      fill="none"
      stroke={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Four rounded QR scan brackets */}
      <path d="M6.5 11.2V9a2.5 2.5 0 0 1 2.5-2.5h2.2" strokeWidth={2.35} />
      <path d="M20.8 6.5H23A2.5 2.5 0 0 1 25.5 9v2.2" strokeWidth={2.35} />
      <path d="M25.5 20.8V23a2.5 2.5 0 0 1-2.5 2.5h-2.2" strokeWidth={2.35} />
      <path d="M11.2 25.5H9A2.5 2.5 0 0 1 6.5 23v-2.2" strokeWidth={2.35} />

      {/* Center verified check-in mark */}
      <path d="M11.2 16.4l3.3 3.3 6.7-7.1" strokeWidth={2.85} />
    </g>
  );
}

type BrandLogoProps = {
  size?: number;
  variant?: "badge" | "mark";
  className?: string;
};

export function BrandLogo({
  size = 40,
  variant = "badge",
  className,
}: BrandLogoProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gradId = `brand-logo-grad-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role="img"
      aria-label="Daily Attendance logo"
      className={className}
    >
      {variant === "badge" && (
        <>
          <defs>
            <linearGradient
              id={gradId}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="52%" stopColor="#2563eb" />
              <stop offset="100%" stopColor="#4f46e5" />
            </linearGradient>
          </defs>
          <rect width={32} height={32} rx={8} fill={`url(#${gradId})`} />
        </>
      )}
      <BrandMarkPaths stroke="#ffffff" />
    </svg>
  );
}
