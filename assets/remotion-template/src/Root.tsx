// edit-gamerecap Remotion root. TOTAL = reel length in frames (data.json "dur"). Render to NEW file names each round (AE locks old ones).
import React from 'react';
import {AbsoluteFill, Composition, useCurrentFrame} from 'remotion';
import {D, FPS, useFonts, GridBg} from './kit';
import {PickSix, PX, Score} from './recap';

const withFonts = (C: React.FC) => () => {
  useFonts();
  return <AbsoluteFill><C /></AbsoluteFill>;
};
// grid + orange floor behind the frame-break presenter cards (CFG.bg)
const BgGridC: React.FC = () => { const f = useCurrentFrame(); return <AbsoluteFill><GridBg t={f / FPS} /></AbsoluteFill>; };
const fr = (s: number) => Math.round(s * FPS);
const TOTAL = fr(D.dur);

export const Root: React.FC = () => (
  <>
    <Composition id="PickSix" component={withFonts(PickSix)} durationInFrames={fr(PX.dur)} fps={FPS} width={1080} height={1920} />
    <Composition id="Score" component={withFonts(Score)} durationInFrames={TOTAL} fps={FPS} width={980} height={840} />
    <Composition id="BgGrid" component={BgGridC} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} />
  </>
);
