import React from "react";
import { Composition } from "remotion";
import { Video } from "./Video";
import type { ShortProps } from "./types";

// Small demo so `npm run studio` shows something without a pipeline run.
const demo: ShortProps = {
  channelName: "Kahani Factory", title: "Demo", fps: 30, width: 1080, height: 1920, durationInFrames: 240, transitionFrames: 10,
  narrationFile: null, musicFile: null, musicVolume: 0.14, sfxVolume: 0.5,
  characters: [
    { id: "a", name: "Raju", skin: "#C68642", hairColor: "#1a1a1a", shirtColor: "#f59e0b", hairStyle: "short", accessory: "moustache" },
    { id: "b", name: "Mehta", skin: "#E0AC69", hairColor: "#6b7280", shirtColor: "#1e3a8a", hairStyle: "side", accessory: "glasses" },
  ],
  scenes: [
    { index: 0, startFrame: 0, durationFrames: 120, background: "street", character: "a", secondCharacter: "b", emotion: "excited", secondEmotion: "shock", speaker: "a", camera: "zoom_in", transition: "fade", popup: "bulb", popupLabel: "Idea!", popupAt: 15, speech: [[10, 40], [45, 80]] },
    { index: 1, startFrame: 120, durationFrames: 120, background: "office", character: "b", secondCharacter: "", emotion: "thinking", secondEmotion: "neutral", speaker: "b", camera: "pan_left", transition: "slide", popup: "money", popupLabel: "Paisa", popupAt: 15, speech: [[130, 170]] },
  ],
  words: [
    { text: "Yeh", startFrame: 10, endFrame: 25 }, { text: "ek", startFrame: 25, endFrame: 40 }, { text: "demo", startFrame: 45, endFrame: 80 },
    { text: "hai", startFrame: 130, endFrame: 150 }, { text: "bhai!", startFrame: 150, endFrame: 175 },
  ],
  sfxEvents: [],
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Short"
    component={Video as any}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={240}
    defaultProps={demo as any}
    calculateMetadata={({ props }: { props: ShortProps }) => ({
      durationInFrames: props.durationInFrames,
      fps: props.fps,
      width: props.width,
      height: props.height,
    })}
  />
);
