import type { Complaint } from "@/types";

export function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((part) => [part.type, part.value])
  );

  return `${parts.day} ${parts.month}, ${parts.hour}:${parts.minute} ${parts.dayPeriod?.toLowerCase()}`;
}

export function toneClass(value: string) {
  return value.toLowerCase().replace(/\s+/g, "-");
}

export function isClosed(complaint: Complaint) {
  return ["Resolved", "Citizen Verified", "Closed"].includes(complaint.status);
}
