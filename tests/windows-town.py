"""Another town than Malmö: the forecast of Open-Meteo in the words of SMHI, the sun's times there, the way the sun gets over the harbour, and that the choice is kept. No network, nothing is seen, some seconds: windows/.venv/Scripts/python tests/windows-town.py"""
import json, math, os, sys, tempfile, time
from datetime import datetime
from pathlib import Path
root = Path(__file__).resolve().parent.parent; tmp = tempfile.TemporaryDirectory(ignore_cleanup_errors=True); wrong = []
os.environ.update(CACHE_DIRECTORY=tmp.name, STATE_DIRECTORY=tmp.name, QT_QPA_PLATFORM="offscreen", QT_ENABLE_HIGHDPI_SCALING="0"); sys.path.insert(0, str(root/"weather"))
import vader


def see(what, ok, more=""):
    if not ok: wrong.append(f"{what} {more}")


hour = int(time.time()//3600)*3600
def answer(**more):                                         # as the service answers: a list for each thing, hour by hour
    h = {"time": [hour + 3600*k for k in range(-2, 40)]}; n = len(h["time"])
    base = dict(temperature_2m=5.9, precipitation=0, rain=0, showers=0, weather_code=3, cloud_cover_low=0, cloud_cover_mid=0, cloud_cover_high=0, visibility=24140, wind_speed_10m=6.2, wind_gusts_10m=10.9, wind_direction_10m=166); base.update(more)
    return {"hourly": dict(h, **{k: [v]*n for k, v in base.items()})}


asked = []; reply = {}
def get(url): asked.append(url); return reply["now"]
vader.get = get; lab = vader.Vader(); see("nothing chosen is Malmö", lab.ort is None and (vader.LAT, vader.LON) == vader.HEM)
lab.set_ort(json.dumps(dict(namn="Göteborg", lat=57.70716, lon=11.96679)))
see("the position has two decimals", lab.ort == dict(namn="Göteborg", lat=57.71, lon=11.97), lab.ort)
for what, more, want in (("clear", {}, dict(symbol=1, moln=0.0, regn=0, sno=0, sikt=None, text="Klart")), ("only high clouds are thin", dict(cloud_cover_high=100), dict(symbol=4, moln=.45)), ("covered", dict(cloud_cover_low=100), dict(symbol=6, text="Mulet", moln=1.0)),
                         ("rain", dict(weather_code=63, precipitation=2.5, rain=2, showers=.5, cloud_cover_low=100, visibility=6000), dict(symbol=19, regn=2.5, sno=0, sikt=6.0, text="Regn")), ("snow", dict(weather_code=73, precipitation=1.2, cloud_cover_low=100), dict(symbol=26, regn=0, sno=1.2, text="Snöfall")),
                         ("both", dict(weather_code=63, precipitation=2, rain=1, cloud_cover_low=100), dict(symbol=23, regn=1.0, sno=1.0)), ("fog", dict(weather_code=45, visibility=200, cloud_cover_low=100), dict(symbol=7, dimma=1.0)), ("thunder", dict(weather_code=95, precipitation=6, showers=6, cloud_cover_low=100), dict(aska=1, symbol=21)),
                         ("holes in the answer", dict(weather_code=None, precipitation=None, rain=None, visibility=None, wind_gusts_10m=None, wind_direction_10m=None, cloud_cover_low=None), dict(symbol=1, regn=0))):
    reply["now"] = answer(**more); lab.vader.pop("meteo", None); lab.poll_meteo(); w = lab.weather(time.time()); see(what, all(w.get(k) == v for k, v in want.items()), {k: w.get(k) for k in want})
see("wind and hours", (w["vind"], w["temp"]) == (6.2, 5.9) and len(w["timmar"]) == 8 and w["vatten"] is None, w); see("asks for the town only", "latitude=57.71&longitude=11.97&" in asked[0] and len(asked) == 9, len(asked))
lab.poll_smhi(); lab.poll_viva(); lab.poll_meteo(); see("and not again within the half hour, nor Malmö's services", len(asked) == 9, asked[9:])
d = json.loads(lab.lugnt()); see("the answer carries the town", d["ort"]["namn"] == "Göteborg" and d["ok"] and d["vader"]["temp"] == 5.9)
lab.set_ort(json.dumps(dict(namn="Oslo", lat=59.91, lon=10.75))); see("not one town's weather under another's name", lab.weather(time.time()) == {} and "meteo" in lab.hurry); reply["now"] = answer(temperature_2m=-3); lab.poll_meteo(); see("the new town is asked at once", lab.weather(time.time())["temp"] == -3)
again = vader.Vader(); see("kept over a restart, with its weather", again.ort == lab.ort and again.weather(time.time())["temp"] == -3)
for bad in ("{", "[]", '{"namn": "x"}', '{"namn": "x", "lat": 100, "lon": 0}', '{"namn": "", "lat": 1, "lon": 1}', '{"namn": "x", "lat": "nan", "lon": 1}'):
    try: lab.set_ort(bad); see("accepted", False, bad)
    except ValueError: pass
see("Malmö by its name is the harbour, which measures", lab.set_ort(json.dumps(dict(namn="Malmö", lat=55.60587, lon=13.00073))) and lab.ort is None and not Path(vader.ORT).exists() and (vader.LAT, vader.LON) == vader.HEM)
Path(vader.ORT).write_text("{broken", encoding="utf-8"); see("a broken file", vader.Vader().ort is None)
reply["now"] = {"results": [dict(name="Göteborg", latitude=57.70716, longitude=11.96679, country="Sverige", admin1="Västra Götalands län"), dict(name="Singapore", latitude=1.29, longitude=103.85, country="Singapore"), dict(name="broken")]}
see("the search", vader.sok_ort("Göte & borg", "sv") == [{"namn": "Göteborg", "var": "Västra Götalands län, Sverige", "lat": 57.71, "lon": 11.97}, {"namn": "Singapore", "var": "", "lat": 1.29, "lon": 103.85}] and "name=G%C3%B6te+%26+borg" in asked[-1], asked[-1])
reply["now"] = {}; see("nothing found", vader.sok_ort("xyzzy", "sv") == [] and vader.sok_ort("x", "sv") == [])

TOWNS = {"Göteborg": (57.71, 11.97), "Tromsø": (69.65, 18.96), "Reykjavik": (64.15, -21.94), "Rome": (41.89, 12.51), "New York": (40.71, -74.01), "Singapore": (1.29, 103.85), "Sydney": (-33.87, 151.21), "Ushuaia": (-54.8, -68.3), "Longyearbyen": (78.22, 15.64), "Tokyo": (35.69, 139.69)}
DAYS = [datetime(2026, m, d, h, 0).timestamp() for m, d in ((1, 5), (3, 20), (6, 21), (9, 1), (12, 22)) for h in (0, 5, 9, 12, 16, 21)]
# the way the sun gets over the harbour (light.js, borrowed), beside the sun over the town
from PySide6.QtCore import QCoreApplication, QUrl
from PySide6.QtGui import QGuiApplication
from PySide6.QtQml import QQmlComponent, QQmlEngine
app = QGuiApplication([]); engine = QQmlEngine(); c = QQmlComponent(engine)
c.setData(b'''import QtQml
import "../paket/contents/ui/hamnen/light.js" as J
import "../paket/contents/ui/gemensamt/himlen.js" as H
QtObject { function at(ms, lat, lon) { const o = {lat: lat, lon: lon}, d = H.dagar(ms), a = J.heavens(ms, o), b = J.direction("solen", d, H.plats(d, lat, lon)), m = J.heavens(ms); return JSON.stringify([a.sun.h, a.sun.az, b.h, m.sun.h, m.sun.az, a.moon.h, a.sun.v[2], J.dayOfYear(new Date(ms), o)]); } }''', QUrl.fromLocalFile(str(root/"tests/town.qml")))
o = c.create(); see("the light", o is not None, c.errorString()); most = 0
for t in DAYS:
    h, az, _, mh, maz, *_ = json.loads(o.at(t*1000, 55.613, 12.976)); see("Malmö's own way is not changed", abs(h - mh) < .02 and abs((az - maz + 180) % 360 - 180) < .05, (h, mh, az, maz))
# the times of sunrise and sunset that the words say (vader.py), against where the scenes' own, finer reckoning (himlen.js) has the sun then: its upper edge in the horizon, as the air bends it, is the middle a quarter of a degree below
worst = 0
for name, (lat, lon) in TOWNS.items():
    vader.stand(lat, lon); there = lambda t: json.loads(o.at(t*1000, lat, lon))[2]
    for t in DAYS:
        s = vader.sky(t); noon = vader.highest(t); see(f"{name}: noon", abs(noon - t) <= 43300 and there(noon) >= max(there(noon - 1800), there(noon + 1800)), datetime.fromtimestamp(noon))
        if s["sol"]: see(f"{name} {datetime.fromtimestamp(t)}: {s['sol']}", s["upp"] == s["ner"] == "" and (there(noon) < -.1 if s["sol"] == "aldrig" else there(noon - 43200) > -.4), (there(noon), there(noon - 43200))); continue
        for k, side in (("upp", -1), ("ner", 1)):
            day = datetime.fromtimestamp(noon + side*21600); h, m = map(int, s[k].split(":")); at = min((day.replace(hour=h, minute=m, second=0).timestamp() + x*86400 for x in (-1, 0, 1)), key=lambda x: abs(x - noon - side*21600)); e = abs(there(at) + .25); worst = max(worst, e); see(f"{name} {datetime.fromtimestamp(t)} {k} {s[k]}", e < .15, f"the sun is {e:.2f} degrees off")
vader.stand(*vader.HEM); print(f"sunrise and sunset in {len(TOWNS)} towns, {len(DAYS)} moments: the sun is at most {worst:.2f} degrees from the edge then")
for name, (lat, lon) in TOWNS.items():
    before = None
    for day in {datetime(2026, m, d).timestamp() for m, d in ((1, 5), (3, 20), (6, 21), (9, 1), (12, 22))}:
        for k in range(0, 1440, 4):
            h, az, there, _, _, moon, z, year = json.loads(o.at((day + k*60)*1000, lat, lon)); see(f"{name}: numbers", all(map(math.isfinite, (h, az, moon, z))))
            if (h > -.3) != (there > -.3) and abs(there + .3) > .25 and abs(h + .3) > .25: see(f"{name} {datetime.fromtimestamp(day + k*60)}: day in the picture and night there, or the other way", False, (round(h, 2), round(there, 2)))
            if k and before is not None: most = max(most, abs(h - before)); see(f"{name}: the light jumps", abs(h - before) < 1.1, (day, k, before, h))
            before = h
print(f"the sun over the harbour follows every town, in steps of at most {most:.2f} degrees in 4 minutes")
print("\n".join("WRONG " + w for w in wrong[:20]) or "PASS windows-town", flush=True); os._exit(bool(wrong))
