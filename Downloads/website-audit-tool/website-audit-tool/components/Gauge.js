"use client";

import { RadialBarChart, RadialBar, PolarAngleAxis } from "recharts";

const COLORS = {
  violet: "#8b7cf6",
  cyan: "#3dd6d0",
  amber: "#f2b84b",
  emerald: "#4ade94",
  rose: "#f0617a",
};

function colorForScore(val) {
  if (val === null || val === undefined) return COLORS.violet;
  if (val >= 80) return COLORS.emerald;
  if (val >= 50) return COLORS.amber;
  return COLORS.rose;
}

export default function Gauge({ value, accent }) {
  const hasValue = value !== null && value !== undefined;
  const color = accent ? COLORS[accent] : colorForScore(value);
  const data = [{ name: "score", value: hasValue ? value : 0, fill: color }];

  return (
    <div className="gauge-ring">
      <RadialBarChart
        width={76}
        height={76}
        cx={38}
        cy={38}
        innerRadius={28}
        outerRadius={36}
        barSize={7}
        data={data}
        startAngle={90}
        endAngle={-270}
      >
        <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
        <RadialBar
          background={{ fill: "#1c2129" }}
          dataKey="value"
          cornerRadius={6}
          angleAxisId={0}
        />
      </RadialBarChart>
      <div className="gauge-val" style={{ color: hasValue ? color : "#4a5160" }}>
        {hasValue ? value : "--"}
      </div>
    </div>
  );
}
