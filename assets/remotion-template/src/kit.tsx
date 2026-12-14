// Shared kit: fonts, palette, easing helpers, safe area (edit-gamerecap template)
import React from 'react';
import {continueRender, delayRender, Easing, interpolate, spring, staticFile} from 'remotion';
import data from './data.json';

export const D = data as any;
export const FPS = 30;
export const SAFE = D.safe as {x0: number; x1: number; y0: number; y1: number};
export const C = {
  acc: '#FD780F',
  green: '#343434',
  green2: '#0B6E3E',
  white: '#FDFCF8',
  ink: '#101210',
  black: '#1E1E1E',
};
export const F = {
  bd: 'HelvBd',
  med: 'HelvMed',
  blk: 'HelvBlk',
  ext: 'HelvBlkExt',
  cond: 'HelvBlkCond',
  neon: 'AdmanBI',
};

const FACES: [string, string][] = [
  ['HelvBd', 'helv_bd.ttf'],
  ['HelvMed', 'helv_med.ttf'],
  ['HelvBlk', 'helv_blk.ttf'],
  ['HelvBlkExt', 'helv_blkext.ttf'],
  ['HelvBlkCond', 'helv_blkcond.ttf'],
  ['AdmanBI', 'adman_bdit.ttf'],
];
let loaded = false;
export const useFonts = () => {
  if (loaded) return;
  loaded = true;
  const h = delayRender('fonts');
  Promise.all(
    FACES.map(([name, file]) => {
      const f = new FontFace(name, `url(${staticFile('fonts/' + file)})`);
      return f.load().then((ff) => (document as any).fonts.add(ff));
    }),
  )
    .then(() => continueRender(h))
    .catch((e) => {
      console.error(e);
      continueRender(h);
    });
};

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const ease = (t: number, r: [number, number], o: [number, number], e = Easing.out(Easing.cubic)) =>
  interpolate(t, r, o, {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: e});
export const spr = (frame: number, startSec: number, cfg: any = {damping: 12, stiffness: 180, mass: 0.6}) =>
  spring({frame: frame - Math.round(startSec * FPS), fps: FPS, config: cfg});
export const vlen = (s: string) => s.replace(/[ัิ-ฺ็-๎]/g, '').length;

// legibility shadow for type over footage
export const SHADOW = '0 6px 22px rgba(0,0,0,0.55), 0 2px 4px rgba(0,0,0,0.5)';
export const glow = (c = C.acc, r = 1) =>
  `0 0 ${10 * r}px ${c}, 0 0 ${28 * r}px ${c}aa, 0 0 ${60 * r}px ${c}66`;

// Grid background used by every MG scene
export const GridBg: React.FC<{t: number; floor?: string; speed?: number}> = ({t, floor = C.acc, speed = 60}) => {
  const off = (t * speed) % 90;
  return (
    <div style={{position: 'absolute', inset: 0, background: C.black, overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute', left: -90, right: -90, top: -90, bottom: -90,
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.075) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.075) 2px, transparent 2px)',
          backgroundSize: '90px 90px',
          transform: `translateY(${off}px)`,
        }}
      />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 1050,
        background: `linear-gradient(to top, ${floor}66 0%, ${floor}22 38%, transparent 100%)`, mixBlendMode: 'screen'}} />
      <div style={{position: 'absolute', inset: 0,
        background: 'radial-gradient(ellipse at 50% 45%, transparent 45%, rgba(0,0,0,0.65) 100%)'}} />
    </div>
  );
};
