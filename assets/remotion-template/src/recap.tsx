// edit-gamerecap Remotion scenes (from Vikings vs 49ers, approved 2026-11-23): PickSix = play explainer on a field diagram,
// Score = running score card 980x840 on PROGRAMME time. Local times in PickSix = global - scene start (analysis/words.json).
// Per job: edit PX / field geometry / labels, and the SCORE block below (teams, events, card starts).
// Real people = real photos / broadcast frames only. On-screen facts come from the script.
import React from 'react';
import {AbsoluteFill, Easing, Img, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {C, F, FPS, SHADOW, ease, glow, spr, GridBg} from './kit';
import {Cam, Plane, Dust, Grain, Tag, FocusText, blurAt} from './v4';

// ---------- shared helpers ----------
const Marker: React.FC<{text: string; t: number; t0: number; size?: number}> = ({text, t, t0, size = 64}) => {
  const p = t - t0;
  if (p < 0) return null;
  const k = ease(p, [0, 0.32], [0, 1], Easing.out(Easing.cubic));
  const kt = ease(p, [0.03, 0.35], [0, 1], Easing.out(Easing.cubic));
  return (
    <div style={{display: 'inline-block', position: 'relative', padding: `${Math.round(size * 0.12)}px ${Math.round(size * 0.42)}px`, maxWidth: 876, whiteSpace: 'nowrap'}}>
      <span style={{position: 'absolute', inset: 0, background: C.acc, borderRadius: 12, transform: `scaleX(${k}) rotate(-1deg)`, transformOrigin: '0 50%', boxShadow: k > 0.9 ? glow(C.acc, 0.35) : undefined}} />
      <span style={{position: 'relative', display: 'block', fontFamily: F.blk, fontSize: size, lineHeight: 1.25, color: C.green, clipPath: `inset(-20% ${(1 - kt) * 100}% -20% 0)`}}>{text}</span>
    </div>
  );
};
const sp = (frame: number, t0: number) => spr(frame, t0, {damping: 11, stiffness: 170, mass: 0.6});
const Center: React.FC<{top: number; children: React.ReactNode; op?: number}> = ({top, children, op = 1}) => (
  <div style={{position: 'absolute', left: 64, width: 876, top, textAlign: 'center', opacity: op}}>{children}</div>
);
const Slam: React.FC<{text: string; frame: number; t0: number; t1?: number; size: number; color?: string; font?: string; g?: boolean}> = (
  {text, frame, t0, t1 = 99, size, color = C.white, font = F.ext, g}) => {
  const t = frame / FPS;
  if (t < t0 || t > t1) return null;
  const k = sp(frame, t0), out = ease(t, [t1 - 0.2, t1], [1, 0]);
  return <div style={{fontFamily: font, fontSize: size, color, opacity: Math.min(1, k * 1.5) * out, whiteSpace: 'nowrap',
    transform: `scale(${interpolate(k, [0, 1], [1.8, 1])})`, textShadow: g ? glow(C.acc, 0.6) : SHADOW, lineHeight: 1.1}}>{text}</div>;
};
// print with optional face rings (fx, fy = face centre as a fraction of the image; ring only in multi-person photos)
const Print: React.FC<{src: string; w: number; ar?: number; tilt?: number; bw?: boolean; rings?: {fx: number; fy: number; r: number; k: number}[]}> = (
  {src, w, ar, tilt = -3, bw = false, rings = []}) => (
  <div style={{background: '#efe8da', padding: '16px 16px 54px', transform: `rotate(${tilt}deg)`, boxShadow: '0 30px 60px rgba(0,0,0,0.6)'}}>
    <div style={{position: 'relative', width: w, height: ar ? w / ar : undefined, overflow: 'hidden'}}>
      <Img src={staticFile(src)} style={{width: w, height: ar ? w / ar : undefined, objectFit: 'cover', display: 'block',
        filter: bw ? 'grayscale(1) contrast(1.1)' : 'contrast(1.05) saturate(0.95)'}} />
      {rings.map((g, i) => g.k > 0 && <div key={i} style={{position: 'absolute', left: g.fx * w - g.r, top: g.fy * (w / (ar ?? 1.5)) - g.r,
        width: 2 * g.r, height: 2 * g.r, borderRadius: '50%', border: `8px solid ${C.acc}`, boxShadow: glow(C.acc, 0.5),
        transform: `scale(${interpolate(g.k, [0, 1], [1.6, 1])})`, opacity: g.k}} />)}
    </div>
  </div>
);
const Shade: React.FC = () => <>
  <div style={{position: 'absolute', inset: 0, background: `linear-gradient(to bottom, rgba(30,30,30,0.6) 0%, transparent 24%, transparent 46%, rgba(30,30,30,0.85) 76%, ${C.black} 100%)`}} />
  <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 38%, rgba(253,120,15,0.15), transparent 60%)', mixBlendMode: 'screen'}} />
</>;
const Vig: React.FC<{frame: number}> = ({frame}) => <>
  <Grain frame={frame} />
  <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)'}} />
</>;
const tagOp = (t: number, a: number, b: number) => Math.min(ease(t, [a, a + 0.2], [0, 1]), ease(t, [b - 0.2, b], [1, 0]));
type K5 = number[][];
const camOf = (K: K5) => (t: number): Cam => {
  let i = 0;
  while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], p = ease(t, [a[0], b[0]], [0, 1], Easing.inOut(Easing.cubic));
  const l = (j: number) => a[j] + (b[j] - a[j]) * p;
  return {x: l(1) + 10 * Math.sin(t * 0.8), y: l(2) + 6 * Math.sin(t * 0.6 + 1), s: l(3), f: l(4)};
};
const Bgs: React.FC<{list: {src: string; a: number; b: number; st: number; sy?: number; sat?: number}[]; cam: Cam; t: number}> = ({list, cam, t}) => {
  const bgB = blurAt(5, cam.f, 22, 9) + 2;
  return <>{list.map((g, i) => {
    const op = Math.min(ease(t, [g.a, g.a + 0.2], [0, 1]), ease(t, [g.b - 0.2, g.b], [1, 0]));
    if (op <= 0) return null;
    const sh = -(cam.x - g.st) * 0.12;
    return <div key={i} style={{position: 'absolute', left: -300 + sh, top: -160 - (cam.y - (g.sy ?? 0)) * 0.12, width: 1680, height: 2240, opacity: op,
      transform: `scale(${0.96 + 0.12 * (cam.s - 0.9)})`, filter: `blur(${bgB}px) saturate(${g.sat ?? 0.6}) sepia(0.2) brightness(0.55)`}}>
      <Img src={staticFile(g.src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
    </div>;
  })}</>;
};

// ================= MG: what a pick-six is (global 123.44-128.74) =================
export const PX = {dur: 5.30, pick: 1.88, block: 3.0, run: 3.76, td: 4.48};
const FX = 90, FY = 820, FW = 900, FH = 420;           // field box on the 1080 frame
const yard = (yd: number) => FX + 130 + (yd / 50) * (FW - 190);   // 0 = goal line (left), 50 = midfield (right edge)
export const PickSix: React.FC = () => {
  const frame = useCurrentFrame(), t = frame / FPS;
  const draw = ease(t, [0.1, 0.8], [0, 1]);
  const qb = {x: yard(32), y: FY + 250}, catchP = {x: yard(18), y: FY + 120};
  const pass = ease(t, [0.9, 1.7], [0, 1], Easing.inOut(Easing.cubic));
  const run = ease(t, [PX.run - 0.1, PX.td], [0, 1], Easing.inOut(Easing.cubic));
  const ez = {x: FX + 70, y: FY + 140};
  const ballX = catchP.x + (ez.x - catchP.x) * run, ballY = catchP.y + (ez.y - catchP.y) * run;
  const xk = ease(t, [PX.block, PX.block + 0.25], [0, 1], Easing.out(Easing.back(2)));
  const tdFlash = ease(t, [PX.td, PX.td + 0.12], [0, 1]) * ease(t, [PX.td + 0.12, PX.td + 0.5], [1, 0]);
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <GridBg t={t + 3} />
      {/* photo of the moment */}
      <div style={{position: 'absolute', left: 540, top: 610, transform: `translate(-50%,-50%) scale(${0.92 + 0.08 * ease(t, [0, 0.4], [0, 1])})`, opacity: ease(t, [0, 0.25], [0, 1])}}>
        <Print src="img/ps_int.jpg" w={520} ar={16 / 9} tilt={-3} />
      </div>
      {/* field */}
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
        <defs>
          <linearGradient id="ezg" x1="0" x2="1"><stop offset="0" stopColor={C.acc} stopOpacity="0.55" /><stop offset="1" stopColor={C.acc} stopOpacity="0.15" /></linearGradient>
        </defs>
        <rect x={FX} y={FY} width={FW} height={FH} rx={22} fill="rgba(20,20,20,0.85)" stroke="rgba(253,252,248,0.85)" strokeWidth={4} opacity={draw} />
        <rect x={FX} y={FY} width={130} height={FH} rx={22} fill="url(#ezg)" opacity={draw} />
        {[0, 10, 20, 30, 40, 50].map((yd, i) => (
          <g key={yd} opacity={ease(t, [0.1 + i * 0.07, 0.3 + i * 0.07], [0, 1])}>
            <line x1={yard(yd)} y1={FY + 14} x2={yard(yd)} y2={FY + FH - 14} stroke="rgba(253,252,248,0.45)" strokeWidth={yd === 0 ? 6 : 3} />
            {yd > 0 && <text x={yard(yd)} y={FY + FH - 26} fill="rgba(253,252,248,0.6)" fontFamily={F.ext} fontSize={34} textAnchor="middle">{yd}</text>}
          </g>
        ))}
        <text x={FX + 65} y={FY + FH / 2} fill={C.white} fontFamily={F.ext} fontSize={36} textAnchor="middle" transform={`rotate(-90 ${FX + 65} ${FY + FH / 2})`} opacity={draw}>END ZONE</text>
        {/* QB and the pass */}
        <circle cx={qb.x} cy={qb.y} r={30} fill="#4F2683" stroke={C.white} strokeWidth={4} opacity={draw} />
        <text x={qb.x} y={qb.y + 12} fill={C.white} fontFamily={F.ext} fontSize={32} textAnchor="middle" opacity={draw}>QB</text>
        <path d={`M ${qb.x} ${qb.y - 30} Q ${(qb.x + catchP.x) / 2 + 60} ${catchP.y - 80} ${catchP.x} ${catchP.y}`} fill="none" stroke={C.white} strokeWidth={6}
          strokeDasharray="18 14" pathLength={1} style={{strokeDasharray: `${pass} 1`}} />
        {/* the interception */}
        <g transform={`translate(${catchP.x} ${catchP.y}) scale(${xk})`} opacity={xk}>
          <circle r={46} fill="none" stroke={C.acc} strokeWidth={8} />
          <path d="M -22 -22 L 22 22 M 22 -22 L -22 22" stroke={C.acc} strokeWidth={10} strokeLinecap="round" />
        </g>
        {/* return run to the end zone */}
        <path d={`M ${catchP.x} ${catchP.y} L ${ez.x} ${ez.y}`} fill="none" stroke={C.acc} strokeWidth={12} strokeLinecap="round"
          pathLength={1} style={{strokeDasharray: `${run} 1`, filter: `drop-shadow(0 0 12px ${C.acc})`}} />
        {run > 0 && <circle cx={ballX} cy={ballY} r={22} fill={C.acc} stroke={C.white} strokeWidth={4} />}
        {run > 0.15 && <text x={(catchP.x + ez.x) / 2 + 20} y={catchP.y + 90} fill={C.acc} fontFamily={F.ext} fontSize={52} textAnchor="middle"
          opacity={ease(t, [PX.run + 0.2, PX.run + 0.5], [0, 1])}>18 หลา</text>}
      </svg>
      <div style={{position: 'absolute', left: FX, top: FY, width: 130, height: FH, borderRadius: 22, background: C.acc, opacity: 0.6 * tdFlash}} />
      {/* type */}
      <Center top={290}>
        <FocusText text="แล้วจังหวะนี้เรียกว่า" t={t} t0={0.05} t1={PX.pick - 0.05} size={72} font={F.bd} />
      </Center>
      <Center top={250}><Slam text="PICK SIX" frame={frame} t0={PX.pick} size={150} g /></Center>
      <Center top={1270}>{t >= PX.block && <Marker text="สกัดบอล" t={t} t0={PX.block} size={96} />}</Center>
      <Center top={1410}>
        <FocusText text="แล้ววิ่งกลับไปทำ TOUCHDOWN" t={t} t0={PX.run} size={66} font={F.ext} />
      </Center>
      <Tag text="ภาพ: NFL / SNF" x={300} y={770} op={ease(t, [0.2, 0.4], [0, 1])} />
    </AbsoluteFill>
  );
};

// ================= Score card (980x840, runs on programme time 0-153.48; card beats use in-point = t0) =================
// ---- per job: teams (left = the side named first on screen), score events, card beat starts ----
export const TEAMS = [{n: 'VIKINGS', c: '#4F2683'}, {n: '49ERS', c: '#AA0000'}];
const EV = [  // programme time, left score, right score, label (only what the presenter says)
  {t: 0, m: 0, s: 0, l: ''}, {t: 51.0, m: 7, s: 7, l: 'ต้นควอเตอร์ 2'}, {t: 67.66, m: 7, s: 14, l: ''}, {t: 79.44, m: 10, s: 14, l: 'ครึ่งแรก'},
  {t: 93.7, m: 10, s: 21, l: ''}, {t: 135.4, m: 10, s: 28, l: 'ก่อนพักครึ่ง'}, {t: 142.32, m: 10, s: 35, l: 'สกอร์สุดท้าย'},
];
const CARDS = [51.0, 66.28, 79.40, 93.60, 133.56, 142.00];   // score card beat starts in the EDL (content pops in at each)
const Roll: React.FC<{from: number; to: number; k: number; hot: number; color: string}> = ({from, to, k, hot, color}) => {
  const H = 250;
  return (
    <div style={{height: H, overflow: 'hidden', position: 'relative', width: 380, textAlign: 'center'}}>
      <div style={{transform: `translateY(${-k * H}px)`}}>
        {[from, to].map((v, i) => <div key={i} style={{height: H, lineHeight: `${H}px`, fontFamily: F.ext, fontSize: 230, color: hot > 0.05 && i === 1 ? C.acc : C.white,
          textShadow: hot > 0.05 && i === 1 ? glow(C.acc, 0.4 + 0.6 * hot) : SHADOW}}>{v}</div>)}
      </div>
      <div style={{position: 'absolute', left: 60, right: 60, bottom: 0, height: 10, background: color, borderRadius: 5}} />
    </div>
  );
};
export const Score: React.FC = () => {
  const frame = useCurrentFrame(), T = frame / FPS;
  let i = 0;
  while (i < EV.length - 1 && T >= EV[i + 1].t) i++;
  const cur = EV[i], prev = EV[Math.max(0, i - 1)];
  const k = i === 0 ? 1 : ease(T, [cur.t, cur.t + 0.45], [0, 1], Easing.out(Easing.back(1.2)));
  const hot = i === 0 ? 0 : ease(T, [cur.t + 0.3, cur.t + 0.5], [0, 1]) * ease(T, [cur.t + 1.2, cur.t + 2.0], [1, 0.25]);
  const c0 = CARDS.filter((c) => c <= T + 1e-3).pop() ?? 0;
  const pop = sp(frame, c0);
  const lab = EV.slice(0, i + 1).reverse().find((e) => e.l)?.l ?? '';
  const labK = ease(T, [Math.max(c0, cur.t) + 0.2, Math.max(c0, cur.t) + 0.5], [0, 1]);
  // a score that changed before this card opened is already settled
  const mFrom = cur.t < c0 ? cur.m : prev.m, sFrom = cur.t < c0 ? cur.s : prev.s, kk = cur.t < c0 ? 1 : k;
  return (
    <AbsoluteFill style={{overflow: 'hidden', background: C.black}}>
      <GridBg t={T} />
      <div style={{position: 'absolute', inset: 0, transform: `scale(${interpolate(pop, [0, 1], [0.9, 1])})`, opacity: Math.min(1, pop * 1.4)}}>
        <div style={{position: 'absolute', top: 56, left: 0, right: 0, textAlign: 'center'}}>
          <span style={{fontFamily: F.ext, fontSize: 40, letterSpacing: '0.3em', color: C.acc, textShadow: glow(C.acc, 0.3)}}>SCORE</span>
        </div>
        <div style={{position: 'absolute', top: 150, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', gap: 20}}>
          {[{...TEAMS[0], a: mFrom, b: cur.m, h: cur.m !== prev.m}, {...TEAMS[1], a: sFrom, b: cur.s, h: cur.s !== prev.s}].map((x, j) => (
            <React.Fragment key={x.n}>
              {j === 1 && <div style={{fontFamily: F.ext, fontSize: 150, color: C.white, opacity: 0.5, marginTop: 150}}>–</div>}
              <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
                <div style={{background: x.c, color: C.white, fontFamily: F.ext, fontSize: 54, letterSpacing: '0.08em', padding: '10px 34px', borderRadius: 14,
                  boxShadow: '0 12px 30px rgba(0,0,0,0.5)'}}>{x.n}</div>
                <Roll from={x.a} to={x.b} k={x.h ? kk : 1} hot={x.h && cur.t >= c0 ? hot : 0} color={x.c} />
              </div>
            </React.Fragment>
          ))}
        </div>
        {lab && <div style={{position: 'absolute', top: 640, left: 0, right: 0, textAlign: 'center', opacity: labK}}>
          <span style={{display: 'inline-block', background: C.white, color: C.green, fontFamily: F.blk, fontSize: 64, padding: '8px 40px', borderRadius: 40,
            transform: `scale(${interpolate(labK, [0, 1], [0.8, 1])})`}}>{lab}</span>
        </div>}
      </div>
    </AbsoluteFill>
  );
};
