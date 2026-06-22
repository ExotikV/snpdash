"use client";

import { useCallback, useEffect, useState } from "react";

type ScheduleRow = {
  id: string;
  sequenceNumber: number;
  daysSinceLastDetail: number;
  active: boolean;
};

type DraftRow = ScheduleRow;

function rowsEqual(a: DraftRow, b: ScheduleRow) {
  return (
    a.daysSinceLastDetail === b.daysSinceLastDetail && a.active === b.active
  );
}

export default function ReminderSchedulePage() {
  const [rows, setRows] = useState<ScheduleRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, DraftRow>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadRows = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/reminder-schedule");
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to load reminder schedule");
      }
      const loaded = data.rows as ScheduleRow[];
      setRows(loaded);
      setDrafts(Object.fromEntries(loaded.map((row) => [row.id, { ...row }])));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load reminder schedule");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  useEffect(() => {
    if (!success) {
      return;
    }
    const timer = setTimeout(() => setSuccess(""), 3000);
    return () => clearTimeout(timer);
  }, [success]);

  function updateDraft(id: string, patch: Partial<DraftRow>) {
    setDrafts((current) => ({
      ...current,
      [id]: { ...current[id], ...patch },
    }));
  }

  async function saveRow(id: string) {
    const draft = drafts[id];
    const saved = rows.find((row) => row.id === id);
    if (!draft || !saved || rowsEqual(draft, saved)) {
      return;
    }

    setSavingId(id);
    setError("");
    try {
      const response = await fetch("/api/reminder-schedule", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          daysSinceLastDetail: draft.daysSinceLastDetail,
          active: draft.active,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to save step");
      }
      setSuccess(`Step ${draft.sequenceNumber} saved.`);
      await loadRows();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save step");
    } finally {
      setSavingId(null);
    }
  }

  async function deactivateRow(id: string) {
    const draft = drafts[id];
    if (!draft) {
      return;
    }

    setSavingId(id);
    setError("");
    try {
      const response = await fetch("/api/reminder-schedule", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, active: false }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to deactivate step");
      }
      setSuccess(`Step ${draft.sequenceNumber} deactivated.`);
      await loadRows();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to deactivate step");
    } finally {
      setSavingId(null);
    }
  }

  async function addStep() {
    setAdding(true);
    setError("");
    try {
      const response = await fetch("/api/reminder-schedule", { method: "POST" });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error ?? "Failed to add step");
      }
      setSuccess(`Step ${data.row.sequenceNumber} added.`);
      await loadRows();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add step");
    } finally {
      setAdding(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900">Reminder Schedule</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Manage maintenance reminder cadence steps
        </p>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-600 shadow-sm">
        Clients receive a reminder at each active step below, counted in days since
        their last completed detail. Steps only fire in order — a client must receive
        step 1 before becoming eligible for step 2, and so on.
      </div>

      {success ? (
        <div className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          {success}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-600">
            <tr>
              <th className="px-4 py-3 font-medium">Step</th>
              <th className="px-4 py-3 font-medium">Days since last detail</th>
              <th className="px-4 py-3 font-medium">Active</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-zinc-500">
                  Loading...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-zinc-500">
                  No steps configured yet.
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const draft = drafts[row.id] ?? row;
                const dirty = !rowsEqual(draft, row);
                const isSaving = savingId === row.id;

                return (
                  <tr
                    key={row.id}
                    className={`border-b border-zinc-100 ${!row.active ? "bg-zinc-50 text-zinc-500" : ""}`}
                  >
                    <td className="px-4 py-3 font-medium">
                      {row.sequenceNumber}
                      {!row.active ? (
                        <span className="ml-2 text-xs font-normal">(inactive)</span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={1}
                        step={1}
                        value={draft.daysSinceLastDetail}
                        onChange={(event) =>
                          updateDraft(row.id, {
                            daysSinceLastDetail: Number(event.target.value),
                          })
                        }
                        className="w-24 rounded-md border border-zinc-300 px-2 py-1"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={draft.active}
                        onChange={(event) =>
                          updateDraft(row.id, { active: event.target.checked })
                        }
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => saveRow(row.id)}
                          disabled={!dirty || isSaving}
                          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm disabled:opacity-50"
                        >
                          {isSaving ? "Saving..." : "Save changes"}
                        </button>
                        {row.active ? (
                          <button
                            type="button"
                            onClick={() => deactivateRow(row.id)}
                            disabled={isSaving}
                            className="rounded-md px-3 py-1.5 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50"
                          >
                            Deactivate
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <button
        type="button"
        onClick={addStep}
        disabled={adding || loading}
        className="rounded-md bg-zinc-900 px-4 py-2 text-sm text-white hover:bg-zinc-800 disabled:opacity-50"
      >
        {adding ? "Adding..." : "Add a new step"}
      </button>
    </div>
  );
}
