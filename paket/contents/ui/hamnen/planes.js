.pragma library
// Aeroplanes to and from Kastrup, 20 km beyond the bridge. Pure functions, no Qt: tests/planes.mjs runs them in node. cfg = settings/motion.js planes, view = settings/view.js.
// Which way they fly follows the wind: west and south winds start them to the south-west (some turn away east in front of us), north and east winds bring them in from there, one after the other.
function mix(a, b, k) { return a + (b - a)*k; }
function smooth(a, b, x) { x = Math.max(0, Math.min(1, (x - a)/(b - a))); return x*x*(3 - 2*x); }
function table(ys, x) { var i = Math.floor(x) % ys.length; return mix(ys[i], ys[(i + 1) % ys.length], x - Math.floor(x)); }
function between(r, rnd) { return r[0] + (r[1] - r[0])*rnd(); }
function runway(from) { return from > 310 || from < 130 ? "04" : "22"; }

// a smooth line through the corners of a track: Catmull-Rom, so that an aeroplane turns as they do. s: 0 to 1 over the whole of it
function spot(track, u) {
    var p = track.points, n = p.length - 1, x = Math.max(0, Math.min(.99999, u))*n, i = Math.floor(x), t = x - i, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)];
    return [0, 1, 2].map(function (k) { return 1000*.5*(2*b[k] + (c[k] - a[k])*t + (2*a[k] - 5*b[k] + 4*c[k] - d[k])*t*t + (3*b[k] - a[k] - 3*c[k] + d[k])*t*t*t); });
}
function project(view, q) {                                    // metres east, north, up -> the frame; the ground curves away below them
    var a = view.heading*Math.PI/180, F = view.width/2/Math.tan(view.hfov*Math.PI/360), e = q[0] - view.x, n = q[1] - view.y, d = e*Math.sin(a) + n*Math.cos(a), r = e*Math.cos(a) - n*Math.sin(a), far = Math.hypot(e, n);
    return {x: view.width/2 + F*r/d, y: view.horizon*view.height - F*(q[2] - view.z - far*far/1.486e7)/d, d: d, far: far, k: F/d};
}
function start(cfg, name, rnd) {
    var t = cfg.tracks[name], long = 0, a = spot(t, 0); for (var i = 1; i <= 40; i++) { var b = spot(t, i/40); long += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; }
    return {name: name, u: t.from ?? 0, long: long, big: rnd() < cfg.big ? 1 : 0, side: between([-1, 1], rnd)*(t.spread ?? 0), up: between([.94, 1.08], rnd), beat: rnd()*10, age: 0, trail: rnd() < .6 ? between([8, 26], rnd) : 0};
}
function step(cfg, list, now, dt, rnd) {                       // now: {hour, from}
    var use = runway(now.from), busy = table(cfg.busy, now.hour);
    Object.keys(cfg.tracks).forEach(function (name) {
        var t = cfg.tracks[name]; if (t.runway && t.runway !== use) return; if (list.length >= cfg.most || rnd() > dt*busy/(t.every*60)) return;
        if (list.some(function (p) { return p.name === name && p.u - (t.from ?? 0) < t.apart*1000/p.long; })) return; list.push(start(cfg, name, rnd));
    });
    list.forEach(function (p) { var t = cfg.tracks[p.name]; p.u += dt*mix(t.speed[0], t.speed[1], p.u)/p.long; p.age += dt; });
    return list.filter(function (p) { return p.u < 1; });
}
function busy(cfg, list, dt, first, rnd) {                     // to look at: one after the other on every track, whatever the wind and the hour
    Object.keys(cfg.tracks).forEach(function (name) {
        var t = cfg.tracks[name]; if (list.some(function (p) { return p.name === name && p.u - (t.from ?? 0) < Math.max(.5, t.apart*1000/p.long); })) return;
        var p = start(cfg, name, rnd); if (first) p.u = t.show + .12*(rnd() - .5); list.push(p);
    });
    list.forEach(function (p) { var t = cfg.tracks[p.name]; p.u += dt*mix(t.speed[0], t.speed[1], p.u)/p.long; p.age += dt; });
    return list.filter(function (p) { return p.u < 1; });
}
// one aeroplane as it is seen: its corners in px from its middle, how much of it the air leaves, whether it flies over the clouds, and whether its landing lights point at us
function seen(cfg, view, p, now) {                             // now: {vis, base, fog}
    var t = cfg.tracks[p.name], q = spot(t, p.u), q2 = spot(t, Math.min(.9999, p.u + .004)), h = Math.atan2(q2[0] - q[0], q2[1] - q[1]); if (p.u > .995) { var q0 = spot(t, p.u - .004); h = Math.atan2(q[0] - q0[0], q[1] - q0[1]); }
    q = [q[0] + Math.cos(h)*p.side*1000, q[1] - Math.sin(h)*p.side*1000, q[2]*p.up]; var P = project(view, q), size = p.big ? 63 : 37, sn = Math.sin(h), cs = Math.cos(h);
    function off(along, right, up) { var o = project(view, [q[0] + sn*along + cs*right, q[1] + cs*along - sn*right, q[2] + up]); return [o.x - P.x, o.y - P.y]; }
    var climb = (q2[2] - q[2])/Math.max(1, Math.hypot(q2[0] - q[0], q2[1] - q[1])), half = size/2, tau = 2.6/now.vis*P.far*Math.min(1, 1200/Math.max(200, q[2]));
    var above = smooth(now.base*.85, now.base*1.15, q[2]);
    var us = Math.atan2(view.x - q[0], view.y - q[1]), turn = Math.abs(((us - h)*180/Math.PI + 540) % 360 - 180);
    return {x: P.x, y: P.y, far: P.far, height: q[2], nose: off(half, 0, half*climb), tail: off(-half, 0, -half*climb), left: off(-size*.06, -size*.48, size*.03), right: off(-size*.06, size*.48, size*.03), fin: off(-half*.98, 0, size*.15 - half*climb),
        air: Math.exp(-tau)*(1 - now.fog), above: above, landing: q[2] < 3200 ? Math.exp(-turn*turn/500) : 0, port: Math.sin(us - h) < 0 ? 1 : 0, astern: turn > 110 ? 1 : 0, dir: [q2[0] - q[0], q2[1] - q[1]], k: P.k, big: p.big};
}
