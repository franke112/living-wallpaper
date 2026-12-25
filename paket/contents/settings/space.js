.pragma library
// The space scene (rymden): where things are and how strongly they are lit. Speeds are in motion.js ("space"). docs/SPACE.md is the design.
// x, y = share of the screen's width and height (may lie outside); sizes: deg = across, in degrees (the screen is 40 wide), h = radius in screen heights.
// Nothing bright may lie where the clock and the weather are written: x < .275 and y < .367, over the whole drift.
// I = light of a sun's disc (1 is about white), halo = the eye's own glow at its edge. The light on a world comes from where its sun is drawn: the further apart they are, the wider the crescent.
var space = {
    "order": ["alfa", "kepler16", "betelgeuse", "trappist", "orion"],
    "film": {"toe": 0.002, "shoulder": 0.62, "white": 7.0, "saturation": 0.94},
    "fov": 40,
    "alfa": {
        "sun": {"x": -0.014, "y": 0.585, "deg": 6.5, "u": 0.6, "colour": [1.0, 0.881, 0.827], "I": 0.92, "halo": 0.008, "grain": 0.14},
        "other": {"x": 0.855, "y": 0.29, "peak": 3.5, "sigma": 1.25, "glow": 0.006, "colour": [1.0, 0.822, 0.688]},
        "body": {"x": 0.98, "y": 1.40, "h": 0.98, "pole": [-0.30, 0.90, -0.30], "lon": 40, "light": 1.15, "rim": 0.010, "relief": 1.25, "detail": 1.0},
        "stars": {"share": 0.20, "most": 0.05}
    },
    "kepler16": {
        "sun": {"x": 0.055, "y": 0.50, "deg": 0.49, "u": 0.7, "colour": [1.0, 0.725, 0.491], "I": 9.0, "halo": 0.03, "grain": 0},
        "sun2": {"x": 0.295, "y": 0.185, "deg": 0.17, "u": 0.6, "colour": [1.0, 0.543, 0.219], "I": 4.0, "halo": 0.03},
        "body": {"x": 1.03, "y": 1.13, "h": 0.86, "pole": [-0.22, 0.96, -0.16], "lon": 10, "light": 3.0, "second": 0.04, "haze": 0.45},
        "stars": {"share": 0.20, "most": 0.04}
    },
    "betelgeuse": {
        "star": {"x": 0.87, "y": 0.74, "deg": 19.5, "u": 0.90, "colour": [1.0, 0.54, 0.255], "I": 0.64, "halo": 0.0055},
        "dust": {"x": 0.72, "y": 0.96, "w": 0.21, "h": 0.29},
        "stars": {"share": 0.18, "most": 0.035}
    },
    "trappist": {
        "sun": {"x": 0.165, "y": 0.52, "deg": 2.2, "u": 0.6, "colour": [1.0, 0.45, 0.13], "I": 1.9, "halo": 0.03, "grain": 0.05},
        "dot": {"r": 0.14, "start": 0.33, "row": 0.22},
        "f": {"x": 0.295, "y": 0.452, "r": 4.2, "light": 0.42},
        "g": {"x": 0.43, "y": 0.375, "r": 3.8, "light": 0.30},
        "body": {"x": 1.00, "y": 1.26, "h": 0.98, "pole": [0.25, 0.95, 0.19], "light": 1.5, "rim": 0.0, "relief": 0.7, "detail": 0.35, "haze": 1.0},
        "stars": {"share": 0.20, "most": 0.04}
    },
    "orion": {
        "colour": [0.66, 0.75, 1.0],
        "stars5": [[0, 0, 24.0, 3.1], [-145, 264, 5.0, 1.8], [-196, -207, 4.0, 1.7], [-359, -106, 2.2, 1.45], [-292, -236, 0.9, 1.1]],
        "at": [0.47, 0.52],
        "glow": [0.030, 0.30, 0.55],
        "half": 0.42,
        "stars": {"share": 0.16, "most": 0.035}
    }
};
