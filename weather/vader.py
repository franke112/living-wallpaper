"""The weather, the sky and the choices for the living wallpaper: everything that is the same in Linux and Windows.

  SMHI -> forecast for the grid square over Västra Hamnen (open data, SMHI), every 30 min
  ViVa -> Sjöfartsverket's station 68 Malmö Hamn: measured wind, gusts, water level, water temperature, every 5 min
Outside services get the station number or the square's position (two decimals) and a generic client name, nothing else. Sun and moon are calculated here.
Asks only while somebody asks for the answer (lugnt()). A source that fails is asked again after a growing wait, and the last weather it gave is kept.
Where things are kept: the folders CACHE_DIRECTORY and STATE_DIRECTORY, to be set before this is imported.
"""
import json, math, os, re, sys, threading, time, urllib.request
from datetime import datetime, timedelta, timezone

HOME = os.path.expanduser("~")
WANTED_FOR = 40
FORCE_FOR = 30 * 60

LAT, LON = 55.61, 12.98             # Västra Hamnen
SMHI = f"https://opendata-download-metfcst.smhi.se/api/category/snow1g/version/1/geotype/point/lon/{LON}/lat/{LAT}/data.json"
VIVA = "https://services.viva.sjofartsverket.se:8080/output/vivaoutputservice.svc/vivastation/68"
CACHE = os.path.join(os.environ.get("CACHE_DIRECTORY") or f"{HOME}/.cache/hemmabild", "vader.json")   # a restart does not ask the services again
VAL = os.path.join(os.environ.get("STATE_DIRECTORY") or f"{HOME}/.local/state/hemmabild", "vald")       # five lines: the chosen wallpaper, the planet, the mode, the star system, what is shown
GAMLA = {"solsystem": "rymden", "himmel": "hamnen"}                     # names stored by earlier versions
LAGEN = ("quiet", "full")
PLANETER = ("", "jupiter", "jorden", "saturnus", "mars", "manen", "venus", "merkurius")                                # what the window in space may be told to stay at; "" = Saturn
PLATSER = ("", "alfa", "kepler16", "betelgeuse", "trappist", "orion")  # the space scene (paket/contents/settings/space.js has the order); "" = by the date
SHOWS = {"wall": ("on", "off"), **{k: ("auto", "off", "on") for k in ("people", "homes", "lamps", "planes", "boats", "birds", "bridge")}}      # the first of each is not written out
# cloud_area_fraction counts thin high clouds in full (8 of 8 with "Halvklart" on 2026-12-24), so the symbol sets the upper limit of what is drawn
MOLN_TAK = {1: .08, 2: .25, 3: .55, 4: .62}


def moln(r):
    return min(MOLN_TAK.get(r["symbol"], 1.0), r["moln"])


SYMBOL = ["", "Klart", "Nästan klart", "Växlande molnighet", "Halvklart", "Molnigt", "Mulet", "Dimma", "Lätta regnskurar", "Regnskurar",
          "Kraftiga regnskurar", "Åska", "Lätta byar av snöblandat regn", "Byar av snöblandat regn", "Kraftiga byar av snöblandat regn",
          "Lätta snöbyar", "Snöbyar", "Kraftiga snöbyar", "Lätt regn", "Regn", "Kraftigt regn", "Åska", "Lätt snöblandat regn",
          "Snöblandat regn", "Kraftigt snöblandat regn", "Lätt snöfall", "Snöfall", "Ymnigt snöfall"]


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


def sky(t):
    lt = datetime.fromtimestamp(t)
    noon = lt.replace(hour=12, minute=0, second=0, microsecond=0).timestamp()

    def cross(a, b):                                       # sun_alt passes -0.833 (refraction + radius) between a and b
        sign = sun_alt(a) < -0.833
        for _ in range(24):
            m = (a + b) / 2
            a, b = (m, b) if (sun_alt(m) < -0.833) == sign else (a, m)
        return a
    up, down = cross(noon - 43200, noon), cross(noon, noon + 43200)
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
    return {"solh": round(sun_alt(t), 2), "dagdel": round(min(1.2, max(-.2, (t - up) / (down - up))), 4), "upp": time.strftime("%H:%M", time.localtime(up + 30)),
            "ner": time.strftime("%H:%M", time.localtime(down + 30)), "mfas": round(ph, 4), "mhojd": round(_alt(*_equ(*_moon(d), d), d), 1), "mane": text}


def time_of_day(word, now):                                # a moment of today, by where the sun stands: ValueError for an unknown word
    lt = datetime.fromtimestamp(now)
    noon, late = (lt.replace(hour=h, minute=0, second=0, microsecond=0).timestamp() for h in (12, 23))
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
    return datetime.fromtimestamp(now).replace(month=SEASONS[word][0], day=SEASONS[word][1]).timestamp()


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
        self.errors = {}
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
        if self.planet not in PLANETER:
            self.planet = ""
        if self.place not in PLATSER:
            self.place = ""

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

    def poll_smhi(self):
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
        self.vy = vy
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
        rows = self.vader.get("smhi", {}).get("rader", [])
        m = self.vader.get("viva", {})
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
            v["symbol"] = 26 if v["sno"] else 19 if v["regn"] else 7 if v["dimma"] > .5 else next(n for n, top in ((1, .1), (2, .3), (4, .55), (5, .85), (6, 2)) if v["moln"] < top)
            v["text"], v["timmar"] = SYMBOL[v["symbol"]], []
        return {"himmel": sky(t), "vader": v, "real": {"himmel": sky(now), "vader": self.weather(now)},
                "force": {"n": f["n"], "spec": f["spec"], "offset": round(f["offset"] * 1000), "prov": f["prov"], "scene": f["scene"]}}

    def loop(self, name, every, fn, lab=False):            # lab: not asked for by lugnt()
        nxt, fails = 0.0, 0
        while True:
            now = time.time()
            if now >= nxt and now - (self.wanted_lab if lab else self.wanted) < WANTED_FOR:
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
        for a in (("smhi", 60, self.poll_smhi), ("viva", 60, self.poll_viva)):
            threading.Thread(target=self.loop, args=a, daemon=True).start()

    def lugnt(self):
        self.wanted = now = time.time()
        with self.lock:
            o = self.outdoors(now)
            return json.dumps(dict(o, ok=bool(o["vader"]), vy=self.vy, planet=self.planet, place=self.place, mode=self.mode, show=self.show), ensure_ascii=False)
