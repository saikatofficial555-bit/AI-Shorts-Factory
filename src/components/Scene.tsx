import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import type {CharacterDef, SceneDef} from '../types';
import {Background} from './Backgrounds';
import {Character} from './Character';
import {Popup} from './Popups';

const Prop: React.FC<{action:string; f:number; color:string}> = ({action,f,color}) => {
 const wobble=Math.sin(f*.15)*5;
 return <svg width="260" height="220" viewBox="0 0 260 220" style={{overflow:'visible',transform:`translateY(${wobble}px)`}} stroke="#252238" strokeWidth="7" strokeLinejoin="round">
 {action==='type'? <g><path d="M30 20H230L210 145H50Z" fill="#34445d"/><rect x="53" y="40" width="155" height="82" rx="5" fill="#a8e5ed"/><path d="M50 145H210L250 180H10Z" fill="#9ca9b8"/><path d="M45 163H215" strokeDasharray="9 6"/></g>:action==='pay'? <g transform={`rotate(${wobble} 130 100)`}><rect x="20" y="45" width="220" height="120" rx="10" fill="#8ed2a0"/><rect x="32" y="57" width="196" height="96" rx="6" fill="none"/><text x="130" y="125" textAnchor="middle" fontSize="65" stroke="none" fill="#225c42">₹</text></g>:action==='read'? <g><path d="M130 45Q75 10 15 35V175Q75 150 130 185Q185 150 245 175V35Q185 10 130 45Z" fill="#fff4d8"/><path d="M130 45V185 M35 70L105 85 M35 100L105 115 M155 85L225 70 M155 115L225 100" stroke="#987e66"/></g>:<g><rect x="78" y="12" width="104" height="190" rx="17" fill="#27364a"/><rect x="90" y="30" width="80" height="145" rx="6" fill={color}/><circle cx="130" cy="188" r="5" fill="white"/></g>}
 </svg>;
};
export const Scene: React.FC<{scene:SceneDef;characters:Record<string,CharacterDef>;fps:number}> = ({scene,characters,fps})=>{
 const f=useCurrentFrame(), p=Math.min(1,f/Math.max(1,scene.durationFrames));
 const main=characters[scene.character] || Object.values(characters)[0], second=characters[scene.secondCharacter];
 const shot=scene.shot || 'medium', action=scene.action || 'talk';
 const speech=scene.speech.map(([a,b])=>[a-scene.startFrame,b-scene.startFrame] as [number,number]);
 const zoom=scene.camera==='zoom_out'?1.15-.15*p:scene.camera==='zoom_in'?1+.14*p:1.04;
 const pan=scene.camera==='pan_left'?55-110*p:scene.camera==='pan_right'?-55+110*p:scene.camera==='shake'?Math.sin(f*1.7)*10:0;
 const tilt=scene.camera==='tilt'?(p-.5)*3:0;
 const moving=action==='walk'||action==='run';
 const w=shot==='close'?960:shot==='wide'?420:second?490:shot==='insert'?430:650;
 const x=second?35:(1080-w)/2+(moving?(p-.5)*300:0);
 const y=shot==='close'?490:shot==='wide'?530:second?440:shot==='insert'?560:330;
 const showProp=['hold','read','pay','type'].includes(action);
 const accent=main.shirtColor;
 return <AbsoluteFill style={{overflow:'hidden',background:'#202b42'}}>
  <AbsoluteFill style={{transform:`scale(${1.08+(zoom-1)*.45}) translateX(${pan*.4}px)`}}><Background kind={scene.background} frame={f}/></AbsoluteFill>
  <AbsoluteFill style={{background:'linear-gradient(155deg,rgba(255,207,135,.22),transparent 40%,rgba(24,31,64,.35))'}}/>
  {scene.settingDetail && <div style={{position:'absolute',top:205,left:75,maxWidth:850,padding:'15px 30px',background:'#fff0cc',border:'6px solid #293346',borderRadius:14,fontFamily:'sans-serif',fontWeight:900,fontSize:42,color:'#293346',transform:`translateX(${pan*.6}px) rotate(-2deg)`}}>{scene.settingDetail}</div>}
  <AbsoluteFill style={{transform:`translateX(${pan}px) scale(${zoom}) rotate(${tilt}deg)`}}>
   <div style={{position:'absolute',left:x,top:y}}><Character def={main} emotion={scene.emotion} frame={f} speech={speech} talking={scene.speaker===main.id} width={w} flip={false} action={action}/></div>
   {second && shot!=='close' && <div style={{position:'absolute',right:15,top:y+55}}><Character def={second} emotion={scene.secondEmotion} frame={f} speech={speech} talking={scene.speaker===second.id} width={450} flip action={scene.secondAction||'react'}/></div>}
   {showProp && <div style={{position:'absolute',left:x+w*.47-100,top:y+w*1.13-55}}><Prop action={action} f={f} color={accent}/></div>}
   {shot==='insert' && <div style={{position:'absolute',left:250,top:420,transform:`scale(${1.9+p*.3})`,transformOrigin:'top left'}}><Prop action={action} f={f} color={accent}/></div>}
   {scene.popup!=='none' && <Popup kind={scene.popup} label={scene.popupLabel} frame={f-(scene.startFrame===0?0:scene.popupAt)} fps={fps}/>}
  </AbsoluteFill>
  {['shock','excited','scared'].includes(scene.emotion) && f<18 && <AbsoluteFill style={{background:'repeating-conic-gradient(from 10deg at 50% 45%,transparent 0deg 13deg,rgba(255,244,195,.23) 14deg 15deg,transparent 16deg 25deg)',opacity:1-f/18}}/>}
  <AbsoluteFill style={{boxShadow:'inset 0 0 190px 30px rgba(18,22,42,.36)',pointerEvents:'none'}}/>
 </AbsoluteFill>;
};
