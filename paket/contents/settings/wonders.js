.pragma library
// The great moments of the sky (ui/hamnen/Wonders.qml). They come by themselves when hour and weather suit them, or are chosen in the menu; a chosen one brings its own hour and weather with it.
// stages: hour = what the clock says (which homes are lit), sun = azimuth and height in degrees, sway = degrees and seconds of a slow swing up and down, moon = its height, or none; weather = as the collector's report (weather/vader.py)
// fireworks: shells at a time, stars in each, seconds of a show and of the rest after it, smoke = seconds it hangs. kinds, in the order of spark.vert: size, pixels of the 4K picture; tail and life, seconds; falls, pixels/s2; drag, 1/s; width, pixels; glitter, share of the tail that is loose sparks; own and then, colours, else by chance; often, how likely each kind is
// thunder: cloud, town = how strong a flash is; mighty = how often one turns night into day; gale = the clouds' dark and light sides, times those of a plain grey day
// chance: of a day or a night having it, when the weather allows. lap: seconds it takes to come and go. vivid: how much of the picture's calm colours (look.js film.calm) is let go
var wonders = {
    "stages": {
        "sunset":  {"hour": 18.2, "sun": [230.5, -0.55], "sway": [0.75, 1500], "weather": {"moln": 0.52, "regn": 0, "sno": 0, "dimma": 0, "aska": 0, "vind": 3.4, "byar": 5, "fran": 250, "sikt": 45}},
        "rays":    {"hour": 14.2, "sun": [221.0, 15.5], "sway": [1.0, 1700], "expose": 0.42, "weather": {"moln": 0.66, "regn": 0, "sno": 0, "dimma": 0, "aska": 0, "vind": 6.5, "byar": 10, "fran": 250, "sikt": 40}},
        "thunder": {"hour": 21.3, "sun": [285.0, -5.2], "sway": [0.4, 1700], "expose": 0.38, "weather": {"moln": 1.0, "regn": 3.2, "sno": 0, "dimma": 0, "aska": 1, "vind": 13.5, "byar": 21, "fran": 255, "sikt": 22}},
        "aurora":  {"hour": 22.6, "sun": [10.0, -30.0], "sway": [0, 1000], "weather": {"moln": 0.02, "regn": 0, "sno": 0, "dimma": 0, "aska": 0, "vind": 2.0, "byar": 3, "fran": 250, "sikt": 55}},
        "rainbow": {"hour": 8.1, "sun": [62.0, 25.5], "sway": [0.8, 1700], "expose": 0.90, "weather": {"moln": 0.62, "regn": 0.35, "sno": 0, "dimma": 0, "aska": 0, "vind": 5.0, "byar": 8, "fran": 250, "sikt": 35}},
        "stars":   {"hour": 23.6, "sun": [10.0, -34.0], "sway": [0, 1000], "weather": {"moln": 0.0, "regn": 0, "sno": 0, "dimma": 0, "aska": 0, "vind": 3.4, "byar": 5, "fran": 125, "sikt": 60}},
        "night":   {"hour": 22.6, "sun": [10.0, -24.0], "sway": [0, 1000], "weather": {"moln": 0.02, "regn": 0, "sno": 0, "dimma": 0, "aska": 0, "vind": 2.4, "byar": 4, "fran": 250, "sikt": 55}}
    },
    "skies": ["sunset", "rays", "thunder", "aurora", "rainbow"],
    "lap": 2.5, "vivid": 0.85,
    "burning": {"chance": 0.45, "from": 3.0, "to": -6.5, "light": 1.0},
    "beams": {"chance": 0.6, "light": [1.0, 0.80, 0.52], "gain": 1.25, "dark": 0.55, "gap": [0.45, 1.1], "reach": 2600},
    "aurora": {"chance": 0.16, "gain": 0.72, "every": 100, "curtains": [
        {"line": [-6.2, 6.6, 7.6, 3.6], "fold": [0.21, 9, 24, 0.6], "look": [1.0, 1.55, 0.13, 1.0]},
        {"line": [-6.5, 7.5, 8.8, -2.6], "fold": [0.24, 11, -20, 2.9], "look": [0.60, 1.40, 0.47, 1.3]},
        {"line": [-4.4, 4.0, 5.2, 1.6], "fold": [0.13, 7, 28, 4.4], "look": [0.45, 1.50, 0.81, 0.8]}]},
    "rainbow": {"dark": 0.55, "gain": 0.21},
    "thunder": {"every": [2.5, 11], "own": [9, 45], "bolts": 0.55, "mighty": 0.26, "cloud": 6.0, "town": 46.0, "gale": [0.20, 1.12]},
    "meteors": {"every": [4, 14], "own": [420, 1500], "rich": [[1, 2, 5, 40], [8, 11, 14, 60], [12, 12, 15, 90]]},
    "fireworks": {"shells": 10, "stars": 360, "show": 58, "rest": 17, "town": 7.0, "smoke": 13, "often": {"0": 3, "1": 3, "2": 2.4, "3": 1.2, "4": 1.6, "5": 1.7, "6": 2.2, "7": 1.4}, "kinds": [
        {"size": 480, "tail": 0.34, "falls": 34, "life": 2.3, "drag": 1.9, "width": 3.9, "glitter": 0.25},
        {"size": 500, "tail": 0.09, "falls": 34, "life": 2.1, "drag": 2.1, "width": 4.6, "glitter": 0},
        {"size": 520, "tail": 1.60, "falls": 62, "life": 5.2, "drag": 1.55, "width": 2.6, "glitter": 0.92, "own": [1, 0.60, 0.20], "then": [1, 0.60, 0.20]},
        {"size": 430, "tail": 0.13, "falls": 30, "life": 2.0, "drag": 2.2, "width": 4.7, "glitter": 0},
        {"size": 540, "tail": 0.85, "falls": 70, "life": 2.9, "drag": 1.6, "width": 3.4, "glitter": 0.60, "own": [1, 0.66, 0.24], "then": [1, 0.66, 0.24]},
        {"size": 450, "tail": 0.16, "falls": 34, "life": 3.0, "drag": 2.1, "width": 3.2, "glitter": 0.2},
        {"size": 470, "tail": 0.10, "falls": 30, "life": 4.6, "drag": 2.0, "width": 3.6, "glitter": 0, "then": [0.92, 0.97, 1.0]},
        {"size": 520, "tail": 0.26, "falls": 34, "life": 1.9, "drag": 2.0, "width": 3.4, "glitter": 0.3},
        {"size": 760, "tail": 0.60, "falls": 330, "life": 1.9, "drag": 1.5, "width": 3.4, "glitter": 0.75, "own": [1, 0.74, 0.36], "then": [1, 0.74, 0.36]}]}
};
