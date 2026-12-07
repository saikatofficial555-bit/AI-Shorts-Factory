import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import type { CharacterDef, SceneDef } from "../types";
import { Background } from "./Backgrounds";
import { Character } from "./Character";
import { Popup } from "./Popups";

function camera(kind: string, f: number, dur: number): React.CSSProperties {
  const p = Math.min(1, f / Math.max(1, dur));
  switch (kind) {
    case "zoom_in": return { transform: `scale(${1 + 0.16 * p})` };
    case "zoom_out": return { transform: `scale(${1.18 - 0.16 * p})` };
    case "pan_left": return { transform: `scale(1.12) translateX(${40 - 80 * p}px)` };
    case "pan_right": return { transform: `scale(1.12) translateX(${-40 + 80 * p}px)` };
    case "tilt": return { transform: `scale(1.1) rotate(${-2 + 4 * p}deg)` };
    case "shake": return { transform: `scale(1.06) translate(${Math.sin(f * 1.9) * 9}px, ${Math.cos(f * 2.3) * 9}px)` };
    default: return {};
  }
}

export const Scene: React.FC<{ scene: SceneDef; characters: Record<string, CharacterDef>; fps: number }> = ({ scene, characters, fps }) => {
  const f = useCurrentFrame(); // local to the scene Sequence
  const main = characters[scene.character];
  const second = scene.secondCharacter ? characters[scene.secondCharacter] : null;
  const talking = (id: string) => scene.speaker === id;
  // speech segments are global frames; convert to local
  const speech = scene.speech.map(([a, b]) => [a - scene.startFrame, b - scene.startFrame] as [number, number]);
  const entry = interpolate(f, [0, 12], [60, 0], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={camera(scene.camera, f, scene.durationFrames)}>
        <Background kind={scene.background} frame={f} />
        {second ? (
          <>
            <div style={{ position: "absolute", left: -20, top: 560 + entry }}>
              <Character def={main} emotion={scene.emotion} frame={f} speech={speech} talking={talking(main.id)} width={640} flip={false} />
            </div>
            <div style={{ position: "absolute", right: -20, top: 600 + entry }}>
              <Character def={second} emotion={scene.secondEmotion} frame={f + 17} speech={speech} talking={talking(second.id)} width={600} flip />
            </div>
          </>
        ) : (
          <div style={{ position: "absolute", left: 120, top: 470 + entry }}>
            <Character def={main} emotion={scene.emotion} frame={f} speech={speech} talking={talking(main.id)} width={840} flip={false} />
          </div>
        )}
        {scene.popup !== "none" ? <Popup kind={scene.popup} label={scene.popupLabel} frame={f - scene.popupAt} fps={fps} /> : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
