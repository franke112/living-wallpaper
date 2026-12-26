import QtQuick
import "../gemensamt"
import "../gemensamt/himlen.js" as H
import "light.js" as J
import "../../settings/look.js" as K
import "../../settings/view.js" as V
import "../../assets/hamnen/meta.js" as M
import "../../assets/hamnen/lights.js" as Lit

// Västra Hamnen: the view over the water to the Turning Torso and the bridge, in the light and weather of now. docs/RENDERING.md. Here the passes are put together:
//   Light.qml -> Sky, Clouds -> six Towns (three layers, three mirrored) -> Water -> final.frag. Nothing is drawn unless a pass asks for it.
Rum {
    id: rum
    readonly property var ordning: [""]
    property alias light: light                                                         // for everything that moves in the picture: gemensam ljus- och vindkälla
    readonly property vector4d cam: sky.cam
    // the 3840x2160 picture covers the whole screen; on another shape of screen something is cut at the top or at the sides
    readonly property real zoom: Math.max(width/3840, height/2160)
    readonly property real fine: { const f = zoom*dpr; return f > .99 ? 1 : Math.max(.25, f); }      // 1 on a 4K screen, .5 on 1920x1080: no pass needs more points than the screen can show
    readonly property vector4d fit: { const fx = width/3840/zoom, fy = height/2160/zoom; return Qt.vector4d(fx, fy, .5 - .5*fx, 1 - fy); }
    function laser() { return towns.some(t => t.loading); }
    readonly property var towns: [far, bridge, town, farM, bridgeM, townM]
    dag: 1 - light.night
    klocka.plain: true                                                                  // the scene is the weather: no globe with a second tower in it
    klocka.behind: picture
    function off(name) { return !!mode.off && (" " + mode.off + " ").includes(" " + name + " "); }

    function nu() { return wonders.stage ? wonders.clock() : Date.now() + forskjut; }    // a great moment that was chosen has an hour of its own; the clock on the wall (minut) is always the real one
    fps: wonders.rush || wonders.thunder ? Math.max(mode.fps, 40) : light.rain > .4 ? Math.max(mode.fps, 32) : mode.fps                               // a bolt or a rocket is over in a second
    Light { id: light; rum: rum; stage: wonders.stage; onJumped: Qt.callLater(rum.all) }
    function all() { sky.all(); clouds.all(); for (const t of towns) t.refresh(); starWait = 1e9; settle = 3; }
    function mirrors() { if (!off("mirror")) water.mirrors(); }
    onWidthChanged: Qt.callLater(picture.scheduleUpdate)
    onHeightChanged: Qt.callLater(picture.scheduleUpdate)
    function pass(name) { return ({airT: sky.airT, skyS: sky.skyS, skyM: sky.skyM, clear: sky.clear, dome: sky.dome, sh: sky.sh, low: sky.low, noise: clouds.noise, shade: clouds.shade, far: far.out_, bridge: bridge.out_, town: town.out_, townM: townM.out_, sea: water.out_, waves: water.waves, mir: water.mir, stars: starP})[name]; }      // tests
    property int settle: 0                                                              // some passes need the pictures of the passes before them: once more after a jump
    property real starWait: 1e9
    property real starTurn: 0
    readonly property bool halos: light.mist > 0 && light.lampsOn > .01
    onHalosChanged: Qt.callLater(lampP.scheduleUpdate)
    readonly property bool starry: light.sunHeight < -5
    onBild: dt => {
        if (settle > 0 && --settle === 0) { for (const t of towns) t.refresh(); sky.all(); }
        if (!off("wonders")) wonders.beat(dt);
        if (!off("sky")) sky.beat(dt);
        if (!off("clouds")) clouds.beat(dt);
        if (!off("town")) for (const t of towns) if (!t.mirrored || !off("mirror")) t.beat(dt);
        if (!off("water")) water.beat(dt);
        if (light.mist > 0) fogP.scheduleUpdate();
        if (starry && !off("stars")) { starWait += dt; if (starWait > 30) { starWait = 0; starFx.aim(); starP.scheduleUpdate(); } } starTurn = starWait < 1e8 ? starWait*7.292e-5 : 0;
        fx.time = light.time; if (!off("final")) picture.scheduleUpdate();
    }
    Item {                                                                              // the passes: drawn as specks behind the picture, so that each piece is made in the frame it was asked for
        transform: Scale { xScale: .0004; yScale: .0004 }
        Sky { id: sky; light: light; mode: rum.mode; clouds: clouds; wonders: wonders; moonMap: moonI.status === Image.Ready ? moonI : none }
        Clouds { id: clouds; light: light; mode: rum.mode; sky: sky }
        Town { id: far; picture: "far"; light: light; mode: rum.mode; sky: sky }
        Town { id: bridge; picture: "bridge"; light: light; mode: rum.mode; sky: sky }
        TownMix { id: town; picture: "town"; light: light; mode: rum.mode; sky: sky; onDrawn: { water.solids(); if (rum.halos) lampP.scheduleUpdate(); } }
        Town { id: farM; picture: "far-m"; light: light; mode: rum.mode; sky: sky; onDrawn: rum.mirrors() }
        Town { id: bridgeM; picture: "bridge-m"; light: light; mode: rum.mode; sky: sky; onDrawn: rum.mirrors() }
        TownMix { id: townM; picture: "town-m"; light: light; mode: rum.mode; sky: sky; onDrawn: rum.mirrors() }
        Water { id: water; light: light; mode: rum.mode; flash: wonders.flash; fine: rum.fine; sky: sky; clouds: clouds; farM: farM; bridgeM: bridgeM; townM: townM; town: town }
        Fx {
            id: starFx; width: 3840; height: 1476; name: "stars"; property real limit: 5.6; property real gain: 1.1; property vector4d cam: sky.cam; property vector4d part: sky.part; property vector3d hx; property vector3d hy; property vector3d hz
            property var strong: starA; property var weak: starB
            function aim() {
                const P = H.plats(H.dagar(rum.nu()), K.look.place.lat, rum.ort?.lon ?? K.look.place.lon), a = sky.cam.y, s = Math.sin(a), c = Math.cos(a), v = f => Qt.vector3d(f(0), f(1), f(2));
                hz = v(i => P.o[i]*s + P.n[i]*c); hx = v(i => P.o[i]*c - P.n[i]*s); hy = v(i => P.u[i]);
            }
        }
        Pass { id: starP; w: rum.starry ? 3840 : 4; h: rum.starry ? 1476 : 4; sourceItem: starFx }
        Image { id: starA; visible: false; smooth: false; asynchronous: true; source: maps + "stjarnor-starka.png"; onStatusChanged: rum.starWait = 1e9 }
        Image { id: starB; visible: false; smooth: false; asynchronous: true; source: maps + "stjarnor-svaga.png"; onStatusChanged: rum.starWait = 1e9 }
        Image { id: moonI; visible: false; smooth: true; mipmap: true; asynchronous: true; sourceSize: Qt.size(1024, 512); source: rum.starry || light.moonDir.z > -.03 ? maps + "manen.jpg" : "" }      // the compact map: the moon is 50 pixels wide here, and the big maps are packed in a way of their own
        Fx {
            id: lampFx; width: Math.ceil(town.rect.z/4); height: Math.ceil(town.rect.w/4); name: "lampsoft"; property vector2d texel: Qt.vector2d(1/town.rect.z, 1/town.rect.w); property var townT: town.out_; property real least: 1.6*Math.max(light.fogCol.x, light.fogCol.y, light.fogCol.z)
        }
        Pass { id: lampP; w: rum.halos ? lampFx.width : 4; h: rum.halos ? lampFx.height : 4; sourceItem: lampFx }
        Fx {
            id: fogFx; width: 480; height: 540; name: "fogpic"
            readonly property var b: K.look.air.banks
            property real mist: light.mist*3.912/light.vis; property vector4d cam: sky.cam; property vector2d camXY: Qt.vector2d(V.view.x, V.view.y); property real age: light.cloudAge
            property vector4d bank: Qt.vector4d(b.thin, b.dense, b.low, b.lowHeight); property vector4d bankB: Qt.vector4d(b.thinsFrom, b.thinsTo, b.above, b.light)
            property vector2d drift: light.cloudDrift.times(.5)                             // 16384 m is a whole number of the banks' own repeats
            property real halo: rum.halos ? b.halo*light.lampsOn*light.mist : 0; property vector4d rTown: town.rect; property var cnoise: clouds.noise; property var lampT: lampP
        }
        Pass { id: fogP; w: 480; h: 540; sourceItem: fogFx }
        Vessels { id: fleet; rum: rum; light: light; sky: sky; far: far; bridge: bridge }           // draws into `vessels`
        Item { id: nothing; width: 1; height: 1 }
        Pass { id: none; w: 1; h: 1; sourceItem: nothing; Component.onCompleted: scheduleUpdate() }
    }
    readonly property url maps: Qt.resolvedUrl("../../assets/maps/")
    // ---- places for what others make, all in the light of `light`: vessels = a picture (premultiplied linear light, like a town layer) that lies on the water behind the town; over the picture: snow, rain, flags ...
    property var vessels: null                                                          // a texture provider
    property vector4d vesselsRect: Qt.vector4d(0, 1376, 3840, 200)                       // pixels of the frame it covers
    // The finished picture lies in a texture: Qt repaints the window once more after every scheduleUpdate(), and whenever anything on the desktop moves, and then only a copy is made.
    property real pixels: 0                                                             // tests: device pixels per pixel; 0 = as the screen
    ShaderEffectSource { id: picture; anchors.fill: parent; sourceItem: fx; live: false; smooth: true; textureSize: rum.pixels ? Qt.size(width*rum.pixels, height*rum.pixels) : Qt.size(0, 0) }
    Fx {
        id: fx; width: rum.width; height: rum.height; name: "final"
        readonly property var f: K.look.film
        property vector4d fit: rum.fit
        property vector4d cam: sky.cam
        property vector4d part: sky.part
        property vector4d skyPart: sky.part
        property vector4d seaPart: water.part
        property vector4d rFar: far.rect
        property vector4d rBridge: bridge.rect
        property vector4d rTown: town.rect
        property vector4d rShip: rum.vesselsRect
        property vector4d curve: Qt.vector4d(f.toe + (f.toeNight - f.toe)*light.night, f.shoulder, f.white, f.saturation)
        property vector4d colour: { const v = wonders.vivid, k = (a, b) => a + (b - a)*v; return Qt.vector4d(k(f.warmKnee + (f.warmKneeNight - f.warmKnee)*light.night, .97), k(f.warmRoom + (f.warmRoomNight - f.warmRoom)*light.night, .04), k(f.coolKnee, .97), k(f.coolRoom, .04)); }
        property vector2d green: Qt.vector2d(f.greenKnee, f.greenRoom)
        property vector2d land: Qt.vector2d(f.landKnee, f.landRoom)
        property vector3d balance: { const t = i => J.table(f.balanceHeight, f.balance[i], light.sunHeight), k = (1 - light.cover*light.cover)*(1 - wonders.burning), m = x => 1 + (x - 1)*k; return Qt.vector3d(m(t(0)), 1, m(t(1))); }      // the camera's white balance
        property vector4d slotA: clouds.slotA; property vector4d slotB: clouds.slotB; property vector4d slotK: clouds.slotK; property vector4d live: clouds.live
        property real base: light.cloudBase
        property vector2d drift: light.cloudDrift
        property vector2d camXY: Qt.vector2d(V.view.x, V.view.y)
        property vector3d sunDir: light.sunDir
        property real shareSun: light.sunIll.y > .001 ? 1 : 0
        property vector3d sunIll: light.sunIll
        property real discOn: light.sunDir.z > -.02 ? (1 - light.fog)*(1 - light.stratus) : 0
        property real foggy: light.foggy; property real fogUp: light.fogUp; property real storm: light.storm
        property vector3d fogCol: light.fogCol
        property real fogBeta: light.foggy > 0 ? 3.912/light.vis : 0
        property vector3d moonDir: light.moonDir
        property real moonOn: light.moonDir.z > -.01 && moonI.status === Image.Ready ? 1 : 0
        property vector3d moonIll: light.moonIll
        property real moonR: .0050
        readonly property var mm: { const v = light.moonDir, l = Math.max(1e-4, Math.hypot(v.x, v.y)); return {x: Qt.vector3d(v.y/l, -v.x/l, 0), y: Qt.vector3d(-v.z*v.x/l, -v.z*v.y/l, l)}; }      // right and up at the moon
        property vector4d moonTurn: { const N = pole, a = Math.atan2(N.dotProduct(mm.x), N.dotProduct(mm.y)); return Qt.vector4d(Math.cos(a), -Math.sin(a), Math.min(1.6e4, 2.6/Math.max(1e-9, light.moonIll.y)), 0); }
        property vector3d moonSun: Qt.vector3d(light.sunDir.dotProduct(mm.x), light.sunDir.dotProduct(mm.y), -light.sunDir.dotProduct(light.moonDir))
        property vector3d pole: Qt.vector3d(0, Math.cos(K.look.place.lat*Math.PI/180), Math.sin(K.look.place.lat*Math.PI/180))
        property real starTurn: rum.starTurn
        property real starsOn: rum.starry && rum.starWait < 1e8 ? Math.min(1, Math.max(0, (-5 - light.sunHeight)/7))*J.smooth(K.look.air.banks.from, 2*K.look.air.banks.from, light.vis) : 0
        property vector4d flash: wonders.flash; property vector4d flashAt: { const a = light.skyAmb; return Qt.vector4d(wonders.flashAt.x, wonders.flashAt.y, .8*(a.x + a.y + a.z)/3 + .010, 0); }      // lightning and fireworks on the houses
        property real seed: 0
        property real sway: Math.min(3, light.windNow*.09)
        property real time: 0
        property real ships: rum.vessels ? 1 : 0
        property real dith: f.dither
        property real show: 0
        property var clearT: sky.clear
        property var cnoise: clouds.noise
        property var cloudA: clouds.keyA
        property var cloudB: clouds.keyB
        property var seaT: water.out_
        property var farT: far.out_
        property var farS: far.shape
        property var bridgeT: bridge.out_
        property var bridgeS: bridge.shape
        property var townT: town.out_
        property var townS: town.shape
        property var townL: town.life
        property var shadeT: clouds.shade
        property var shipT: rum.vessels ?? none
        property real mist: light.mist
        property vector3d fogSun: Qt.vector3d(K.look.air.banks.sun*J.smooth(-3, 6, light.sunHeight), K.look.air.banks.sunNarrow, K.look.air.banks.water)
        property vector3d sunTint: { const s = light.sunSoft, a = light.skyAmb, Y = v => Math.max(1e-6, v.x*.3 + v.y*.6 + v.z*.1), k = Y(a)/Y(s); return Qt.vector3d(s.x/a.x*k, s.y/a.y*k, s.z/a.z*k); }      // the sun's colour against the sky's: a cloud's shadow takes away the sun's light only
        property vector4d rLights: Qt.vector4d(Lit.lights.x, Lit.lights.y, Lit.lights.w, Lit.lights.h)
        property vector4d lights: Qt.vector4d(lightsI.status === Image.Ready ? Lit.lights.scale*light.lampExposure*light.duskLift*light.anyLamp*K.look.town.lights : 0, 3.912/light.visHaze, 13, K.look.town.lightsShimmer)
        property var lightT: lightsI
        property vector2d lit: light.lit                                               // the near lamps, the distant ones
        property var starT: light.mist > 0 ? fogP : starP                              // no stars in fog: their place holds the banks
    }
    Image { id: lightsI; visible: false; asynchronous: true; smooth: true; source: light.anyLamp > 0 ? Qt.resolvedUrl("../../assets/hamnen/lights.png") : "" }
    Repeater {                                                                          // red lamps on the tower's top, breathing slowly
        model: light.lampsOn > .01 ? M.meta.beacons : []
        Fx { required property var modelData; required property int index; readonly property real mm: rum.zoom
            visible: true; blending: true; name: "beacon"; width: 44*mm; height: width; x: (modelData.x - 1920)*mm + rum.width/2 - width/2; y: rum.height - (2160 - modelData.y)*mm - height/2
            property vector3d tint: Qt.vector3d(1, .16, .10); property real strength: light.lampsOn*Math.exp(-1.56*modelData.distance/light.vis)*(.30 + .70*Math.pow(.5 + .5*Math.sin(fx.time*2.094 + index*1.3), 2)) }
    }
    // Another moment is chosen: the picture of now stays on top, the light turns behind it, and it fades.
    property string turning: "-"
    function turnTo(to) {
        if (turning !== "-") { turning = to; return; } if (!aktiv || width < 1 || was.opacity > 0) { wonders.turn(to); light.restage(); return; }
        turning = to; was.opacity = 1; was.scheduleUpdate(); late.restart();
    }
    function turned() { if (turning === "-") return; const to = turning; turning = "-"; late.stop(); wonders.turn(to); light.restage(); fade.restart(); }
    Timer { id: late; interval: 1500; onTriggered: rum.turned() }
    ShaderEffectSource { id: was; anchors.fill: parent; z: 50; opacity: 0; visible: opacity > 0; sourceItem: visible ? picture : null; live: false; onScheduledUpdateCompleted: Qt.callLater(rum.turned) }
    SequentialAnimation { id: fade; PauseAnimation { duration: 450 } NumberAnimation { target: was; property: "opacity"; to: 0; duration: 1600; easing.type: Easing.InOutSine } }
    default property alias above: over.data                                             // flags, rotors, rain and snow
    Item { id: over; anchors.fill: parent
        Wonders { id: wonders; rum: rum; light: light; sky: sky; clouds: clouds; town: town; bridge: bridge; mode: rum.mode; onChange: to => rum.turnTo(to) }      // bolts, shooting stars, fireworks
        Flags { rum: rum; light: light }                                                     // on their baked poles
        Planes { rum: rum; light: light; town: town; bridge: bridge; sky: sky; clouds: clouds }                        // to and from Kastrup
        Surge { rum: rum; light: light; water: water; sky: sky }                              // a storm at the stones
        People { rum: rum; light: light; town: town }                                      // on the walk along the water, five at most
        Birds { rum: rum; light: light }                                                     // a few gulls, minutes apart
        Fall { rum: rum; light: light; mode: rum.mode; behind: picture; noise: clouds.noise; flash: wonders.flash }                     // rain, snow and drops on the glass
    }
}
