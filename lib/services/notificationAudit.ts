import type { Complaint, NotificationAuditItem } from "@/types";

function makeAuditId(event: NotificationAuditItem["event"]) {
  const random = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `NTF-${event.toUpperCase()}-${Date.now().toString().slice(-5)}-${random}`;
}

export function createNotificationAuditItem(
  item: Omit<NotificationAuditItem, "id" | "at"> & {
    at?: string;
  }
): NotificationAuditItem {
  return {
    ...item,
    id: makeAuditId(item.event),
    at: item.at ?? new Date().toISOString(),
  };
}

export function appendNotificationAudit(
  complaint: Complaint,
  items: NotificationAuditItem | NotificationAuditItem[]
): Complaint {
  const nextItems = Array.isArray(items) ? items : [items];

  return {
    ...complaint,
    notificationAudit: [...(complaint.notificationAudit ?? []), ...nextItems],
  };
}
