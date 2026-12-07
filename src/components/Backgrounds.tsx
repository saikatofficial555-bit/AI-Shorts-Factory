import React from "react";

const r = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
type P = { f: number };

const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>{children}</svg>
);
const Grad: React.FC<{ id: string; a: string; b: string; c?: string }> = ({ id, a, b, c }) => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} />{c ? <stop offset="0.55" stopColor={c} /> : null}<stop offset="1" stopColor={b} /></linearGradient>
);
const Cloud: React.FC<{ x: number; y: number; s: number; f: number; speed: number; color?: string }> = ({ x, y, s, f, speed, color = "#fff" }) => {
  const cx = ((x + f * speed) % 1500) - 220;
  return <g transform={`translate(${cx} ${y}) scale(${s})`} fill={color} opacity={0.92}><ellipse cx={0} cy={0} rx={90} ry={34} /><ellipse cx={-50} cy={8} rx={60} ry={28} /><ellipse cx={55} cy={10} rx={64} ry={26} /><ellipse cx={10} cy={-24} rx={50} ry={32} /></g>;
};
const Stars: React.FC<{ n: number; f: number; maxY: number; seed?: number }> = ({ n, f, maxY, seed = 0 }) => (
  <g fill="#fff">{Array.from({ length: n }).map((_, i) => <circle key={i} cx={r(i + seed) * 1080} cy={r(i * 3 + seed) * maxY} r={1.5 + r(i * 7) * 2.8} opacity={0.35 + 0.65 * Math.abs(Math.sin(f / 14 + i))} />)}</g>
);
const Floor: React.FC<{ y: number; a: string; b?: string }> = ({ y, a, b }) => (
  <g><rect x={0} y={y} width={1080} height={1920 - y} fill={a} />{b ? <rect x={0} y={y} width={1080} height={14} fill={b} /> : null}</g>
);
const Skyline: React.FC<{ y: number; color: string; seed: number; windows?: string; f?: number; scale?: number }> = ({ y, color, seed, windows, f = 0, scale = 1 }) => (
  <g>{Array.from({ length: 11 }).map((_, i) => {
    const w = 100 * scale + r(i + seed) * 40, h = (200 + r(i * 5 + seed) * 360) * scale, x = i * 100 - 20;
    return (<g key={i}><rect x={x} y={y - h} width={w} height={h + 400} fill={color} />
      {windows ? Array.from({ length: Math.floor(h / 46) }).map((__, k) => Array.from({ length: 3 }).map((___, m) => {
        const on = r(i * 100 + k * 7 + m * 13 + seed + Math.floor(f / 40) * (r(k + m) > 0.9 ? 1 : 0)) > 0.45;
        return on ? <rect key={`${k}-${m}`} x={x + 14 + m * 28} y={y - h + 16 + k * 46} width={16} height={24} fill={windows} opacity={0.9} /> : null;
      })) : null}</g>);
  })}</g>
);

const Office: React.FC<P> = ({ f }) => (
  <Svg><defs><Grad id="o1" a="#d6e6f7" b="#b9cfe6" /><clipPath id="ow"><rect x={110} y={210} width={470} height={500} rx={14} /></clipPath><Grad id="osky" a="#7ec8ff" b="#d9f0ff" /></defs>
    <rect width={1080} height={1920} fill="url(#o1)" />
    <rect x={92} y={192} width={506} height={536} rx={22} fill="#8a6a4a" />
    <g clipPath="url(#ow)"><rect x={110} y={210} width={470} height={500} fill="url(#osky)" /><Cloud x={0} y={320} s={1} f={f} speed={0.5} /><Cloud x={300} y={460} s={0.8} f={f} speed={0.3} /><g transform="translate(0 -40)"><Skyline y={760} color="#6b86a8" seed={4} scale={0.6} /></g></g>
    <line x1={345} y1={210} x2={345} y2={710} stroke="#8a6a4a" strokeWidth={10} />
    <g transform="translate(850 360)"><circle r={95} fill="#fff" stroke="#374151" strokeWidth={12} /><line x1={0} y1={0} x2={0} y2={-58} stroke="#111" strokeWidth={8} strokeLinecap="round" transform={`rotate(${f * 0.8})`} /><line x1={0} y1={0} x2={0} y2={-38} stroke="#111" strokeWidth={10} strokeLinecap="round" transform={`rotate(${f * 0.07})`} /><circle r={9} fill="#111" /></g>
    <rect x={700} y={560} width={300} height={16} fill="#7c5a3a" />{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={716 + i * 46} y={500 + (i % 2) * 8} width={38} height={60 - (i % 2) * 8} fill={["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"][i]} />)}
    <rect x={0} y={1360} width={1080} height={560} fill="#7b4f2c" /><rect x={0} y={1360} width={1080} height={22} fill="#99683b" />
    <g transform="translate(60 1180)"><rect x={60} y={120} width={70} height={90} fill="#b45309" /><ellipse cx={95} cy={90} rx={60} ry={70} fill="#16a34a" /><ellipse cx={60} cy={110} rx={36} ry={44} fill="#22c55e" /></g>
  </Svg>
);
const Home: React.FC<P> = ({ f }) => (
  <Svg><defs><Grad id="h1" a="#ffe9c9" b="#ffd7a1" /><radialGradient id="hl"><stop offset="0" stopColor="#fff3b0" stopOpacity={0.9} /><stop offset="1" stopColor="#fff3b0" stopOpacity={0} /></radialGradient></defs>
    <rect width={1080} height={1920} fill="url(#h1)" />
    <rect x={120} y={260} width={260} height={330} fill="#fff" stroke="#8b5a2b" strokeWidth={16} /><circle cx={250} cy={380} r={50} fill="#fbbf24" /><path d="M 120 590 L 250 450 L 380 590 Z" fill="#34d399" />
    <rect x={700} y={300} width={240} height={180} fill="#fff" stroke="#8b5a2b" strokeWidth={14} /><path d="M 700 480 L 780 380 L 850 450 L 900 400 L 940 480 Z" fill="#60a5fa" />
    <circle cx={900} cy={760} r={220 + Math.sin(f / 9) * 6} fill="url(#hl)" /><rect x={885} y={700} width={30} height={420} fill="#7c5a3a" /><path d="M 840 720 L 960 720 L 925 640 L 875 640 Z" fill="#f59e0b" />
    <rect x={80} y={1010} width={620} height={360} rx={50} fill="#c0392b" /><rect x={60} y={940} width={120} height={430} rx={50} fill="#a93226" /><rect x={600} y={940} width={120} height={430} rx={50} fill="#a93226" />
    <Floor y={1380} a="#b9792f" b="#d99a4a" />{[0, 1, 2, 3, 4, 5, 6].map((i) => <line key={i} x1={i * 180} y1={1394} x2={i * 180 - 60} y2={1920} stroke="rgba(0,0,0,0.12)" strokeWidth={4} />)}
  </Svg>
);
const Street: React.FC<P> = ({ f }) => (
  <Svg><defs><Grad id="s1" a="#5ec2ff" b="#d8f3ff" /></defs>
    <rect width={1080} height={1920} fill="url(#s1)" /><circle cx={880} cy={260} r={90} fill="#ffe066" /><circle cx={880} cy={260} r={130} fill="#ffe066" opacity={0.25} />
    <Cloud x={50} y={220} s={1.1} f={f} speed={0.6} /><Cloud x={600} y={380} s={0.8} f={f} speed={0.35} />
    <Skyline y={1130} color="#8aa4c4" seed={9} windows="#dbeafe" scale={0.9} /><Skyline y={1260} color="#5e7a9e" seed={2} windows="#fde68a" f={f} />
    <rect x={0} y={1330} width={1080} height={110} fill="#cbd5e1" /><rect x={0} y={1440} width={1080} height={480} fill="#4b5563" />
    {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={((i * 220 - f * 7) % 1760) - 200} y={1700} width={120} height={14} fill="#fde047" />)}
    {[160, 760].map((x) => <g key={x}><rect x={x} y={900} width={16} height={450} fill="#374151" /><circle cx={x + 8} cy={890} r={30} fill="#fde68a" /></g>)}
    <g transform={`translate(${((f * 9) % 1700) - 300} 1540)`}><rect width={240} height={80} rx={26} fill="#ef4444" /><rect x={50} y={-44} width={130} height={56} rx={18} fill="#fca5a5" /><circle cx={60} cy={84} r={28} fill="#111" /><circle cx={180} cy={84} r={28} fill="#111" /></g>
  </Svg>
);
const School: React.FC<P> = ({ f }) => (
  <Svg><defs><Grad id="sc" a="#fff3c4" b="#fde68a" /></defs>
    <rect width={1080} height={1920} fill="url(#sc)" />
    <rect x={100} y={200} width={880} height={520} rx={12} fill="#2f4f3e" stroke="#8b5a2b" strokeWidth={22} />
    <text x={170} y={360} fontFamily="'Comic Sans MS', cursive, sans-serif" fontSize={90} fill="#f1f5f9" opacity={0.9}>2 + 2 = ?</text>
    <path d="M 170 450 Q 300 400 430 460 T 700 450" stroke="#f1f5f9" strokeWidth={8} fill="none" strokeDasharray="14 12" opacity={0.7} /><circle cx={820} cy={430} r={60} stroke="#fde047" strokeWidth={8} fill="none" opacity={0.8} />
    <rect x={100} y={716} width={880} height={22} fill="#8b5a2b" /><rect x={160} y={700} width={70} height={16} fill="#f8fafc" />
    <g transform="translate(860 880)"><circle r={78} fill="#fff" stroke="#374151" strokeWidth={10} /><line y2={-46} stroke="#111" strokeWidth={7} strokeLinecap="round" transform={`rotate(${f * 0.9})`} /><line y2={-30} stroke="#111" strokeWidth={9} strokeLinecap="round" transform={`rotate(${f * 0.08})`} /></g>
    <Floor y={1420} a="#d6a45d" b="#f2c27a" />{[0, 1, 2].map((i) => <g key={i} transform={`translate(${40 + i * 380} 1280)`}><rect width={300} height={34} rx={8} fill="#a16207" /><rect x={20} y={34} width={22} height={140} fill="#7c4a03" /><rect x={258} y={34} width={22} height={140} fill="#7c4a03" /></g>)}
  </Svg>
);
const NightCity: React.FC<P> = ({ f }) => (
  <Svg><defs><Grad id="n1" a="#070b1f" b="#3b2a6d" c="#1b1a4a" /></defs>
    <rect width={1080} height={1920} fill="url(#n1)" /><Stars n={70} f={f} maxY={900} seed={3} />
    <circle cx={800} cy={300} r={110} fill="#fef3c7" /><circle cx={845} cy={270} r={100} fill="#1b1a4a" opacity={0.0} />
    <Skyline y={1180} color="#1f2a52" seed={5} windows="#fde68a" f={f} scale={0.8} /><Skyline y={1310} color="#111936" seed={8} windows="#fbbf24" f={f} />
    <Floor y={1420} a="#0b1020" b="#27325e" />{[140, 540, 940].map((x) => <g key={x}><rect x={x} y={1000} width={14} height={430} fill="#1f2937" /><circle cx={x + 7} cy={990} r={46 + Math.sin(f / 8 + x) * 3} fill="#fde68a" opacity={0.25} /><circle cx={x + 7} cy={990} r={20} fill="#fde68a" /></g>)}
  </Svg>
);
const Lab: React.FC<P> = ({ f }) => (
  <Svg><defs><Grad id="l1" a="#c7f0ee" b="#8fd3cf" /></defs>
    <rect width={1080} height={1920} fill="url(#l1)" />
    <rect x={90} y={220} width={420} height={280} rx={16} fill="#0f172a" stroke="#475569" strokeWidth={14} /><polyline fill="none" stroke="#22d3ee" strokeWidth={6} points={Array.from({ length: 40 }).map((_, i) => `${110 + i * 10},${360 + Math.sin(i / 2.5 + f / 6) * 70 * Math.sin(i / 14)}`).join(" ")} />
    <rect x={560} y={560} width={430} height={20} fill="#64748b" />
    {[{ x: 600, c: "#f472b6" }, { x: 720, c: "#a3e635" }, { x: 840, c: "#60a5fa" }].map((fl, i) => <g key={i}><path d={`M ${fl.x + 20} 440 L ${fl.x + 20} 480 L ${fl.x - 10} 560 L ${fl.x + 90} 560 L ${fl.x + 60} 480 L ${fl.x + 60} 440 Z`} fill={fl.c} opacity={0.85} stroke="#fff" strokeWidth={4} />{[0, 1, 2].map((k) => <circle key={k} cx={fl.x + 40 + Math.sin(f / 8 + k + i) * 8} cy={540 - ((f * 1.6 + k * 24 + i * 11) % 90)} r={5 + k} fill="#fff" opacity={0.7} />)}</g>)}
    <g transform="translate(150 640)"><circle cx={60} cy={60} r={56} fill="#fff" stroke="#334155" strokeWidth={8} /><g transform={`rotate(${f * 6} 60 60)`}><ellipse cx={60} cy={60} rx={50} ry={16} fill="none" stroke="#6366f1" strokeWidth={5} /><ellipse cx={60} cy={60} rx={50} ry={16} fill="none" stroke="#6366f1" strokeWidth={5} transform="rotate(60 60 60)" /></g><circle cx={60} cy={60} r={9} fill="#ef4444" /></g>
    <Floor y={1400} a="#e2e8f0" />{Array.from({ length: 9 }).map((_, i) => <line key={i} x1={i * 140} y1={1400} x2={i * 140} y2={1920} stroke="#cbd5e1" strokeWidth={4} />)}{[0, 1, 2, 3].map((i) => <line key={i} x1={0} y1={1480 + i * 120} x2={1080} y2={1480 + i * 120} stroke="#cbd5e1" strokeWidth={4} />)}
  </Svg>
);
const Forest: React.FC<P> = ({ f }) => (
  <Svg><defs><Grad id="f1" a="#a7f3d0" b="#34d399" /></defs>
    <rect width={1080} height={1920} fill="url(#f1)" /><Cloud x={100} y={260} s={1} f={f} speed={0.4} />
    {[{ y: 1100, c: "#15803d", s: 1.3, a: 0.4 }, { y: 1250, c: "#166534", s: 1.7, a: 0.7 }].map((l, li) => <g key={li}>{Array.from({ length: 7 }).map((_, i) => <g key={i} transform={`translate(${i * 190 - 40 + Math.sin(f / 30 + i) * 5 * l.a} ${l.y})`}><rect x={-12} y={0} width={24} height={160} fill="#78350f" /><polygon points={`0,-${300 * l.s / 1.5} ${-110 * l.s / 1.3},40 ${110 * l.s / 1.3},40`} fill={l.c} /><polygon points={`0,-${420 * l.s / 1.5} ${-80 * l.s / 1.3},-100 ${80 * l.s / 1.3},-100`} fill={l.c} opacity={0.9} /></g>)}</g>)}
    <Floor y={1400} a="#4d7c0f" b="#65a30d" />
    {Array.from({ length: 14 }).map((_, i) => <circle key={i} cx={(r(i) * 1080 + Math.sin(f / 20 + i) * 30 + 1080) % 1080} cy={500 + r(i * 2) * 800 + Math.cos(f / 25 + i) * 25} r={6} fill="#fef08a" opacity={0.3 + 0.7 * Math.abs(Math.sin(f / 10 + i))} />)}
  </Svg>
);
const MysteryRoom: React.FC<P> = ({ f }) => (
  <Svg><defs><Grad id="m1" a="#0c0716" b="#2d1b4e" /><linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fef9c3" stopOpacity={0.55} /><stop offset="1" stopColor="#fef9c3" stopOpacity={0} /></linearGradient></defs>
    <rect width={1080} height={1920} fill="url(#m1)" />
    <rect x={140} y={300} width={260} height={620} rx={10} fill="#1b1230" stroke="#4c3a7a" strokeWidth={10} /><circle cx={360} cy={620} r={14} fill="#fbbf24" />
    <rect x={680} y={260} width={280} height={400} fill="#150e26" stroke="#4c3a7a" strokeWidth={10} />{[0, 1, 2].map((i) => <rect key={i} x={700} y={290 + i * 120} width={240} height={90} fill="#241743" />)}
    <polygon points="440,0 640,0 860,1400 220,1400" fill="url(#beam)" opacity={0.7 + 0.25 * Math.sin(f / 5) * (r(Math.floor(f / 6)) > 0.8 ? 1 : 0.2)} />
    <g opacity={0.5}>{Array.from({ length: 24 }).map((_, i) => <circle key={i} cx={(r(i) * 1080 + f * (0.3 + r(i + 5))) % 1080} cy={(r(i * 3) * 1500 + f * 0.6) % 1500} r={2 + r(i * 9) * 3} fill="#fff" />)}</g>
    <Floor y={1400} a="#150e26" b="#3b2a66" />
    {[0, 1].map((i) => <ellipse key={i} cx={((i * 700 + f * 2.2) % 1500) - 200} cy={1330 + i * 40} rx={420} ry={50} fill="#a78bfa" opacity={0.12} />)}
    <text x={540} y={1130} textAnchor="middle" fontSize={190} fill="#c4b5fd" opacity={0.08 + 0.05 * Math.sin(f / 12)} fontFamily="sans-serif" fontWeight={900}>?</text>
  </Svg>
);
const Market: React.FC<P> = ({ f }) => (
  <Svg><defs><Grad id="mk" a="#ffd8a8" b="#ffb86b" /></defs>
    <rect width={1080} height={1920} fill="url(#mk)" />
    <path d={`M 0 140 Q 540 ${240 + Math.sin(f / 15) * 14} 1080 140`} stroke="#7c2d12" strokeWidth={6} fill="none" />{Array.from({ length: 12 }).map((_, i) => { const x = i * 94 + 20; return <polygon key={i} points={`${x},${160 + Math.sin(i * 0.5) * 30} ${x + 70},${160 + Math.sin(i * 0.5) * 30} ${x + 35 + Math.sin(f / 8 + i) * 6},${250 + Math.sin(i * 0.5) * 30}`} fill={["#ef4444", "#fde047", "#22c55e", "#3b82f6"][i % 4]} />; })}
    {[60, 560].map((x) => <g key={x} transform={`translate(${x} 700)`}><rect x={0} y={0} width={460} height={110} fill="#fff" />{Array.from({ length: 8 }).map((_, i) => <rect key={i} x={i * 57.5} y={0} width={57.5} height={110} fill={i % 2 ? "#fff" : "#dc2626"} />)}<rect x={20} y={110} width={14} height={640} fill="#78350f" /><rect x={426} y={110} width={14} height={640} fill="#78350f" /><rect x={0} y={520} width={460} height={34} fill="#92400e" />{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={50 + i * 85} cy={496} r={34} fill={["#ef4444", "#f59e0b", "#84cc16", "#f97316", "#dc2626"][i]} />)}</g>)}
    <Floor y={1420} a="#c2864b" b="#d9a066" />
  </Svg>
);
const Space: React.FC<P> = ({ f }) => (
  <Svg><defs><Grad id="sp" a="#02010a" b="#241552" /></defs>
    <rect width={1080} height={1920} fill="url(#sp)" />
    <g>{Array.from({ length: 90 }).map((_, i) => <circle key={i} cx={(r(i) * 1080 + f * (0.2 + r(i + 4) * 0.8)) % 1080} cy={r(i * 3) * 1920} r={1 + r(i * 7) * 2.6} fill="#fff" opacity={0.4 + 0.6 * Math.abs(Math.sin(f / 18 + i))} />)}</g>
    <g transform="translate(760 420)"><circle r={160} fill="#f97316" /><circle cx={-40} cy={-30} r={160} fill="#fb923c" opacity={0.6} /><ellipse rx={260} ry={52} fill="none" stroke="#fde68a" strokeWidth={14} transform={`rotate(-18)`} opacity={0.9} /></g>
    <circle cx={190} cy={760} r={70} fill="#38bdf8" /><circle cx={170} cy={740} r={70} fill="#7dd3fc" opacity={0.5} />
    <line x1={1080 - ((f * 14) % 2200)} y1={200 + ((f * 14) % 2200) * 0.3} x2={1080 - ((f * 14) % 2200) + 180} y2={200 + ((f * 14) % 2200) * 0.3 - 54} stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.8} />
    <ellipse cx={540} cy={1500} rx={700} ry={220} fill="#4c1d95" opacity={0.55} /><ellipse cx={540} cy={1560} rx={620} ry={160} fill="#6d28d9" opacity={0.4} />
  </Svg>
);
const Cafe: React.FC<P> = ({ f }) => (
  <Svg><defs><Grad id="c1" a="#7b4a2a" b="#4a2a14" /></defs>
    <rect width={1080} height={1920} fill="url(#c1)" />
    <rect x={650} y={220} width={340} height={440} fill="#2a1a0e" stroke="#c9a06b" strokeWidth={14} /><text x={820} y={330} textAnchor="middle" fontSize={54} fill="#fde68a" fontFamily="sans-serif" fontWeight={800}>MENU</text>{[0, 1, 2, 3].map((i) => <line key={i} x1={690} y1={390 + i * 56} x2={950 - (i % 2) * 70} y2={390 + i * 56} stroke="#e7d3ae" strokeWidth={8} strokeLinecap="round" opacity={0.7} />)}
    {[180, 400].map((x, i) => <g key={x} transform={`rotate(${Math.sin(f / 22 + i) * 4} ${x} 0)`}><line x1={x} y1={0} x2={x} y2={290} stroke="#222" strokeWidth={6} /><path d={`M ${x - 70} 380 Q ${x} 250 ${x + 70} 380 Z`} fill="#f59e0b" /><ellipse cx={x} cy={390} rx={90} ry={80} fill="#fde68a" opacity={0.2} /></g>)}
    <rect x={0} y={1280} width={1080} height={640} fill="#6b3f1d" /><rect x={0} y={1280} width={1080} height={28} fill="#b9814a" />
    <g transform="translate(70 1140)"><rect width={120} height={110} rx={14} fill="#fff" /><path d="M 120 20 q 52 0 52 38 t -52 38" fill="none" stroke="#fff" strokeWidth={14} />{[0, 1, 2].map((i) => <path key={i} d={`M ${30 + i * 28} -10 q -14 -30 0 -60 t 0 -60`} transform={`translate(${Math.sin(f / 8 + i) * 8} ${-((f * 1.2 + i * 20) % 60)})`} stroke="#fff" strokeWidth={8} fill="none" opacity={0.5} strokeLinecap="round" />)}</g>
  </Svg>
);
const Bedroom: React.FC<P> = ({ f }) => (
  <Svg><defs><Grad id="b1" a="#2b2a6b" b="#6b3a7d" /></defs>
    <rect width={1080} height={1920} fill="url(#b1)" />
    <rect x={640} y={220} width={320} height={420} rx={16} fill="#0d1033" stroke="#cbd5e1" strokeWidth={14} /><Stars n={20} f={f} maxY={420} seed={11} /><circle cx={800} cy={360} r={52} fill="#fef3c7" />
    <path d={`M 40 140 Q 300 ${230 + Math.sin(f / 18) * 8} 560 140`} stroke="#94a3b8" strokeWidth={4} fill="none" />{Array.from({ length: 9 }).map((_, i) => <circle key={i} cx={40 + i * 65} cy={150 + Math.sin(i / 1.4) * 55 + 22} r={11} fill={["#f472b6", "#fde047", "#60a5fa", "#34d399"][i % 4]} opacity={0.5 + 0.5 * Math.abs(Math.sin(f / 12 + i))} />)}
    <rect x={90} y={760} width={420} height={300} fill="#1e1b4b" stroke="#a78bfa" strokeWidth={8} /><polygon points="190,980 300,820 410,980" fill="#a78bfa" opacity={0.7} /><circle cx={420} cy={850} r={30} fill="#fde68a" />
    <rect x={40} y={1130} width={760} height={260} rx={36} fill="#7c3aed" /><rect x={40} y={1090} width={220} height={120} rx={50} fill="#ddd6fe" /><rect x={40} y={1250} width={760} height={140} fill="#5b21b6" />
    <Floor y={1390} a="#3b1d5a" b="#5b3a86" />
  </Svg>
);

const MAP: Record<string, React.FC<P>> = { office: Office, home: Home, street: Street, school: School, night_city: NightCity, lab: Lab, forest: Forest, mystery_room: MysteryRoom, market: Market, space: Space, cafe: Cafe, bedroom: Bedroom };

export const Background: React.FC<{ kind: string; frame: number }> = ({ kind, frame }) => {
  const C = MAP[kind] || Street;
  return <C f={frame} />;
};
