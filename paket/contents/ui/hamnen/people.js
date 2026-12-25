.pragma library
// Who is out on the walk along the water. Pure functions, no Qt: tests/people.mjs runs them in node. cfg = settings/motion.js people, view = settings/view.js. Metres and seconds.
// Everybody comes in from the left edge and walks round the point to the far side of the hill, where the bushes hide them; there they turn and come back. Many stand at the point for a while.
function mix(a, b, k) { return a + (b - a)*k; }
function smooth(a, b, x) { x = Math.max(0, Math.min(1, (x - a)/(b - a))); return x*x*(3 - 2*x); }
function table(xs, ys, x) { if (x <= xs[0]) return ys[0]; for (var i = 1; i < xs.length; i++) if (x <= xs[i]) return mix(ys[i - 1], ys[i], (x - xs[i - 1])/(xs[i] - xs[i - 1])); return ys[ys.length - 1]; }
function between(r, rnd) { return r[0] + (r[1] - r[0])*rnd(); }

// the walk as a list of points with their distance from the left edge
function walk(cfg, view) {
    var p = cfg.path, a = view.heading*Math.PI/180, F = view.width/2/Math.tan(view.hfov*Math.PI/360), out = [], s = 0;
    for (var i = 0; i < p.length; i += 2) {
        if (i) s += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
        var e = p[i] - view.x, n = p[i + 1] - view.y, d = e*Math.sin(a) + n*Math.cos(a), r = e*Math.cos(a) - n*Math.sin(a);
        out.push({s: s, e: p[i], n: p[i + 1], x: view.width/2 + F*r/d, y: view.horizon*view.height + F*(view.z - cfg.ground)/d, m: F/d, d: Math.hypot(e, n)});
    }
    var i0 = 0; while (i0 < out.length - 2 && out[i0 + 1].x < -40) i0++;                                // begin just outside the left edge
    var a0 = out[i0], b0 = out[i0 + 1], k = (-40 - a0.x)/(b0.x - a0.x), cut = a0.s + (b0.s - a0.s)*k, first = {s: cut, e: mix(a0.e, b0.e, k), n: mix(a0.n, b0.n, k), x: -40, y: mix(a0.y, b0.y, k), m: mix(a0.m, b0.m, k), d: mix(a0.d, b0.d, k)};
    out = [first].concat(out.slice(i0 + 1)); out.forEach(function (q) { q.s -= cut; });
    var tip = out.reduce(function (a, q) { return q.x > a.x ? q : a; }, out[0]).s; return {points: out, long: s - cut, tip: tip};
}
function at(w, s) {                                            // where a place on the walk lies in the frame: x, y of the ground, px per metre there, distance; steer = share of the way that goes across the view
    var q = w.points, i = 1; while (i < q.length - 1 && q[i].s < s) i++;
    var a = q[i - 1], b = q[i], k = (s - a.s)/(b.s - a.s), m = mix(a.m, b.m, k);
    return {x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), m: m, d: mix(a.d, b.d, k), e: mix(a.e, b.e, k), n: mix(a.n, b.n, k), way: b.x < a.x ? -1 : 1, across: Math.min(1, Math.abs(b.x - a.x)/m/(b.s - a.s))};
}
// how many are out on average. now: {hour, free, dark, temp, rain, snow, storm, wind}
function crowd(cfg, now) {
    var n = table(cfg.hour, cfg.out, now.hour)*mix(1, cfg.free, now.free)*mix(cfg.cold, cfg.warm, smooth(-6, 22, now.temp));
    return n*(1 - cfg.lessRain*Math.min(1, now.rain))*(1 - cfg.lessSnow*Math.min(1, now.snow))*(1 - .95*Math.min(1, now.storm))*(1 - .9*smooth(13, 21, now.wind));
}
function group(cfg, now, room, rnd) {                          // one, two or three together, a runner or somebody on a bicycle
    var r = rnd(), kind = r < cfg.bikes*(1 - Math.min(1, now.snow*2)) ? 2 : r < cfg.bikes + cfg.runners ? 1 : 0, n = kind ? 1 : Math.min(room, (r = rnd()) < cfg.pairs ? 2 : r < cfg.pairs + cfg.families ? 3 : 1);
    var v = between(kind === 2 ? cfg.bikeSpeed : kind === 1 ? cfg.runSpeed : cfg.speed, rnd), list = [], dog = !kind && n < 3 && rnd() < cfg.dogs, cold = now.temp < 12;
    for (var i = 0; i < n; i++) {
        var child = n === 3 && i === 2, coat = cfg.coats[Math.floor(rnd()*cfg.coats.length)], legs = cfg.legs[Math.floor(rnd()*cfg.legs.length)];
        list.push({tall: child ? between([1.05, 1.4], rnd) : between([1.60, 1.88], rnd), back: i*between([.45, .8], rnd) + (child ? .4 : 0), side: i*between([.35, .7], rnd), phase: rnd()*6.283, coat: coat, legs: legs, hat: cold && rnd() < .6 ? 1 : 0, wide: cold ? between([1.05, 1.25], rnd) : between([.9, 1.05], rnd), umbrella: !kind && !child && i === 0 && now.rain > .25 && now.wind < 9 && rnd() < .6 ? 1 : 0, dog: dog && i === 0 ? 1 : 0, amount: 1});
    }
    return {kind: kind, v: v, s: 0, dir: 1, wait: 0, home: rnd() < .5, stays: kind === 2 ? 0 : kind === 1 ? between([0, 6], rnd) : between(cfg.stays, rnd), turn: 1, list: list};
}
function count(groups) { return groups.reduce(function (n, g) { return n + g.list.length; }, 0); }
function fill(cfg, w, groups, now, first, rnd) {               // to look at: as many as there may be; from the start they are spread along the walk, later they come in from the left like everybody
    for (var n; (n = cfg.most - count(groups)) > 0;) { var g = group(cfg, now, n, rnd), at_ = first ? rnd()*2*w.long : 0; g.dir = at_ < w.long ? 1 : -1; g.s = at_ < w.long ? at_ : 2*w.long - at_; groups.push(g); if (!first) break; }
}
function longest(w, g) { return 2*w.long/g.v + g.stays; }
// one step of dt seconds; first = the scene starts: some are already out
function step(cfg, w, groups, now, dt, first, rnd) {
    var mean = crowd(cfg, now), typical = 2*w.long/1.35;
    if (first) {
        groups = []; var t = Math.min(cfg.most, Math.floor(mean + rnd()));
        while (count(groups) < t) { var g = group(cfg, now, t - count(groups), rnd), at_ = rnd()*2*w.long; g.dir = at_ < w.long ? 1 : -1; g.s = at_ < w.long ? at_ : 2*w.long - at_; groups.push(g); }
    } else if (rnd() < dt*mean/cfg.together/typical && count(groups) < cfg.most) groups.push(group(cfg, now, cfg.most - count(groups), rnd));
    groups.forEach(function (g) {
        if (g.wait > 0) { g.wait -= dt; g.go = Math.max(0, (g.go ?? 1) - dt/.6); return; }
        g.go = Math.min(1, (g.go ?? 1) + dt/.8); g.s += g.dir*g.v*g.go*dt;
        g.list.forEach(function (p) { p.phase = (p.phase + dt*g.go*(g.kind === 2 ? 7 : 6.283*g.v/(g.kind ? 2.3 : 1.42)*1.72/Math.max(1, p.tall))) % 6.2831853; });
        if (g.stop === undefined) g.stop = w.tip - 25 + 40*rnd();
        if (g.stays > 5 && !g.stood && (g.s - g.stop)*(g.home ? -g.dir : g.dir) > 0 && (g.home ? g.dir < 0 : g.dir > 0)) { g.stood = true; if (Math.abs(g.s - g.stop) < 4) g.wait = g.stays; }      // to look at the water, on the way out or on the way home
        if (g.dir > 0 && g.s >= w.long) g.dir = -1;
    });
    return groups.filter(function (g) { return g.dir > 0 || g.s > -3; });
}
