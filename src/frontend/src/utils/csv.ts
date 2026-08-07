import type { SensorEntry } from "../hooks/useFirebaseData";

export function exportCSV(data: SensorEntry[]) {
  const header = "ID,Timestamp,TDS,Turbidity,pH,WaterLevel";
  const rows = data.map((d) => {
    const date = new Date(d.timestamp).toISOString();
    return `${d.id},${date},${d.TDS},${d.Turbidity},${d.pH},${d.WaterLevel}`;
  });
  const csv = [header, ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "WaterQualityData.csv";
  a.click();
  URL.revokeObjectURL(url);
}
