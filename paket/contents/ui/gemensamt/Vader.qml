import QtQuick
import "ord.js" as U

// Clock, date and Västra Hamnen in a glass globe. SMHI (forecast) and Sjöfartsverket's station Malmö Hamn (measured wind and water).
// plain: only the words, for a scene that shows the weather itself. Their colour follows what is behind them (shaders/gemensamt/ink.frag).
Item {
    id: v
    required property var vy
    readonly property real e: vy.enhet
    readonly property var d: vy.lab.real?.vader ?? vy.lab.vader ?? ({})                                       // the real weather, also while another one is looked at
    readonly property var h: vy.lab.real?.himmel ?? vy.lab.himmel ?? ({})
    readonly property bool en: U.sprak === "en"
    readonly property bool finns: d.temp !== undefined
    readonly property date nu: new Date(vy.minut*60000)
    width: 560*e; height: (plain ? 260 : 380)*e
    property bool plain: false
    property var behind: null                                                                               // plain: the finished picture, a texture provider that covers the scene
    layer.enabled: plain && !!behind
    layer.effect: ShaderEffect {
        property var behind: v.behind; property vector4d area: Qt.vector4d(v.x/v.vy.width, v.y/v.vy.height, 460*v.e/v.vy.width, v.height/v.vy.height)
        property vector3d dark: Qt.vector3d(.11, .15, .20); property vector3d light: Qt.vector3d(.94, .96, .98); property vector2d limits: Qt.vector2d(.52, .57)
        vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/ink.frag.qsb")
    }

    function ton(c) { return Qt.tint(c, Qt.rgba(1, 1, 1, (vy.dag ?? 0)*.92)); }      // words are written in white when the sky behind them is bright
    component Rad: Text { color: v.ton("#9fb0c2"); font.family: v.vy.typsnitt; font.pixelSize: 13*v.e; font.letterSpacing: .2; font.features: ({"tnum": 1}) }
    component Glob: Skugga {
        sparas: enkel > .5
        property real ext: 1.25; property real t: 0; property real solh: 0; property real dagdel: .5; property real moln: 0; property real regn: 0; property real sno: 0; property real dimma: 0; property real aska: 0
        property real vind: 4; property real vfran: 240; property real niva: 0; property real mfas: v.h.mfas ?? .5; property real mhojd: 40; property real enkel: 0
        height: width; fragmentShader: Qt.resolvedUrl("../../shaders/vader.frag.qsb")
    }
    Glob {
        id: globen
        visible: v.finns && !v.plain; width: 2*98*v.e*ext; x: 142*v.e - width/2; y: 142*v.e - height/2
        t: visible ? v.vy.tid : 0; solh: v.h.solh ?? 0; dagdel: v.h.dagdel ?? .5; mhojd: v.h.mhojd ?? 0
        sno: v.d.sno > 0 ? Math.min(1, .25 + v.d.sno/2) : 0; dimma: v.d.dimma ?? 0; aska: v.d.aska ?? 0
        vfran: v.d.fran ?? 240; niva: v.d.niva ?? 0
        // new weather glides in over some 8 s, on the scene's own beat: an animation would repaint at every refresh of the display
        readonly property vector3d mal: Qt.vector3d(v.d.moln ?? 0, v.d.regn > 0 ? Math.min(1, .16 + v.d.regn/4) : 0, v.d.vind ?? 4)
        function mot(a, b, k) { return Math.abs(b - a) < .002 ? b : a + (b - a)*k; }
        Connections { target: v.vy; function onBild(dt) { const k = 1 - Math.exp(-dt/2.2), g = globen, m = g.mal; if (g.moln !== m.x) g.moln = g.mot(g.moln, m.x, k); if (g.regn !== m.y) g.regn = g.mot(g.regn, m.y, k); if (g.vind !== m.z) g.vind = g.mot(g.vind, m.z, k); } }
    }
    Column {
        x: (v.finns && !v.plain ? 276 : 48)*v.e; y: 22*v.e; spacing: 0
        Text {
            text: Qt.formatTime(v.nu, "HH:mm"); color: "#eef4fa"; opacity: .94
            font.family: v.vy.typsnitt; font.weight: Font.ExtraLight; font.pixelSize: 92*v.e; font.letterSpacing: -2*v.e; font.features: ({"tnum": 1})
            lineHeight: .92
        }
        Item { width: 236*v.e; height: 7*v.e; x: 4*v.e; opacity: v.plain ? 0 : 1                                                      // the minute fills up
            Rectangle { width: parent.width; height: 1; color: "#7fa8d0"; opacity: .18 }
            Rectangle { width: v.plain ? 0 : parent.width*v.vy.sekund/60; height: 1; color: "#9fd0ff"; opacity: .65 }
        }
        Rad { x: 4*v.e; text: U.datum(v.nu); color: v.ton("#c3d0de"); font.pixelSize: 15*v.e }
        Item { width: 1; height: 13*v.e }
        Row {
            visible: v.finns; x: 4*v.e; spacing: 12*v.e
            Text { id: grad; text: U.tal(v.d.temp, 0) + "°"; color: "#eef4fa"; font.family: v.vy.typsnitt; font.weight: Font.Light; font.pixelSize: 36*v.e }
            Column { anchors.verticalCenter: grad.verticalCenter; spacing: 1*v.e
                Rad { text: U.pa(v.d.text ?? ""); color: v.ton("#c3d0de"); font.pixelSize: 14*v.e }
                Rad { text: (v.en ? "wind " : "vind ") + U.streck(v.d.fran ?? 0) + " " + U.tal(v.d.vind, 0) + (v.en ? " m/s, gusts " : " m/s, byar ") + U.tal(v.d.byar, 0); font.pixelSize: 12*v.e }
            }
        }
        Item { width: 1; height: 9*v.e; visible: v.plain }
        Rad { visible: v.plain && text !== ""; x: 4*v.e; opacity: .8; font.pixelSize: 12*v.e; text: (v.d.timmar ?? []).slice(0, 4).map(t => (v.en ? t.h + ":00  " : "kl " + t.h + "  ") + U.tal(t.temp, 0) + "°").join("   ·   ") }
        Rad { visible: v.plain && v.d.vatten !== null && v.d.vatten !== undefined; x: 4*v.e; opacity: .8; font.pixelSize: 12*v.e; topPadding: 3*v.e
              text: (v.en ? "sea " : "havet ") + U.tal(v.d.vatten, 1) + (v.en ? "°   ·   sun " : "°   ·   sol ") + v.h.upp + "–" + v.h.ner + "   ·   " + U.mane(v.h.mane) }
    }
    Row {                                                                                                    // the coming hours
        visible: v.finns && !v.plain; x: 38*v.e; y: 262*v.e; spacing: 0
        Repeater {
            model: (v.d.timmar ?? []).slice(0, 4)
            Column {
                id: tim
                required property var modelData
                width: 52*v.e; spacing: 1*v.e
                Rad { anchors.horizontalCenter: parent.horizontalCenter; text: tim.modelData.h; font.pixelSize: 10.5*v.e; opacity: .75 }
                Glob { anchors.horizontalCenter: parent.horizontalCenter; width: 2*14.5*v.e*ext; enkel: 1; solh: tim.modelData.dag ? 25 : -30; moln: tim.modelData.moln
                       regn: Math.min(.8, tim.modelData.regn/2.5); sno: Math.min(.8, tim.modelData.sno/1.5) }
                Rad { anchors.horizontalCenter: parent.horizontalCenter; text: U.tal(tim.modelData.temp, 0) + "°"; font.pixelSize: 11.5*v.e; color: v.ton("#c3d0de") }
            }
        }
    }
    Column { visible: !v.plain                                                                               // the harbour, the sun and the moon
        x: 142*v.e - width/2; y: 338*v.e; spacing: 1*v.e
        Rad { anchors.horizontalCenter: parent.horizontalCenter; visible: v.finns && v.d.vatten !== null && v.d.vatten !== undefined; font.pixelSize: 11.5*v.e
              text: (v.en ? "sea " : "havet ") + U.tal(v.d.vatten, 1) + (v.en ? "°  ·  sea level " : "°  ·  vattenstånd ") + (v.d.niva > 0 ? "+" : "") + U.tal(v.d.niva, 0) + " cm" }
        Rad { anchors.horizontalCenter: parent.horizontalCenter; visible: v.h.upp !== undefined; font.pixelSize: 11.5*v.e; text: (v.en ? "sun " : "sol ") + v.h.upp + "–" + v.h.ner }
        Rad { anchors.horizontalCenter: parent.horizontalCenter; visible: text !== ""; font.pixelSize: 11.5*v.e; text: U.mane(v.h.mane) }
    }
}
