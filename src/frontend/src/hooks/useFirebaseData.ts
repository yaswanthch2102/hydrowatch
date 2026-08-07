import { onValue, ref } from "firebase/database";
import { useEffect, useState } from "react";
import { database } from "../firebase.js";
import { decodeFirebasePushId } from "../utils/timestamp";

export interface SensorEntry {
  id: string;
  timestamp: number;
  TDS: number;
  Turbidity: number;
  pH: number;
  WaterLevel: number;
}

interface UseFirebaseDataReturn {
  data: SensorEntry[];
  latestEntry: SensorEntry | null;
  loading: boolean;
  error: string | null;
}

export function useFirebaseData(uid: string | null): UseFirebaseDataReturn {
  const [data, setData] = useState<SensorEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) {
      setLoading(false);
      setData([]);
      return;
    }

    const path = `/users/${uid}/WaterQualityData/History`;
    const dbRef = ref(database, path);

    const unsubscribe = onValue(
      dbRef,
      (snapshot) => {
        const val = snapshot.val();
        if (val && typeof val === "object") {
          const entries: SensorEntry[] = Object.entries(val)
            .map(([id, raw]) => {
              const r = raw as Record<string, unknown>;
              return {
                id,
                timestamp: decodeFirebasePushId(id),
                TDS: Number(r.TDS ?? r.tds ?? 0),
                Turbidity: Number(r.Turbidity ?? r.turbidity ?? 0),
                pH: Number(r.pH ?? r.ph ?? 0),
                WaterLevel: Number(
                  r.WaterLevel ?? r.waterLevel ?? r.water_level ?? 0,
                ),
              };
            })
            .sort((a, b) => a.timestamp - b.timestamp);
          setData(entries);
          setError(null);
        } else {
          setData([]);
        }
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
    );

    return () => unsubscribe();
  }, [uid]);

  const latestEntry = data.length > 0 ? data[data.length - 1] : null;

  return { data, latestEntry, loading, error };
}
