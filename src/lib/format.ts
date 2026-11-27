export function getTimeGreeting(hour: number | undefined): string {
  if (hour === undefined) return "Welcome";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function formatFullName(
  firstName: string | null | undefined,
  lastName: string | null | undefined
): string {
  return [firstName, lastName].filter(Boolean).join(" ").trim();
}

export function formatBongGreeting(
  hour: number | undefined,
  firstName: string | null | undefined,
  lastName: string | null | undefined
): string {
  const fullName = formatFullName(firstName, lastName);
  const greeting = getTimeGreeting(hour);
  return fullName ? `${greeting}, Bong ${fullName}` : greeting;
}

export function formatShortTime(iso: string | null | undefined): string {
  if (!iso) return "--:--";
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatReadableDate(dateString: string | undefined): string {
  if (!dateString) return "Today";
  const [year, month, day] = dateString.split("-").map(Number);
  if (!year || !month || !day) return dateString;
  return new Date(year, month - 1, day).toLocaleDateString([], {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

export function parseDateParts(dateString: string): {
  month: string;
  day: string;
} {
  const [year, month, day] = dateString.split("-").map(Number);
  if (!year || !month || !day) {
    return { month: "", day: dateString };
  }
  const date = new Date(year, month - 1, day);
  return {
    month: date.toLocaleDateString([], { month: "short" }).toUpperCase(),
    day: String(day).padStart(2, "0"),
  };
}
