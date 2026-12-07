import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from "remotion";
import type { ShortProps, SceneDef } from "./types";
import { Scene } from "./components/Scene";
import { Subtitles } from "./components/Subtitles";

const Entering: React.FC<{ kind: string; ov: number; children: React.ReactNode }> = ({ kind, ov, children }) => {
  const f = useCurrentFrame();
  const p = interpolate(f, [0, ov], [0, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  let style: React.CSSProperties = {};
  if (kind === "slide") style = { transform: `translateX(${(1 - p) * 1080}px)` };
  else if (kind === "wipe") style = { clipPath: `inset(0 ${(1 - p) * 100}% 0 0)` };
  else if (kind === "zoom") style = { transform: `scale(${1.6 - 0.6 * p})`, opacity: Math.min(1, p * 2) };
  else if (kind === "spin") style = { transform: `rotate(${(1 - p) * 40}deg) scale(${0.4 + 0.6 * p})`, opacity: Math.min(1, p * 2) };
  else style = { opacity: p };
  return <AbsoluteFill style={{ ...style, boxShadow: p < 1 ? "0 0 80px rgba(0,0,0,0.5)" : undefined }}>{children}</AbsoluteFill>;
};

export const Video: React.FC<ShortProps> = (props) => {
  const { scenes, characters, transitionFrames: ov, durationInFrames, fps } = props;
  const frame = useCurrentFrame();
  const byId = Object.fromEntries(characters.map((c) => [c.id, c]));
  const fadeOutStart = durationInFrames - fps * 1.6;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {scenes.map((s: SceneDef, i: number) => (
        <Sequence key={i} from={s.startFrame} durationInFrames={s.durationFrames + (i < scenes.length - 1 ? ov : 0)} layout="none">
          {i === 0 ? (
            <AbsoluteFill><Scene scene={s} characters={byId} fps={fps} /></AbsoluteFill>
          ) : (
            <Entering kind={s.transition} ov={ov}><Scene scene={s} characters={byId} fps={fps} /></Entering>
          )}
        </Sequence>
      ))}

      <Subtitles words={props.words} />

      {/* progress bar */}
      <div style={{ position: "absolute", top: 0, left: 0, height: 10, width: `${(frame / durationInFrames) * 100}%`, background: "linear-gradient(90deg,#ff3d71,#ffd166)", zIndex: 50 }} />
      <div style={{ position: "absolute", top: 70, left: 0, right: 0, textAlign: "center", color: "rgba(255,255,255,0.85)", fontFamily: "sans-serif", fontWeight: 800, fontSize: 34, letterSpacing: 2, textShadow: "0 3px 10px rgba(0,0,0,0.6)", zIndex: 50 }}>
        {props.channelName}
      </div>

      {props.narrationFile ? <Audio src={staticFile(props.narrationFile)} volume={1} /> : null}
      {props.musicFile ? (
        <Audio src={staticFile(props.musicFile)} volume={(f) => props.musicVolume * (f > fadeOutStart ? Math.max(0, 1 - (f - fadeOutStart) / (fps * 1.6)) : 1)} />
      ) : null}
      {props.sfxEvents.map((e, i) => (
        <Sequence key={`sfx${i}`} from={e.frame} layout="none">
          <Audio src={staticFile(e.file)} volume={props.sfxVolume * e.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
