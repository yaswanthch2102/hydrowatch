import {
  AlertCircle,
  CheckCircle,
  Clock,
  Cpu,
  HelpCircle,
  RefreshCw,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useOutletContext } from "react-router-dom";
import type { SensorEntry } from "../hooks/useFirebaseData";

interface OutletCtx {
  data: SensorEntry[];
  latestEntry: SensorEntry | null;
}

function calcUptime(data: SensorEntry[]): string {
  if (data.length < 2) return "N/A";
  const first = data[0].timestamp;
  const last = data[data.length - 1].timestamp;
  const ms = last - first;
  const hours = Math.floor(ms / 3_600_000);
  const mins = Math.floor((ms % 3_600_000) / 60_000);
  return `${hours}h ${mins}m`;
}

function calcFrequency(data: SensorEntry[]): string {
  if (data.length < 2) return "N/A";
  const recent = data.slice(-10);
  let totalMs = 0;
  for (let i = 1; i < recent.length; i++) {
    totalMs += recent[i].timestamp - recent[i - 1].timestamp;
  }
  const avgMs = totalMs / (recent.length - 1);
  if (avgMs < 60_000) return `${Math.round(avgMs / 1000)}s`;
  return `${Math.round(avgMs / 60_000)}m`;
}

export function Devices() {
  const { data, latestEntry } = useOutletContext<OutletCtx>();
  const isOnline = latestEntry
    ? Date.now() - latestEntry.timestamp < 60_000
    : false;
  const lastSeen = latestEntry
    ? new Date(latestEntry.timestamp).toLocaleString()
    : "Never";
  const uptime = calcUptime(data);
  const freq = calcFrequency(data);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">Devices</h2>
        <p className="text-gray-500 text-sm mt-0.5">
          ESP32 sensor node status and diagnostics
        </p>
      </div>

      {/* Status card */}
      <div
        data-ocid="devices.status_card"
        className="bg-[#1E1E2D] border border-gray-800 rounded-xl p-6"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div
              className={`p-3 rounded-xl ${isOnline ? "bg-green-500/15 border border-green-500/30" : "bg-red-500/15 border border-red-500/30"}`}
            >
              <Cpu
                className={`w-6 h-6 ${isOnline ? "text-green-400" : "text-red-400"}`}
              />
            </div>
            <div>
              <h3 className="text-white font-bold text-lg">
                ESP32 Sensor Node
              </h3>
              <p className="text-gray-500 text-sm">
                Primary water quality sensor
              </p>
            </div>
          </div>
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-sm font-medium ${
              isOnline
                ? "bg-green-500/10 border-green-500/30 text-green-400"
                : "bg-red-500/10 border-red-500/30 text-red-400"
            }`}
          >
            {isOnline ? (
              <Wifi className="w-4 h-4" />
            ) : (
              <WifiOff className="w-4 h-4" />
            )}
            {isOnline ? "Connected" : "Disconnected"}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
          <div className="bg-[#13141C] rounded-lg p-4">
            <div className="flex items-center gap-2 text-gray-500 text-xs font-medium uppercase tracking-wider mb-2">
              <Clock className="w-3.5 h-3.5" /> Last Seen
            </div>
            <p className="text-gray-200 font-mono text-sm">{lastSeen}</p>
          </div>
          <div className="bg-[#13141C] rounded-lg p-4">
            <div className="flex items-center gap-2 text-gray-500 text-xs font-medium uppercase tracking-wider mb-2">
              <RefreshCw className="w-3.5 h-3.5" /> Data Frequency
            </div>
            <p className="text-cyan-400 font-mono text-sm font-bold">{freq}</p>
          </div>
          <div className="bg-[#13141C] rounded-lg p-4">
            <div className="flex items-center gap-2 text-gray-500 text-xs font-medium uppercase tracking-wider mb-2">
              <Cpu className="w-3.5 h-3.5" /> Tracked Duration
            </div>
            <p className="text-green-400 font-mono text-sm font-bold">
              {uptime}
            </p>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-gray-800">
          <p className="text-gray-500 text-xs">
            Total data points recorded:{" "}
            <span className="text-gray-300 font-mono font-semibold">
              {data.length}
            </span>
          </p>
        </div>
      </div>

      {/* Help section */}
      <div
        data-ocid="devices.help_section"
        className="bg-[#1E1E2D] border border-gray-800 rounded-xl p-6"
      >
        <div className="flex items-center gap-2 mb-5">
          <HelpCircle className="w-5 h-5 text-yellow-400" />
          <h3 className="text-white font-semibold">Troubleshooting Guide</h3>
        </div>

        <div className="space-y-4">
          {[
            {
              icon: CheckCircle,
              color: "text-green-400",
              title: "Check Power Supply",
              desc: "Ensure the ESP32 is powered via a 5V USB cable or stable 3.3V supply. An unstable power source causes random disconnections.",
            },
            {
              icon: CheckCircle,
              color: "text-cyan-400",
              title: "Verify Wi-Fi Credentials",
              desc: "Confirm the SSID and password in the firmware match your current network. The ESP32 requires 2.4GHz Wi-Fi — 5GHz is not supported.",
            },
            {
              icon: CheckCircle,
              color: "text-blue-400",
              title: "Check Firebase Rules",
              desc: "Ensure your Firebase Realtime Database security rules allow write access from the ESP32's IP or are set to allow authenticated reads/writes.",
            },
            {
              icon: AlertCircle,
              color: "text-yellow-400",
              title: "Sensor Calibration",
              desc: "pH and TDS sensors may drift over time. Recalibrate using known buffer solutions (pH 4.0 and 7.0) every 30 days for accurate readings.",
            },
            {
              icon: AlertCircle,
              color: "text-orange-400",
              title: "Serial Monitor Check",
              desc: "Connect ESP32 via USB and open Serial Monitor (115200 baud). Look for Firebase connection logs or error messages to diagnose issues.",
            },
          ].map(({ icon: Icon, color, title, desc }) => (
            <div key={title} className="flex items-start gap-3">
              <Icon
                className={`w-4.5 h-4.5 w-5 h-5 flex-shrink-0 mt-0.5 ${color}`}
              />
              <div>
                <p className="text-gray-200 text-sm font-medium">{title}</p>
                <p className="text-gray-500 text-sm mt-0.5 leading-relaxed">
                  {desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
