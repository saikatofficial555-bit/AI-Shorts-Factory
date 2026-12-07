export type Word = { text: string; startFrame: number; endFrame: number };
export type CharacterDef = { id: string; name: string; skin: string; hairColor: string; shirtColor: string; hairStyle: string; accessory: string };
export type SceneDef = {
  index: number; startFrame: number; durationFrames: number;
  background: string; character: string; secondCharacter: string;
  emotion: string; secondEmotion: string; speaker: string;
  action?: string; secondAction?: string; shot?: string; settingDetail?: string;
  camera: string; transition: string; popup: string; popupLabel: string; popupAt: number;
  speech: [number, number][];
};
export type SfxEvent = { file: string; frame: number; volume: number };
export type ShortProps = {
  channelName: string; title: string; fps: number; width: number; height: number; durationInFrames: number;
  transitionFrames: number; narrationFile: string | null; musicFile: string | null; musicVolume: number; sfxVolume: number;
  characters: CharacterDef[]; scenes: SceneDef[]; words: Word[]; sfxEvents: SfxEvent[];
};
