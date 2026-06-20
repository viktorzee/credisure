"use client";

interface ScoreGaugeProps {
  score: number;
}

export default function ScoreGauge({ score }: ScoreGaugeProps) {
  const pct = ((score - 300) / (850 - 300)) * 100;

  const color =
    score >= 800 ? "#22c55e" :
    score >= 740 ? "#84cc16" :
    score >= 670 ? "#f59e0b" :
    score >= 580 ? "#f97316" : "#ef4444";

  // Arc: 270° sweep starting from 135° (bottom-left to bottom-right)
  const r = 54;
  const circumference = 2 * Math.PI * r;
  const arcLength = circumference * 0.75;
  const offset = arcLength - (pct / 100) * arcLength;

  return (
    <div className="flex flex-col items-center">
      <svg width="140" height="100" viewBox="0 0 140 100" overflow="visible">
        {/* Track */}
        <path
          d="M 15 85 A 55 55 0 1 1 125 85"
          fill="none"
          stroke="#e5e7eb"
          strokeWidth="12"
          strokeLinecap="round"
          className="dark:stroke-gray-700"
        />
        {/* Fill */}
        <path
          d="M 15 85 A 55 55 0 1 1 125 85"
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={arcLength}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1s ease, stroke 0.5s ease" }}
        />
        {/* Score label */}
        <text
          x="70"
          y="72"
          textAnchor="middle"
          fontSize="26"
          fontWeight="bold"
          className="fill-gray-900 dark:fill-white"
          fill="currentColor"
        >
          {score}
        </text>
        <text x="70" y="90" textAnchor="middle" fontSize="10" fill="#9ca3af">
          300 — 850
        </text>
      </svg>
    </div>
  );
}
