.pragma library
// How Västra Hamnen looks: light, exposure, air, clouds, sea, evening lights. Strict JSON between "=" and ";" (read by tests too). Angles in degrees, lengths in metres.
// air.ozone: what the ozone takes of red, green and blue, 1e-6 per m. eye, as the eye sees it: right by day, in the blue hour and at night, but beside a low sun it leaves a green the eye overlooks and no photo shows. film, as film sees it: it takes the green.
//   share, how much of film's a low sun gets: from this height of the sun (sine) to full, and gone again from until to gone, below the horizon
// air.twilight: how much lighter the clear sky is than the air model says when the sun is down: the model counts too little of the light that is scattered many times
// air.blueHour: from the sunset to the night, by the sine of the sun's height: from, full, until, gone. up and horizon, its tint; band, how high the last warm band reaches at the start and at the end; pull, how much of the sky between them
//   (up to pullTo) takes the horizon's blue instead of the olive that yellow turns into when it gets dark
// air.lowSun.band: the last band of the evening; gain, how light it is, and narrow, how closely it keeps to the sun's side: the first when the sun has gone down, the second while it is up
// sea.wrinkleWind: the smallest waves near the camera (All out) grow from nothing to full between these two winds, m/s; wrinkleCalm, how many halvings of sharpness the next smallest lose below them
// sea.foamLife: breaks, the share of a storm's foam that breaks at this moment, more, how much more of it at 8 to 21 m/s; fresh and old, seconds until each has thinned out; stays, how much of the fresh is left as old; torn, how ragged a crest breaks
// sea.foamLook: fresh and old, how thick each lies; soft, the softness of an edge; along and across, metres of sea that the streaks along the wind repeat over
// sea.glint: cell, pixels of one glint at the horizon, grow, how it grows towards the camera; share, how much of the glitter is chance and not drawn waves, far, less of that far out; most, the brightest a glint may be (7 is white); turns, how often a glint turns in half an hour; small, how closely the glitter follows the smallest waves
// town.seasons: days of the year: from and full, last full and gone. leaves on the trees, green grass, the light green of new leaves, autumn colours, grass that goes yellow (a last day over 365: the leaves fall first)
// town.leaf: fresh and turned, how far the colours go; crown, pixels between two trees' colours; through, how much more a leaf shines against a low sun
// town.greyLift, stormLift: how much more light the town gets from a grey sky and a stormy one: a white wall is nearly as light as the sky at the horizon
// town.sun: blades, how much of a low sun the grass catches; paneLean, how differently the windows hang (sine); paneSharp and paneLight, how small and how bright the sun is in one that mirrors it
// town.lights: how strong the lamps themselves are (1: as physics has it), lightsWater, those along the shore as the water shows them, lightsMirror, all the others there; lightsShimmer, how much the far ones tremble in the air
var look = {
    "place": {"lat": 55.613, "lon": 12.976, "gustX": 150, "gustY": 500, "heading": 224},
    "glide": {"weather": 120, "wind": 40, "wetUp": 240, "wetDown": 2400, "snowUp": 3600, "snowDown": 14400, "exposure": 25},
    "light": {
        "sunLux": 133000, "sunColour": [1.031, 1.0, 0.959], "moonLux": 0.32, "moonColour": [1.0, 0.95, 0.88],
        "sunHeight": [-18, -15, -12, -10, -8, -6, -4, -2, 0, 2, 5, 10, 20, 40, 60],
        "logLux": [-3.1, -2.8, -2.0, -1.3, -0.4, 0.45, 1.1, 2.0, 2.7, 3.3, 3.7, 4.1, 4.5, 4.87, 5.0],
        "cloudDims": 0.72, "nightLux": 5.0
    },
    "exposure": {
        "sunHeight": [-18, -15, -12, -9, -6.7, -4.4, -2.2, 0.4, 3, 7, 12, 20, 30, 60],
        "clearLog": [-0.42, -0.45, -0.56, -0.92, -1.52, -2.32, -2.82, -3.32, -3.60, -3.80, -3.88, -3.93, -4.00, -4.17],
        "cloudy": [2.6, 2.6, 2.4, 1.8, 1.35, 1.35, 1.5, 1.65, 1.75, 1.8, 1.85, 1.85, 1.85, 1.85],
        "storm": 0.85, "sunInView": 0.70
    },
    "air": {
        "visClear": 80000, "hazeFrom": 1100, "visCloudy": 70000, "visFogMin": 3000, "visLeast": 3800, "visFogMax": 9000, "visRain": 7000, "visSnow": 6500, "skyVisMin": 9000, "lowSun": {"horizon": 0.62, "near": 1.9, "gold": 0.8, "band": {"height": 0.085, "gain": [1.50, 1.65], "narrow": [1.5, 0.7], "soft": 0.042, "from": 0.22, "full": 0.09, "dusk": [1.32, 0.93, 0.72], "evening": [1.42, 0.92, 0.57]}}, "stormHaze": 0.80, "snowSky": 0.24,
        "ozone": {"eye": [2.05, 1.66, 0.10], "film": [0.65, 1.88, 0.085], "share": 0.6, "from": 0.20, "full": 0.10, "until": 0.02, "gone": -0.05},
        "twilight": {"sunHeight": [-14, -11, -10, -9, -8, -7, -5.5, -4.2, -2.5, -1], "gain": [1.0, 1.3, 1.6, 2.1, 2.35, 1.95, 1.65, 1.48, 1.2, 1.0]},
        "blueHour": {"from": 0.0, "full": -0.065, "until": -0.20, "gone": -0.32, "band": [0.09, 0.045], "pull": 0.75, "pullTo": 0.45, "up": [0.52, 0.85, 1.32], "horizon": [0.80, 0.96, 1.34], "west": 3.0, "land": [0.74, 0.96, 1.26]},
        "cityGlow": [0.100, 0.072, 0.050], "cityGlowUp": [0.0085, 0.0100, 0.0155], "nightSky": [0.0110, 0.0200, 0.0430], "moonSky": 1.0, "fogGlow": 0.34,
        "banks": {"share": 0.88, "from": 9500, "whole": 4200, "thin": 0.03, "dense": 2.30, "low": 3.20, "lowHeight": 11, "thinsFrom": 28, "thinsTo": 120, "above": 0.22, "light": 0.24, "sun": 0.9, "sunNarrow": 5, "water": 0.22, "halo": 0.9}
    },
    "clouds": {
        "baseFew": 1300, "baseMany": 900, "baseCovered": 620, "baseRain": 420, "thickFew": 700, "thickMany": 420, "thickCovered": 380, "thickStorm": 760,
        "speedFactor": 1.5, "speedPlus": 2.0, "evolve": 0.6, "cirrusShare": 0.6, "cirrusHeight": 9000,
        "sunShut": [0.78, 0.95], "sunSoft": [0.50, 0.82], "softEdge": 7, "shadowSlope": 0.60, "shadowLeast": 0.12, "underside": [0.94, 1.0, 1.06], "horizonLight": 1.22, "topLight": 0.80, "structure": 0.16,
        "evening": {"thick": 230, "density": 0.024, "west": 0.36, "city": 0.55, "rose": 0.9, "moon": 11.0, "torn": 0.62, "edge": 0.46, "holes": 0.90, "shade": 1.1, "against": {"body": 0.38, "rim": 1.12, "from": 0.10, "to": 0.78},
            "night": {"moon": 0.95, "city": 0.80, "soft": 0.75, "shade": 3.6},
            "early": {"density": 0.10, "from": 0.68, "to": 0.95, "crisp": 0.75}}
    },
    "sea": {
        "fetch": [6000, 3000, 1500, 1200, 3500, 14000, 26000, 24000],
        "body": [0.0080, 0.0310, 0.0290], "bodyNear": [0.0070, 0.0150, 0.0125],
        "capillary": 0.0016, "capillaryWind": 0.0017, "gustLengths": [760, 310, 130], "gustNarrow": 0.42, "steepen": 1.25,
        "crestWind": 6.5, "crestAmount": 1.0, "wrinkleWind": [3.9, 6], "wrinkleCalm": 3.0, "foam": [0.74, 0.79, 0.80],
        "foamLife": {"breaks": 0.22, "more": 1.6, "fresh": 1.1, "old": 16, "stays": 0.8, "torn": 2.2}, "foamLook": {"fresh": 1.0, "old": 0.85, "soft": 0.14, "along": 420, "across": 75, "freshMost": 0.40, "breaksMost": 0.52, "oldMost": 0.46, "oldSeen": 0.9},
        "glint": {"cell": [1.7, 0.95], "grow": 0.0016, "share": 0.93, "far": 0.80, "most": 8, "turns": 160, "small": 0.75},
        "crests": {"middle": 1.4, "small": 0.4, "fades": 0.45, "smallFades": 0.12, "peaked": 0.34, "middleSteep": 1.7, "smallSteep": 0.85, "mirrors": 0.74, "stormSmall": 1.7, "shade": 1.4}, "stormBody": 0.105, "surf": {"reach": 1.5, "waves": 17, "wet": 0.5, "white": 1.35}, "nightTint": [0.62, 0.86, 1.45], "dayTint": [0.46, 0.55, 0.56],
        "surge": {"least": [0.10, 0.36], "lee": 0.20, "shortest": 3.0, "depth": 3.0, "felt": 110, "askew": 0.16, "stirred": [0.012, 0.024, 0.018], "spray": 1.0},
        "shore": [[0, 1750], [2280, 1610]], "shelterLength": 420, "shelter": 0.75
    },
    "town": {
        "snowAlbedo": 0.82, "wetDark": 0.55, "groundBounce": 0.15, "lampGain": 2.3, "lampDusk": 9.0, "lampMost": 0.9, "lampTint": [1.0, 0.80, 0.56], "floodTint": [2.15, 2.05, 2.2], "homeDeep": [1.0, 0.45, 0.14], "homePale": [1.0, 0.68, 0.38], "shopTint": [1.0, 0.66, 0.37], "windowLight": 52, "windowDusk": 2.5, "chosenLeast": 0.02, "windowMost": 1.6, "saturation": 1.0, "coolShade": [0.86, 0.97, 1.16], "dayShade": [1.07, 1.0, 0.86], "nightLift": 2.2, "greyLift": 1.65, "stormLift": 1.7, "lights": 1.0, "lightsMirror": 0.25, "lightsWater": 0.42, "lightsShimmer": 0.18,
        "seasons": {"leaves": [104, 128, 296, 326], "grass": [68, 100, 326, 356], "fresh": [100, 118, 138, 172], "turned": [254, 288, 400, 401], "yellowing": [262, 310, 400, 401]},
        "leaf": {"fresh": 0.80, "turned": 0.85, "crown": 74, "through": 1.45},
        "sun": {"blades": 0.95, "paneLean": 0.022, "paneSharp": 9000, "paneLight": 90},
        "homes": { "hour": [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5, 11.5, 14.5, 15.5, 16.5, 17.5, 18.5, 19.5, 20.5, 21.5, 22.5, 23.5],
            "work": [0.28, 0.17, 0.10, 0.07, 0.07, 0.12, 0.28, 0.42, 0.38, 0.30, 0.25, 0.34, 0.48, 0.68, 0.86, 0.96, 1.00, 0.95, 0.84, 0.66, 0.45],
            "free": [0.44, 0.29, 0.18, 0.13, 0.10, 0.11, 0.15, 0.25, 0.38, 0.46, 0.45, 0.50, 0.60, 0.76, 0.90, 0.97, 1.00, 0.98, 0.91, 0.79, 0.62] },      // how many of the lit windows of the evening are lit at each hour if it is dark outside: a working day, a free day (docs/REFERENCES: Swedish Energy Agency, SCB, Nachtlichter)
        "homeMost": 0.25, "officeDay": 0.55, "officeEvening": 0.07, "stairs": 0.30, "stairsNight": 0.14, "shopDay": 0.9, "shopNight": 0.22, "towerMost": 0.13,
        "lampsOnLux": 120, "lampsFullLux": 35, "windowsOnLux": 1800, "windowsFullLux": 60
    },
    "film": {"balanceHeight": [-9, -5, -1, 4, 10, 20, 45], "balance": [[1.0, 1.0, 0.93, 0.90, 0.94, 0.97, 0.98], [1.0, 1.02, 1.16, 1.26, 1.18, 1.09, 1.06]],
        "toe": 0.010, "toeNight": 0.002, "warmKnee": 0.16, "warmRoom": 0.21, "warmKneeNight": 0.30, "warmRoomNight": 0.34, "greenKnee": 0.38, "greenRoom": 0.24, "landKnee": 0.36, "landRoom": 0.34, "coolKnee": 0.42, "coolRoom": 0.22, "shoulder": 0.62, "white": 7.0, "saturation": 0.94, "dither": 1.0}
};
