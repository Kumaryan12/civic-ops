interface NotificationPayload {
  to?: string;
  subject: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export async function sendCitizenUpdate(payload: NotificationPayload) {
  console.log("[Notification Stub] Citizen update:", payload);
  return {
    success: true,
    provider: "console-stub",
  };
}

export async function sendOfficerAssignment(payload: NotificationPayload) {
  console.log("[Notification Stub] Officer assignment:", payload);
  return {
    success: true,
    provider: "console-stub",
  };
}

export async function sendEscalationAlert(payload: NotificationPayload) {
  console.log("[Notification Stub] Escalation alert:", payload);
  return {
    success: true,
    provider: "console-stub",
  };
}