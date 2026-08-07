export interface SensorEntry {
  id: string;
  timestamp: number;
  pH: number;
  WaterLevel: number;
  TDS: number;
  Turbidity: number;
}

// India seasons by month (0-indexed)
// Summer: Mar-May (2-4) = 0, Monsoon: Jun-Sep (5-8) = 1, Post-Monsoon: Oct-Nov (9-10) = 2, Winter: Dec-Feb (11,0,1) = 3
export function getSeason(month: number): number {
  if (month >= 2 && month <= 4) return 0; // Summer
  if (month >= 5 && month <= 8) return 1; // Monsoon
  if (month >= 9 && month <= 10) return 2; // Post-Monsoon
  return 3; // Winter
}

export function computeWaterUsageEvents(data: SensorEntry[]): Array<{
  timestamp: number;
  usage: number;
  hour: number;
  dayOfWeek: number;
  month: number;
  season: number;
}> {
  const events: Array<{
    timestamp: number;
    usage: number;
    hour: number;
    dayOfWeek: number;
    month: number;
    season: number;
  }> = [];

  for (let i = 1; i < data.length; i++) {
    const drop = data[i - 1].WaterLevel - data[i].WaterLevel;
    if (drop > 0.5) {
      const d = new Date(data[i].timestamp);
      events.push({
        timestamp: data[i].timestamp,
        usage: drop,
        hour: d.getHours(),
        dayOfWeek: d.getDay(),
        month: d.getMonth(),
        season: getSeason(d.getMonth()),
      });
    }
  }
  return events;
}

export function polyFeatures(x: number[]): number[] {
  const result = [...x];
  for (let i = 0; i < x.length; i++) {
    for (let j = i; j < x.length; j++) {
      result.push(x[i] * x[j]);
    }
  }
  return result;
}

export function fitLinearRegression(X: number[][], y: number[]): number[] {
  const n = X.length;
  if (n === 0 || X[0].length === 0) return [];
  const m = X[0].length;

  // Normal equations: w = (X^T X)^-1 X^T y
  // Build X^T X
  const XtX: number[][] = Array.from({ length: m }, () => new Array(m).fill(0));
  const Xty: number[] = new Array(m).fill(0);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      Xty[j] += X[i][j] * y[i];
      for (let k = 0; k < m; k++) {
        XtX[j][k] += X[i][j] * X[i][k];
      }
    }
  }

  // Add small regularization to diagonal
  for (let j = 0; j < m; j++) {
    XtX[j][j] += 1e-6;
  }

  // Gaussian elimination to solve XtX * w = Xty
  const aug: number[][] = XtX.map((row, i) => [...row, Xty[i]]);

  for (let col = 0; col < m; col++) {
    let maxRow = col;
    for (let r = col + 1; r < m; r++) {
      if (Math.abs(aug[r][col]) > Math.abs(aug[maxRow][col])) maxRow = r;
    }
    [aug[col], aug[maxRow]] = [aug[maxRow], aug[col]];

    const pivot = aug[col][col];
    if (Math.abs(pivot) < 1e-12) continue;

    for (let r = 0; r < m; r++) {
      if (r === col) continue;
      const factor = aug[r][col] / pivot;
      for (let c = col; c <= m; c++) {
        aug[r][c] -= factor * aug[col][c];
      }
    }
  }

  return aug.map((row, i) =>
    Math.abs(aug[i][i]) < 1e-12 ? 0 : row[m] / aug[i][i],
  );
}

export function rSquared(y: number[], yPred: number[]): number {
  const yMean = y.reduce((s, v) => s + v, 0) / y.length;
  const ssTot = y.reduce((s, v) => s + (v - yMean) ** 2, 0);
  const ssRes = y.reduce((s, v, i) => s + (v - yPred[i]) ** 2, 0);
  if (ssTot === 0) return 1;
  return Math.max(0, 1 - ssRes / ssTot);
}

function buildFeatureVector(
  hour: number,
  dayOfWeek: number,
  month: number,
  season: number,
): number[] {
  const h2pi = (2 * Math.PI * hour) / 24;
  const d2pi = (2 * Math.PI * dayOfWeek) / 7;
  const m2pi = (2 * Math.PI * month) / 12;
  return polyFeatures([
    Math.sin(h2pi),
    Math.cos(h2pi),
    Math.sin(d2pi),
    Math.cos(d2pi),
    Math.sin(m2pi),
    Math.cos(m2pi),
    season / 3.0,
    1.0,
  ]);
}

function dot(a: number[], b: number[]): number {
  return a.reduce((s, v, i) => s + v * b[i], 0);
}

export function predictWaterUsage(data: SensorEntry[]): {
  nextDay: number;
  nextWeek: number;
  nextMonth: number;
  confidence: number;
  dataPoints: number;
  r2: number;
  lastTrained: Date | null;
} {
  const events = computeWaterUsageEvents(data);

  if (events.length < 10) {
    return {
      nextDay: 0,
      nextWeek: 0,
      nextMonth: 0,
      confidence: 0,
      dataPoints: events.length,
      r2: 0,
      lastTrained: null,
    };
  }

  const X = events.map((e) =>
    buildFeatureVector(e.hour, e.dayOfWeek, e.month, e.season),
  );
  const y = events.map((e) => e.usage);

  const weights = fitLinearRegression(X, y);
  const yPred = X.map((row) => Math.max(0, dot(row, weights)));
  const r2 = rSquared(y, yPred);

  // Predict typical day: average across hours 6-22
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentDow = now.getDay();
  const currentSeason = getSeason(currentMonth);

  let dailySum = 0;
  let count = 0;
  for (let h = 6; h <= 22; h++) {
    const fv = buildFeatureVector(h, currentDow, currentMonth, currentSeason);
    dailySum += Math.max(0, dot(fv, weights));
    count++;
  }
  const nextDay = count > 0 ? (dailySum / count) * 17 : 0; // scale to full 17-hour window

  const confidence = Math.min(
    100,
    Math.max(0, (events.length / 50) * 100 * Math.max(0, r2)),
  );

  return {
    nextDay: Math.round(nextDay * 10) / 10,
    nextWeek: Math.round(nextDay * 7 * 10) / 10,
    nextMonth: Math.round(nextDay * 30 * 10) / 10,
    confidence: Math.round(confidence),
    dataPoints: events.length,
    r2: Math.round(r2 * 1000) / 1000,
    lastTrained: new Date(),
  };
}

function linearSlope(values: number[]): number {
  if (values.length < 2) return 0;
  const n = values.length;
  const xMean = (n - 1) / 2;
  const yMean = values.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (i - xMean) * (values[i] - yMean);
    den += (i - xMean) ** 2;
  }
  return den === 0 ? 0 : num / den;
}

export function computeCleaningScore(data: SensorEntry[]): {
  score: number;
  factors: Array<{
    name: string;
    value: string;
    contribution: number;
    status: "good" | "warning" | "critical";
  }>;
  recommendation: string;
} {
  if (data.length === 0) {
    return {
      score: 0,
      factors: [],
      recommendation: "No data available to assess tank health.",
    };
  }

  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recent = data.filter((d) => d.timestamp >= sevenDaysAgo);
  const sample = recent.length > 0 ? recent : data.slice(-20);

  // pH factor
  const phAvg = sample.reduce((s, d) => s + d.pH, 0) / sample.length;
  const phContrib = Math.min(30, Math.abs(phAvg - 7.0) * 15);
  const phStatus: "good" | "warning" | "critical" =
    phContrib < 10 ? "good" : phContrib < 20 ? "warning" : "critical";

  // TDS slope factor
  const tdsValues = sample.map((d) => d.TDS);
  const tdsSlope = linearSlope(tdsValues);
  const tdsSlopePerDay = tdsSlope * (86400000 / 15000); // scale to per-day
  const tdsContrib = Math.min(25, Math.max(0, tdsSlopePerDay * 5));
  const tdsStatus: "good" | "warning" | "critical" =
    tdsContrib < 8 ? "good" : tdsContrib < 16 ? "warning" : "critical";

  // Turbidity factor
  const turbAvg = sample.reduce((s, d) => s + d.Turbidity, 0) / sample.length;
  const turbContrib = Math.min(25, turbAvg * 0.5);
  const turbStatus: "good" | "warning" | "critical" =
    turbContrib < 8 ? "good" : turbContrib < 16 ? "warning" : "critical";

  // Time factor
  const earliest = data[0].timestamp;
  const daysSince = (Date.now() - earliest) / (24 * 60 * 60 * 1000);
  const timeContrib = Math.min(20, daysSince * 0.1);
  const timeStatus: "good" | "warning" | "critical" =
    timeContrib < 7 ? "good" : timeContrib < 14 ? "warning" : "critical";

  const score = Math.min(
    100,
    Math.max(0, phContrib + tdsContrib + turbContrib + timeContrib),
  );

  const recommendation =
    score < 30
      ? "Tank is clean, no action needed"
      : score < 60
        ? "Consider scheduling cleaning soon"
        : "Tank cleaning recommended urgently";

  return {
    score: Math.round(score),
    factors: [
      {
        name: "pH Balance",
        value: `${phAvg.toFixed(2)} pH`,
        contribution: Math.round(phContrib),
        status: phStatus,
      },
      {
        name: "TDS Trend",
        value: `${tdsSlopePerDay.toFixed(1)} ppm/day`,
        contribution: Math.round(tdsContrib),
        status: tdsStatus,
      },
      {
        name: "Turbidity",
        value: `${turbAvg.toFixed(1)} NTU`,
        contribution: Math.round(turbContrib),
        status: turbStatus,
      },
      {
        name: "Usage Duration",
        value: `${Math.round(daysSince)} days`,
        contribution: Math.round(timeContrib),
        status: timeStatus,
      },
    ],
    recommendation,
  };
}
