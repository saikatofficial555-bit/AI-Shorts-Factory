import React from "react";
import type { CharacterDef } from "../types";

type Emo = { browY: number; brow: number; eye: number; smile: number; open: number; mouthW: number; look: [number, number]; blush: number; pupil: number };
const E: Record<string, Emo> = {
  neutral:  { browY: 0,   brow: 0,   eye: 1,    smile: 0.25, open: 0,    mouthW: 1,    look: [0, 0],    blush: 0,   pupil: 1 },
  happy:    { browY: -6,  brow: 4,   eye: 0.9,  smile: 1,    open: 0.25, mouthW: 1.05, look: [0, 0],    blush: 0.3, pupil: 1 },
  laugh:    { browY: -8,  brow: 6,   eye: 0.3,  smile: 1,    open: 0.95, mouthW: 1.15, look: [0, 0],    blush: 0.4, pupil: 1 },
  shock:    { browY: -28, brow: 8,   eye: 1.3,  smile: 0,    open: 0.85, mouthW: 0.55, look: [0, 0],    blush: 0,   pupil: 0.6 },
  sad:      { browY: 0,   brow: 18,  eye: 0.8,  smile: -0.9, open: 0,    mouthW: 0.9,  look: [0, 6],    blush: 0,   pupil: 1 },
  angry:    { browY: 10,  brow: -20, eye: 0.75, smile: -0.7, open: 0.3,  mouthW: 1,    look: [0, 0],    blush: 0.15, pupil: 0.9 },
  thinking: { browY: -10, brow: 10,  eye: 0.9,  smile: 0,    open: 0,    mouthW: 0.7,  look: [14, -12], blush: 0,   pupil: 1 },
  smug:     { browY: -2,  brow: -8,  eye: 0.55, smile: 0.8,  open: 0,    mouthW: 1,    look: [10, 0],   blush: 0.1, pupil: 1 },
  scared:   { browY: -22, brow: 16,  eye: 1.25, smile: -0.4, open: 0.55, mouthW: 0.8,  look: [-8, 0],   blush: 0,   pupil: 0.65 },
  excited:  { browY: -16, brow: 6,   eye: 1.15, smile: 1,    open: 0.65, mouthW: 1.1,  look: [0, -4],   blush: 0.35, pupil: 1.05 },
};

function mouthOpen(frame: number, speech: [number, number][], talking: boolean, base: number, emotion: string): number {
  if (talking) {
    for (let i = 0; i < speech.length; i++) {
      const [a, b] = speech[i];
      if (frame >= a - 1 && frame <= b + 1) {
        const u = (frame - a) / Math.max(1, b - a);
        const env = Math.sin(Math.min(1, Math.max(0, u)) * Math.PI) ** 0.5; // soft onset/offset per word
        return Math.min(1, 0.12 + 0.88 * env * (0.45 + 0.55 * Math.abs(Math.sin(frame * 1.15 + i * 2.1))));
      }
    }
    return 0.04;
  }
  if (emotion === "laugh") return 0.55 + 0.4 * Math.abs(Math.sin(frame * 0.7));
  return base;
}

const Hair: React.FC<{ style: string; color: string; accent: string }> = ({ style, color, accent }) => {
  const cap = "M 88 200 C 80 78, 320 78, 312 200 C 292 150 250 134 200 134 C 150 134 108 150 88 200 Z";
  switch (style) {
    case "bald": return <path d="M 150 120 Q 200 100 250 120" stroke="rgba(255,255,255,0.35)" strokeWidth={6} fill="none" strokeLinecap="round" />;
    case "cap": return (<g><path d="M 84 190 C 90 62 310 62 316 190 Z" fill={accent} /><rect x={190} y={172} width={160} height={22} rx={11} fill={accent} /><circle cx={200} cy={74} r={9} fill={color} /></g>);
    case "long": return (<g><rect x={78} y={170} width={44} height={200} rx={22} fill={color} /><rect x={278} y={170} width={44} height={200} rx={22} fill={color} /><path d={cap} fill={color} /></g>);
    case "bun": return (<g><circle cx={200} cy={62} r={44} fill={color} /><path d={cap} fill={color} /></g>);
    case "curly": return (<g>{[110, 145, 180, 215, 250, 285].map((x, i) => <circle key={i} cx={x} cy={124 + (i % 2) * 8} r={36} fill={color} />)}<path d={cap} fill={color} /></g>);
    case "side": return <path d="M 88 205 C 66 70, 335 55, 312 205 C 304 140 225 105 150 150 C 122 166 100 184 88 205 Z" fill={color} />;
    default: return <path d={cap} fill={color} />;
  }
};

export const Character: React.FC<{
  def: CharacterDef; emotion: string; frame: number; speech: [number, number][]; talking: boolean; width: number; flip: boolean; action?: string;
}> = ({ def, emotion, frame, speech, talking, width, flip, action = "talk" }) => {
  const e = E[emotion] || E.neutral;
  const open = mouthOpen(frame, speech, talking, e.open, emotion);

  const blink = frame % 101 < 4 ? 0.08 : 1;
  const eyeOpen = Math.max(0.06, e.eye * blink);
  const bob = Math.sin(frame / 12) * 6 + (emotion === "laugh" ? Math.sin(frame * 1.8) * 9 : 0);
  const shiverX = emotion === "scared" ? Math.sin(frame * 2.6) * 4 : 0;
  const tilt = Math.sin(frame / 22) * 2 + (talking ? Math.sin(frame / 5) * 1.6 : 0) + (emotion === "thinking" ? 5 : 0);

  // arms
  const lift = action === "point" ? 135 : action === "hold" || action === "read" || action === "pay" || action === "type" ? 75 : emotion === "shock" || emotion === "scared" ? 170 : emotion === "excited" ? 90 + 70 * Math.abs(Math.sin(frame / 6)) : talking ? 25 + 25 * Math.abs(Math.sin(frame / 7)) : 0;
  const w = 46 * e.mouthW, s = e.smile, cy = 300, h = open * 48;
  const up = cy + 22 * s;
  const mouth = `M ${-w} ${cy - 10 * s} Q 0 ${up} ${w} ${cy - 10 * s} Q 0 ${up + 2 * h + (s > 0 ? 8 * s : 0)} ${-w} ${cy - 10 * s} Z`;
  const cid = `m-${def.id}`;
  const pupilR = 13 * e.pupil;
  const skinShade = "rgba(0,0,0,0.12)";

  const moving = action === "walk" || action === "run";
  const stride = moving ? Math.sin(frame * (action === "run" ? .38 : .22)) * (action === "run" ? 40 : 25) : 0;
  const seated = action === "sit" || action === "type";
  return (
    <svg viewBox="0 0 400 790" width={width} height={(width * 790) / 400} style={{ overflow: "visible", transform: flip ? "scaleX(-1)" : undefined }}>
      <ellipse cx="200" cy="765" rx="126" ry="17" fill="#101827" opacity=".24"/>
      {seated && <g stroke="#222638" strokeWidth="7"><rect x="85" y="565" width="230" height="36" rx="12" fill="#ae744a"/><path d="M100 600V755 M300 600V755"/></g>}
      <g transform={`translate(${shiverX} ${bob * 0.5 - (moving ? Math.abs(stride)*.45 : action === "jump" ? Math.abs(Math.sin(frame*.14))*75 : 0)})`} stroke="#252238" strokeWidth="5" strokeLinejoin="round">
        {[0,1].map(i => <g key={i} transform={`rotate(${i ? stride : -stride} ${i?250:150} 550)`}>
          <path d={seated ? `M${i?220:120} 545 h65 l55 95 -35 75 h-55 l20 -70 -50 -35Z` : `M${i?220:120} 545 h65 l-5 178 h-55Z`} fill="#34445d"/>
          <path d={`M${i?220:120} 720 h65 l24 23 q8 17 -14 18 h-76Z`} fill="#352c30"/>
          <path d={`M${i?225:125} 747 h73`} stroke="#e2d8cb" strokeWidth="6"/>
        </g>)}
        {/* arms */}
        <g>
          <line x1={92} y1={450} x2={40} y2={520 - lift} stroke={def.shirtColor} strokeWidth={46} strokeLinecap="round" />
          <circle cx={40} cy={520 - lift} r={27} fill={def.skin} />
          <line x1={308} y1={450} x2={360} y2={520 - lift * (emotion === "excited" ? 1 : 0.7)} stroke={def.shirtColor} strokeWidth={46} strokeLinecap="round" />
          <circle cx={360} cy={520 - lift * (emotion === "excited" ? 1 : 0.7)} r={27} fill={def.skin} />
        </g>
        {/* torso */}
        <path d="M 60 560 C 60 440 110 398 200 398 C 290 398 340 440 340 560 Z" fill={def.shirtColor} />
        <path d="M 60 560 C 60 440 110 398 200 398" stroke="rgba(0,0,0,0.18)" strokeWidth={6} fill="none" />
        <rect x={172} y={330} width={56} height={84} rx={24} fill={def.skin} />
        <rect x={172} y={330} width={56} height={30} fill={skinShade} />
        {def.accessory === "tie" ? <path d="M 188 404 L 212 404 L 220 500 L 200 520 L 180 500 Z" fill="#c0392b" /> : null}
        <path d="M 168 400 L 200 440 L 232 400" stroke="rgba(255,255,255,0.7)" strokeWidth={8} fill="none" strokeLinejoin="round" />

        <path d="M200 441V552 M90 540H310" stroke="#252238" opacity=".35" fill="none"/>
        <rect x="245" y="459" width="43" height="38" rx="5" fill="none" stroke="#252238" opacity=".5"/>
        {[460,490,520].map(y=><circle key={y} cx="200" cy={y} r="4" fill="#f3d7aa"/>)}
        {/* head */}
        <g strokeWidth="2.5" transform={`translate(0 ${bob}) rotate(${tilt} 200 340)`}>
          <circle cx={88} cy={218} r={21} fill={def.skin} />
          <circle cx={312} cy={218} r={21} fill={def.skin} />
          <ellipse cx={200} cy={212} rx={112} ry={124} fill={def.skin} />
          <ellipse cx={200} cy={300} rx={96} ry={70} fill={skinShade} opacity={0.5} />
          <Hair style={def.hairStyle} color={def.hairColor} accent={def.accessory === "headband" ? def.shirtColor : def.shirtColor} />
          {def.accessory === "headband" ? <rect x={92} y={150} width={216} height={18} rx={9} fill="#ef4444" transform="rotate(-2 200 160)" /> : null}
          {def.accessory === "beard" ? <path d="M 96 252 C 104 392 296 392 304 252 C 282 332 118 332 96 252 Z" fill={def.hairColor} /> : null}

          {/* cheeks + nose */}
          <circle cx={130} cy={262} r={22} fill="#ff6b81" opacity={e.blush} />
          <circle cx={270} cy={262} r={22} fill="#ff6b81" opacity={e.blush} />
          <path d="M 192 236 Q 200 252 210 238" stroke="rgba(0,0,0,0.28)" strokeWidth={5} fill="none" strokeLinecap="round" />

          {/* eyes */}
          {[150, 250].map((x, i) => (
            <g key={x}>
              <ellipse cx={x} cy={204} rx={29} ry={33 * eyeOpen} fill="#fff" />
              <circle cx={x + e.look[0]} cy={204 + e.look[1] * eyeOpen} r={pupilR * Math.min(1, eyeOpen + 0.2)} fill="#1b1b1b" />
              <circle cx={x + e.look[0] + 4} cy={198 + e.look[1] * eyeOpen} r={4} fill="#fff" opacity={eyeOpen > 0.3 ? 1 : 0} />
              {emotion === "smug" ? <rect x={x - 31} y={170} width={62} height={30} fill={def.skin} /> : null}
              {/* brow */}
              <g transform={`rotate(${i === 0 ? -e.brow : e.brow} ${x} ${158 + e.browY})`}>
                <line x1={x - 32} y1={158 + e.browY} x2={x + 32} y2={158 + e.browY} stroke={def.hairStyle === "bald" ? "#3a2a22" : def.hairColor} strokeWidth={11} strokeLinecap="round" />
              </g>
            </g>
          ))}
          {def.accessory === "glasses" ? (
            <g stroke="#1f2937" strokeWidth={7} fill="rgba(180,220,255,0.15)">
              <circle cx={150} cy={204} r={43} /><circle cx={250} cy={204} r={43} />
              <line x1={193} y1={204} x2={207} y2={204} />
            </g>
          ) : null}

          {/* mouth */}
          <g transform="translate(200 0)">
            <defs><clipPath id={cid}><path d={mouth} /></clipPath></defs>
            <path d={mouth} fill="#7a1f2b" />
            {h > 8 ? (
              <g clipPath={`url(#${cid})`}>
                <rect x={-w} y={cy - 24} width={w * 2} height={Math.min(18, h * 0.5) + 14} fill="#fff" />
                <ellipse cx={0} cy={cy + 12 * s + h * 1.5} rx={w * 0.55} ry={Math.max(4, h * 0.45)} fill="#e86a7a" />
              </g>
            ) : null}
            <path d={mouth} fill="none" stroke="#3a1c1c" strokeWidth={5} strokeLinejoin="round" />
          </g>
          {def.accessory === "moustache" ? <path d="M 146 276 Q 172 250 200 270 Q 228 250 254 276 Q 228 292 200 280 Q 172 292 146 276 Z" fill={def.hairColor} transform={`translate(0 ${-4 + open * 0})`} /> : null}
        </g>
      </g>
    </svg>
  );
};
