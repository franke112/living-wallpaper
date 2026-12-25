.pragma library
var vessels = {
  "_": "Who sails where and how often (docs/VESSELS.md). Places in world metres (x east, y north from the Turning Torso), speeds in knots. A route's first point is at the right edge of the picture.",
  "routes": {
    "flint": [[-5443, 78], [-9646, -4141], [-18050, -12580]],
    "kust": [[0, 1500], [-3860, -3146]],
    "sund": [[-2300, 900], [-3600, -5600]]
  },
  "fadeEnd": {"flint": 3500, "kust": 900, "sund": 900},
  "flint": {"gapMin": 12, "gapMeanDay": 21, "gapMeanNight": 30, "night": [22, 6], "kinds": {"coaster": 0.6, "tanker": 0.25, "bulk": 0.15}, "knots": [10, 14], "atOnce": 3},
  "ferries": {"ships": ["finnswan", "finnpartner"], "knots": 13, "afterDeparture": 40, "beforeArrival": 65, "stopped": ["12-24", "12-25", "12-31"],
    "departures": [["16:00", "22:00"], ["10:00", "16:00", "22:00"], ["10:00", "16:00", "22:00"], ["10:00", "16:00", "22:00"], ["10:00", "16:00", "22:00"], ["10:00", "16:00", "22:00"], ["10:00", "13:30", "22:30"]],
    "arrivals": [["07:30", "10:30", "11:45"], ["07:15", "11:45", "19:15"], ["07:15", "11:45", "19:15"], ["07:15", "11:45", "19:15"], ["07:15", "11:45", "19:15"], ["07:15", "12:00", "20:00"], ["07:30"]],
    "_days": "Monday first"},
  "yacht": {"months": [5, 9], "hours": [9, 18], "perDay": 6, "knots": 5, "wind": [2, 10], "routes": ["kust", "sund"]},
  "pilot": {"perDay": 5, "knots": 12, "routes": ["kust", "sund"]},
  "tug": {"everyOtherDay": 1, "knots": 8, "routes": ["kust"]},
  "parade": [{"type": "finnswan", "route": "flint", "dir": 1, "x": 3350, "gone": 1900, "knots": 13}, {"type": "coaster", "route": "flint", "dir": -1, "x": 2500, "gone": 1900, "knots": 11}, {"type": "yacht", "route": "sund", "dir": 1, "x": 2950, "gone": 1700, "knots": 5}, {"type": "tug", "route": "kust", "dir": 1, "x": 2200, "gone": 1500, "knots": 8}, {"type": "pilot", "route": "kust", "dir": -1, "x": 3000, "gone": 1500, "knots": 12}],
  "windowShare": 0.45, "windowLight": 30, "wake": 7.0, "wakeLight": 0.30, "reflection": 0.5, "lightPixels": 7.0, "lightGain": 3.0
};
