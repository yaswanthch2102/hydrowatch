import { useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Tabs, TabsList, TabsTrigger } from "../components/ui/tabs";
import type { SensorEntry } from "../hooks/useFirebaseData";

interface OutletCtx {
  data: SensorEntry[];
  latestEntry: SensorEntry | null;
}

interface ChartCfg {
  key: keyof SensorEntry;
  label: string;
  color: string;
  unit: string;
  gradId: string;
  ocid: string;
}

const CHARTS: ChartCfg[] = [
  {
    key: "pH",
    label: "pH Value",
    color: "#22d3ee",
    unit: "pH",
    gradId: "g1",
    ocid: "measurements.ph_chart",
  },
  {
    key: "WaterLevel",
    label: "Water Level",
    color: "#60a5fa",
    unit: "%",
    gradId: "g2",
    ocid: "measurements.waterlevel_chart",
  },
  {
    key: "Turbidity",
    label: "Turbidity",
    color: "#a855f7",
    unit: "NTU",
    gradId: "g3",
    ocid: "measurements.turbidity_chart",
  },
  {
    key: "TDS",
    label: "TDS",
    color: "#4ade80",
    unit: "ppm",
    gradId: "g4",
    ocid: "measurements.tds_chart",
  },
];

type TimeRange = "day" | "week" | "month" | "year";

function filterByRange(data: SensorEntry[], range: TimeRange): SensorEntry[] {
  const now = Date.now();
  const ms: Record<TimeRange, number> = {
    day: 24 * 60 * 60 * 1000,
    week: 7 * 24 * 60 * 60 * 1000,
    month: 30 * 24 * 60 * 60 * 1000,
    year: 365 * 24 * 60 * 60 * 1000,
  };
  return data.filter((d) => d.timestamp >= now - ms[range]);
}

function formatTime(ts: number, range: TimeRange): string {
  const d = new Date(ts);
  if (range === "day") {
    return d.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  }
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function Measurements() {
  const { data } = useOutletContext<OutletCtx>();
  const [range, setRange] = useState<TimeRange>("day");

  const filtered = useMemo(() => filterByRange(data, range), [data, range]);

  const chartData = filtered.slice(-200);

  const formatted = chartData.map((d) => ({
    ...d,
    t: formatTime(d.timestamp, range),
  }));

  const tableData = filtered.slice(-20).reverse();

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Measurements</h2>
          <p className="text-gray-500 text-sm mt-0.5">
            Historical sensor trends
          </p>
        </div>

        <Tabs
          value={range}
          onValueChange={(v) => setRange(v as TimeRange)}
          className="w-auto"
        >
          <TabsList className="bg-[#1E1E2D] border border-gray-800">
            <TabsTrigger
              value="day"
              data-ocid="measurements.day_tab"
              className="data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-400"
            >
              Day
            </TabsTrigger>
            <TabsTrigger
              value="week"
              data-ocid="measurements.week_tab"
              className="data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-400"
            >
              Week
            </TabsTrigger>
            <TabsTrigger
              value="month"
              data-ocid="measurements.month_tab"
              className="data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-400"
            >
              Month
            </TabsTrigger>
            <TabsTrigger
              value="year"
              data-ocid="measurements.year_tab"
              className="data-[state=active]:bg-cyan-500/20 data-[state=active]:text-cyan-400"
            >
              Year
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {CHARTS.map(({ key, label, color, unit, gradId, ocid }) => (
        <div
          key={key}
          data-ocid={ocid}
          className="bg-[#1E1E2D] border border-gray-800 rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-white font-semibold">{label}</h3>
            <span className="text-xs text-gray-500 font-mono">{unit}</span>
          </div>
          {formatted.length === 0 ? (
            <div className="flex items-center justify-center h-[250px] text-gray-600 text-sm">
              No data for selected range
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart
                data={formatted}
                margin={{ top: 5, right: 10, left: -10, bottom: 0 }}
              >
                <defs>
                  <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis
                  dataKey="t"
                  tick={{ fill: "#6b7280", fontSize: 10 }}
                  interval="preserveStartEnd"
                />
                <YAxis tick={{ fill: "#6b7280", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: "#13141C",
                    border: "1px solid #374151",
                    borderRadius: "8px",
                  }}
                  labelStyle={{ color: "#9ca3af", fontSize: "12px" }}
                  itemStyle={{ color, fontSize: "12px" }}
                />
                <Legend wrapperStyle={{ color: "#9ca3af", fontSize: "12px" }} />
                <Area
                  type="monotone"
                  dataKey={key as string}
                  name={label}
                  stroke={color}
                  strokeWidth={2}
                  fill={`url(#${gradId})`}
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      ))}

      {/* Data table */}
      <div
        data-ocid="measurements.data_table"
        className="bg-[#1E1E2D] border border-gray-800 rounded-xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-gray-800">
          <h3 className="text-white font-semibold">Recent Readings</h3>
          <p className="text-gray-500 text-sm">Last 20 data points in range</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                {["Timestamp", "pH", "Water Level", "Turbidity", "TDS"].map(
                  (h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-gray-500 font-medium text-xs uppercase tracking-wider"
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {tableData.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-gray-600"
                    data-ocid="measurements.empty_state"
                  >
                    No data available for this range
                  </td>
                </tr>
              ) : (
                tableData.map((d, i) => (
                  <tr
                    key={d.id}
                    className={i % 2 === 0 ? "" : "bg-white/[0.02]"}
                  >
                    <td className="px-4 py-3 text-gray-400 font-mono text-xs">
                      {new Date(d.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-cyan-400 font-mono">
                      {d.pH.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-blue-400 font-mono">
                      {d.WaterLevel.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-purple-400 font-mono">
                      {d.Turbidity.toFixed(1)}
                    </td>
                    <td className="px-4 py-3 text-green-400 font-mono">
                      {d.TDS.toFixed(1)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
