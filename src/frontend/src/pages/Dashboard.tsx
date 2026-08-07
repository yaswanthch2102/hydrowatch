import {
  AlertTriangle,
  Droplets,
  Eye,
  FlaskConical,
  Power,
  RefreshCw,
  Waves,
} from "lucide-react";
import { useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth } from "../contexts/AuthContext";
import type { SensorEntry } from "../hooks/useFirebaseData";
import { useMotorControl } from "../hooks/useMotorControl";
import { useTankCleanState } from "../hooks/useTankCleanState";
import { checkAlarms } from "../utils/alarms";
import { computeCleaningScore } from "../utils/mlPredictions";

interface OutletCtx {
  data: SensorEntry[];
  latestEntry: SensorEntry | null;
}

function MetricCard({
  label,
  value,
  unit,
  icon: Icon,
  color,
  hasAlarm,
  ocid,
}: {
  label: string;
  value: string;
  unit: string;
  icon: React.ElementType;
  color: string;
  hasAlarm: boolean;
  ocid: string;
}) {
  return (
    <div
      data-ocid={ocid}
      className={`bg-[#1E1E2D] border rounded-xl p-5 flex items-start justify-between transition-all ${
        hasAlarm ? "border-red-500/60 alarm-pulse" : "border-gray-800"
      }`}
    >
      <div>
        <p className="text-gray-500 text-xs font-medium uppercase tracking-wider mb-1">
          {label}
        </p>
        <p className="text-2xl font-bold text-white">
          {value}
          <span className="text-sm font-normal text-gray-500 ml-1">{unit}</span>
        </p>
        {hasAlarm && (
          <p className="text-red-400 text-xs mt-1.5 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" /> Alert triggered
          </p>
        )}
      </div>
      <div className={`p-2.5 rounded-lg ${color} bg-opacity-10`}>
        <Icon className={`w-5 h-5 ${color.replace("bg-", "text-")}`} />
      </div>
    </div>
  );
}

function MiniChart({
  chartData,
  dataKey,
  color,
  gradId,
  ocid,
}: {
  chartData: SensorEntry[];
  dataKey: keyof SensorEntry;
  color: string;
  gradId: string;
  ocid: string;
}) {
  const formatted = chartData.map((d) => ({
    t: new Date(d.timestamp).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }),
    v: d[dataKey] as number,
  }));

  return (
    <div
      data-ocid={ocid}
      className="bg-[#1E1E2D] border border-gray-800 rounded-xl p-5"
    >
      <p className="text-gray-400 text-sm font-medium mb-4 capitalize">
        {String(dataKey)} Trend
      </p>
      <ResponsiveContainer width="100%" height={120}>
        <AreaChart
          data={formatted}
          margin={{ top: 5, right: 5, left: -20, bottom: 0 }}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
          <XAxis dataKey="t" hide />
          <YAxis tick={{ fill: "#6b7280", fontSize: 11 }} />
          <Tooltip
            contentStyle={{
              background: "#13141C",
              border: "1px solid #374151",
              borderRadius: "8px",
              fontSize: "12px",
            }}
            labelStyle={{ color: "#9ca3af" }}
            itemStyle={{ color: color }}
          />
          <Area
            type="monotone"
            dataKey="v"
            stroke={color}
            strokeWidth={2}
            fill={`url(#${gradId})`}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function MotorControlCard() {
  const { currentUser } = useAuth();
  const { motorState, loading, updating, toggleMotor } = useMotorControl(
    currentUser?.uid ?? null,
  );

  return (
    <div
      data-ocid="dashboard.motor_control"
      className="bg-[#1E1E2D] border border-gray-800 rounded-xl p-5 flex items-center justify-between"
    >
      <div className="flex items-center gap-4">
        <div
          className={`p-3 rounded-xl ${
            motorState ? "bg-green-500/10" : "bg-gray-700/30"
          }`}
        >
          <Power
            className={`w-6 h-6 ${
              motorState ? "text-green-400" : "text-gray-500"
            }`}
          />
        </div>
        <div>
          <p className="text-gray-500 text-xs font-medium uppercase tracking-wider">
            Motor Control
          </p>
          {loading ? (
            <p className="text-gray-400 text-sm mt-0.5">Loading...</p>
          ) : (
            <p
              className={`text-lg font-bold mt-0.5 ${
                motorState ? "text-green-400" : "text-gray-400"
              }`}
            >
              {motorState ? "ON" : "OFF"}
            </p>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={toggleMotor}
        disabled={loading || updating}
        className={`px-5 py-2.5 rounded-lg font-semibold text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
          motorState
            ? "bg-red-500/20 text-red-400 border border-red-500/40 hover:bg-red-500/30"
            : "bg-green-500/20 text-green-400 border border-green-500/40 hover:bg-green-500/30"
        }`}
      >
        {updating ? "Updating..." : motorState ? "Turn OFF" : "Turn ON"}
      </button>
    </div>
  );
}

export function Dashboard() {
  const { data, latestEntry } = useOutletContext<OutletCtx>();
  const alarms = checkAlarms(latestEntry);
  const last20 = data.slice(-20);
  const alarmSet = new Set(alarms.map((a) => a.parameter));

  const cleaning = useMemo(() => computeCleaningScore(data), [data]);
  const { cleaningRecommended, spikeCount, lastResetTime, resetCleaning } =
    useTankCleanState(cleaning.score);

  const ph = latestEntry?.pH?.toFixed(2) ?? "—";
  const wl = latestEntry?.WaterLevel?.toFixed(1) ?? "0";
  const turb = latestEntry?.Turbidity?.toFixed(1) ?? "—";
  const tds = latestEntry?.TDS?.toFixed(1) ?? "—";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">Dashboard</h2>
        <p className="text-gray-500 text-sm mt-0.5">Live sensor overview</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="pH Value"
          value={ph}
          unit="pH"
          icon={Droplets}
          color="bg-cyan-400"
          hasAlarm={alarmSet.has("pH")}
          ocid="dashboard.ph_card"
        />
        <MetricCard
          label="Water Level"
          value={wl}
          unit="cm"
          icon={Waves}
          color="bg-blue-400"
          hasAlarm={alarmSet.has("WaterLevel")}
          ocid="dashboard.waterlevel_card"
        />
        <MetricCard
          label="Turbidity"
          value={turb}
          unit="NTU"
          icon={Eye}
          color="bg-purple-500"
          hasAlarm={alarmSet.has("Turbidity")}
          ocid="dashboard.turbidity_card"
        />
        <MetricCard
          label="TDS"
          value={tds}
          unit="ppm"
          icon={FlaskConical}
          color="bg-green-400"
          hasAlarm={alarmSet.has("TDS")}
          ocid="dashboard.tds_card"
        />
      </div>

      <MotorControlCard />

      {/* Tank Cleaning Alert */}
      {cleaningRecommended && (
        <div
          data-ocid="dashboard.tank_clean_alert"
          className="flex items-start justify-between gap-4 bg-orange-500/10 border border-orange-500/40 rounded-xl px-5 py-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-orange-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-orange-400 font-semibold text-sm">
                Tank Cleaning Recommended
              </p>
              <p className="text-orange-300/70 text-xs mt-0.5">
                Score peaked {spikeCount} times above threshold.{" "}
                {lastResetTime
                  ? `Last cleaned: ${new Date(lastResetTime).toLocaleDateString()}.`
                  : ""}{" "}
                Press Reset after cleaning.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetCleaning}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500/20 text-orange-400 border border-orange-500/40 hover:bg-orange-500/30 text-sm font-medium transition-all shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <MiniChart
          chartData={last20}
          dataKey="pH"
          color="#22d3ee"
          gradId="phGrad"
          ocid="dashboard.ph_chart"
        />
        <MiniChart
          chartData={last20}
          dataKey="WaterLevel"
          color="#60a5fa"
          gradId="wlGrad"
          ocid="dashboard.waterlevel_chart"
        />
      </div>

      <div
        data-ocid="dashboard.alarms_summary"
        className="bg-[#1E1E2D] border border-gray-800 rounded-xl p-5"
      >
        <div className="flex items-center gap-2 mb-4">
          <AlertTriangle className="w-5 h-5 text-yellow-400" />
          <h3 className="text-white font-semibold">Active Alarms</h3>
          {alarms.length > 0 && (
            <span className="bg-red-500/20 text-red-400 text-xs px-2 py-0.5 rounded-full font-medium">
              {alarms.length}
            </span>
          )}
        </div>
        {alarms.length === 0 ? (
          <p className="text-gray-500 text-sm">
            ✓ All parameters within safe range
          </p>
        ) : (
          <ul className="space-y-2">
            {alarms.map((a) => (
              <li
                key={`${a.parameter}-${a.type}`}
                className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-3"
              >
                <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
                <span className="text-red-300 text-sm">{a.message}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
