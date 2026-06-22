"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type SourceChartProps = {
  data: {
    sms_reminder: number;
    qr_code: number;
    direct: number;
  };
};

const labels: Record<string, string> = {
  sms_reminder: "SMS reminder",
  qr_code: "QR code",
  direct: "Direct",
};

export function SourceChart({ data }: SourceChartProps) {
  const chartData = Object.entries(data).map(([key, value]) => ({
    name: labels[key] ?? key,
    count: value,
  }));

  return (
    <div className="h-72 w-full rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
      <h2 className="mb-4 text-sm font-medium text-zinc-700">
        Booking attempts by source
      </h2>
      <ResponsiveContainer width="100%" height="85%">
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
          <Tooltip />
          <Bar dataKey="count" fill="#27272a" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
