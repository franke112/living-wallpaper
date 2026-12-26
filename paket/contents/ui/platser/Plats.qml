import QtQuick
import "../gemensamt"
import "../gemensamt/himlen.js" as H
import "../hamnen"
import "../hamnen/light.js" as J
import "../../settings/look.js" as K
import "../../settings/view.js" as V
import "../../settings/places.js" as Ps

// Another place than Västra Hamnen (settings/places.js), in the light, weather and hour of that place: the same air, sky, clouds, rain and great moments (ui/hamnen), and a land of its own. docs/RENDERING.md.
//   Light -> Sky, Clouds -> Land (a desert) or Photo (a city that is shown as it was photographed) -> place.frag
Rum {
    id: rum
    required property string var_                                                       // its name
    readonly property var place: Ps.places[var_]                                        // whoever loads this has called Ps.use(var_) before: everything below reads view.js and look.js
    skies: place.skies
    stages: place.stages ?? null
    ort: ({namn: var_, lat: place.lat, lon: place.lon})
    readonly property var ordning: [""]
    property alias light: light                                                          // names for what is made in a Component, where `light: light` would mean itself
    readonly property alias sky_: sky
    readonly property var rum_: rum
    readonly property alias clouds_: clouds
    readonly property alias wonders_: wonders
    readonly property vector4d cam: sky.cam
    readonly property bool desert: place.kind === "desert"
    readonly property bool photo: place.kind === "photo"                                  // a city that is shown as it was photographed
    readonly property alias fx_: fx
    readonly property real zoom: Math.max(width/3840, height/2160)
    readonly property real fine: { const f = zoom*dpr; return f > .99 ? 1 : Math.max(.25, f); }
    readonly property vector4d fit: { const fx = width/3840/zoom, fy = height/2160/zoom; return Qt.vector4d(fx, fy, .5 - .5*fx, 1 - fy); }
    readonly property var land: landL.item
    function laser() { return !!land && land.loading || starry && [mwA, mwB, starM].some(i => i.status === Image.Loading); }
    dag: 1 - light.night
    klocka.plain: true
    klocka.behind: picture
    klocka.there: ({name: place.name, shift: shift})
    shift: Ps.shift(place, Math.floor((minut + 0)/60)*36e5)
    function taEmot(d) {                                                                // only the weather of this place, never of another
        if (d.force !== undefined) tvinga(d.force);
        if (d.vader === undefined || d.ort?.namn !== var_) return;
        lab = d.vader.temp === undefined && lab.vader?.temp !== undefined ? Object.assign({}, d, {vader: lab.vader}) : d;
    }
    function off(name) { return !!mode.off && (" " + mode.off + " ").includes(" " + name + " "); }
    function nu() { return wonders.stage ? wonders.clock() : Date.now() + forskjut; }
    fps: wonders.rush || wonders.thunder ? Math.max(mode.fps, 40) : light.rain > .4 || desert ? Math.max(mode.fps, 30) : mode.fps
    Light { id: light; rum: rum; stage: wonders.stage; onJumped: Qt.callLater(rum.all) }
    function all() { sky.all(); clouds.all(); if (land) land.refresh(); starWait = 1e9; settle = 3; }
    onWidthChanged: Qt.callLater(picture.scheduleUpdate)
    onHeightChanged: Qt.callLater(picture.scheduleUpdate)
    function pass(name) { return ({clear: sky.clear, dome: sky.dome, low: sky.low, land: land?.out_, stars: starP, drift: driftP})[name]; }      // tests
    property int settle: 0
    property real starWait: 1e9
    property real starTurn: 0
    readonly property bool starry: light.sunHeight < -5
    readonly property real blowing: desert ? Math.min(1.25, Math.max(place.desert.least, J.smooth(2, 11, light.wind)*1.1))*(1 - .85*Math.min(1, light.wet*1.2))*place.desert.blow : 0      // wet sand lies still
    property real gone: 0
    onBild: dt => {
        if (settle > 0 && --settle === 0) { if (land) land.refresh(); sky.all(); }
        if (!off("wonders")) wonders.beat(dt); if (!off("sky")) sky.beat(dt); if (!off("clouds")) clouds.beat(dt); if (land && !off("town")) land.beat(dt);
        if (blowing > .01 && !off("drift")) { gone = (gone + dt*(4 + .55*Math.max(4, light.windNow))) % 256; driftP.scheduleUpdate(); }
        if (starry && !off("stars")) { starWait += dt; if (starWait > 30) { starWait = 0; starFx.aim(); starP.scheduleUpdate(); } } starTurn = starWait < 1e8 ? starWait*7.292e-5 : 0;
        fx.time = light.time; if (!off("final")) picture.scheduleUpdate();
    }
    // When does the brightest part of the Milky Way stand in the picture? Tried through one turn of the sky.
    function starriest(ms) {
        const band = [[266.4, -29, 1.3], [277, -14, .9], [255, -42, .8], [292, 12, .45], [240, -52, .7], [306, 38, .5], [200, -63, .8], [160, -59, .6], [15, 61, .3], [100, 5, .3]], D = Math.PI/180; let best = -1, at = ms;
        for (let i = 0; i < 96; i++) { const t = ms + i*9e5, p = H.plats(H.dagar(t), place.lat, place.lon); let s = 0;
            for (const b of band) { const v = [Math.cos(b[1]*D)*Math.cos(b[0]*D), Math.cos(b[1]*D)*Math.sin(b[0]*D), Math.sin(b[1]*D)], dot = a => a[0]*v[0] + a[1]*v[1] + a[2]*v[2], u = dot(p.u), a = Math.atan2(dot(p.o), dot(p.n)) - sky.cam.y, x = Math.cos(a)*Math.sqrt(1 - u*u), y = Math.sin(a)*Math.sqrt(1 - u*u); if (x < .2) continue;
                s += b[2]*J.smooth(.05, .30, u/x)*J.smooth(.80, .45, u/x)*J.smooth(.75, .30, Math.abs(y/x)); }
            if (s > best) { best = s; at = t; } }
        return at;
    }
    readonly property url maps: Qt.resolvedUrl("../../assets/maps/")
    Item {
        transform: Scale { xScale: .0004; yScale: .0004 }
        Sky { id: sky; light: light; mode: rum.mode; clouds: clouds; wonders: wonders; moonMap: moonI.status === Image.Ready ? moonI : none }
        Clouds { id: clouds; tele: Math.min(1, rum.place.view.hfov/51); light: light; mode: rum.mode; sky: sky }
        Loader { id: landL; sourceComponent: rum.desert ? cLand : cPhoto }
        Component { id: cLand; Land { light: rum.light; mode: rum.mode; sky: rum.sky_; place: rum.place } }
        Component { id: cPhoto; Photo { light: rum.light; mode: rum.mode; sky: rum.sky_; shows: rum.shows; place: rum.place; show: rum.fx_; nothing: none } }
        Fx {
            id: driftFx; name: "drift"; width: 1920; height: Math.round(rum.place.land.rect[3]/2); readonly property var g: rum.place.desert ?? ({sand: [0, 0, 0], wind: 0}); readonly property real to: g.wind*Math.PI/180
            property var shapeT: rum.land ? rum.land.shape : none; property var lookT: rum.land?.look ?? none; property var plumeT: rum.land?.plume ?? none; property var cnoise: clouds.noise; property var landT: rum.land ? rum.land.out_ : none; property var farT: rum.land?.far ?? none
            property real gone: rum.gone; property real much: rum.blowing; property real time: light.time; property real vis: light.vis; property vector4d rect: rum.land ? rum.land.rect : Qt.vector4d(0, 0, 1, 1); property vector4d cam: sky.cam; property vector2d windTo: Qt.vector2d(Math.sin(to), Math.cos(to)); property real blow: 1; property real night: light.night
            property vector3d sunDir: rum.land?.dir ?? light.sunDir; property real shade: light.sunShare; property vector3d sunIll: rum.land?.ill ?? light.sunIll; property real way: Math.sin(to - sky.cam.y) > 0 ? 1 : -1; property vector3d skyAmb: light.skyAmb; property real haze: 0; property vector3d sand: Qt.vector3d(g.sand[0], g.sand[1], g.sand[2])
        }
        Pass { id: driftP; w: rum.desert ? 1920 : 4; h: rum.desert ? driftFx.height : 4; sourceItem: driftFx }
        Fx {
            id: starFx; width: 3840; height: 1476; name: "starsky"; readonly property var g: rum.place.stars; property real limit: g.limit; property real gain: g.gain; property vector4d cam: sky.cam; property vector4d part: sky.part; property vector3d hx; property vector3d hy; property vector3d hz; property real river: g.river; property real dust: g.dust
            property var strong: starA; property var weak: starB; property var milky: starM; property var bandA: mwA; property var bandB: mwB; property vector2d tile: Qt.vector2d(first, (first + 1) % 4); property int first: 0
            function aim() {
                const ms = wonders.mood === "stars" ? rum.starriest(rum.nu()) : rum.nu(), P = H.plats(H.dagar(ms), rum.place.lat, rum.place.lon), a = sky.cam.y, s = Math.sin(a), c = Math.cos(a), v = f => Qt.vector3d(f(0), f(1), f(2));
                hz = v(i => P.o[i]*s + P.n[i]*c); hx = v(i => P.o[i]*c - P.n[i]*s); hy = v(i => P.u[i]);
                const n = [0, 0, 0, 0], g = (d, x, y, z) => d.x*x + d.y*y + d.z*z;                      // which pieces of the Milky Way's band are in the view: two that lie side by side are enough
                for (let x = -.65; x < .7; x += .13) for (let y = 0; y < .46; y += .09) { const d = hz.plus(hx.times(x)).plus(hy.times(y)).normalized(), b = Math.asin(g(d, -.8676661, -.1980764, .4559838))*180/Math.PI; if (Math.abs(b) < 20) n[Math.floor((.5 - Math.atan2(g(d, .4941094, -.4448296, .7469822), g(d, -.0548756, -.8734371, -.4838350))/(2*Math.PI))*4) & 3]++; }
                let best = first; for (let i = 0; i < 4; i++) if (n[i] + n[(i + 1) % 4] > n[best] + n[(best + 1) % 4]) best = i; first = best;
            }
        }
        Pass { id: starP; w: rum.starry ? 3840 : 4; h: rum.starry ? 1476 : 4; sourceItem: starFx }
        Image { id: starA; visible: false; smooth: false; asynchronous: true; source: maps + "stjarnor-starka.png"; onStatusChanged: rum.starWait = 1e9 }
        Image { id: starB; visible: false; smooth: false; asynchronous: true; source: maps + "stjarnor-svaga.png"; onStatusChanged: rum.starWait = 1e9 }
        Image { id: starM; visible: false; smooth: true; asynchronous: true; source: maps + "vintergatan.jpg"; onStatusChanged: rum.starWait = 1e9 }
        component Band: Image { property int part; visible: false; smooth: true; asynchronous: true; cache: false; retainWhileLoading: true; source: rum.starry ? rum.maps + "milky-" + part + ".jpg" : ""; onStatusChanged: rum.starWait = 1e9 }
        Band { id: mwA; part: starFx.first }
        Band { id: mwB; part: (starFx.first + 1) % 4 }
        Image { id: moonI; visible: false; smooth: true; mipmap: true; asynchronous: true; sourceSize: Qt.size(1024, 512); source: rum.starry || light.moonDir.z > -.03 ? maps + "manen.jpg" : "" }
        Item { id: nothing; width: 1; height: 1 }
        Pass { id: none; w: 1; h: 1; sourceItem: nothing; Component.onCompleted: scheduleUpdate() }
        QtObject { id: nil; readonly property vector4d rect: Qt.vector4d(-9, -9, 1, 1); readonly property var shape: none; readonly property var out_: none; readonly property var albedo: none; readonly property var lamp: none }      // where Västra Hamnen has a bridge
    }
    property real pixels: 0
    ShaderEffectSource { id: picture; anchors.fill: parent; sourceItem: fx; live: false; smooth: true; textureSize: rum.pixels ? Qt.size(width*rum.pixels, height*rum.pixels) : Qt.size(0, 0) }
    Fx {
        id: fx; width: rum.width; height: rum.height; name: "place"
        readonly property var f: K.look.film
        property real photo: !rum.photo ? 0 : rum.place.city.lake ? 2 : 1; property real rough: Math.min(1, .30 + .075*light.windNow); property real frozen: rum.land?.season === "w" ? 1 : 0; property real glitter: rum.photo ? .2*light.lampsOn : 0; property real early: rum.land?.early ?? 0; property vector4d fit: rum.fit; property vector4d cam: sky.cam; property vector4d part: sky.part; property vector4d skyPart: sky.part; property vector4d rLand: rum.land ? rum.land.rect : Qt.vector4d(0, 0, 1, 1)
        property vector4d curve: Qt.vector4d(f.toe + (f.toeNight - f.toe)*light.night, f.shoulder, f.white, f.saturation)
        property vector4d colour: { const v = Math.max(wonders.vivid, rum.desert ? 1 : 0), k = (a, b) => a + (b - a)*v; return Qt.vector4d(k(f.warmKnee + (f.warmKneeNight - f.warmKnee)*light.night, .97), k(f.warmRoom + (f.warmRoomNight - f.warmRoom)*light.night, .04), k(f.coolKnee, .97), k(f.coolRoom, .04)); }
        property vector2d land: Qt.vector2d(f.landKnee, f.landRoom)
        property vector3d balance: { const t = i => J.table(f.balanceHeight, f.balance[i], light.sunHeight), k = (1 - light.cover*light.cover)*(1 - wonders.burning), m = x => 1 + (x - 1)*k; return Qt.vector3d(m(t(0)), 1, m(t(1))); }
        property vector4d slotA: clouds.slotA; property vector4d slotB: clouds.slotB; property vector4d slotK: clouds.slotK; property vector4d live: clouds.live
        property real base: light.cloudBase; property vector2d drift: light.cloudDrift; property vector2d camXY: Qt.vector2d(V.view.x, V.view.y)
        property vector3d sunDir: light.sunDir; property real shareSun: light.sunIll.y > .001 ? 1 : 0; property vector3d sunIll: light.sunIll; property real discOn: light.sunDir.z > -.02 ? (1 - light.fog)*(1 - light.stratus) : 0
        property real foggy: light.foggy; property real fogUp: light.fogUp; property real storm: light.storm; property vector3d fogCol: light.fogCol; property real fogBeta: light.foggy > 0 ? 3.912/light.vis : 0
        property vector3d moonDir: light.moonDir; property real moonOn: light.moonDir.z > -.01 && moonI.status === Image.Ready ? 1 : 0; property vector3d moonIll: light.moonIll; property real moonR: .0050
        readonly property var mm: { const v = light.moonDir, l = Math.max(1e-4, Math.hypot(v.x, v.y)); return {x: Qt.vector3d(v.y/l, -v.x/l, 0), y: Qt.vector3d(-v.z*v.x/l, -v.z*v.y/l, l)}; }
        property vector4d moonTurn: { const N = pole, a = Math.atan2(N.dotProduct(mm.x), N.dotProduct(mm.y)); return Qt.vector4d(Math.cos(a), -Math.sin(a), Math.min(1.6e4, 2.6/Math.max(1e-9, light.moonIll.y)), 0); }
        property vector3d moonSun: Qt.vector3d(light.sunDir.dotProduct(mm.x), light.sunDir.dotProduct(mm.y), -light.sunDir.dotProduct(light.moonDir))
        property vector3d pole: Qt.vector3d(0, Math.cos(rum.place.lat*Math.PI/180), Math.sin(rum.place.lat*Math.PI/180))
        property real starTurn: rum.starTurn; property real starsOn: rum.starry && rum.starWait < 1e8 ? Math.min(1, Math.max(0, (-5 - light.sunHeight)/9))*J.smooth(5000, 14000, light.vis)*(1 - .72*Math.min(1, light.moonLit*Math.max(0, light.moonDir.z)*2.2)) : 0      // a full moon drowns the faint ones
        property vector4d flash: wonders.flash; property vector4d flashAt: { const a = light.skyAmb; return Qt.vector4d(wonders.flashAt.x, wonders.flashAt.y, .8*(a.x + a.y + a.z)/3 + .010, 0); }
        property real seed: 0; property real time: 0; property real dith: f.dither; property real blowing: rum.blowing > .01 ? 1 : 0; property real scaleD: rum.place.land.scale; property real bloom: rum.desert ? 0 : rum.place.city.bloom*light.lampsOn*light.night*(1 + (rum.place.city.wet ?? 1)*(2.2*light.mist + 1.2*light.foggy + .6*light.rain))
        property var redT: rum.land?.red ?? none
        property vector3d pulse: { const l = light, k = rum.desert || l.lampsOn < .01 ? 0 : rum.place.city.red*l.lampsOn*Math.exp(-Math.min(6, 9000/l.vis)), b = u => { const x = (time/1.5 + u) % 1; return k*(.10 + .90*J.smooth(0, .22, x)*J.smooth(.72, .42, x)); }; return Qt.vector3d(b(0), b(.41), b(.73)); }      // the lamps that warn aeroplanes, each building in its own time
        property real heat: rum.desert ? rum.place.desert.heat*J.smooth(18, 45, light.sunHeight)*(1 - light.cover*light.cover)*J.smooth(12, 30, light.temp) : 0
        property vector3d sunTint: { const s = light.sunSoft, a = light.skyAmb, Y = v => Math.max(1e-6, v.x*.3 + v.y*.6 + v.z*.1), k = Y(a)/Y(s); return Qt.vector3d(s.x/a.x*k, s.y/a.y*k, s.z/a.z*k); }
        property var clearT: sky.clear; property var cnoise: clouds.noise; property var cloudA: clouds.keyA; property var cloudB: clouds.keyB; property var landT: rum.land ? rum.land.out_ : none; property var landS: rum.land ? rum.land.shape : none; property var driftT: rum.desert ? driftP : none; property var starT: starP; property var shadeT: clouds.shade; property var haloT: rum.land?.halo ?? none; property vector4d around: rum.land?.around ?? Qt.vector4d(0, -9, 1, 1)
    }
    property string turning: "-"
    function turnTo(to) {
        if (turning !== "-") { turning = to; return; } if (!aktiv || width < 1 || was.opacity > 0) { wonders.turn(to); light.restage(); return; }
        turning = to; was.opacity = 1; was.scheduleUpdate(); late.restart();
    }
    function turned() { if (turning === "-") return; const to = turning; turning = "-"; late.stop(); wonders.turn(to); light.restage(); fade.restart(); }
    Timer { id: late; interval: 1500; onTriggered: rum.turned() }
    ShaderEffectSource { id: was; anchors.fill: parent; z: 50; opacity: 0; visible: opacity > 0; sourceItem: visible ? picture : null; live: false; onScheduledUpdateCompleted: Qt.callLater(rum.turned) }
    SequentialAnimation { id: fade; PauseAnimation { duration: 450 } NumberAnimation { target: was; property: "opacity"; to: 0; duration: 1600; easing.type: Easing.InOutSine } }
    Item { anchors.fill: parent
        Loader { anchors.fill: parent; active: !!rum.place.caravan && !!rum.land; sourceComponent: Component { Caravan { rum: rum_; light: rum_.light; look: fx; land: rum_.land } } }
        Loader { anchors.fill: parent; active: !!rum.place.smoke && !!rum.land; sourceComponent: Component { Smoke { rum: rum_; light: rum_.light } } }
        Loader { anchors.fill: parent; active: !!rum.place.planes && !!rum.land; sourceComponent: Component { Planes { rum: rum_; light: rum_.light; town: rum_.land; bridge: nil; sky: rum_.sky_; clouds: rum_.clouds_; cfg: rum_.place.planes } } }
        Wonders { id: wonders; rum: rum; light: light; sky: sky; clouds: clouds; town: rum.land ?? nil; bridge: nil; mode: rum.mode; onChange: to => rum.turnTo(to) }
        Fall { rum: rum; light: light; mode: rum.mode; behind: picture; noise: clouds.noise; flash: wonders.flash; near: rum.place.kind === "photo" ? [.19, .22, .29] : null }
    }
}
