import React from "react";
import { spring, interpolate } from "remotion";

const Icon: React.FC<{ kind: string }> = ({ kind }) => {
  switch (kind) {
    case "bulb": return (<g><circle cx={100} cy={85} r={52} fill="#fde047" stroke="#f59e0b" strokeWidth={8} /><rect x={74} y={134} width={52} height={30} rx={8} fill="#9ca3af" /><rect x={80} y={166} width={40} height={14} rx={6} fill="#6b7280" />{[0, 1, 2, 3, 4].map((i) => <line key={i} x1={100 + Math.cos((i * 36 - 162) * Math.PI / 180) * 66} y1={85 + Math.sin((i * 36 - 162) * Math.PI / 180) * 66} x2={100 + Math.cos((i * 36 - 162) * Math.PI / 180) * 88} y2={85 + Math.sin((i * 36 - 162) * Math.PI / 180) * 88} stroke="#f59e0b" strokeWidth={8} strokeLinecap="round" />)}</g>);
    case "money": return (<g><circle cx={100} cy={100} r={74} fill="#fbbf24" stroke="#d97706" strokeWidth={10} /><text x={100} y={132} textAnchor="middle" fontSize={96} fontWeight={900} fill="#92400e" fontFamily="sans-serif">₹</text></g>);
    case "brain": return (<g fill="#f9a8d4" stroke="#be185d" strokeWidth={7}><path d="M 100 40 C 60 20 20 60 40 95 C 20 120 45 165 85 150 C 95 175 120 175 130 150 C 175 160 185 115 160 95 C 180 60 140 20 100 40 Z" /><path d="M 100 45 L 100 150" fill="none" /><path d="M 60 80 Q 80 90 100 80 M 100 110 Q 125 120 150 105" fill="none" /></g>);
    case "question": return <text x={100} y={150} textAnchor="middle" fontSize={190} fontWeight={900} fill="#38bdf8" stroke="#0369a1" strokeWidth={6} fontFamily="sans-serif">?</text>;
    case "exclamation": return <text x={100} y={150} textAnchor="middle" fontSize={190} fontWeight={900} fill="#f87171" stroke="#991b1b" strokeWidth={6} fontFamily="sans-serif">!</text>;
    case "heart": return <path d="M 100 170 C 20 110 20 40 65 38 C 85 37 98 50 100 65 C 102 50 115 37 135 38 C 180 40 180 110 100 170 Z" fill="#fb7185" stroke="#be123c" strokeWidth={8} />;
    case "clock": return (<g><circle cx={100} cy={100} r={72} fill="#fff" stroke="#334155" strokeWidth={10} /><line x1={100} y1={100} x2={100} y2={52} stroke="#111" strokeWidth={8} strokeLinecap="round" /><line x1={100} y1={100} x2={132} y2={112} stroke="#111" strokeWidth={8} strokeLinecap="round" /></g>);
    case "phone": return (<g><rect x={55} y={20} width={90} height={160} rx={16} fill="#1f2937" stroke="#9ca3af" strokeWidth={6} /><rect x={65} y={40} width={70} height={110} fill="#60a5fa" /><circle cx={100} cy={166} r={6} fill="#9ca3af" /></g>);
    case "rocket": return (<g><path d="M 100 20 C 140 50 140 110 120 150 L 80 150 C 60 110 60 50 100 20 Z" fill="#e5e7eb" stroke="#6b7280" strokeWidth={6} /><circle cx={100} cy={75} r={16} fill="#38bdf8" /><path d="M 80 130 L 50 170 L 82 160 Z M 120 130 L 150 170 L 118 160 Z" fill="#ef4444" /><path d="M 88 155 Q 100 200 112 155 Z" fill="#fb923c" /></g>);
    case "key": return (<g fill="none" stroke="#eab308" strokeWidth={16} strokeLinecap="round"><circle cx={64} cy={100} r={34} /><line x1={98} y1={100} x2={178} y2={100} /><line x1={150} y1={100} x2={150} y2={130} /><line x1={176} y1={100} x2={176} y2={124} /></g>);
    case "atom": return (<g fill="none" stroke="#6366f1" strokeWidth={8}><ellipse cx={100} cy={100} rx={80} ry={28} /><ellipse cx={100} cy={100} rx={80} ry={28} transform="rotate(60 100 100)" /><ellipse cx={100} cy={100} rx={80} ry={28} transform="rotate(120 100 100)" /><circle cx={100} cy={100} r={14} fill="#ef4444" stroke="none" /></g>);
    case "magnifier": return (<g fill="none" stroke="#475569" strokeWidth={14} strokeLinecap="round"><circle cx={88} cy={88} r={52} fill="rgba(186,230,253,0.6)" /><line x1={128} y1={128} x2={176} y2={176} stroke="#78350f" strokeWidth={20} /></g>);
    case "laugh": return (<g><circle cx={100} cy={100} r={74} fill="#fde047" stroke="#d97706" strokeWidth={8} /><path d="M 60 82 Q 74 66 88 82 M 112 82 Q 126 66 140 82" stroke="#92400e" strokeWidth={8} fill="none" strokeLinecap="round" /><path d="M 55 112 Q 100 190 145 112 Z" fill="#7f1d1d" /><path d="M 168 70 q 20 -10 20 14 M 32 70 q -20 -10 -20 14" stroke="#38bdf8" strokeWidth={8} fill="none" strokeLinecap="round" /></g>);
    case "chart": return (<g><rect x={20} y={20} width={160} height={160} rx={14} fill="#fff" stroke="#334155" strokeWidth={8} />{[40, 75, 55, 110, 130].map((h, i) => <rect key={i} x={36 + i * 28} y={164 - h} width={20} height={h} fill={["#60a5fa", "#34d399", "#fbbf24", "#f87171", "#a78bfa"][i]} />)}</g>);
    default: return null;
  }
};

export const Popup: React.FC<{ kind: string; label: string; frame: number; fps: number }> = ({ kind, label, frame, fps }) => {
  if (frame < 0) return null;
  const s = spring({ frame, fps, config: { damping: 9, stiffness: 140, mass: 0.7 } });
  const wobble = Math.sin(frame / 5) * 4;
  const labelIn = interpolate(frame, [6, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 230, display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${s}) rotate(${wobble}deg)`, filter: "drop-shadow(0 12px 18px rgba(0,0,0,0.35))", zIndex: 20 }}>
      <svg viewBox="0 0 200 200" width={380} height={380}><Icon kind={kind} /></svg>
      {label ? <div style={{ opacity: labelIn, marginTop: -10, background: "#fff", color: "#111827", fontFamily: "sans-serif", fontWeight: 900, fontSize: 52, padding: "6px 30px", borderRadius: 40, border: "6px solid #111827" }}>{label}</div> : null}
    </div>
  );
};
