import QtQuick
// One baked layer that has trees: bare in winter, with leaves in summer, a slow mix of the two in spring and autumn (light.leaves and light.grass). Only then both sets are loaded and drawn.
Item {
    id: t
    property var light
    property var mode
    property var sky
    property string picture: "town"
    readonly property bool green: Math.min(light.leaves, light.grass) >= .99
    readonly property bool mixed: !green && Math.max(light.leaves, light.grass) > .01
    readonly property bool mirrored: a.mirrored
    readonly property bool loading: a.loading || mixed && (!b.item || b.item.loading)
    readonly property bool both: mixed && !!b.item && a.ready && b.item.ready
    readonly property vector4d rect: a.rect
    readonly property var out_: both ? light_ : a.out_
    readonly property var shape: both ? shape_ : a.shape
    readonly property var albedo: a.albedo
    readonly property var lamp: a.lamp
    readonly property real lampScale: a.m.lampScale
    readonly property var life: both && light.leaves > .5 ? b.item.life : a.life
    signal drawn()
    function mix() { if (!both) return; light_.scheduleUpdate(); if (!mirrored) shape_.scheduleUpdate(); }
    function refresh() { a.refresh(); if (b.item) b.item.refresh(); }
    function beat(dt) { a.beat(dt); if (b.item) b.item.beat(dt); if (again > 0 && --again === 0) { mix(); drawn(); } }
    property int again: 0                                                               // the mix is made in the beat after the two pictures
    onBothChanged: again = 2
    Town { id: a; picture: t.picture; light: t.light; mode: t.mode; sky: t.sky; leaves: t.green; onDrawn: { t.again = 2; if (!t.both) t.drawn(); } }
    Loader { id: b; active: t.mixed; sourceComponent: Town { picture: t.picture; light: t.light; mode: t.mode; sky: t.sky; leaves: true; onDrawn: t.again = 2 } }
    Fx { id: m1; name: "townmix"; width: a.shape.implicitWidth; height: a.shape.implicitHeight; property vector2d k: Qt.vector2d(t.light.leaves, t.light.grass); property vector3d grass: Qt.vector3d(.36, .44, .37); property var bareM: a.misc; property var leafyM: b.item ? b.item.misc : a.misc; property var bare: a.out_; property var leafy: b.item ? b.item.out_ : a.out_ }
    Fx { id: m2; name: "townmix"; width: a.shape.implicitWidth; height: a.shape.implicitHeight; property vector2d k: m1.k; property vector3d grass: Qt.vector3d(1, 1, 1); property var bareM: m1.bareM; property var leafyM: m1.leafyM; property var bare: a.shape; property var leafy: b.item ? b.item.shape : a.shape }
    Pass { id: light_; w: t.both ? m1.width : 4; h: t.both ? m1.height : 4; sourceItem: m1 }
    Pass { id: shape_; w: t.both && !t.mirrored ? m1.width : 4; h: t.both && !t.mirrored ? m1.height : 4; format: ShaderEffectSource.RGBA8; sourceItem: m2 }
}
