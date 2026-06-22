"use client";

import { useEffect, useMemo, useState } from "react";
import { ConfirmModal } from "@/components/ConfirmModal";

type ClientRow = {
  id: string;
  name: string;
  phone: string;
  daysSinceDetail: number | null;
  lastDetailDate: string | null;
  enrolledInMaintenance: boolean;
};

type SendSummary = {
  totalSelected: number;
  sentCount: number;
  failedCount: number;
  failed: { name: string; reason?: string }[];
};

export default function BulkSendPage() {
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [minDaysSinceDetail, setMinDaysSinceDetail] = useState("0");
  const [maintenanceOnly, setMaintenanceOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [summary, setSummary] = useState<SendSummary | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadClients() {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({
        minDaysSinceDetail,
        maintenanceOnly: String(maintenanceOnly),
      });

      try {
        const response = await fetch(`/api/clients?${params.toString()}`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error ?? "Failed to load clients");
        }
        setClients(data.clients);
        setSelectedIds((current) =>
          current.filter((id) => data.clients.some((client: ClientRow) => client.id === id)),
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load clients");
      } finally {
        setLoading(false);
      }
    }

    loadClients();
  }, [minDaysSinceDetail, maintenanceOnly]);

  const allVisibleSelected = useMemo(
    () => clients.length > 0 && clients.every((client) => selectedIds.includes(client.id)),
    [clients, selectedIds],
  );

  function toggleClient(id: string) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  function toggleAllVisible() {
    if (allVisibleSelected) {
      setSelectedIds((current) =>
        current.filter((id) => !clients.some((client) => client.id === id)),
      );
      return;
    }
    setSelectedIds((current) => [
      ...new Set([...current, ...clients.map((client) => client.id)]),
    ]);
  }

  async function handleSend() {
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/bulk-send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientIds: selectedIds, message }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to send messages");
      }
      setSummary(data);
      setConfirmOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send messages");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900">Bulk Manual Send</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Select clients and send a custom SMS (logged as bulk_manual)
        </p>
      </div>

      <div className="flex flex-wrap gap-4 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <label className="text-sm text-zinc-600">
          Not detailed in at least
          <input
            type="number"
            min="0"
            value={minDaysSinceDetail}
            onChange={(event) => setMinDaysSinceDetail(event.target.value)}
            className="mx-2 w-20 rounded-md border border-zinc-300 px-2 py-1"
          />
          days
        </label>
        <label className="flex items-center gap-2 text-sm text-zinc-600">
          <input
            type="checkbox"
            checked={maintenanceOnly}
            onChange={(event) => setMaintenanceOnly(event.target.checked)}
          />
          Enrolled in maintenance program only
        </label>
      </div>

      <label className="block text-sm text-zinc-700">
        Message
        <textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={4}
          className="mt-2 w-full rounded-md border border-zinc-300 px-3 py-2"
          placeholder="Write your custom SMS message..."
        />
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          disabled={sending || selectedIds.length === 0 || !message.trim()}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm text-white hover:bg-zinc-800 disabled:opacity-50"
        >
          Send to selected ({selectedIds.length})
        </button>
        <p className="text-sm text-zinc-500">
          {loading ? "Loading clients..." : `${clients.length} clients shown`}
        </p>
      </div>

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {summary ? (
        <div className="rounded-lg border border-zinc-200 bg-white p-4 text-sm shadow-sm">
          <p className="font-medium text-zinc-900">Send summary</p>
          <p className="mt-2 text-zinc-600">
            Selected: {summary.totalSelected} · Sent: {summary.sentCount} · Failed:{" "}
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
              <th className="px-4 py-3 font-medium">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={toggleAllVisible}
                />
              </th>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">Last detail</th>
              <th className="px-4 py-3 font-medium">Days since</th>
              <th className="px-4 py-3 font-medium">Maintenance</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-zinc-500">
                  Loading...
                </td>
              </tr>
            ) : clients.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-zinc-500">
                  No clients match these filters.
                </td>
              </tr>
            ) : (
              clients.map((client) => (
                <tr key={client.id} className="border-b border-zinc-100">
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(client.id)}
                      onChange={() => toggleClient(client.id)}
                    />
                  </td>
                  <td className="px-4 py-3">{client.name}</td>
                  <td className="px-4 py-3">{client.phone || "—"}</td>
                  <td className="px-4 py-3">{client.lastDetailDate ?? "—"}</td>
                  <td className="px-4 py-3">
                    {client.daysSinceDetail ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    {client.enrolledInMaintenance ? "Yes" : "No"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Send bulk SMS?"
        message={`You are about to send a custom message to ${selectedIds.length} client${selectedIds.length === 1 ? "" : "s"}. Confirm?`}
        confirmLabel="Send SMS"
        loading={sending}
        onConfirm={handleSend}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
