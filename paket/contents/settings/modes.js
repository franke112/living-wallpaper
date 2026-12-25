.pragma library
// What the two modes may cost. hamnen: waterScale = share of the picture's size; skyEvery, townEvery = seconds; reflectEvery = ms;
// waterSamples = looks at the waves per point; wrinkles = 0..1 of the smallest waves near the camera; relief = steps along the line of sight to find which small wave stands in front of another (0: they are only painted on);
// waveSize, waveSizeBig = points along a tile of waves, the smallest tile and the two larger ones; waveChop = 0 round waves .. 1 sharp crests and wide troughs; waveSpread = 0..1 how much the short waves run in all directions; foamSize = points along a tile of foam; mirrorScale = share of the picture's size for the mirrored shore;
// mirrorSoft = how far the small waves blur what they mirror (2 = as the slopes say; less = sharper, only when every look at the waves is mirrored by itself); crestFar = how far out high waves hide each other: as long as a row of the picture covers fewer metres of sea than this.
// off = passes that stand still, to measure one at a time: sky clouds town mirror water stars final (tests: SHOT_OFF="water clouds").
var modes = {
    "quiet": {"fps": 20, "skyEvery": 10, "townEvery": 5, "reflectEvery": 500, "waterScale": 0.667, "waterSamples": 2, "wrinkles": 0, "relief": 0, "waveSize": 256, "waveSizeBig": 256, "waveChop": 0, "waveSpread": 0.9, "foamSize": 256, "foamEvery": 2, "mirrorScale": 0.5, "mirrorSoft": 2.0, "crestFar": 28, "off": ""},
    "full": {"fps": 80, "skyEvery": 2, "townEvery": 1, "reflectEvery": 100, "waterScale": 1.5, "waterSamples": 6, "wrinkles": 0.6, "relief": 12, "waveSize": 512, "waveSizeBig": 256, "waveChop": 0.9, "waveSpread": 0.6, "foamSize": 512, "foamEvery": 1, "mirrorScale": 1.0, "mirrorSoft": 0.63, "crestFar": 45, "off": ""}
};
// For a graphics card that cannot keep up (Windows, bakgrund.py: more than half of it in the calm mode, nearly all of it all out): what is taken away in the first step and in the second. All out ends as the calm mode.
var lighter = {
    "quiet": [{"fps": 12, "waterScale": 0.5, "waterSamples": 1, "reflectEvery": 1000, "townEvery": 10, "skyEvery": 20}, {"fps": 6, "waterScale": 0.4, "waterSamples": 1, "reflectEvery": 2000, "townEvery": 20, "skyEvery": 30}],
    "full": [{"fps": 30, "waterScale": 1, "waterSamples": 3}, modes.quiet]
};
function at(name, n) { const m = modes[name] ?? modes.quiet; return n > 0 ? Object.assign({}, m, lighter[name === "full" ? "full" : "quiet"][Math.min(n, 2) - 1]) : m; }
