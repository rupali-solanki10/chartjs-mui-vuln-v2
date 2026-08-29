import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from "chart.js";
import type { ChartOptions } from "chart.js";
import { countRiskFactors } from "../utils/dataUtils";
import { useChartTheme } from "../utils/useChartTheme";
import type { Vulnerability } from "../types";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

/**
 * Per-image risk factor frequency (Dashboard.tsx only — a fleet-wide copy
 * of this chart used to also render on Overview.tsx, removed as a
 * duplicate of the same chart type). No internal chart title — the card
 * around this component already renders one via Typography, and Chart.js's
 * own title plugin used to render a second, differently-fonted copy of the
 * same text directly underneath it.
 */
export default function RiskFactorsChart({ vulns }: { vulns: Vulnerability[] }) {
  const { fontFamily, textColor, gridColor, accentColor } = useChartTheme();
  const counts = countRiskFactors(vulns).slice(0, 10);
  const labels = counts.map((c) => c.factor);
  const dataVals = counts.map((c) => c.count);

  const data = {
    labels,
    datasets: [
      {
        label: "Frequency",
        data: dataVals,
        backgroundColor: accentColor,
        borderRadius: 4,
      },
    ],
  };

  const options: ChartOptions<"bar"> = {
    indexAxis: "y" as const,
    responsive: true,
    plugins: {
      legend: { display: false },
      tooltip: { titleFont: { family: fontFamily }, bodyFont: { family: fontFamily } },
    },
    scales: {
      x: {
        beginAtZero: true,
        ticks: { color: textColor, font: { family: fontFamily } },
        grid: { color: gridColor },
      },
      y: { ticks: { color: textColor, font: { family: fontFamily } }, grid: { display: false } },
    },
  };

  return <Bar data={data} options={options} />;
}
