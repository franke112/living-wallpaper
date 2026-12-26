import QtQuick
import "light.js" as J
import "../../settings/look.js" as K

// The one state of light and weather for every shader of Västra Hamnen. Everything glides: weather in minutes, or at once when time or weather is forced.
// UNITS: all light (sunIll, moonIll, glow ... and every out_ texture) is linear Rec.709 ALREADY MULTIPLIED BY `exposure`: 1.0 is about white on the screen.
// (Half floats cannot hold both midday and midnight.) Something of your own in cd/m2, a lamp for example: multiply it by `exposure`.
QtObject {
    id: l
    required property var rum                                  // the scene, a gemensamt/Rum.qml: nu(), lab, prov
    property var stage: null                                   // a great moment chosen in the menu (Wonders.qml): its own place of the sun and its own weather
    // ---- INTERFACES.md
    property vector3d sunDir: Qt.vector3d(0, -1, .3)           // world: x east, y north, z up; unit length
    property vector3d moonDir: Qt.vector3d(0, 1, -.3)
    property vector3d sunIll                                   // on a surface that faces the sun, at sea level, no clouds in the way (irradiance; diffuse: albedo*sunIll*max(dot(n, sunDir), 0)/PI)
    property vector3d moonIll                                  // the same for the moon
    property real cover: .3                                    // 0..1
    property real cloudBase: 1200                              // m
    property real rain: 0                                      // 0..1 (2 mm/h is .63)
    property real snow: 0                                      // 0..1 (1.2 mm/h is .63)
    property real fog: 0
    property real vis: 35000                                   // m
    readonly property real mist: K.look.air.banks.share*J.smooth(K.look.air.banks.from, K.look.air.banks.whole, vis)      // the share of thick air that lies in banks (fogpic.frag, final.frag): the passes draw the rest, with visHaze
    readonly property real visHaze: vis/(1 - mist)
    property real wind: 5                                      // m/s, mean at 10 m
    property real gust: 7                                      // m/s, peak
    property real windNow: 5                                   // m/s, over the town at this moment
    property vector2d windTo: Qt.vector2d(1, 0)                // where the wind blows to, unit
    property real night: 0                                     // 0 day, 1 when the sun is 12 degrees down
    property real exposure: 5e-5                               // 1/(cd/m2)
    property real wet: 0
    property real snowOnGround: 0
    // ---- more
    property real sunOpen: 1                                   // 0 when the cover lets no sun through at all
    property vector3d sunSoft: sunIll                          // the sun's light on the ground as the cover closes: greyer
    property real sunBlur: 0                                   // and how far its shadows' edges spread, degrees of sun height
    property real sunShare: 1                                  // the share of the sun that gets through the clouds, mean over the place: use sunIll*sunShare without the shadow map
    property vector3d sunTop                                   // sun and moon outside the air
    property vector3d moonTop
    property vector3d skyAmb: Qt.vector3d(.3, .35, .4)         // rough light of the whole sky on a horizontal surface, /PI: for small things that do not read the SH texture
    property vector3d grey                                     // radiance of the underside of a complete cloud cover
    property vector3d fogCol                                   // what everything fades to in fog
    property real fogUp: .1                                   // how much lighter fog is high up (by day), or darker (above the lamps of the town)
    property real blueHour: 0                                  // 0..1, clear or covered: the blue light between the sunset and the night
    property real foggy: 0                                     // 0..1: how much of the haze's colour is fogCol and not the clear sky's
    property vector3d glow                                     // the city's light in the haze at the horizon, and higher up
    property vector3d glowUp
    property vector3d airglow
    property real sunHeight: 20                                // degrees
    property real moonLit: .5                                  // 0..1 of the disc
    property real temp: 8
    property real storm: 0
    property real stratus: 0                                   // 1: an even grey cover
    property real cirrus: 0
    property real cloudThick: 500                              // m
    property real thunder: 0
    property real lampsOn: 0                                   // 0..1 street and harbour lamps
    property real street: 0                                    // 0..1 the lamps along the streets and the walk: as lampsOn, or as chosen in the panel
    readonly property real lampExposure: rum.shows.homes === "on" || rum.shows.lamps === "on" ? Math.max(exposure, K.look.town.chosenLeast) : exposure      // lights chosen to be on in the panel are to be seen by day too
    readonly property real duskLift: 1 + (K.look.town.lampDusk - 1)*(1 - night)      // in the last daylight the lamps need more to be seen: on what they light, in the globes themselves and in the water
    readonly property real anyLamp: Math.max(street, lampsOn)
    readonly property vector2d lit: anyLamp > 0 ? Qt.vector2d(street/anyLamp, lampsOn/anyLamp) : Qt.vector2d(1, 1)      // of anyLamp: the lamps near us, and those on the other side of the water
    property bool turning: false                               // the panel has just put lights on or out: the town is drawn more often for a moment
    property vector4d windowsReal; property real towerReal: 0
    property vector4d windowsOn                                // share of the windows that are lit: home, office, stairs, shop
    property real towerOn: 0
    property real hour: 12; property real minutes: 0      // of the clock, for the lamps in the flats
    property real time: 0                                      // s, wraps at 1800 (all waves have a whole number of turns in it)
    property vector3d gustDrift                                // turns of the three gust scales; gust.glsl
    property vector2d foamDrift: Qt.vector2d(0, 0)             // m, how far foam and other things that lie on the water have drifted; wraps at 24
    property vector2d cloudDrift                               // m, wraps at 32768 in both directions
    readonly property real cloudSpeed: wind*K.look.clouds.speedFactor + K.look.clouds.speedPlus      // m/s
    readonly property real cloudEvolve: K.look.clouds.evolve/4096                                       // of cloudAge, 1/s
    property real cloudAge: 0                                  // 0..1, the clouds' slow change of shape
    property real leaves: 0                                    // 0 bare trees, 1 leaves
    property real grass: 0                                     // 0 the brown grass of winter, 1 green
    property vector3d season                                   // new leaves, autumn colours, grass that goes yellow: 0..1 each
    readonly property real sunLow: J.smooth(16, 5, sunHeight)*J.smooth(-1, 1.5, sunHeight)      // the last hour of light, and the first
    property real fetch: 20000                                 // m of open water to windward
    property var now: null                                     // light.js heavens(): azimuths and heights in degrees, moon phase, the place's axes
    signal jumped()                                            // time or weather was forced (or the first data came): draw everything again at once

    property var aim: null                                     // the weather to glide to
    property var w: null                                       // the weather shown
    property bool jump: true
    property bool forced: false                                // time or weather was forced within the latest 800 ms: everything starts anew, the ground too
    property bool keep: false                                  // the ground is known (snow, wet): a jump after a pause leaves it as it is
    property real rest: 0
    property double seen: 0                                    // the clock at the latest beat, and at the latest return after a pause
    property double back: 0
    property var drift: [0, 0, 0]
    property real from: 240
    property Connections kopplingar: Connections {
        target: l.rum
        function onTvingad() { l.forced = true; l.back = l.rum.nu(); l.jump = true; l.take(); }
        function onLabChanged() { if (Math.abs(l.rum.nu() - l.back) < 800) l.jump = true; l.take(); }     // still black: the fresh weather needs no glide either
        function onBild(dt) { l.step(dt); }
    }
    Component.onCompleted: take()
    function take() {
        const real_ = rum.lab.vader ?? ({}), v = stage ? Object.assign({temp: real_.temp ?? 8}, stage.weather) : real_; if (jump && v.temp === undefined && w) return;                   // forced: the new weather comes with the answer
        aim = J.weather(v, stage ? ({}) : rum.prov ?? ({}), rum.nu());
        if (jump || !w) { const s = rum.nu()/1000; cloudDrift = Qt.vector2d(s*7.3 % 32768, s*3.1 % 32768); cloudAge = s*cloudEvolve % 1;                // another sky every time it starts
            w = Object.assign({}, aim); from = aim.from; if (!keep || forced) { wet = Math.max(aim.rain > 0 ? 1 : 0, aim.fog*.4); snowOnGround = aim.snow > 0 && aim.temp < 1.5 ? 1 : 0; }
            jump = v.temp === undefined; keep = !jump; update(0); jumped(); }
    }
    function restage() { jump = true; keep = true; take(); }   // the ground stays as it is, or a winter's snow would be gone
    function step(dt) {
        if (!w) return;
        const ms = rum.nu(); if (forced && Math.abs(ms - back) > 800) forced = false;
        const gap = seen && !forced ? Math.abs(ms - seen)/1e3 : 0; seen = ms;
        if (gap > 60) { back = ms; ground(gap/2); jump = true; take(); ground(gap/2); }                  // covered or locked for a while: the light is right at once, not a noon exposure at night, and the ground has had its time
        rest += dt; if (rest >= 1) { update(rest); rest = 0; }
        chosen(dt); time = (time + dt) % 1800;
        const G = K.look.sea.gustLengths, to = [windTo.x, windTo.y], v = Math.max(1.5, wind);
        for (let i = 0; i < 3; i++) drift[i] = (drift[i] + v*[1, 1.12, .9][i]*dt/G[i]) % 256;
        gustDrift = Qt.vector3d(drift[0], drift[1], drift[2]);
        const fm = .03*wind*dt; foamDrift = Qt.vector2d((foamDrift.x + to[0]*fm + 24) % 24, (foamDrift.y + to[1]*fm + 24) % 24);
        const s = cloudSpeed*dt, wrap = x => ((x % 32768) + 32768) % 32768;
        cloudDrift = Qt.vector2d(wrap(cloudDrift.x + to[0]*s), wrap(cloudDrift.y + to[1]*s));
        cloudAge = (cloudAge + dt*cloudEvolve) % 1;
        const g = J.gustAt(K.look.place.gustX, K.look.place.gustY, to, drift);
        windNow = Math.max(.15*wind, wind + (gust - wind)*g);
    }
    function chosen(dt) {                                      // the lights as they are now, or all of them out or lit (the panel): one window after another
        const k = 1 - Math.exp(-dt/1.6), h = rum.shows.homes, l = rum.shows.lamps, all = h === "on" ? 1 : 0, own = h === "on" || h === "off", W = own ? Qt.vector4d(all, all, all, all) : windowsReal, near = (a, b) => Math.abs(b - a) < .002 ? b : a + (b - a)*k;
        windowsOn = Qt.vector4d(near(windowsOn.x, W.x), near(windowsOn.y, W.y), near(windowsOn.z, W.z), near(windowsOn.w, W.w)); towerOn = near(towerOn, own ? all : towerReal);
        const S = l === "on" ? 1 : l === "off" ? 0 : lampsOn; street = near(street, S); turning = Math.abs(street - S) + Math.abs(windowsOn.x - W.x) + Math.abs(windowsOn.z - W.z) > .02;
    }
    function vec(a, k) { return Qt.vector3d(a[0]*k, a[1]*k, a[2]*k); }
    function update(dt) {
        const g = K.look.glide, a = aim, k = dt ? 1 - Math.exp(-dt/g.weather) : 1, kw = dt ? 1 - Math.exp(-dt/g.wind) : 1;
        for (const n in a) if (typeof a[n] === "number" && n !== "from" && n !== "vis") w[n] += (a[n] - w[n])*(n === "wind" || n === "gust" ? kw : k);
        w.vis = 1/(1/w.vis + (1/a.vis - 1/w.vis)*k);
        from += ((((a.from - from) % 360) + 540) % 360 - 180)*kw;
        const ms = rum.nu(), h = stage ? J.staged(J.heavens(ms, rum.ort), stage, Date.now()) : J.heavens(ms, rum.ort), L = K.look.light, sh = h.sun.h;
        now = h; sunHeight = sh; sunDir = vec(h.sun.v, 1); moonDir = vec(h.moon.v, 1); moonLit = h.lit;
        const lid = J.smooth(.05, .45, w.fog)*J.smooth(8, -2, sh);                                          // by day the sun shines through fog; when it goes down fog is a lid like a covered sky, and no blue gets through
        cover = Math.max(w.cover, .95*lid); cloudBase = w.cloudBase; cloudThick = w.cloudThick; rain = w.rain; snow = w.snow; fog = w.fog; vis = w.vis; wind = w.wind; gust = w.gust; temp = w.temp; storm = w.storm; stratus = Math.max(w.stratus, lid); cirrus = w.cirrus; thunder = w.thunder;
        windTo = Qt.vector2d(-Math.sin(from*J.R), -Math.cos(from*J.R)); fetch = J.fetch(from);
        night = 1 - J.smooth(-12, -1, sh);
        const Tm = J.through(h.moon.v[2], vis), moonlight = h.moonLux*Math.max(0, h.moon.v[2])*Tm[1], e = J.exposure(sh, h.sun.az, w, moonlight)*(stage && stage.expose || 1);
        exposure = dt ? exposure*Math.pow(e/exposure, 1 - Math.exp(-dt/g.exposure)) : e;
        const Ts = J.through(h.sun.v[2], vis), up = J.smooth(-1.1, .1, sh);                                  // the disc sinks below the horizon in two minutes
        sunTop = vec(L.sunColour, L.sunLux*exposure); moonTop = vec(L.moonColour, h.moonLux*exposure);
        sunIll = vec(Ts.map((x, i) => x*L.sunColour[i]), L.sunLux*exposure*up);
        moonIll = vec(Tm.map((x, i) => x*L.moonColour[i]), h.moonLux*exposure*J.smooth(-1, 1, h.moon.h));
        { const C = K.look.clouds, s = J.smooth(C.sunSoft[0], C.sunSoft[1], cover), Y = sunIll.x*.2126 + sunIll.y*.7152 + sunIll.z*.0722, m = (x, i) => J.mix(x, Y*C.underside[i], s*.8); sunOpen = 1 - J.smooth(C.sunShut[0], C.sunShut[1], cover); sunBlur = s*C.softEdge; sunSoft = Qt.vector3d(m(sunIll.x, 0), m(sunIll.y, 1), m(sunIll.z, 2)); }
        sunShare = Math.pow(1 - J.smooth(.15, .93, cover), 1.2)*(1 - fog);
        const light = J.lux(sh)*(1 - L.cloudDims*Math.pow(cover, 2.5)), amb = (light*J.mix(.28, .9, cover)*(sh > 3 ? 1 : J.mix(3, 1, J.smooth(-2, 3, sh))) + .02)*exposure/Math.PI, bl = 1 - cover;
        const B = K.look.air.blueHour, sz = h.sun.v[2]; blueHour = J.smooth(B.from, B.full, sz)*J.smooth(B.gone, B.until, sz);
        const bh = i => J.mix(1, B.land[i], blueHour);
        skyAmb = Qt.vector3d(amb*(.94 - .30*bl)*bh(0), amb*(1 - .04*bl)*bh(1), amb*(1.05 + .45*bl)*bh(2));
        const d = new Date(ms + rum.shift), E = J.evening(d, light); lampsOn = dt ? lampsOn + (E.lamps - lampsOn)*(1 - Math.exp(-dt/20)) : E.lamps;
        const A = K.look.air, U = K.look.clouds.underside, full = J.lux(sh)*(1 - L.cloudDims)*exposure/Math.PI*(1 - A.snowSky*Math.max(w.snow, snowOnGround*J.smooth(.6, 1, cover))), tw = J.smooth(-1, -7, sh), up2 = lampsOn*exposure*(1 + 1.6*cover);
        grey = Qt.vector3d(full*(U[0] - .22*tw) + A.cityGlowUp[0]*up2, full*U[1] + A.cityGlowUp[1]*up2, full*(U[2] + .30*tw) + A.cityGlowUp[2]*up2);
        foggy = J.smooth(12000, 2500, vis); fogUp = J.mix(.14, -.45, lampsOn); fogCol = grey.times(.96 - .16*lampsOn).plus(vec(A.cityGlow, lampsOn*exposure*A.fogGlow)).plus(sunIll.times(.035*(1 - cover))).times(1 - (1 - A.stormHaze)*storm);
        glow = vec(A.cityGlow, lampsOn*exposure); glowUp = vec(A.cityGlowUp, lampsOn*exposure); airglow = vec(A.nightSky, exposure*night);
        const Y = J.dayOfYear(d, rum.ort), S = K.look.town.seasons, share = V => J.smooth(V[0], V[1], Y)*(1 - J.smooth(V[2], V[3], Y)); leaves = share(S.leaves); grass = share(S.grass); season = Qt.vector3d(share(S.fresh), share(S.turned), share(S.yellowing));
        hour = d.getHours() + d.getMinutes()/60; minutes = ms/6e4 % 65536; windowsReal = Qt.vector4d(E.home, E.office, E.stairs, E.shop); towerReal = E.tower; if (!dt) chosen(1e9);
        if (dt) ground(dt);
    }
    function ground(dt) {                                      // rain wets it, wind and time dry it; snow lies until it is milder than half a degree
        const g = K.look.glide, wetTo = w.rain > .02 ? 1 : w.fog*.4; wet += (wetTo - wet)*(1 - Math.exp(-dt/(wetTo > wet ? g.wetUp : g.wetDown)));
        const lies = w.snow > .02 && w.temp < 1.5; if (lies) snowOnGround = Math.min(1, snowOnGround + dt*w.snow/g.snowUp); else if (w.temp > .5) snowOnGround = Math.max(0, snowOnGround - dt*(w.temp - .5)/g.snowDown);
    }
}
