const BOOKING_WEBSITE_DOMAIN =
  process.env.BOOKING_WEBSITE_DOMAIN ?? "www.snpdetailing.ca";

export function buildMaintenanceReminderBookingUrl(smsLogId: string): string {
  const params = new URLSearchParams({
    ref: smsLogId,
    source: "sms_reminder",
  });
  return `https://${BOOKING_WEBSITE_DOMAIN}/book?${params.toString()}`;
}

export function buildMaintenanceReminderMessage(
  clientName: string | null | undefined,
  smsLogId: string,
): string {
  const greetingName = clientName?.trim() || "there";
  const bookingUrl = buildMaintenanceReminderBookingUrl(smsLogId);

  return `Hi ${greetingName}, this is a placeholder maintenance reminder message. Book here: ${bookingUrl}`;
}
