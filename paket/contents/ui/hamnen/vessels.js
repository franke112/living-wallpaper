// The ships of a day, worked out from the clock alone (a seeded plan per day), so a restart shows the same ship at the same place.
// Pure functions, no Qt: tests/vessels.mjs runs them in node. cfg = settings/vessels.js, view = settings/view.js. Times are ms, places world metres.

function rng(a) { return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; }; }
function seeded(day, salt) { var r = rng(Math.imul(day, 2654435761) ^ Math.imul(salt + 1, 40503)); r(); r(); return r; }
function dayNumber(ms) { var d = new Date(ms); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())/864e5); }
function local(day, minutes) { var u = new Date(day*864e5); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), 0, minutes).getTime(); }
function monthDay(day) { var u = new Date(day*864e5); return [u.getUTCMonth() + 1, u.getUTCDate(), (u.getUTCDay() + 6) % 7]; }
function two(n) { return (n < 10 ? "0" : "") + n; }
function mins(s) { var p = s.split(":"); return 60*Number(p[0]) + Number(p[1]); }

function length(route) { var s = 0; for (var i = 1; i < route.length; i++) s += Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); return s; }
// the point s metres along the route: [east, north, course in degrees for a ship going away from the first point]
function along(route, s) {
    for (var i = 1; i < route.length; i++) {
        var a = route[i - 1], b = route[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (s <= l || i === route.length - 1) return [a[0] + (b[0] - a[0])*s/l, a[1] + (b[1] - a[1])*s/l, (Math.atan2(b[0] - a[0], b[1] - a[1])*180/Math.PI + 360) % 360];
        s -= l;
    }
}

// The Finnlines ships of one day. t = when she is at the right edge, dir +1 going out (away from the first point), -1 coming in.
function ferries(cfg, day) {
    var F = cfg.ferries, md = monthDay(day), key = two(md[0]) + "-" + two(md[1]), out = [];
    if (F.stopped.indexOf(key) >= 0) return out;
    var v = F.knots*.514444, i = 0;
    F.departures[md[2]].forEach(function (s) { out.push({type: F.ships[(day + i++) % 2], route: "flint", dir: 1, t: local(day, mins(s) + F.afterDeparture), v: v, sailing: "dep " + s}); });
    i = 0;
    F.arrivals[md[2]].forEach(function (s) { out.push({type: F.ships[(day + i++) % 2], route: "flint", dir: -1, t: local(day, mins(s) - F.beforeArrival), v: v, sailing: "arr " + s}); });
    return out;
}

function pick(kinds, r, not) {
    var names = Object.keys(kinds).filter(function (k) { return k !== not; }), sum = names.reduce(function (s, k) { return s + kinds[k]; }, 0), x = r*sum;
    for (var i = 0; i < names.length; i++) { x -= kinds[names[i]]; if (x <= 0) return names[i]; }
    return names[names.length - 1];
}
function lastKind(cfg, day) { return pick(cfg.flint.kinds, seeded(day, 9)(), ""); }
// the seconds a trip is on its route, before and after t
function span(cfg, v) { var T = length(cfg.routes[v.route])/v.v*1000; return v.dir > 0 ? [v.t, v.t + T] : [v.t - T, v.t]; }

// the other ships of the fairway of one day, and the ferries with them, in order of t
function flint(cfg, day) {
    var F = cfg.flint, r = seeded(day, 1), fer = ferries(cfg, day), all = fer.slice(), m = 6 + r()*F.gapMeanDay;
    while (m <= 1434) {
        var t = local(day, m), night = m >= F.night[0]*60 || m < F.night[1]*60;
        var v = {type: "", route: "flint", dir: r() < .5 ? 1 : -1, t: t, v: (F.knots[0] + (F.knots[1] - F.knots[0])*r())*.514444};
        var clear = fer.every(function (f) { return Math.abs(f.t - t) >= F.gapMin*60000; });
        if (clear) {
            var s = span(cfg, v), over = all.filter(function (o) { var p = span(cfg, o); return p[0] < s[1] && p[1] > s[0]; });
            // never more than atOnce in view: count at the start of each of the overlapping trips and at our own
            var most = [s[0]].concat(over.map(function (o) { return Math.max(s[0], span(cfg, o)[0]); })).reduce(function (n, at) { return Math.max(n, over.filter(function (o) { var p = span(cfg, o); return p[0] <= at && p[1] > at; }).length); }, 0);
            if (most < F.atOnce - (m < 70 || m > 1370 ? 1 : 0)) all.push(v);        // one less round midnight: the other day's ships are not counted
        }
        m += F.gapMin - (night ? F.gapMeanNight - F.gapMin : F.gapMeanDay - F.gapMin)*Math.log(1 - r());
    }
    all.sort(function (a, b) { return a.t - b.t; });
    // kinds: never the same twice in a row, also over midnight (a day's last one is fixed by the day alone)
    var own = all.filter(function (v) { return !v.type; }), prev = lastKind(cfg, day - 1), end = lastKind(cfg, day), k = seeded(day, 2);
    own.forEach(function (v, i) {
        var last = i === own.length - 1, type = last ? end : pick(F.kinds, k(), prev);
        if (i === own.length - 2 && type === end) type = pick(Object.keys(F.kinds).reduce(function (o, n) { if (n !== end) o[n] = F.kinds[n]; return o; }, {}), k(), prev);
        v.type = prev = type;
    });
    return all;
}

// yachts, the pilot boat and the tug of one day
function small(cfg, day) {
    var md = monthDay(day), out = [], Y = cfg.yacht, P = cfg.pilot, T = cfg.tug;
    function go(c, type, r, m) {
        var route = c.routes[Math.floor(r()*c.routes.length)];
        return {type: type, route: route, dir: r() < .5 ? 1 : -1, t: local(day, m), v: c.knots*.514444};
    }
    if (md[0] >= Y.months[0] && md[0] <= Y.months[1]) {
        var r = seeded(day, 3), free = local(day, Y.hours[0]*60), each = (Y.hours[1] - Y.hours[0])*60/Y.perDay;
        for (var i = 0; i < Y.perDay; i++) {
            var v = go(Y, "yacht", r, Y.hours[0]*60 + (i + r()*.8)*each), s = span(cfg, v), shift = Math.max(0, free - s[0]);
            v.t += shift; s = span(cfg, v);
            if (s[1] <= local(day, Y.hours[1]*60 + 60)) { out.push(v); free = s[1] + 3*60000; }      // one at a time
        }
    }
    var q = seeded(day, 4);
    for (var j = 0; j < P.perDay; j++) out.push(go(P, "pilot", q, 25 + (j + q()*.75)*1400/P.perDay));
    var w = seeded(day, 5);
    if (day % 2 === 0) out.push(go(T, "tug", w, 7*60 + w()*12*60));
    return out;
}

var cache = {};
function plan(cfg, day) { return cache[day] || (cache[day] = flint(cfg, day).concat(small(cfg, day))); }

// the ships on their routes at this moment: type, route, dir, v (m/s), s (metres from the first point), end (metres left to the far end), east, north, course
function active(cfg, ms) {
    var day = dayNumber(ms), out = [];
    Object.keys(cache).forEach(function (k) { if (Math.abs(k - day) > 3) delete cache[k]; });
    for (var d = day - 1; d <= day + 1; d++) plan(cfg, d).forEach(function (v) {
        var s = v.dir*v.v*(ms - v.t)/1000, route = cfg.routes[v.route], L = length(route);
        if (s >= 0 && s <= L) out.push(place(cfg, v.type, v.route, v.dir, s, v.v, v.type + "@" + v.t));
    });
    return out;
}
function place(cfg, type, name, dir, s, v, id) {
    var route = cfg.routes[name], p = along(route, s);
    return {id: id, type: type, route: name, dir: dir, v: v, s: s, end: length(route) - s, east: p[0], north: p[1], course: (p[2] + (dir > 0 ? 0 : 180)) % 360};
}

// to look at (the panel's "På"): the ferry and the others at once, each on its way through the picture again and again. t: seconds since it was chosen
function parade(cfg, view, t) {
    return cfg.parade.map(function (p) {
        var a = forced(cfg, view, p.type, 4080, p.route, p.dir).s, b = forced(cfg, view, p.type, p.gone, p.route, p.dir).s, s0 = forced(cfg, view, p.type, p.x, p.route, p.dir).s, L = Math.abs(b - a), low = Math.min(a, b), v = p.knots*.514444, s = low + (((s0 - low + p.dir*v*t) % L) + L) % L;
        return place(cfg, p.type, p.route, p.dir, s, v, "parade " + p.type);
    });
}
// for tests (force words bat=, batx=): the ship of that type where the picture has column x
function forced(cfg, view, type, x, name, dir) {
    var F = view.width/2/Math.tan(view.hfov*Math.PI/360), route = cfg.routes[name], lo = 0, hi = length(route);
    for (var i = 0; i < 40; i++) {
        var s = (lo + hi)/2, p = along(route, s), h = (Math.atan2(p[0] - view.x, p[1] - view.y)*180/Math.PI - view.heading + 540) % 360 - 180;
        if (view.width/2 + F*Math.tan(h*Math.PI/180) > x) lo = s; else hi = s;
    }
    return place(cfg, type, name, dir, lo, 6, "forced");
}
