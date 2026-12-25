import QtQuick

// All out, the Trapezium: five layers in depth, each drawn once into a kept texture (rymd-orion-lager.frag), one a beat so that no frame is very long,
// and laid over each other every frame (rymd-orion-full.frag). The place comes in behind black, so nothing of this is seen being made.
Item {
    id: d
    property var far; property var bar; property var stoft              // the maps
    property var nu                                                     // the Quiet pass (Rymden.qml, neb): where everything stands this beat
    property real halv: 2                                               // half the picture's width, device px
    property bool redo: false                                           // the maps are there
    property int gjorda: 0
    readonly property bool klar: gjorda >= 7                            // two beats after the last layer was asked for
    readonly property size matt: Qt.size(Math.max(2, Math.round(halv*2)), Math.max(2, Math.round(halv*2*.5625)))
    anchors.fill: parent
    onMattChanged: gjorda = 0
    onRedoChanged: if (!redo) gjorda = 0
    function steg() {
        if (!redo || gjorda >= 7) return;
        if (gjorda < 5) [k0, k1, k2, k3, k4][gjorda].scheduleUpdate();
        gjorda++;
    }
    // the brightest star from the middle of the picture, in the layers' tangent units
    readonly property vector2d ljus: Qt.vector2d((nu.p0.x - nu.duk.x/2 - nu.drift.x*.55)/(halv/.42), (nu.p0.y - nu.duk.y/2 - nu.drift.y*.55)/(halv/.42))
    property vector2d ljus0
    onGjordaChanged: if (gjorda === 0) ljus0 = ljus

    component Lager: ShaderEffect {
        property real lager: 0
        property var far: d.far; property var bar: d.bar; property var stoft: d.stoft
        property real halv: d.halv; property vector2d ljus: d.ljus0.x || d.ljus0.y ? d.ljus0 : d.ljus; property vector4d sken: d.nu.sken; property vector3d farg: d.nu.farg
        width: d.width; height: d.height; blending: false
        vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/rymd-orion-lager.frag.qsb")
    }
    component Kvar: ShaderEffectSource { live: false; hideSource: true; visible: false; smooth: true; format: ShaderEffectSource.RGBA16F; textureSize: d.matt }
    Lager { id: s0; lager: 0 }
    Lager { id: s1; lager: 1 }
    Lager { id: s2; lager: 2 }
    Lager { id: s3; lager: 3 }
    Lager { id: s4; lager: 4 }
    Kvar { id: k0; sourceItem: s0 }
    Kvar { id: k1; sourceItem: s1 }
    Kvar { id: k2; sourceItem: s2 }
    Kvar { id: k3; sourceItem: s3 }
    Kvar { id: k4; sourceItem: s4 }
    ShaderEffect {
        anchors.fill: parent; visible: d.klar; blending: false
        property var l0: k0; property var l1: k1; property var l2: k2; property var l3: k3; property var l4: k4
        property real korn: d.nu.korn; property real halv: d.nu.halv; property vector2d duk: d.nu.duk; property vector2d drift: d.nu.drift; property vector4d stjarnor: d.nu.stjarnor
        property vector4d film_: d.nu.film_; property vector4d sken: d.nu.sken; property vector3d farg: d.nu.farg
        property vector4d p0: d.nu.p0; property vector4d p1: d.nu.p1; property vector4d p2: d.nu.p2; property vector4d p3: d.nu.p3; property vector4d p4: d.nu.p4
        vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/rymd-orion-full.frag.qsb")
    }
}
