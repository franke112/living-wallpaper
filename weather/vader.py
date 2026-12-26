"""The weather, the sky and the choices for the living wallpaper: everything that is the same in Linux and Windows.

  SMHI -> forecast for the grid square over Västra Hamnen (open data, SMHI), every 30 min
  ViVa -> Sjöfartsverket's station 68 Malmö Hamn: measured wind, gusts, water level, water temperature, every 5 min
  Open-Meteo -> in the place of both, when another town is chosen (set_ort): any place on Earth, every 30 min; and the search for its name
Outside services get the station number or the position (two decimals), the name that is searched for, and a generic client name, nothing else. Sun and moon are calculated here.
Asks only while somebody asks for the answer (lugnt()). A source that fails is asked again after a growing wait, and the last weather it gave is kept.
Where things are kept: the folders CACHE_DIRECTORY and STATE_DIRECTORY, to be set before this is imported.
"""
import json, math, os, re, sys, threading, time, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone

HOME = os.path.expanduser("~")
WANTED_FOR = 40
FORCE_FOR = 30 * 60

HEM = LAT, LON = 55.61, 12.98       # Västra Hamnen. LAT and LON are those of the chosen town, if there is one (stand)
SMHI = f"https://opendata-download-metfcst.smhi.se/api/category/snow1g/version/1/geotype/point/lon/{LON}/lat/{LAT}/data.json"
METEO = ("https://api.open-meteo.com/v1/forecast?latitude={}&longitude={}&hourly=temperature_2m,precipitation,rain,showers,weather_code,cloud_cover_low,cloud_cover_mid,cloud_cover_high,visibility,"
         "wind_speed_10m,wind_gusts_10m,wind_direction_10m&wind_speed_unit=ms&timeformat=unixtime&past_hours=2&forecast_hours=40")      # free without a key for programs without adverts or fees, CC BY 4.0: https://open-meteo.com/en/terms
ORTER = "https://geocoding-api.open-meteo.com/v1/search?count=6&format=json&"
VIVA = "https://services.viva.sjofartsverket.se:8080/output/vivaoutputservice.svc/vivastation/68"
CACHE = os.path.join(os.environ.get("CACHE_DIRECTORY") or f"{HOME}/.cache/hemmabild", "vader.json")   # a restart does not ask the services again
VAL = os.path.join(os.environ.get("STATE_DIRECTORY") or f"{HOME}/.local/state/hemmabild", "vald")       # five lines: the chosen wallpaper, the planet, the mode, the star system, what is shown
ORT = os.path.join(os.path.dirname(VAL), "ort.json")                  # the chosen town: {"namn", "lat", "lon"}; no file = Västra Hamnen itself
VYER = {"sahara": (31.10, -3.98), "giza": (29.97, 31.13), "tokyo": (35.6571, 139.7037), "nyc": (40.7588, -73.9791), "cabin": (61.87, 6.85)}      # the other places: their own weather, whatever town is chosen. The same numbers as in settings/places.js
GAMLA = {"solsystem": "rymden", "himmel": "hamnen"}                     # names stored by earlier versions
LAGEN = ("quiet", "full")
PLANETER = ("", "jupiter", "jorden", "saturnus", "mars", "manen", "venus", "merkurius")                                # what the window in space may be told to stay at; "" = Saturn
PLATSER = ("", "alfa", "kepler16", "betelgeuse", "trappist", "orion")  # the space scene (paket/contents/settings/space.js has the order); "" = by the date
SHOWS = {"wall": ("on", "off"), **{k: ("auto", "off", "on") for k in ("people", "homes", "lamps", "planes", "boats", "birds", "bridge", "meteors", "fireworks")}, "sky": ("auto", "off", "sunset", "rays", "thunder", "aurora", "rainbow", "stars")}      # the first of each is not written out
# cloud_area_fraction counts thin high clouds in full (8 of 8 with "Halvklart" on 2026-12-24), so the symbol sets the upper limit of what is drawn
MOLN_TAK = {1: .08, 2: .25, 3: .55, 4: .62}


def moln(r):
    return min(MOLN_TAK.get(r["symbol"], 1.0), r["moln"])


SYMBOL = ["", "Klart", "Nästan klart", "Växlande molnighet", "Halvklart", "Molnigt", "Mulet", "Dimma", "Lätta regnskurar", "Regnskurar",
          "Kraftiga regnskurar", "Åska", "Lätta byar av snöblandat regn", "Byar av snöblandat regn", "Kraftiga byar av snöblandat regn",
          "Lätta snöbyar", "Snöbyar", "Kraftiga snöbyar", "Lätt regn", "Regn", "Kraftigt regn", "Åska", "Lätt snöblandat regn",
          "Snöblandat regn", "Kraftigt snöblandat regn", "Lätt snöfall", "Snöfall", "Ymnigt snöfall"]


# the weather codes of Open-Meteo (WMO) as SMHI's symbols, those of the sky apart: they follow from the clouds
WMO = {45: 7, 48: 7, 51: 18, 53: 18, 55: 19, 56: 22, 57: 23, 61: 18, 63: 19, 65: 20, 66: 22, 67: 24, 71: 25, 73: 26, 75: 27, 77: 25, 80: 8, 81: 9, 82: 10, 85: 15, 86: 17, 95: 21, 96: 21, 97: 21, 99: 21}


def himmelstecken(c):                                      # share of the sky that is covered -> symbol
    return next(n for n, top in ((1, .1), (2, .3), (4, .55), (5, .85), (6, 2)) if c < top)


def stand(lat, lon):                                       # where sun and moon are seen from
    global LAT, LON
    LAT, LON = lat, lon


def ort_av(d):                                             # what was chosen or read from the disk -> {"namn", "lat", "lon"}, or None for Malmö itself, which has a harbour that measures; ValueError for anything else
    try: namn, lat, lon = str(d["namn"]).strip()[:60], round(float(d["lat"]), 2), round(float(d["lon"]), 2)
    except (KeyError, TypeError, ValueError): raise ValueError("not a town") from None
    if not namn or not -90 <= lat <= 90 or not -180 <= lon <= 180:
        raise ValueError("not a town")
    return None if abs(lat - HEM[0]) < .06 and abs(lon - HEM[1]) < .1 else {"namn": namn, "lat": lat, "lon": lon}


def sok_ort(name, lang):                                   # -> at most six: {"namn", "var": where it lies, "lat", "lon"}
    if len(name) < 2: return []
    out = []
    for r in get(ORTER + urllib.parse.urlencode({"name": name, "language": lang})).get("results") or []:
        try: out.append({"namn": r["name"], "var": ", ".join(dict.fromkeys(x for x in (r.get("admin1"), r.get("country")) if x and x != r["name"])), "lat": round(float(r["latitude"]), 2), "lon": round(float(r["longitude"]), 2)})
        except (KeyError, TypeError, ValueError): continue
    return out


def get_raw(url, most):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "home-wallpaper/1.0"}), timeout=15) as r:
        return r.read(most)


def get(url):
    return json.loads(get_raw(url, 2_000_000))


# ---- sun and moon, low precision (about 0.1 degree and 0.5 degree), enough for a picture
def _alt(ra, dec, d):
    lst = math.radians((280.46061837 + 360.98564736629 * d + LON) % 360)
    return math.degrees(math.asin(math.sin(math.radians(LAT)) * math.sin(dec) + math.cos(math.radians(LAT)) * math.cos(dec) * math.cos(lst - ra)))


def _equ(lon, lat, d):
    e = math.radians(23.439 - 4e-7 * d)
    return (math.atan2(math.sin(lon) * math.cos(e) - math.tan(lat) * math.sin(e), math.cos(lon)),
            math.asin(math.sin(lat) * math.cos(e) + math.cos(lat) * math.sin(e) * math.sin(lon)))


def _sun(d):
    g = math.radians((357.529 + 0.98560028 * d) % 360)
    return math.radians((280.459 + 0.98564736 * d + 1.915 * math.sin(g) + 0.020 * math.sin(2 * g)) % 360)


def _moon(d):
    r = math.radians
    L, M, F = 218.316 + 13.176396 * d, r(134.963 + 13.064993 * d), r(93.272 + 13.229350 * d)
    D, Ms = r(297.850 + 12.190749 * d), r(357.529 + 0.98560028 * d)
    lon = L + 6.289 * math.sin(M) + 1.274 * math.sin(2 * D - M) + 0.658 * math.sin(2 * D) + 0.214 * math.sin(2 * M) - 0.186 * math.sin(Ms) - 0.114 * math.sin(2 * F)
    return r(lon % 360), r(5.128 * math.sin(F))


def _d(t):
    return t / 86400 + 2440587.5 - 2451545.0


def sun_alt(t):
    return _alt(*_equ(_sun(_d(t)), 0.0, _d(t)), _d(t))


def moon_phase(t):                                         # 0 new, .5 full
    return ((_moon(_d(t))[0] - _sun(_d(t))) / (2 * math.pi)) % 1


def highest(t):                                            # when the sun stands highest: at home about 12 by the clock of that day. In a town far away, the time nearest to t
    if (LAT, LON) == HEM:
        return datetime.fromtimestamp(t).replace(hour=12, minute=0, second=0, microsecond=0).timestamp()
    d = _d(t)
    ha = (280.46061837 + 360.98564736629 * d + LON - math.degrees(_equ(_sun(d), 0.0, d)[0])) % 360
    return t - (ha - 360 if ha > 180 else ha) * 240


def sky(t):
    lt = datetime.fromtimestamp(t)
    noon = highest(t)

    def cross(a, b):                                       # sun_alt passes -0.833 (refraction + radius) between a and b
        sign = sun_alt(a) < -0.833
        for _ in range(24):
            m = (a + b) / 2
            a, b = (m, b) if (sun_alt(m) < -0.833) == sign else (a, m)
        return a
    never, always = sun_alt(noon) < -0.833, sun_alt(noon - 43200) > -0.833      # far to the north and the south there are days without a sunrise or a sunset
    up, down = (noon - 43200, noon + 43200) if never or always else (cross(noon - 43200, noon), cross(noon, noon + 43200))
    ph = moon_phase(t)
    midnight = lt.replace(hour=0, minute=0, second=0, microsecond=0)
    full = None                                            # which day the moon is full: today, tomorrow ...
    for k in range(4):
        a, b = ((midnight + timedelta(days=x)).timestamp() for x in (k, k + 1))
        if moon_phase(a) < .5 <= moon_phase(b):
            full = k
            break
    names = ["Nymåne", "Tilltagande månskära", "Första kvarteret", "Tilltagande måne", "Fullmåne", "Avtagande måne", "Sista kvarteret", "Avtagande månskära"]
    day = lt.date() + timedelta(days=full or 0)
    text = names[int(ph * 8 + .5) % 8] if full is None else ["Fullmåne i dag", "Fullmåne i morgon"][full] if full < 2 else \
        "Fullmåne på " + ["måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag", "söndag"][day.weekday()]
    d = _d(t)
    return {"solh": round(sun_alt(t), 2), "dagdel": round(min(1.2, max(-.2, (t - up) / (down - up))), 4), "upp": "" if never or always else time.strftime("%H:%M", time.localtime(up + 30)),
            "ner": "" if never or always else time.strftime("%H:%M", time.localtime(down + 30)), "sol": "aldrig" if never else "alltid" if always else "", "mfas": round(ph, 4), "mhojd": round(_alt(*_equ(*_moon(d), d), d), 1), "mane": text}


def time_of_day(word, now):                                # a moment of today, by where the sun stands: ValueError for an unknown word
    lt = datetime.fromtimestamp(now)
    noon, late = (lt.replace(hour=h, minute=0, second=0, microsecond=0).timestamp() for h in (12, 23))
    if (LAT, LON) != HEM:
        noon = highest(noon); late = noon + 11 * 3600
    if word in ("day", "night"):
        return noon if word == "day" else late
    if word not in ("morning", "evening", "dusk"):
        raise ValueError(f"unknown time: {word[:20]}")
    want, lo, hi = {"morning": (5.0, noon + 1800, noon - 43200), "evening": (3.0, noon + 1800, noon + 43200), "dusk": (-6.0, noon + 1800, noon + 43200)}[word]      # lo: the sun is higher than that, hi: lower
    for _ in range(24):
        m = (lo + hi) / 2
        lo, hi = (m, hi) if sun_alt(m) > want else (lo, m)
    return lo


SEASONS = {"spring": (5, 6, 12), "summer": (7, 5, 21), "autumn": (10, 20, 10), "winter": (1, 20, 1)}      # a day in the middle of each, when it looks the most like itself in Malmö, and its usual temperature


def day_of_season(word, now):                              # the same time of the clock on that day: ValueError for an unknown word
    if word not in SEASONS:
        raise ValueError(f"unknown season: {word[:20]}")
    return datetime.fromtimestamp(now).replace(month=(SEASONS[word][0] + (5 if LAT < 0 else -1)) % 12 + 1, day=SEASONS[word][1]).timestamp()      # south of the equator half a year later


def parse_force(spec, now):
    """spec -> {"offset": seconds from now, "prov": what the scenes override, "wx": what replaces the weather, "scene": the rest}."""
    offset, prov, wx, scene, season = 0.0, {}, {}, "", ""
    toks = [t.strip() for t in spec.split(",") if t.strip()]
    for tok in toks:                                        # first the season: an hour of the day (at=) is of a day in it
        if tok.startswith("season="):
            season = tok[7:]
            offset = day_of_season(season, now) - now
            wx["temp"] = SEASONS[season][2]
    for tok in toks:
        if tok.startswith("season="):
            continue
        if re.match(r"\d{4}-\d\d-\d\d", tok):
            offset = datetime.fromisoformat(tok.replace(".", ":")).timestamp() - now
            continue
        if "=" not in tok:
            scene = tok                                     # a planet for the space scenes: mars, mars>jorden, jorden@.4
            continue
        k, v = tok.split("=", 1)
        if k == "at":
            offset = time_of_day(v, day_of_season(season, now) if season else now) - now
            continue
        v = float(v)
        if not math.isfinite(v):
            raise ValueError(f"{k}: not a number")
        if k in ("cover", "moln", "fog", "dimma"):
            key = "moln" if k in ("cover", "moln") else "dimma"
            prov[key] = wx[key] = min(1.0, max(0.0, v))
        elif k in ("wind", "vind"):
            prov["vind"] = wx["vind"] = max(0.0, v)
        elif k in ("rain", "snow"):                         # mm/h, as the forecast has it; the scenes draw a strength 0..1
            key, base, per = ("regn", .16, 4) if k == "rain" else ("sno", .25, 2)
            wx[key] = max(0.0, v)
            prov[key] = min(1.0, base + v / per) if v > 0 else 0.0
        elif k in ("regn", "sno"):                          # the old test words: the strength itself
            base, per = (.16, 4) if k == "regn" else (.25, 2)
            prov[k] = min(1.0, max(0.0, v))
            wx[k] = max(.1, (v - base) * per) if v > 0 else 0.0
        elif k in ("gust", "from", "temp"):
            wx[{"gust": "byar", "from": "fran", "temp": "temp"}[k]] = v
        elif k in ("fall", "flyg", "tag", "bat", "batx", "folk", "plan"):
            prov[k] = v
        else:
            raise ValueError(f"unknown word: {k}")
    return {"offset": offset, "prov": prov, "wx": wx, "scene": scene, "season": season}


class Vader:
    vyer = ("fonster", "rymden", "hamnen")                      # the wallpapers there are; the first is shown until something is chosen

    def __init__(self):
        self.lock = threading.Lock()
        self.wanted = self.wanted_lab = 0.0
        self.errors, self.hurry, self.ort, self.vy = {}, set(), None, ""
        try:
            with open(ORT, encoding="utf-8") as f:
                self.ort = ort_av(json.load(f))
        except (OSError, ValueError):
            pass
        try:
            with open(CACHE) as f:
                d = json.load(f)
            self.vader = {k: v for k, v in d.items() if isinstance(v, dict)} if isinstance(d, dict) else {}
        except (OSError, ValueError):
            self.vader = {}
        try:
            with open(VAL) as f:
                self.vy, self.planet, self.mode, self.place, shown = (f.read(400).split("\n") + [""] * 5)[:5]
        except OSError:
            self.vy = self.planet = self.mode = self.place = shown = ""
        self.show = ""
        try:
            self.show = self.shown_with(shown)
        except ValueError:
            pass
        self.force, self.forced_n = None, int(time.time()) % 1_000_000
        self.vy = GAMLA.get(self.vy, self.vy)
        if self.mode not in LAGEN:
            self.mode = LAGEN[0]
        if self.vy not in self.vyer:
            self.vy = self.vyer[0]
        self.stand()
        if self.planet not in PLANETER:
            self.planet = ""
        if self.place not in PLATSER:
            self.place = ""

    def where(self):                                        # whose weather it is: that of the place in the picture, else the chosen town's; None = Västra Hamnen itself
        return {"namn": self.vy, "lat": VYER[self.vy][0], "lon": VYER[self.vy][1]} if self.vy in VYER else self.ort

    def stand(self):
        o = self.where()
        stand(*((o["lat"], o["lon"]) if o else HEM))

    def meteo(self):                                        # each place keeps an answer of its own
        return "meteo-" + self.vy if self.vy in VYER else "meteo"

    def cached(self, key, every, fn):                      # the answer is kept on disk, so the services are asked this often at most
        if time.time() - self.vader.get(key, {}).get("t", 0) < every:
            return
        v = dict(fn(), t=time.time())
        with self.lock:                                    # the file too: SMHI and ViVa have a thread each and often answer at the same time
            self.vader = dict(self.vader, **{key: v})
            os.makedirs(os.path.dirname(CACHE), exist_ok=True)
            with open(CACHE + ".ny", "w") as f:
                json.dump(self.vader, f)
            os.replace(CACHE + ".ny", CACHE)

    def poll_meteo(self):                                  # the town's weather, in the words of SMHI: the same rows
        ort, key = self.where(), self.meteo()
        if not ort:
            return
        at = [ort["lat"], ort["lon"]]

        def ask():
            h, out = get(METEO.format(*at))["hourly"], []
            for k, t in enumerate(h["time"]):
                x = {n: v[k] for n, v in h.items()}
                if x["temperature_2m"] is None:
                    continue
                n = lambda name: max(0.0, float(x.get(name) or 0))
                low, mid, high = (min(1.0, n("cloud_cover_" + c) / 100) for c in ("low", "mid", "high"))
                cover = 1 - (1 - low) * (1 - mid) * (1 - .45 * high)                      # high clouds alone are thin: the sun gets through
                code, mm = int(x.get("weather_code") or 0), n("precipitation")
                sym = WMO.get(code) or himmelstecken(cover)
                rain = min(mm, n("rain") + n("showers"))
                wet, see = sym >= 8, x.get("visibility")
                if wet and mm - rain > .05 and rain > .05 and sym in (18, 19, 20, 25, 26, 27):
                    sym = {18: 22, 19: 23, 20: 24, 25: 22, 26: 23, 27: 24}[sym]
                out.append({"tid": t, "temp": x["temperature_2m"], "symbol": sym, "moln": round(cover, 3), "regn": round(rain, 2) if wet else 0, "sno": round(mm - rain, 2) if wet else 0,
                            "sikt": round(see / 1000, 1) if see is not None and see < 20000 else None,      # some of its models never say more than 24 km: that is clear air
                            "aska": 1 if sym == 21 else 0, "vind": n("wind_speed_10m"), "byar": x.get("wind_gusts_10m"), "fran": x.get("wind_direction_10m") or 0})
            if not out:
                raise RuntimeError("meteo: empty answer")
            return {"rader": out, "ort": at}
        self.cached(key, 1800 if self.vader.get(key, {}).get("ort") == at else 0, ask)

    def rader(self):                                        # the forecast that belongs to the place
        o = self.where()
        if not o:
            return self.vader.get("smhi", {}).get("rader", [])
        m = self.vader.get(self.meteo(), {})
        return m.get("rader", []) if m.get("ort") == [o["lat"], o["lon"]] else []

    def set_ort(self, spec):                                # JSON with "namn", "lat", "lon", or "" for Västra Hamnen itself; ValueError if it is no town
        try: ort = ort_av(json.loads(spec)) if spec else None
        except json.JSONDecodeError: raise ValueError("not a town") from None
        if ort == self.ort:
            return False
        with self.lock:
            self.ort = ort
            self.stand()
        self.hurry |= {"smhi", "viva", "meteo"}
        os.makedirs(os.path.dirname(ORT), exist_ok=True)
        if ort:
            with open(ORT + ".ny", "w", encoding="utf-8") as f:
                json.dump(ort, f, ensure_ascii=False)
            os.replace(ORT + ".ny", ORT)
        elif os.path.exists(ORT):
            os.remove(ORT)
        return True

    def poll_smhi(self):
        if self.where():
            return

        def ask():
            out = []
            for x in get(SMHI)["timeSeries"][:40]:
                d = x["data"]
                frozen = max(0.0, float(d.get("precipitation_frozen_part") or 0))
                mm, sym = max(0.0, float(d.get("precipitation_amount_mean") or 0)), int(d.get("symbol_code") or 0)
                wet = sym in range(8, 28)
                out.append({"tid": datetime.fromisoformat(x["time"].replace("Z", "+00:00")).timestamp(), "temp": d["air_temperature"], "symbol": sym,
                            "moln": float(d.get("cloud_area_fraction") or 0) / 8, "regn": round(mm * (1 - frozen), 2) if wet else 0,
                            "sno": round(mm * frozen, 2) if wet else 0, "sikt": d.get("visibility_in_air"), "aska": 1 if sym in (11, 21) else 0,
                            "vind": d.get("wind_speed"), "byar": d.get("wind_speed_of_gust"), "fran": d.get("wind_from_direction")})
            if not out:
                raise RuntimeError("smhi: empty answer")
            return {"rader": out}
        self.cached("smhi", 1800, ask)

    def poll_viva(self):
        if self.where():
            return

        def ask():
            out = {}
            for s in get(VIVA)["GetSingleStationResult"]["Samples"]:
                try:
                    key = {"Medelvind": "vind", "Byvind": "byar", "Vattenstånd": "niva", "Vattentemp": "vatten"}.get(s["Name"])
                    age = time.time() - datetime.strptime(s["Updated"], "%Y-%m-%d %H:%M:%S").timestamp()
                    if key and s.get("Quality") == "Ok" and age < 7200:
                        out[key] = float(s["Value"].split()[-1])
                        out["matt"] = s["Updated"][11:16]
                        if key == "vind":
                            out["fran"] = float(s["Heading"])
                except (KeyError, ValueError, TypeError, IndexError, AttributeError) as e:      # one broken instrument must not take the others with it
                    print(f"viva: a sample skipped: {e!r}", file=sys.stderr, flush=True)
            if not out:
                raise RuntimeError("viva: no fresh values")        # the last known ones stay, for two hours; then the forecast's wind takes over
            return out
        self.cached("viva", 300, ask)

    def spara_val(self):
        os.makedirs(os.path.dirname(VAL), exist_ok=True)
        with open(VAL + ".ny", "w") as f:
            f.write(f"{self.vy}\n{self.planet}\n{self.mode}\n{self.place}\n{self.show}\n")
        os.replace(VAL + ".ny", VAL)

    def set_mode(self, mode):
        if mode not in LAGEN or mode == self.mode:
            return False
        self.mode = mode
        self.spara_val()
        return True

    def set_force(self, spec):
        """-> an answer in words; raises ValueError on a bad spec."""
        now = time.time()
        self.forced_n += 1
        if spec.strip() in ("", "off"):
            self.force = None
            return "off"
        f = parse_force(spec[:400], now)
        self.force = dict(f, spec=spec[:400], n=self.forced_n, until=now + FORCE_FOR)
        return "forced until " + time.strftime("%H:%M", time.localtime(now + FORCE_FOR))

    def forced(self):                                       # the force that is in effect, or None
        if self.force and time.time() > self.force["until"]:
            self.force = None
        return self.force

    def set_vy(self, vy):
        vy = GAMLA.get(vy, vy)
        if vy not in self.vyer or vy == self.vy:
            return False
        with self.lock:                                     # the weather and the sun follow
            self.vy = vy
            self.stand()
        self.hurry |= {"smhi", "viva", "meteo"}
        self.spara_val()
        return True

    def set_planet(self, p):
        if p not in PLANETER or p == self.planet:
            return False
        self.planet = p
        self.spara_val()
        return True

    def set_place(self, p):
        if p not in PLATSER or p == self.place:
            return False
        self.place = p
        self.spara_val()
        return True

    def shown_with(self, spec):                             # the choices of now with those of spec -> in words; raises ValueError
        have = dict(t.split("=") for t in self.show.split())
        for tok in spec.replace(",", " ").split():
            if tok == "auto":
                have = {k: v for k, v in have.items() if k == "wall"}
                continue
            k, _, v = tok.partition("=")
            if v not in SHOWS.get(k, ()):
                raise ValueError(f"unknown: {tok[:40]}")
            have[k] = v
        return " ".join(f"{k}={have[k]}" for k in SHOWS if have.get(k, SHOWS[k][0]) != SHOWS[k][0])

    def set_show(self, spec):
        new = self.shown_with(spec[:200])
        if new == self.show:
            return False
        self.show = new
        self.spara_val()
        return True

    def weather(self, now):
        rows = self.rader()
        m = {} if self.where() else self.vader.get("viva", {})
        if now - m.get("t", 0) > 7200:
            m = {}
        if not rows:
            return {}
        r = min(rows, key=lambda x: abs(x["tid"] - now))    # without a network the nearest hour of the last forecast stays
        v = {k: m[k] if m.get(k) is not None else r.get(k) for k in ("vind", "byar", "fran")}
        hours = []
        for k in range(1, 9):
            h = next((x for x in rows if 0 <= x["tid"] - now - k * 3 * 3600 + 1800 < 3600), None)
            if h:
                hours.append({"h": time.strftime("%H", time.localtime(h["tid"])), "temp": h["temp"], "moln": moln(h), "regn": h["regn"], "sno": h["sno"],
                              "symbol": h["symbol"], "dag": sun_alt(h["tid"]) > -2})
        sikt = r.get("sikt")
        return dict(v, temp=r["temp"], symbol=r["symbol"], text=SYMBOL[r["symbol"]] if 0 < r["symbol"] < len(SYMBOL) else "", moln=moln(r), regn=r["regn"], sno=r["sno"],
                    dimma=1.0 if r["symbol"] == 7 else max(0.0, min(1.0, 1 - sikt / 4)) if sikt is not None else 0.0, aska=r["aska"], sikt=sikt,
                    vatten=m.get("vatten"), niva=m.get("niva"), matt=m.get("matt", ""), timmar=hours)

    def outdoors(self, now):
        """The weather and the sky as the wallpaper is to show them: real, or what Force() asked for. `real`: what the clock and the words beside it say then, always the truth."""
        f = self.forced()
        if not f:
            return {"himmel": sky(now), "vader": self.weather(now), "force": None}
        t, wx = now + f["offset"], f["wx"]
        v = self.weather(t) or {"temp": 8, "symbol": 2, "text": SYMBOL[2], "moln": .3, "regn": 0, "sno": 0, "dimma": 0.0, "aska": 0, "vind": 4, "byar": 6, "fran": 240,
                                "vatten": None, "niva": None, "matt": "", "timmar": []}
        v = dict(v, **wx)
        if f["season"] and "sno" not in wx and v["sno"] and v["temp"] > 2:
            v.update(regn=v["regn"] + v["sno"], sno=0, symbol=19, text=SYMBOL[19])      # it snows now, but a summer's day is asked for
        if wx.keys() & {"moln", "regn", "sno", "dimma"}:
            v["sikt"] = None                                  # the forecast's visibility (km) belongs to the real weather
            if "moln" not in wx and (wx.get("regn") or wx.get("sno")):
                v["moln"] = max(v["moln"], .9)
            v["symbol"] = 26 if v["sno"] else 19 if v["regn"] else 7 if v["dimma"] > .5 else himmelstecken(v["moln"])
            v["text"], v["timmar"] = SYMBOL[v["symbol"]], []
        return {"himmel": sky(t), "vader": v, "real": {"himmel": sky(now), "vader": self.weather(now)},
                "force": {"n": f["n"], "spec": f["spec"], "offset": round(f["offset"] * 1000), "prov": f["prov"], "scene": f["scene"]}}

    def loop(self, name, every, fn, lab=False):            # lab: not asked for by lugnt()
        nxt, fails = 0.0, 0
        while True:
            now = time.time()
            if (now >= nxt or name in self.hurry) and now - (self.wanted_lab if lab else self.wanted) < WANTED_FOR:
                self.hurry.discard(name)
                try:
                    fn()
                    self.errors.pop(name, None)
                    fails = 0
                except Exception as e:
                    fails += 1
                    if name not in self.errors:
                        print(f"{name}: {e!r}", file=sys.stderr, flush=True)
                    self.errors[name] = str(e)[:160]
                nxt = time.time() + min(every * 2 ** max(0, min(fails, 8) - 1), max(every, 120 if lab else 900))      # longer and longer while it fails
            time.sleep(0.5)

    def start(self):
        for a in (("smhi", 60, self.poll_smhi), ("viva", 60, self.poll_viva), ("meteo", 60, self.poll_meteo)):
            threading.Thread(target=self.loop, args=a, daemon=True).start()

    def lugnt(self):
        self.wanted = now = time.time()
        with self.lock:
            o = self.outdoors(now)
            return json.dumps(dict(o, ok=bool(o["vader"]), vy=self.vy, planet=self.planet, place=self.place, mode=self.mode, show=self.show, ort=self.where(), town=self.ort), ensure_ascii=False)
