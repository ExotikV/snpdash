"use client";

import { useEffect, useState } from "react";
import { SourceChart } from "@/components/SourceChart";
import { StatCard } from "@/components/StatCard";

type StatsResponse = {
  month: string;
  smsSentAllTime: number;
  smsSentThisMonth: number;
  conversionRate: number;
  convertedCount: number;
  reminderSentCount: number;
  bookingSources: {
    sms_reminder: number;
    qr_code: number;
    direct: number;
  };
  clientSplit: {
    newClients: number;
    returningClients: number;
  };
};

function currentMonthValue() {
  return new Date().toISOString().slice(0, 7);
}

export default function OverviewPage() {
  const [month, setMonth] = useState(currentMonthValue());
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/api/stats?month=${month}`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error ?? "Failed to load stats");
        }
        setStats(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load stats");
      } finally {
        setLoading(false);
      }
    }

    loadStats();
  }, [month]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">Overview</h1>
          <p className="mt-1 text-sm text-zinc-500">
            SMS performance and booking source breakdown
          </p>
        </div>
        <label className="text-sm text-zinc-600">
          Client split month
          <input
            type="month"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
            className="ml-2 rounded-md border border-zinc-300 px-2 py-1"
          />
        </label>
      </div>

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {loading || !stats ? (
        <p className="text-sm text-zinc-500">Loading stats...</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="SMS sent (all time)" value={stats.smsSentAllTime} />
            <StatCard label="SMS sent (this month)" value={stats.smsSentThisMonth} />
            <StatCard
              label="Maintenance reminder conversion"
              value={`${stats.conversionRate}%`}
              hint={`${stats.convertedCount} of ${stats.reminderSentCount} sent reminders converted`}
            />
            <StatCard
              label="Clients detailed in month"
              value={stats.clientSplit.newClients + stats.clientSplit.returningClients}
              hint={`${stats.clientSplit.newClients} new / ${stats.clientSplit.returningClients} returning`}
            />
          </div>

          <SourceChart data={stats.bookingSources} />

          <div className="rounded-lg border border-zinc-200 bg-white p-4 text-sm text-zinc-600 shadow-sm">
            <p className="font-medium text-zinc-800">New vs returning definition</p>
            <p className="mt-1">
              For the selected month, a client is counted as <strong>new</strong> if their
              first ever row in <code>details_completed</code> falls in that month.
              Otherwise they count as <strong>returning</strong>.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
