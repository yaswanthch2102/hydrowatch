import type { SensorEntry } from "../hooks/useFirebaseData";

export interface Alarm {
  parameter: string;
  type: string;
  value: number;
  message: string;
  timestamp: number;
}

export function checkAlarms(entry: SensorEntry | null): Alarm[] {
  if (!entry) return [];
  const alarms: Alarm[] = [];
  const ts = entry.timestamp;

  if (entry.WaterLevel < 15) {
    alarms.push({
      parameter: "WaterLevel",
      type: "Low",
      value: entry.WaterLevel,
      message: `Low Water Level! Current: ${entry.WaterLevel.toFixed(1)} cm (min 15 cm)`,
      timestamp: ts,
    });
  }
  if (entry.pH < 5) {
    alarms.push({
      parameter: "pH",
      type: "Low",
      value: entry.pH,
      message: `pH Value too low! Current: ${entry.pH.toFixed(2)} (min 5)`,
      timestamp: ts,
    });
  }
  if (entry.Turbidity > 150) {
    alarms.push({
      parameter: "Turbidity",
      type: "High",
      value: entry.Turbidity,
      message: `High Turbidity! Current: ${entry.Turbidity.toFixed(1)} NTU (max 150)`,
      timestamp: ts,
    });
  }
  if (entry.TDS > 800) {
    alarms.push({
      parameter: "TDS",
      type: "High",
      value: entry.TDS,
      message: `High TDS! Current: ${entry.TDS.toFixed(1)} ppm (max 800)`,
      timestamp: ts,
    });
  }
  return alarms;
}

export function getHistoricalAlarms(data: SensorEntry[]): Alarm[] {
  const alarms: Alarm[] = [];
  for (const entry of data) {
    alarms.push(...checkAlarms(entry));
  }
  return alarms.slice(-50).reverse();
}
