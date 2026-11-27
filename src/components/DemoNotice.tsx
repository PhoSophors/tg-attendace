import { Sparkles } from "lucide-react";

type DemoNoticeProps = {
  compact?: boolean;
  variant?: "default" | "compact" | "location";
};

export function DemoNotice({
  compact = false,
  variant,
}: DemoNoticeProps) {
  const mode = variant ?? (compact ? "compact" : "default");

  const title =
    mode === "location"
      ? "Why can you edit this location?"
      : "Demo & Learning Mini App";

  const description =
    mode === "location"
      ? "I built this app in my free time for learning and practice. Location editing is unlocked here so you can freely test setting, moving, or resetting your check-in zone — in a real workplace or school, only a manager or admin can edit it."
      : mode === "compact"
        ? "Built in my free time for learning and testing. Location editing is open so you can freely test check-in and check-out anytime."
        : "This is a personal demo app built in my free time for learning and testing. Location editing is unlocked so you can freely test check-ins anywhere — in a real workplace or school, locations are managed by a manager or teacher.";

  return (
    <aside className="flex items-start gap-2.5 rounded-2xl border border-sky-500/20 bg-sky-500/[0.06] px-3.5 py-3 text-xs text-muted-foreground">
      <Sparkles className="mt-0.5 size-4 shrink-0 text-sky-600 dark:text-sky-400" />
      <div className="flex flex-col gap-0.5 leading-relaxed">
        <span className="font-semibold text-foreground">{title}</span>
        <p>{description}</p>
      </div>
    </aside>
  );
}
