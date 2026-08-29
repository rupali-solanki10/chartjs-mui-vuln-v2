import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
} from "chart.js";
import type { ChartOptions } from "chart.js";
import { timeSeriesByMonth } from "../utils/dataUtils";
import { useChartTheme } from "../utils/useChartTheme";
import type { Vulnerability } from "../types";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

/**
 * No internal chart title (see RiskFactorsChart.tsx for why) — the
 * surrounding card already says "Vulnerabilities over time". Line color
 * now comes from the app's own theme accent instead of a hardcoded cyan,
 * and point markers are hidden except on hover so the raw month-to-month
 * swings in this dataset (real, not a rendering artifact) read as a line
 * to trace rather than a scatter of dots.
 */
export default function TimeSeriesChart({ vulns }: { vulns: Vulnerability[] }) {
  const { fontFamily, textColor, gridColor, accentColor } = useChartTheme();
  const series = timeSeriesByMonth(vulns as Vulnerability[], "published");
  const labels = series.map((s) => s.date);
  const dataVals = series.map((s) => s.count);

  const data = {
    labels,
    datasets: [
      {
        label: "Published vulns per month",
        data: dataVals,
        borderColor: accentColor,
        backgroundColor: `${accentColor}22`,
        fill: true,
        tension: 0.3,
        pointRadius: 0,
        pointHoverRadius: 4,
        borderWidth: 2,
      },
    ],
  };

  const options: ChartOptions<"line"> = {
    responsive: true,
    plugins: {
      legend: {
        position: "top" as const,
        labels: { color: textColor, font: { family: fontFamily } },
      },
      tooltip: { titleFont: { family: fontFamily }, bodyFont: { family: fontFamily } },
    },
    scales: {
      x: { ticks: { color: textColor, font: { family: fontFamily } }, grid: { color: gridColor } },
      y: {
        beginAtZero: true,
        ticks: { color: textColor, font: { family: fontFamily } },
        grid: { color: gridColor },
      },
    },
  };

  return <Line data={data} options={options} />;
}
