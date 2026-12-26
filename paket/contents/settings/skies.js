.pragma library
// The photographed clouds of Västra Hamnen (assets/hamnen/sky/<file>.jpg, 110 x 25 degrees each, made by tools/skies/make.sh). Strict JSON between "=" and ";".
// list: cover, how much of the sky the clouds take in the photograph; sun, degrees from its middle to where the sun stood (right is +): it is mirrored so that the light comes from our sun's side; from, to: the heights of the sun (degrees) it suits;
//   hold: a storm front (tools/skies/storms.py): the most degrees its middle may be from ours, for its sides are the photograph in a mirror; change.hold: seconds one takes to cross
//   deck: a complete cover, for overcast, rain and storm; rough, how torn that one is, 0 .. 1.
// drift: how the wind moves them. veer, degrees the wind up there has turned clockwise from the wind on the ground; at, the height in the sky (degrees) where the speed is right; gain; least and most, pixels of the 4K frame per second;
//   shear, how much the top of the picture may run ahead of the horizon, one way and the other; zoom, how much clouds may grow while they come closer
// change: lap, seconds one photograph takes to turn into the next; lapStorm, the same in a storm; longest, most seconds with one; soon, how wrong the cover may be before the next one comes early
// live: how far the noise bends the outlines (degrees), how large its forms are (per radian), how fast they change (rounds of the noise per second)
var skies = {
    "list": [
        {"file": "few-1", "cover": 0.17, "sun": 47, "from": 4, "to": 90}, {"file": "few-2", "cover": 0.19, "sun": -168, "from": 4, "to": 90},
        {"file": "heap-1", "cover": 0.31, "sun": 163, "from": 8, "to": 90}, {"file": "heap-2", "cover": 0.32, "sun": 53, "from": 8, "to": 90}, {"file": "heap-3", "cover": 0.37, "sun": -88, "from": 8, "to": 90},
        {"file": "many-1", "cover": 0.44, "sun": 156, "from": 8, "to": 90}, {"file": "many-2", "cover": 0.48, "sun": 63, "from": 8, "to": 90}, {"file": "many-3", "cover": 0.35, "sun": -95, "from": 8, "to": 90},
        {"file": "low-1", "cover": 0.37, "sun": 77, "from": -90, "to": 14}, {"file": "low-2", "cover": 0.32, "sun": -78, "from": -90, "to": 14},
        {"file": "fleece-1", "cover": 0.43, "sun": 163, "from": -90, "to": 40}, {"file": "fleece-2", "cover": 0.46, "sun": -62, "from": -90, "to": 40},
        {"file": "thin-1", "cover": 0.63, "sun": 167, "from": -90, "to": 90}, {"file": "thin-2", "cover": 0.50, "sun": -79, "from": -90, "to": 90},
        {"file": "shower-1", "cover": 0.41, "sun": -150, "from": 0, "to": 90}, {"file": "bank-1", "cover": 0.78, "sun": 139, "from": -90, "to": 90},
        {"file": "rough-1", "deck": true, "rough": 0.7}, {"file": "rough-2", "deck": true, "rough": 0.6}, {"file": "rough-3", "deck": true, "rough": 0.8},
        {"file": "soft-1", "deck": true, "rough": 0.2}, {"file": "soft-2", "deck": true, "rough": 0.2}, {"file": "dark-1", "deck": true, "rough": 0.9}, {"file": "fine-1", "deck": true, "rough": 0.4},
        {"file": "storm-1", "deck": true, "hold": 13}, {"file": "storm-2", "deck": true, "hold": 9}, {"file": "storm-3", "deck": true, "hold": 7}, {"file": "storm-4", "deck": true, "hold": 6}, {"file": "storm-5", "deck": true, "hold": 11}
    ],
    "drift": {"veer": 25, "at": 9, "gain": 1.25, "least": 7, "most": 42, "shear": 0.5, "zoom": 0.10},
    "change": {"lap": 80, "lapStorm": 45, "longest": 900, "soon": 0.22, "hold": 260},
    "live": {"bend": 0.30, "size": 1.6, "speed": 0.0011}
};
