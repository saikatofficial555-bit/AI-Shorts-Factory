import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont } from "@remotion/google-fonts/Poppins";
import type { Word } from "../types";

const { fontFamily } = loadFont("normal", { weights: ["800"], subsets: ["latin"] });

type Group = { words: Word[]; start: number; end: number };

function groupWords(words: Word[]): Group[] {
  const groups: Group[] = [];
  let cur: Word[] = [];
  const flush = () => { if (cur.length) { groups.push({ words: cur, start: cur[0].startFrame, end: cur[cur.length - 1].endFrame }); cur = []; } };
  for (const w of words) {
    cur.push(w);
    const chars = cur.reduce((a, x) => a + x.text.length + 1, 0);
    if (/[.,?!।]$/.test(w.text) || cur.length >= 3 || chars > 17) flush();
  }
  flush();
  return groups;
}

export const Subtitles: React.FC<{ words: Word[] }> = ({ words }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const groups = React.useMemo(() => groupWords(words), [words]);
  const g = groups.find((x, i) => frame >= x.start && frame < Math.max(x.end + 4, groups[i + 1] ? groups[i + 1].start : x.end + 4));
  if (!g) return null;
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 1385, height: 230, display: "flex", flexWrap: "wrap", justifyContent: "center", alignContent: "center", gap: "4px 30px", zIndex: 40 }}>
      {g.words.map((w, i) => {
        const active = frame >= w.startFrame && frame < w.endFrame + 1;
        const past = frame >= w.endFrame;
        const pop = spring({ frame: frame - w.startFrame, fps, config: { damping: 11, stiffness: 220 }, durationInFrames: 12 });
        const visible = frame >= w.startFrame - 1;
        return (
          <span
            key={i}
            style={{
              fontFamily, fontWeight: 800, fontSize: 96, lineHeight: 1.1, textTransform: "uppercase",
              color: active ? "#FFE14D" : "#FFFFFF",
              opacity: visible ? (past ? 0.92 : 1) : 0.0,
              transform: `scale(${active ? 0.92 + 0.16 * pop : 1}) translateY(${active ? -6 * pop : 0}px)`,
              WebkitTextStroke: "9px #111", paintOrder: "stroke fill" as any,
              textShadow: "0 8px 0 #111, 0 14px 26px rgba(0,0,0,0.55)",
              display: "inline-block",
            }}
          >
            {w.text.replace(/[.,?!।]+$/, (m) => m)}
          </span>
        );
      })}
    </div>
  );
};
