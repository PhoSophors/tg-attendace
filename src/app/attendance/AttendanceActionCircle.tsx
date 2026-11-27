"use client";

import {
  CheckCheck,
  Loader2,
  LocateFixed,
  LogIn,
  LogOut,
  MapPinOff,
} from "lucide-react";
import { Ripple } from "@/components/ui/ripple";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import { formatShortTime } from "@/lib/format";
import { formatDistance } from "@/lib/geo";

type AttendanceActionCircleProps = {
  hasCheckedInToday: boolean;
  hasCheckedOutToday: boolean;
  checkedOutAt: string | null | undefined;
  isInsideZone: boolean;
  isOutsideZone: boolean;
  isLocating: boolean;
  isSubmitting: boolean;
  isLateReasonMissing: boolean;
  distanceMeters: number | null;
  geoError: string | null;
  onTap: () => void;
};

export function AttendanceActionCircle({
  hasCheckedInToday,
  hasCheckedOutToday,
  checkedOutAt,
  isInsideZone,
  isOutsideZone,
  isLocating,
  isSubmitting,
  isLateReasonMissing,
  distanceMeters,
  geoError,
  onTap,
}: AttendanceActionCircleProps) {
  const rippleClassName = isInsideZone
    ? "border-emerald-500/50 bg-emerald-500/20"
    : isOutsideZone
      ? "border-red-500/55 bg-red-500/25"
      : "border-sky-500/45 bg-sky-500/20";

  const shimmerColor = isInsideZone
    ? hasCheckedInToday
      ? "#99f6e4"
      : "#a7f3d0"
    : isOutsideZone
      ? "#fecaca"
      : "#bae6fd";

  const buttonBackground = isInsideZone
    ? hasCheckedInToday
      ? "linear-gradient(135deg, #0d9488 0%, #059669 100%)"
      : "linear-gradient(135deg, #10b981 0%, #059669 100%)"
    : isOutsideZone
      ? "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)"
      : "linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)";

  const buttonShadowClass = isInsideZone
    ? "shadow-[0_14px_38px_rgba(16,185,129,0.4)]"
    : isOutsideZone
      ? "shadow-[0_14px_38px_rgba(239,68,68,0.38)]"
      : "shadow-[0_14px_38px_rgba(14,165,233,0.34)]";

  const primaryLabel = isSubmitting
    ? hasCheckedInToday
      ? "Checking Out"
      : "Checking In"
    : isInsideZone
      ? hasCheckedInToday
        ? "Check Out"
        : "Check In"
      : isOutsideZone
        ? "Outside Zone"
        : isLocating
          ? "Locating..."
          : "Enable GPS";

  const subLabel = isSubmitting
    ? "Saving..."
    : isInsideZone
      ? isLateReasonMissing
        ? "Add late reason below"
        : distanceMeters !== null
          ? `In location · ${formatDistance(distanceMeters)}`
          : "Tap to confirm"
      : isOutsideZone && distanceMeters !== null
        ? `${formatDistance(distanceMeters)} away · Tap to retry`
        : isLocating
          ? "Checking your location"
          : "Tap to detect GPS";

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative flex h-64 w-full items-center justify-center overflow-hidden rounded-2xl">
        {hasCheckedOutToday ? (
          <>
            <Ripple
              mainCircleSize={174}
              circleStep={34}
              numCircles={4}
              mainCircleOpacity={0.18}
              duration="3.2s"
              circleClassName="border-emerald-500/40 bg-emerald-500/15"
            />
            <div className="relative z-10 flex size-44 flex-col items-center justify-center gap-1.5 rounded-full border-2 border-emerald-500/35 bg-card/95 text-emerald-800 shadow-[0_12px_32px_rgba(16,185,129,0.18)] backdrop-blur-xs dark:text-emerald-200">
              <CheckCheck className="size-9 text-emerald-600 dark:text-emerald-400" />
              <span className="text-lg font-semibold tracking-tight">
                All Done
              </span>
              <span className="text-xs opacity-80 tabular-nums">
                Out {formatShortTime(checkedOutAt)}
              </span>
            </div>
          </>
        ) : (
          <>
            <Ripple
              mainCircleSize={176}
              circleStep={36}
              numCircles={4}
              mainCircleOpacity={isOutsideZone ? 0.3 : 0.26}
              duration={isOutsideZone ? "1.6s" : "2.4s"}
              circleClassName={rippleClassName}
            />

            <ShimmerButton
              type="button"
              onClick={onTap}
              disabled={isSubmitting}
              borderRadius="9999px"
              shimmerSize="3px"
              shimmerDuration={isOutsideZone ? "1.9s" : "2.5s"}
              shimmerColor={shimmerColor}
              background={buttonBackground}
              className={`relative z-10 size-44 flex-col gap-1.5 border-white/20 p-4 whitespace-normal active:scale-95 disabled:cursor-wait disabled:opacity-85 ${buttonShadowClass}`}
            >
              {isSubmitting ? (
                <Loader2 className="size-9 animate-spin" />
              ) : isInsideZone ? (
                hasCheckedInToday ? (
                  <LogOut className="size-9" />
                ) : (
                  <LogIn className="size-9" />
                )
              ) : isOutsideZone ? (
                <MapPinOff className="size-9" />
              ) : (
                <LocateFixed
                  className={`size-9 ${isLocating ? "animate-pulse" : ""}`}
                />
              )}

              <span className="text-lg font-semibold tracking-tight">
                {primaryLabel}
              </span>

              <span className="max-w-[136px] text-center text-[11px] leading-tight text-white/90">
                {subLabel}
              </span>
            </ShimmerButton>
          </>
        )}
      </div>

      {geoError && (
        <p className="mt-2 max-w-xs text-center text-xs text-destructive">
          {geoError}
        </p>
      )}
    </div>
  );
}
