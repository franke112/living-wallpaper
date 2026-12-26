.pragma library
.import "view.js" as V
.import "look.js" as K
.import "skies.js" as P
// The other places (ui/platser/Plats.qml). One at a time lies in memory: use(name) puts its numbers where Västra Hamnen's own stand (view.js, look.js), use("") puts those back. docs/NEW-PLACE.md.
// lat, lon: where it is; its weather, sun, moon and stars are real. zone: hours before UTC in winter; summer: whose rule for summer time ("us", "eu", "eg", or none)
// view: the camera, as in view.js; z: metres above the zero of the land's heights (tools/desert prints it). land: folder under assets, rectangle in the picture (pixels of 3840 x 2160), scale of its distances
// desert: sand = its colour (linear light), wind = the way it blows, degrees it goes TO; blow = how much sand is in the air; fire = a camp fire: metres ahead, metres to the right, height, strength
// city: heights = the height of the sun each photograph stands for; side = which of them also exists without sun on the houses, behind: also for a sun in front of us; dusk: the light of the sky in the photograph before the night's (tools/photo/night.py, sky), for windows that are out; quick: photograph 0 is from another day; unlit: the daylight photograph that lies exactly on the night's (its windows are seen when lamps go out); glow: how much a low sun colours the houses; seen: how far one saw then, m; awake: windows lit in the small hours; bloom, red: glow over the roofs, strength of the red lamps
// lake: a lake in the photograph (place.frag); seasons: photographs of summer, autumn and winter; smoke: the chimney (ui/platser/Smoke.qml)
// stars: limit = faintest star that is drawn, gain, river = the Milky Way, dust = the grit of faint stars, light = what they all give the ground
// skies: the great moments the menu offers there (wonders.js); stages: what is different in them. things: what can be taken out of the picture, or put in it
// look: numbers of look.js that are others here, by their path
var places = {
    "sahara": {
        "name": {"sv": "Sahara", "en": "The Sahara"}, "kind": "desert", "lat": 31.10, "lon": -3.98, "zone": 1, "summer": "", "view": {"name": "sahara", "x": 0, "y": 0, "z": 54.86, "heading": 228.0, "hfov": 66.0, "horizon": 0.60},
        "land": {"folder": "sahara", "rect": [0, 1008, 3840, 1152], "scale": 10}, "desert": {"sand": [0.56, 0.272, 0.103], "stone": [0.4, 0.3, 0.2], "casing": [0.6, 0.5, 0.4], "wind": 305, "blow": 1.0, "least": 0.42, "dust": 1.2e-5, "heat": 1.7},
        "caravan": {"gap": 120, "every": [150, 420], "count": [6, 10], "low": 0, "y": [1617, 1591, 1562, 1533, 1505, 1478, 1452, 1427, 1407, 1392, 1379, 1366, 1354, 1342, 1330, 1318, 1307, 1295, 1283, 1272, 1260, 1248, 1236, 1224, 1213, 1201, 1189, 1178, 1166, 1154, 1142, 1130, 1118],
            "far": [240, 238, 236, 232, 228, 222, 214, 204, 192, 178, 162, 146, 131, 118, 108, 100, 94, 90, 87, 85, 83, 81, 80, 79, 78, 77, 76, 75, 75, 74, 74, 73, 73]},
        "stars": {"limit": 8.4, "gain": 4.2, "river": 2.3, "dust": 2.6, "light": [0.060, 0.105, 0.235]},
        "skies": ["sunset", "rays", "thunder", "stars"], "things": ["people", "lamps", "meteors"],
        "look": {"air.cityGlow": [0.0, 0.0, 0.0], "air.cityGlowUp": [0.0, 0.0, 0.0], "air.nightSky": [0.0060, 0.0100, 0.0190]}
    },
    "giza": {
        "name": {"sv": "Giza", "en": "Giza"}, "kind": "desert", "lat": 29.97, "lon": 31.13, "zone": 2, "summer": "eg", "view": {"name": "giza", "x": 0, "y": 0, "z": 13.77, "heading": 104.6, "hfov": 60.0, "horizon": 0.665},
        "land": {"folder": "giza", "rect": [0, 960, 3840, 1200], "scale": 10}, "desert": {"sand": [0.50, 0.315, 0.165], "stone": [0.49, 0.325, 0.172], "casing": [0.60, 0.455, 0.290], "wind": 200, "blow": 0.75, "least": 0.12, "dust": 3.5e-5, "heat": 1.4, "flood": [1.0, 0.54, 0.19, 2.6], "foot": -4, "town": [0.9, 0.24]},
        "caravan": {"gap": 120, "every": [120, 360], "count": [5, 9], "low": 0.0176, "y": [1562, 1560, 1558, 1556, 1554, 1552, 1550, 1548, 1546, 1544, 1542, 1540, 1538, 1536, 1534, 1533, 1532, 1532, 1532, 1532, 1532, 1532, 1533, 1534, 1535, 1536, 1537, 1538, 1538, 1539, 1539, 1540, 1540],
            "far": [118, 118, 118, 119, 119, 120, 120, 121, 121, 122, 122, 122, 122, 122, 122, 122, 122, 122, 122, 121, 121, 120, 120, 119, 119, 118, 118, 118, 117, 117, 116, 116, 116]},
        "stars": {"limit": 8.0, "gain": 5.0, "river": 3.0, "dust": 2.6, "light": [0.070, 0.135, 0.330]},
        "skies": ["sunset", "rays", "thunder", "stars"], "things": ["people", "lamps", "meteors", "fireworks"],
        "stages": {"sunset": {"hour": 6.6, "at": [98.0, 1.6]}, "rays": {"hour": 8.6, "at": [113.0, 17.5]}},
        "look": {"air.cityGlow": [0.030, 0.019, 0.011], "air.cityGlowUp": [0.0016, 0.0018, 0.0024], "air.nightSky": [0.0090, 0.0190, 0.0460]}
    },
    "nyc": {
        "name": {"sv": "New York", "en": "New York"}, "kind": "photo", "lat": 40.7588, "lon": -73.9791, "zone": -5, "summer": "us", "view": {"name": "nyc", "x": 0, "y": 0, "z": 251, "heading": 208.704, "hfov": 56.94, "horizon": 0.473},
        "land": {"folder": "nyc", "rect": [0, 280, 3840, 1880], "scale": 10}, "city": {"side": 0, "quick": true, "unlit": "side.jpg", "heights": [6, 1.8, -0.4, -2.4, -4.6, -10.5], "dusk": [0.105, 0.140, 0.265], "seen": 30000, "awake": 0.66, "bloom": 0.35, "red": 0.9},
        "stars": {"limit": 8.2, "gain": 15.0, "river": 0.9, "dust": 1.2, "light": [0.004, 0.008, 0.024]},
        "planes": {"most": 4, "nightHull": 0.15, "big": 0.35, "busy": [0.35, 0.15, 0.08, 0.08, 0.15, 0.45, 0.9, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.95, 0.8, 0.55], "tracks": {
            "in to LaGuardia over Brooklyn": {"every": 9, "apart": 6, "speed": [90, 72], "from": 0, "spread": 0.3, "show": 0.5, "points": [[-13, -40, 2.4], [-7.5, -26, 1.7], [-4, -16, 1.15], [0.5, -9, 0.8], [6, -3, 0.45], [8.6, 1.2, 0.05]]},
            "in to Newark from the south": {"every": 8, "apart": 6, "speed": [100, 74], "from": 0, "spread": 0.3, "show": 0.5, "points": [[-32, -52, 2.8], [-25, -34, 1.7], [-20, -21, 0.9], [-17.6, -12, 0.3], [-16.6, -8.4, 0.05]]},
            "out from Newark": {"every": 10, "apart": 8, "speed": [95, 200], "from": 0.03, "spread": 1.2, "show": 0.5, "points": [[-16.8, -9, 0.1], [-18, -14, 0.8], [-19, -22, 1.9], [-28, -31, 3.4], [-48, -38, 5.6]]},
            "out from Kennedy": {"every": 12, "apart": 9, "speed": [120, 220], "from": 0.02, "spread": 1.5, "show": 0.5, "points": [[16, -15, 0.3], [10, -24, 1.6], [-4, -34, 3.3], [-26, -44, 5.4], [-50, -52, 7.2]]}}},
        "skies": ["sunset", "rays", "thunder", "rainbow"],
        "feasts": [[7, 4, 21.4, 21.9, 1]],                            // the Fourth of July
        "stages": {"thunder": {"hour": 22.6, "at": [285.0, -17.0], "sun": [285.0, -17.0], "expose": 0.9}, "sunset": {"hour": 16.6, "at": [225.6, 1.5]}, "rays": {"hour": 15.2, "at": [214.0, 15.0]}, "rainbow": {"hour": 6.6, "at": [54.0, 13.0]}}, "things": ["homes", "lamps", "planes", "meteors", "fireworks"],
        "look": {"air.visRain": 13000, "air.visSnow": 8000, "air.visLeast": 5000, "air.skyVisMin": 45000, "air.fogGlow": 0.55, "air.moonSky": 0.08, "air.cityGlow": [0.0300, 0.0520, 0.1150], "air.cityGlowUp": [0.0030, 0.0055, 0.0170], "air.nightSky": [0.0042, 0.0098, 0.0400],
            "film.balanceHeight": [-9, -5, -2.5, -1, 4, 10, 20, 45], "film.balance": [[0.95, 0.78, 0.956, 0.93, 0.90, 0.94, 0.97, 0.98], [1.06, 1.42, 1.108, 1.16, 1.26, 1.18, 1.09, 1.06]]}
    },
    "tokyo": {
        "name": {"sv": "Tokyo", "en": "Tokyo"}, "kind": "photo", "lat": 35.6571, "lon": 139.7037, "zone": 9, "summer": "", "view": {"name": "tokyo", "x": 0, "y": 0, "z": 156, "heading": 87.467, "hfov": 24.585, "horizon": 0.4595},
        "land": {"folder": "tokyo", "rect": [0, 424, 3840, 1736], "scale": 10}, "city": {"heights": [17, 5.5, -1.2, -5.5, -11], "dusk": [0.060, 0.085, 0.160], "side": 1, "behind": true, "unlit": "0.jpg", "glow": 1, "seen": 45000, "awake": 0.62, "bloom": 0.35, "red": 0.9},
        "stars": {"limit": 9.2, "gain": 60.0, "river": 0.9, "dust": 1.2, "light": [0.004, 0.008, 0.024]},
        "planes": {"most": 4, "nightHull": 0.15, "big": 0.55, "busy": [0.3, 0.12, 0.05, 0.05, 0.12, 0.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.95, 0.8, 0.55], "tracks": {
            "in to Haneda from the east": {"every": 6, "apart": 7, "speed": [120, 72], "from": 0, "spread": 0.3, "show": 0.42, "points": [[44, 10, 2.7], [33, 5.5, 2.0], [24, 1.5, 1.45], [17, -3, 0.95], [11.5, -8, 0.45], [8, -11, 0.05]]},
            "out from Haneda": {"every": 9, "apart": 9, "speed": [95, 200], "from": 0.04, "spread": 1.0, "show": 0.5, "points": [[8, -11.5, 0.1], [13, -7, 0.8], [18, -1.5, 1.35], [25, 4, 2.2], [36, 12, 3.8]]},
            "to Narita": {"every": 20, "apart": 20, "speed": [150, 110], "from": 0, "spread": 2, "show": 0.45, "points": [[40, -16, 3.6], [46, -6, 2.9], [52, 4, 2.0], [56, 13, 1.1]]}}},
        "skies": ["sunset", "rays", "thunder", "rainbow"],
        "feasts": [[7, 0, 19.1, 20.5, 0.8]],                          // the Sumida river's, the last Saturday of July
        "stages": {"thunder": {"hour": 22.6, "at": [285.0, -17.0], "sun": [285.0, -17.0], "expose": 0.9}, "sunset": {"hour": 6.2, "at": [85.5, 2.7]}, "rays": {"hour": 8.0, "at": [90.0, 17.0]}, "rainbow": {"hour": 15.9, "at": [236.0, 21.0], "weather": {"moln": 0.45, "regn": 0.25, "sno": 0, "dimma": 0, "aska": 0, "vind": 5.0, "byar": 8, "fran": 250, "sikt": 45}}}, "things": ["homes", "lamps", "planes", "meteors", "fireworks"],
        "look": {"air.visRain": 17000, "air.visSnow": 8500, "air.visLeast": 5500, "air.skyVisMin": 45000, "air.fogGlow": 0.55, "air.moonSky": 0.08, "air.cityGlow": [0.0420, 0.0780, 0.2000], "air.cityGlowUp": [0.0012, 0.0036, 0.0180], "air.nightSky": [0.0024, 0.0080, 0.0460],
            "film.balanceHeight": [-9, -5, -2.5, -1, 4, 10, 20, 45], "film.balance": [[0.95, 0.78, 0.956, 0.93, 0.90, 0.94, 0.97, 0.98], [1.06, 1.42, 1.108, 1.16, 1.26, 1.18, 1.09, 1.06]]}
    },
    "cabin": {                                                        // an imagined place in western Norway; it looks west, as the light in the pictures says (tools/photo/cabin.py)
        "name": {"sv": "Stugan", "en": "The cabin"}, "kind": "photo", "lat": 61.87, "lon": 6.85, "zone": 1, "summer": "eu", "view": {"name": "cabin", "x": 0, "y": 0, "z": 3, "heading": 270, "hfov": 65, "horizon": 0.72917},
        "land": {"folder": "cabin", "rect": [0, 400, 3840, 1760], "scale": 10}, "city": {"lake": true, "seasons": true, "glow": 0.5, "side": 0, "unlit": "0.jpg", "heights": [9, 0.6, -4.8, -10.5], "dusk": [0.02, 0.03, 0.06], "seen": 60000, "awake": 1, "bloom": 0.22, "red": 0},
        "smoke": {"x": 3210, "y": 1244, "metre": 74},
        "stars": {"limit": 8.4, "gain": 9.0, "river": 0.9, "dust": 1.0, "light": [0.004, 0.008, 0.024]},
        "skies": ["sunset", "rays", "stars", "aurora", "thunder", "rainbow"], "things": ["homes", "meteors", "fireworks"],
        "stages": {"thunder": {"hour": 22.6, "at": [285.0, -17.0], "sun": [285.0, -17.0], "expose": 0.9}, "sunset": {"hour": 18.4, "at": [276.0, 1.2]}, "rays": {"hour": 17.0, "at": [262.0, 17.0]}, "rainbow": {"hour": 9.0, "at": [96.0, 18.0]}},
        "look": {"air.visRain": 13000, "air.visSnow": 8000, "air.visLeast": 5000, "air.skyVisMin": 45000, "air.fogGlow": 0.55, "air.moonSky": 0.10, "air.cityGlow": [0.0040, 0.0100, 0.0260], "air.cityGlowUp": [0.0006, 0.0022, 0.0085], "air.nightSky": [0.0008, 0.0120, 0.0700]}
    }
};
var kept = null, now = "";
function at(o, path) { var w = path.split("."), k; for (k = 0; k < w.length - 1; k++) o = o[w[k]]; return [o, w[k]]; }
function use(name) {
    var p = places[name], q, a; if (name === now) return p ?? null; now = p ? name : "";
    if (kept) { for (q in kept.look) { a = at(K.look, q); a[0][a[1]] = kept.look[q]; } for (q in kept.view) V.view[q] = kept.view[q]; for (q in kept.place) K.look.place[q] = kept.place[q]; kept = null; }
    if (!p) return null;
    kept = {view: Object.assign({}, V.view), place: Object.assign({}, K.look.place), look: {}};
    for (q in p.look) { a = at(K.look, q); kept.look[q] = a[0][a[1]]; a[0][a[1]] = p.look[q]; }
    Object.assign(V.view, p.view); Object.assign(K.look.place, {lat: p.lat, lon: p.lon, gustX: 150, gustY: 500, heading: p.view.heading}); return p;
}
// The clock there: ms to add to ours, so that hours and dates can be read off it as if they were ours
function summer(rule, ms) {
    var d = new Date(ms), y = d.getUTCFullYear(), sun = function(m, n) { var f = new Date(Date.UTC(y, m, 1)).getUTCDay(), last = new Date(Date.UTC(y, m + 1, 0)); return n > 0 ? Date.UTC(y, m, 1 + (7 - f) % 7 + 7*(n - 1)) : last.getTime() - last.getUTCDay()*864e5; };
    if (rule === "us") return ms >= sun(2, 2) + 7*36e5 && ms < sun(10, 1) + 6*36e5; if (rule === "eu") return ms >= sun(2, -1) + 36e5 && ms < sun(9, -1) + 36e5;
    if (rule === "eg") { var last = function(m, w) { var e = new Date(Date.UTC(y, m + 1, 0)); return e.getTime() - (e.getUTCDay() - w + 7) % 7*864e5; }; return ms >= last(3, 5) - 2*36e5 && ms < last(9, 4) + 21*36e5; } return false;
}
function shift(p, ms) { return ((p.zone + (summer(p.summer, ms) ? 1 : 0))*60 + new Date(ms).getTimezoneOffset())*6e4; }
