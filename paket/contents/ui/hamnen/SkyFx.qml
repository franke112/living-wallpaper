import QtQuick
import "../../settings/look.js" as K
import "light.js" as J
// A shader that knows the whole sky (shaders/hamnen/sky.glsl): clear sky, clouds, city glow.
Fx {
    property var light
    property var sky
    property var clouds
    property var airT: sky.airT
    property var skyS: sky.skyS
    property var skyM: sky.skyM
    property var cnoise: clouds.noise
    property real vis: Math.max(light.vis, K.look.air.skyVisMin)
    property real age: clouds.age
    property real moonOn: sky.moonOn
    property vector4d cloud: Qt.vector4d(light.cover + (.54 - light.cover)*light.storm, light.cloudBase, light.cloudThick, light.stratus)
    property vector4d look: Qt.vector4d(K.look.clouds.horizonLight, K.look.clouds.topLight, K.look.clouds.structure, K.look.clouds.cirrusHeight)
    property vector4d cam: sky.cam
    property vector4d part: sky.part
    property vector3d sunDir: light.sunDir
    property vector3d moonDir: light.moonDir
    property vector3d sunTop: light.sunTop
    property vector3d moonTop: light.moonTop
    property vector3d grey: light.grey
    property vector3d glow: light.glow
    property vector3d glowUp: light.glowUp
    property vector3d airglow: light.airglow
    property vector2d drift: clouds.stamp
    property vector2d windTo: light.windTo
    property vector4d thin: { const t = K.look.clouds.evening; return Qt.vector4d(t.thick, t.density, t.west, t.city); }
    property vector4d thin2: { const t = K.look.clouds.evening; return Qt.vector4d(t.moon, t.torn, t.edge, t.holes); }
    property vector4d high: { const t = K.look.clouds.evening.early; return Qt.vector4d(t.density, t.from, t.to, t.crisp); }
    property real sunUp: { const t = K.look.air.ozone; return J.smooth(t.gone, t.until, light.sunDir.z); }
    property vector4d band: { const t = K.look.air.lowSun.band; return Qt.vector4d(t.height, J.mix(t.gain[0], t.gain[1], sunUp), t.soft, J.smooth(t.from, t.full, light.sunDir.z)*J.smooth(-.20, -.10, light.sunDir.z)); }
    property vector4d bandHue: { const t = K.look.air.lowSun.band, k = J.smooth(-.05, .08, light.sunDir.z), m = i => J.mix(t.dusk[i], t.evening[i], k); return Qt.vector4d(m(0), m(1), m(2), J.mix(t.narrow[0], t.narrow[1], sunUp)); }
    property vector4d blueUp: { const t = K.look.air.blueHour; return Qt.vector4d(t.up[0], t.up[1], t.up[2], light.blueHour); }
    property vector4d blueLow: { const t = K.look.air.blueHour; return Qt.vector4d(t.horizon[0], t.horizon[1], t.horizon[2], t.west); }
    property vector4d blueBand: { const t = K.look.air.blueHour; return Qt.vector4d(J.mix(t.band[0], t.band[1], J.smooth(t.full, t.until, light.sunDir.z)), t.pull, t.pullTo, 0); }
    property vector4d nightC: { const t = K.look.clouds.evening.night; return Qt.vector4d(t.moon, t.city, t.soft, t.shade); }
    property real slope: K.look.clouds.shadowSlope; property real least: K.look.clouds.shadowLeast
    property real shut: 1 - light.sunOpen
    property real veilShade: K.look.clouds.evening.shade
    property vector4d back: { const t = K.look.clouds.evening.against; return Qt.vector4d(t.body, t.rim, t.from, t.to); }
    property vector4d sunset: { const t = K.look.air.lowSun; return Qt.vector4d(K.look.clouds.evening.rose, t.horizon, t.near, t.gold); }
    property real cirrus: light.cirrus
    property real storm: light.storm
    property real steps: 64
    property real rich: 0
    property real dome: 0
}
