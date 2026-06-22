"use client";

import { useState } from "react";
import { ConfirmModal } from "@/components/ConfirmModal";

type EligibleClient = {
  clientId: string;
  name: string;
  phone: string | null;
  lastDetailDate: string;
  daysSince: number;
  sequenceNumber: number;
};

type SendSummary = {
  totalEligible: number;
  sentCount: number;
  failedCount: number;
  sent: { name: string }[];
  failed: { name: string; reason?: string }[];
};

export default function ManualTriggerPage() {
  const [eligible, setEligible] = useState<EligibleClient[]>([]);
  const [scheduleText, setScheduleText] = useState("");
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [summary, setSummary] = useState<SendSummary | null>(null);
  const [error, setError] = useState("");

  async function handleCheckEligibility() {
    setChecking(true);
    setError("");
    setSummary(null);
    try {
      const response = await fetch("/api/eligibility");
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to check eligibility");
      }
      setEligible(data.eligible);
      setScheduleText(
        data.schedule.length > 0
          ? data.schedule
              .map(
                (step: { sequenceNumber: number; daysSinceLastDetail: number }) =>
                  `step ${step.sequenceNumber} = ${step.daysSinceLastDetail} days`,
              )
              .join(", ")
          : "(none active)",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to check eligibility");
    } finally {
      setChecking(false);
    }
  }

  async function handleSendReminders() {
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/send-reminders", { method: "POST" });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to send reminders");
      }
      setSummary(data);
      setConfirmOpen(false);
      await handleCheckEligibility();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send reminders");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900">Manual Trigger</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Check eligibility and send real maintenance reminder SMS
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleCheckEligibility}
          disabled={checking || sending}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm text-white hover:bg-zinc-800 disabled:opacity-50"
        >
          {checking ? "Checking..." : "Check eligibility"}
        </button>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          disabled={checking || sending || eligible.length === 0}
          className="rounded-md border border-zinc-900 px-4 py-2 text-sm text-zinc-900 hover:bg-zinc-50 disabled:opacity-50"
        >
          Send reminders to eligible clients
        </button>
      </div>

      {scheduleText ? (
        <p className="text-sm text-zinc-600">Reminder schedule: {scheduleText}</p>
      ) : null}

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {summary ? (
        <div className="rounded-lg border border-zinc-200 bg-white p-4 text-sm shadow-sm">
          <p className="font-medium text-zinc-900">Send summary</p>
          <p className="mt-2 text-zinc-600">
            Total eligible: {summary.totalEligible} · Sent: {summary.sentCount} · Failed:{" "}
            {summary.failedCount}
          </p>
          {summary.failed.length > 0 ? (
            <ul className="mt-3 list-disc pl-5 text-zinc-700">
              {summary.failed.map((item) => (
                <li key={item.name}>
                  {item.name}
                  {item.reason ? `: ${item.reason}` : ""}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-600">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">Last detail</th>
              <th className="px-4 py-3 font-medium">Days since</th>
              <th className="px-4 py-3 font-medium">Step</th>
            </tr>
          </thead>
          <tbody>
            {eligible.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-zinc-500">
                  Run eligibility check to see clients due for a reminder.
                </td>
              </tr>
            ) : (
              eligible.map((client) => (
                <tr key={client.clientId} className="border-b border-zinc-100">
                  <td className="px-4 py-3">{client.name}</td>
                  <td className="px-4 py-3">{client.phone ?? "—"}</td>
                  <td className="px-4 py-3">{client.lastDetailDate}</td>
                  <td className="px-4 py-3">{client.daysSince}</td>
                  <td className="px-4 py-3">{client.sequenceNumber}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Send maintenance reminders?"
        message={`You are about to send real SMS to ${eligible.length} client${eligible.length === 1 ? "" : "s"}. Confirm?`}
        confirmLabel="Send SMS"
        loading={sending}
        onConfirm={handleSendReminders}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
