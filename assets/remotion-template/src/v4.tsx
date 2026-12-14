// Depth / print helpers shared by the recap scenes: Plane projection (blur = K|1/z - 1/focus|), Dust, Grain, Tag, Marker, FocusText.
import React from 'react';
import {AbsoluteFill, Easing, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {C, D, F, FPS, SHADOW, clamp, ease, glow, spr, GridBg} from './kit';

// ---------- depth camera ----------
// world plane at depth z: screen = 540 + (X - cam.x) * cam.s / z ; blur = K * |1/z - 1/focus|
export type Cam = {x: number; y: number; s: number; f: number};
export const blurAt = (z: number, f: number, k = 34, cap = 26) => Math.min(cap, k * Math.abs(1 / z - 1 / f));
export const Plane: React.FC<{cam: Cam; z: number; X: number; Y: number; w: number; h?: number; children: React.ReactNode; extraBlur?: number;
  cap?: number; style?: React.CSSProperties; rot?: number; op?: number}> = ({cam, z, X, Y, w, h, children, extraBlur = 0, cap, style, rot = 0, op = 1}) => {
  const sc = cam.s / z;
  const sx = 540 + (X - cam.x) * sc, sy = 960 + (Y - cam.y) * sc;
  const b = blurAt(z, cam.f, 34, cap) + extraBlur;
  return (
    <div style={{position: 'absolute', left: sx, top: sy, width: w, height: h, transform: `translate(-50%,-50%) scale(${sc}) rotate(${rot}deg)`,
      filter: b > 0.3 ? `blur(${b / sc}px)` : undefined, opacity: op, ...style}}>
      {children}
    </div>
  );
};
export const Dust: React.FC<{cam: Cam; t: number; n?: number; tint?: string; seed?: number}> = ({cam, t, n = 34, tint = '255,214,160', seed = 7}) => {
  const r = (i: number) => {
    const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  return (
    <>
      {Array.from({length: n}).map((_, i) => {
        const z = 0.45 + r(i) * 2.6, X0 = (r(i + 50) - 0.5) * 1500, Y0 = (r(i + 90) - 0.5) * 2100;
        // AND1 v3: wrap around the camera so dust stays in frame when stations sit in any direction
        const X = cam.x + ((X0 - cam.x + 750) % 1500 + 1500) % 1500 - 750;
        const Y = cam.y + ((Y0 - t * (18 + 30 * r(i + 3)) - cam.y + 1050) % 2100 + 2100) % 2100 - 1050;
        const sc = cam.s / z, sx = 540 + (X - cam.x) * sc, sy = 960 + (Y - cam.y) * sc;
        const size = (3 + 5 * r(i + 7)) * sc, b = blurAt(z, cam.f, 30, 18);
        const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (1.5 + r(i + 11) * 2) + i));
        return <div key={i} style={{position: 'absolute', left: sx, top: sy, width: size + b, height: size + b, borderRadius: '50%',
          background: `radial-gradient(circle, rgba(${tint},${0.9 * tw}) 0%, rgba(${tint},0) 70%)`, transform: 'translate(-50%,-50%)'}} />;
      })}
    </>
  );
};
export const Grain: React.FC<{frame: number; op?: number}> = ({frame, op = 0.08}) => (
  <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: op, mixBlendMode: 'overlay'}}>
    <filter id={`g${frame % 4}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame % 17} /></filter>
    <rect width={1080} height={1920} filter={`url(#g${frame % 4})`} />
  </svg>
);
export const Tag: React.FC<{text: string; x?: number; y?: number; op?: number}> = ({text, x = 64, y = 290, op = 1}) => (
  <div style={{position: 'absolute', left: x, top: y, fontFamily: F.med, fontSize: 30, color: C.white, background: 'rgba(30,30,30,0.6)',
    padding: '4px 14px', borderRadius: 8, opacity: 0.85 * op, whiteSpace: 'nowrap'}}>{text}</div>
);
// marker-wipe label in the brand orange, dark text
export const Marker: React.FC<{text: string; t: number; t0: number; size?: number}> = ({text, t, t0, size = 64}) => {
  const p = t - t0;
  if (p < 0) return null;
  const k = ease(p, [0, 0.35], [0, 1], Easing.out(Easing.quad));
  return (
    <div style={{display: 'inline-block', position: 'relative', padding: '4px 24px'}}>
      <span style={{position: 'absolute', inset: 0, background: C.acc, borderRadius: 10, transform: `scaleX(${k}) skewX(-8deg)`, transformOrigin: '0 50%'}} />
      <span style={{position: 'relative', fontFamily: F.blk, fontSize: size, color: k > 0.4 ? C.green : C.white}}>{text}</span>
    </div>
  );
};
// type that racks into focus (refs: words blur in, settle)
export const FocusText: React.FC<{text: string; t: number; t0: number; t1?: number; size: number; font?: string; color?: string; track?: boolean}> = (
  {text, t, t0, t1 = 99, size, font = F.ext, color = C.white, track}) => {
  const p = t - t0, q = t1 - t;
  if (p < 0 || q < 0) return null;
  const b = ease(p, [0, 0.35], [16, 0]) + ease(q, [0, 0.25], [18, 0]);
  const op = Math.min(ease(p, [0, 0.18], [0, 1]), ease(q, [0, 0.2], [0, 1]));
  const ls = track ? ease(p, [0, 0.5], [0.4, 0.01], Easing.out(Easing.exp)) : 0.01;
  return <div style={{fontFamily: font, fontSize: size, color, letterSpacing: `${ls}em`, filter: `blur(${b}px)`, opacity: op, textShadow: SHADOW,
    transform: `scale(${1.06 - 0.06 * ease(p, [0, 0.4], [0, 1])})`, whiteSpace: 'nowrap'}}>{text}</div>;
};
