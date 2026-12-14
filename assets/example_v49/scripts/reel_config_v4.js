// Vikings vs 49ers v4 (CHASERS LAB CI) - edit-gamerecap engine (scripts/jsx: build_reel.jsx + cl_lib.jsx + mg_lib.jsx)
var CFG = {
    jobRoot: "E:/Ai editing/editing/viking vs 49ers/V49_motion_v1/",
    source: "E:/Ai editing/editing/viking vs 49ers/raw.mp4",
    bg: "E:/Ai editing/editing/viking vs 49ers/V49_motion_v1/render/BgGrid_v1.mp4",
    matteFull: "E:/Ai editing/editing/viking vs 49ers/V49_motion_v1/assets/matte/m_0000.png",
    matteHook: null,
    edl: "edl_v4.js", mg: null,
    mainComp: "MAIN_V49_9x16",
    saveAs: "V49_v4.aep",
    log: "build_log_v4.txt",

    quitWhenDone: false,
    discardUntitled: true,
    noGlowVignette: true,
    comp: { w: 1080, h: 1920, fps: 30, dur: 153.48 },
    colors: { w: [0.992, 0.988, 0.973], o: [0.992, 0.471, 0.059], y: [0.992, 0.471, 0.059], g: [0.204, 0.204, 0.204],
              k: [0.204, 0.204, 0.204], r: [0.86, 0.11, 0.11] },
    fonts: { thai: "DBHelvethaicaX-75Bd", kw: "DBHelvethaicaX-83BlkExt", num: "DBHelvethaicaX-83BlkExt", label: "DBHelvethaicaMonX-65Med",
             cap: "DBHelvethaicaX-75Bd", neonB: "DBAdmanX-BoldItalic" },
    cl: { capSize: 88, cell: 90, gridSpeed: 60 },
    card: { w: 980, h: 840, x: 540, y: 560, r: 34 },
    pcard: { w: 980, h: 551, x: 540, y: 1426, r: 34 },
    frameBreak: { scale: 110, pos: [540, 175], above: 320 },   // AND1 values shifted for this framing (head ~[540,720])
    head: [540, 720],
    presAnchor: [540, 720], presPos: [540, 720], presMul: 1.0
};
