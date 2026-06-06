type Props = { data: number[] };

export default function WpmGraph({ data }: Props) {
  if (data.length < 2) return null;
  const W = 480,
    H = 110;
  const pad = { t: 8, r: 10, b: 22, l: 32 };
  const maxY = Math.max(...data, 10);
  const pts = data.map((v, i) => ({
    x: pad.l + (i / (data.length - 1)) * (W - pad.l - pad.r),
    y: pad.t + (1 - v / maxY) * (H - pad.t - pad.b),
  }));
  const line = pts
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");
  const area = `${line} L${pts[pts.length - 1].x.toFixed(1)},${(H - pad.b).toFixed(1)} L${pts[0].x.toFixed(1)},${(H - pad.b).toFixed(1)} Z`;
  const ticks = [0, 0.5, 1].map((t) => ({
    y: pad.t + t * (H - pad.t - pad.b),
    v: Math.round(maxY * (1 - t)),
  }));
  const timeTicks =
    data.length > 1 ? [0, Math.floor(data.length / 2), data.length - 1] : [0];

  return (
    <svg
      width="100%"
      viewBox={`0 0 ${W} ${H}`}
      className="block max-w-120 overflow-visible"
    >
      {ticks.map(({ y, v }) => (
        <g key={v}>
          <line
            x1={pad.l}
            x2={W - pad.r}
            y1={y}
            y2={y}
            stroke="var(--muted)"
            strokeOpacity={0.27}
            strokeWidth={1}
            strokeDasharray="3,3"
          />
          <text x={pad.l - 4} y={y + 3.5} textAnchor="end" fill="var(--muted)" fontSize={9}>
            {v}
          </text>
        </g>
      ))}
      {timeTicks.map((i) => {
        const x =
          pad.l + (i / Math.max(data.length - 1, 1)) * (W - pad.l - pad.r);
        return (
          <text key={i} x={x} y={H - 4} textAnchor="middle" fill="var(--muted)" fontSize={9}>
            {i}s
          </text>
        );
      })}
      <path d={area} fill="var(--accent)" fillOpacity={0.08} />
      <path
        d={line}
        fill="none"
        stroke="var(--accent)"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {pts.length <= 30 &&
        pts.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={2.5} fill="var(--accent)" fillOpacity={0.7} />
        ))}
    </svg>
  );
}
