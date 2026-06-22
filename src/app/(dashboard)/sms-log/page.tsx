"use client";

import { useEffect, useState } from "react";

type SmsLogRow = {
  id: string;
  clientName: string;
  phone: string;
  triggerType: string;
  status: string;
  sentAt: string | null;
  converted: boolean;
};

export default function SmsLogPage() {
  const [rows, setRows] = useState<SmsLogRow[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [triggerType, setTriggerType] = useState("");
  const [status, setStatus] = useState("");
  const [sort, setSort] = useState<"desc" | "asc">("desc");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadRows() {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({
        page: String(page),
        sort,
      });
      if (triggerType) {
        params.set("trigger_type", triggerType);
      }
      if (status) {
        params.set("status", status);
      }

      try {
        const response = await fetch(`/api/sms-log?${params.toString()}`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error ?? "Failed to load SMS log");
        }
        setRows(data.rows);
        setTotalPages(data.totalPages);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load SMS log");
      } finally {
        setLoading(false);
      }
    }

    loadRows();
  }, [page, triggerType, status, sort]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900">SMS Log</h1>
        <p className="mt-1 text-sm text-zinc-500">Send history from sms_log</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <label className="text-sm text-zinc-600">
          Trigger type
          <select
            value={triggerType}
            onChange={(event) => {
              setPage(1);
              setTriggerType(event.target.value);
            }}
            className="ml-2 rounded-md border border-zinc-300 px-2 py-1"
          >
            <option value="">All</option>
            <option value="maintenance_reminder">maintenance_reminder</option>
            <option value="bulk_manual">bulk_manual</option>
          </select>
        </label>
        <label className="text-sm text-zinc-600">
          Status
          <select
            value={status}
            onChange={(event) => {
              setPage(1);
              setStatus(event.target.value);
            }}
            className="ml-2 rounded-md border border-zinc-300 px-2 py-1"
          >
            <option value="">All</option>
            <option value="sent">sent</option>
            <option value="failed">failed</option>
            <option value="pending">pending</option>
          </select>
        </label>
        <label className="text-sm text-zinc-600">
          Sort by sent_at
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as "asc" | "desc")}
            className="ml-2 rounded-md border border-zinc-300 px-2 py-1"
          >
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </label>
      </div>

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-600">
            <tr>
              <th className="px-4 py-3 font-medium">Client</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">Trigger</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Sent at</th>
              <th className="px-4 py-3 font-medium">Converted</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-zinc-500">
                  Loading...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-zinc-500">
                  No rows found.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="border-b border-zinc-100">
                  <td className="px-4 py-3">{row.clientName}</td>
                  <td className="px-4 py-3">{row.phone || "—"}</td>
                  <td className="px-4 py-3">{row.triggerType}</td>
                  <td className="px-4 py-3">{row.status}</td>
                  <td className="px-4 py-3">
                    {row.sentAt ? new Date(row.sentAt).toLocaleString() : "—"}
                  </td>
                  <td className="px-4 py-3">{row.converted ? "Yes" : "No"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-500">
          Page {page} of {totalPages}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm disabled:opacity-50"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => current + 1)}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
