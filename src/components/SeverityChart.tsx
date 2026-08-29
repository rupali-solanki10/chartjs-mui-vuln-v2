import type { Metadata } from "../types";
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
import { SEVERITY_COLORS } from "../theme";
import { useChartTheme } from "../utils/useChartTheme";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function SeverityChart({
  metadata,
}: {
  metadata?: Metadata | undefined;
}) {
  const { fontFamily, textColor, gridColor } = useChartTheme();
  const labels = ["critical", "high", "medium", "low"];
  const counts = [
    metadata?.criticalVulns || 0,
    metadata?.highVulns || 0,
    metadata?.mediumVulns || 0,
    metadata?.lowVulns || 0,
  ];

  const data = {
    labels,
    datasets: [
      {
        label: "Count",
        data: counts,
        backgroundColor: [
          SEVERITY_COLORS.critical,
          SEVERITY_COLORS.high,
          SEVERITY_COLORS.medium,
          SEVERITY_COLORS.low,
        ],
        borderRadius: 4,
        maxBarThickness: 64,
      },
    ],
  };

  const options: ChartOptions<"bar"> = {
    responsive: true,
    plugins: {
      legend: { display: false },
      tooltip: { titleFont: { family: fontFamily }, bodyFont: { family: fontFamily } },
    },
    scales: {
      x: { ticks: { color: textColor, font: { family: fontFamily } }, grid: { display: false } },
      y: {
        beginAtZero: true,
        ticks: { color: textColor, font: { family: fontFamily } },
        grid: { color: gridColor },
      },
    },
  };

  return <Bar data={data} options={options} />;
}
