import type { Complaint } from "@/types";

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function toneClass(value: string) {
  return value.toLowerCase().replace(/\s+/g, "-");
}

export function isClosed(complaint: Complaint) {
  return ["Resolved", "Citizen Verified", "Closed"].includes(complaint.status);
}