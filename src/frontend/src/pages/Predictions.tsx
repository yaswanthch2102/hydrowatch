import {
  AlertCircle,
  Brain,
  CheckCircle2,
  Droplets,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import { useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { Cell, RadialBar, RadialBarChart, ResponsiveContainer } from "recharts";
import type { SensorEntry } from "../hooks/useFirebaseData";
import { useTankCleanState } from "../hooks/useTankCleanState";
import {
  computeCleaningScore,
  getSeason,
  predictWaterUsage,
} from "../utils/mlPredictions";

interface OutletCtx {
  data: SensorEntry[];
  latestEntry: SensorEntry | null;
}

const SEASON_NAMES = ["Summer", "Monsoon", "Post-Monsoon", "Winter"];
const SEASON_ICONS = ["☀️", "🌧️", "🌤️", "❄️"];
const SEASON_NOTES = [
  "Higher evaporation expected — water usage tends to peak in summer months.",
  "Monsoon runoff may affect turbidity readings. Usage often drops during heavy rain periods.",
  "Transitional period — moderate usage expected with gradually stabilising water quality.",
  "Cooler temperatures reduce evaporation. Usage is typically at its lowest in winter.",
];

function ScoreGauge({ score }: { score: number }) {
  const color = score < 30 ? "#4ade80" : score < 60 ? "#facc15" : "#f87171";
  const data = [
    { name: "score", value: score, fill: color },
    { name: "bg", value: 100 - score, fill: "#1E1E2D" },
  ];

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ height: 180 }}
    >
      <ResponsiveContainer width="100%" height={180}>
        <RadialBarChart
          cx="50%"
          cy="50%"
          innerRadius={55}
          outerRadius={80}
          startAngle={225}
          endAngle={-45}
          data={data}
          barSize={18}
        >
          <RadialBar
            dataKey="value"
            cornerRadius={6}
            background={{ fill: "#13141C" }}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.fill} />
            ))}
          </RadialBar>
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-3xl font-bold" style={{ color }}>
          {score}
        </span>
        <span className="text-gray-500 text-xs">/ 100</span>
      </div>
    </div>
  );
}

function ConfidenceBar({ value }: { value: number }) {
  return (
    <div className="w-full bg-gray-800 rounded-full h-1.5 mt-2">
      <div
        className="h-1.5 rounded-full bg-gradient-to-r from-cyan-500 to-cyan-400 transition-all duration-700"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}

export function Predictions() {
  const { data } = useOutletContext<OutletCtx>();

  const predictions = useMemo(() => predictWaterUsage(data), [data]);
  const cleaning = useMemo(() => computeCleaningScore(data), [data]);

  const { cleaningRecommended, spikeCount, lastResetTime, resetCleaning } =
    useTankCleanState(cleaning.score);

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentSeason = getSeason(currentMonth);

  const statusColor =
    cleaning.score < 30
      ? "text-green-400"
      : cleaning.score < 60
        ? "text-yellow-400"
        : "text-red-400";
  const statusBg =
    cleaning.score < 30
      ? "bg-green-500/10 border-green-500/20"
      : cleaning.score < 60
        ? "bg-yellow-500/10 border-yellow-500/20"
        : "bg-red-500/10 border-red-500/20";

  return (
    <div className="space-y-6" data-ocid="predictions.page">
      <div>
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Brain className="w-5 h-5 text-purple-400" />
          AI Predictions
        </h2>
        <p className="text-gray-500 text-sm mt-0.5">
          ML-powered water usage &amp; tank health forecasting
        </p>
      </div>

      {/* Cleaning Recommended Alert */}
      {cleaningRecommended && (
        <div
          data-ocid="predictions.cleaning_alert"
          className="flex items-start justify-between gap-4 bg-orange-500/10 border border-orange-500/40 rounded-xl px-5 py-4"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-orange-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-orange-400 font-semibold text-sm">
                Tank Cleaning Recommended
              </p>
              <p className="text-orange-300/70 text-xs mt-0.5">
                Score has peaked {spikeCount} times above threshold. Clean the
                tank and press Reset when done.
              </p>
              {lastResetTime && (
                <p className="text-gray-600 text-xs mt-1">
                  Last cleaned: {new Date(lastResetTime).toLocaleString()}
                </p>
              )}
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

      {/* Model Status */}
      <div
        data-ocid="predictions.model_status_card"
        className="bg-[#1E1E2D] border border-gray-800 rounded-xl p-5"
      >
        <div className="flex items-center gap-3 mb-4">
          <h3 className="text-white font-semibold">Model Status</h3>
          {predictions.dataPoints > 0 ? (
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-400 shadow-[0_0_6px_#4ade80] animate-pulse" />
              <span className="text-green-400 text-xs">Active</span>
            </span>
          ) : (
            <span className="text-gray-600 text-xs">Waiting for data</span>
          )}
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <p className="text-gray-500 text-xs mb-1">Data Points</p>
            <p className="text-white font-bold text-xl">
              {predictions.dataPoints}
            </p>
          </div>
          <div>
            <p className="text-gray-500 text-xs mb-1">R² Score</p>
            <p className="text-white font-bold text-xl">
              {predictions.dataPoints > 0
                ? `${Math.round(predictions.r2 * 100)}%`
                : "—"}
            </p>
          </div>
          <div>
            <p className="text-gray-500 text-xs mb-1">Last Trained</p>
            <p className="text-white font-mono text-xs mt-1">
              {predictions.lastTrained
                ? predictions.lastTrained.toLocaleTimeString()
                : "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Water Usage Predictions */}
      <div>
        <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-cyan-400" />
          Water Usage Predictions
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div
            data-ocid="predictions.day_prediction_card"
            className="bg-[#1E1E2D] border border-cyan-500/20 rounded-xl p-5"
          >
            <p className="text-cyan-400 text-xs font-semibold uppercase tracking-wider mb-1">
              Next Day
            </p>
            <p className="text-white text-3xl font-bold">
              {predictions.nextDay > 0 ? `${predictions.nextDay}%` : "—"}
            </p>
            <p className="text-gray-500 text-xs mt-1">Predicted level drop</p>
            <ConfidenceBar value={predictions.confidence} />
            <p className="text-gray-600 text-xs mt-1">
              {predictions.confidence}% confidence
            </p>
          </div>

          <div
            data-ocid="predictions.week_prediction_card"
            className="bg-[#1E1E2D] border border-purple-500/20 rounded-xl p-5"
          >
            <p className="text-purple-400 text-xs font-semibold uppercase tracking-wider mb-1">
              Next Week
            </p>
            <p className="text-white text-3xl font-bold">
              {predictions.nextWeek > 0 ? `${predictions.nextWeek}%` : "—"}
            </p>
            <p className="text-gray-500 text-xs mt-1">Predicted level drop</p>
            <ConfidenceBar value={predictions.confidence} />
            <p className="text-gray-600 text-xs mt-1">
              {predictions.confidence}% confidence
            </p>
          </div>

          <div
            data-ocid="predictions.month_prediction_card"
            className="bg-[#1E1E2D] border border-blue-500/20 rounded-xl p-5"
          >
            <p className="text-blue-400 text-xs font-semibold uppercase tracking-wider mb-1">
              Next Month
            </p>
            <p className="text-white text-3xl font-bold">
              {predictions.nextMonth > 0 ? `${predictions.nextMonth}%` : "—"}
            </p>
            <p className="text-gray-500 text-xs mt-1">Predicted level drop</p>
            <ConfidenceBar value={predictions.confidence} />
            <p className="text-gray-600 text-xs mt-1">
              {predictions.confidence}% confidence
            </p>
          </div>
        </div>

        {predictions.dataPoints < 10 && (
          <div className="mt-3 flex items-center gap-2 text-yellow-400/80 text-xs bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-4 py-3">
            <AlertCircle className="w-4 h-4 shrink-0" />
            Predictions require at least 10 water usage events. Currently have{" "}
            {predictions.dataPoints}. Keep the ESP32 running to accumulate data.
          </div>
        )}
      </div>

      {/* Tank Cleaning Score */}
      <div
        data-ocid="predictions.cleaning_score_card"
        className="bg-[#1E1E2D] border border-gray-800 rounded-xl p-5"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white font-semibold flex items-center gap-2">
            <Droplets className="w-4 h-4 text-blue-400" />
            Tank Cleaning Score
          </h3>
          <button
            type="button"
            onClick={resetCleaning}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-700/50 text-gray-400 border border-gray-700 hover:bg-gray-700 hover:text-white text-xs font-medium transition-all"
          >
            <RefreshCw className="w-3 h-3" />
            Tank Cleaned
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <ScoreGauge score={cleaning.score} />
            <p className={`text-center font-semibold mt-2 ${statusColor}`}>
              {cleaning.score < 30
                ? "Clean"
                : cleaning.score < 60
                  ? "Attention Needed"
                  : "Urgent Cleaning"}
            </p>
            {lastResetTime && (
              <p className="text-gray-600 text-xs text-center mt-1">
                Last cleaned: {new Date(lastResetTime).toLocaleDateString()}
              </p>
            )}
          </div>

          {/* Factors Table */}
          <div data-ocid="predictions.factors_table">
            <p className="text-gray-500 text-xs uppercase tracking-wider mb-3">
              Contributing Factors
            </p>
            <div className="space-y-2">
              {cleaning.factors.map((f) => {
                const badgeColor =
                  f.status === "good"
                    ? "text-green-400 bg-green-500/10"
                    : f.status === "warning"
                      ? "text-yellow-400 bg-yellow-500/10"
                      : "text-red-400 bg-red-500/10";
                return (
                  <div
                    key={f.name}
                    className="flex items-center justify-between gap-2 py-2 border-b border-gray-800/60 last:border-0"
                  >
                    <div className="min-w-0">
                      <p className="text-gray-300 text-sm truncate">{f.name}</p>
                      <p className="text-gray-600 text-xs font-mono">
                        {f.value}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-gray-400 text-xs font-mono">
                        +{f.contribution}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${badgeColor}`}
                      >
                        {f.status}
                      </span>
                    </div>
                  </div>
                );
              })}
              {cleaning.factors.length === 0 && (
                <p className="text-gray-600 text-sm py-4 text-center">
                  No data available
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Recommendation */}
        <div
          data-ocid="predictions.recommendation_card"
          className={`mt-5 flex items-start gap-3 rounded-lg border px-4 py-3 ${statusBg}`}
        >
          {cleaning.score < 30 ? (
            <CheckCircle2
              className={`w-4 h-4 mt-0.5 shrink-0 ${statusColor}`}
            />
          ) : (
            <AlertCircle className={`w-4 h-4 mt-0.5 shrink-0 ${statusColor}`} />
          )}
          <p className={`text-sm font-medium ${statusColor}`}>
            {cleaning.recommendation}
          </p>
        </div>
      </div>

      {/* Season Info */}
      <div className="bg-[#1E1E2D] border border-gray-800 rounded-xl p-5">
        <h3 className="text-white font-semibold mb-3">
          Current Season Context
        </h3>
        <div className="flex items-start gap-4">
          <span className="text-4xl">{SEASON_ICONS[currentSeason]}</span>
          <div>
            <p className="text-white font-semibold">
              {SEASON_NAMES[currentSeason]}
            </p>
            <p className="text-gray-500 text-xs mt-0.5 uppercase tracking-wider">
              {now.toLocaleString("default", { month: "long" })} — India Season
              Calendar
            </p>
            <p className="text-gray-400 text-sm mt-2">
              {SEASON_NOTES[currentSeason]}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
