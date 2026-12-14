$.global.REEL_CONFIG = "reel_config_v4.js";
$.evalFile(new File(File($.fileName).parent.fsName + "/build_reel.jsx"));
$.global.REEL_CONFIG = null;
