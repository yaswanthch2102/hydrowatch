import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import type { SensorEntry } from "../hooks/useFirebaseData";
import { checkAlarms, getHistoricalAlarms } from "../utils/alarms";

interface OutletCtx {
  data: SensorEntry[];
  latestEntry: SensorEntry | null;
}

const TYPE_COLOR: Record<string, string> = {
  Low: "text-blue-400",
  High: "text-red-400",
  Bad: "text-yellow-400",
};

export function Alarms() {
  const { data, latestEntry } = useOutletContext<OutletCtx>();
  const activeAlarms = checkAlarms(latestEntry);
  const history = getHistoricalAlarms(data);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">Alarms</h2>
        <p className="text-gray-500 text-sm mt-0.5">
          Monitor alert conditions and alarm history
        </p>
      </div>

      <div
        data-ocid="alarms.active_list"
        className="bg-[#1E1E2D] border border-gray-800 rounded-xl p-5"
      >
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle className="w-5 h-5 text-yellow-400" />
          <h3 className="text-white font-semibold">Active Alarms</h3>
          {activeAlarms.length > 0 && (
            <span className="bg-red-500/20 text-red-400 text-xs px-2 py-0.5 rounded-full font-medium">
              {activeAlarms.length} active
            </span>
          )}
        </div>

        {activeAlarms.length === 0 ? (
          <div className="flex items-center gap-3 py-4">
            <CheckCircle2 className="w-5 h-5 text-green-400" />
            <p className="text-green-400 text-sm">
              All parameters within safe range. No active alarms.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {activeAlarms.map((a) => (
              <div
                key={`${a.parameter}-${a.type}`}
                className="flex items-start gap-3 bg-red-900/20 border border-red-500/30 rounded-xl px-4 py-4"
              >
                <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-red-300 font-semibold text-sm">
                    {a.parameter} — {a.type}
                  </p>
                  <p className="text-red-400/80 text-sm mt-0.5">{a.message}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-gray-800">
          <p className="text-gray-500 text-xs font-medium uppercase tracking-wider mb-3">
            Alert Thresholds
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            {[
              { label: "Water Level", cond: "< 15 cm", color: "text-blue-400" },
              { label: "pH Value", cond: "< 5", color: "text-cyan-400" },
              {
                label: "Turbidity",
                cond: "> 150 NTU",
                color: "text-purple-400",
              },
              { label: "TDS", cond: "> 800 ppm", color: "text-green-400" },
            ].map(({ label, cond, color }) => (
              <div key={label} className="bg-[#13141C] rounded-lg px-3 py-2.5">
                <p className="text-gray-400 text-xs">{label}</p>
                <p className={`font-mono text-sm font-semibold ${color}`}>
                  {cond}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div
        data-ocid="alarms.history_table"
        className="bg-[#1E1E2D] border border-gray-800 rounded-xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-gray-800">
          <h3 className="text-white font-semibold">Alarm History</h3>
          <p className="text-gray-500 text-sm">
            Recent alarm events from historical data
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                {["Parameter", "Type", "Value", "Timestamp"].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-gray-500 font-medium text-xs uppercase tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-gray-600"
                  >
                    No alarm history available
                  </td>
                </tr>
              ) : (
                history.slice(0, 30).map((a, idx) => (
                  <tr
                    key={`${a.parameter}-${a.timestamp}-${idx}`}
                    className={idx % 2 === 0 ? "" : "bg-white/[0.02]"}
                  >
                    <td className="px-4 py-3 text-gray-300 font-medium">
                      {a.parameter}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full bg-white/5 ${TYPE_COLOR[a.type] ?? "text-gray-400"}`}
                      >
                        {a.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-300 font-mono">
                      {a.value.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-gray-500 font-mono text-xs">
                      {new Date(a.timestamp).toLocaleString()}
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
