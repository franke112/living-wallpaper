import QtQuick
import "ord.js" as U

// What we are looking at, low in the left corner: like the text in a film.
Column {
    id: s
    required property var vy
    property string namn; property string rad1; property string rad2
    readonly property real e: vy.enhet
    x: 48*e + vy.kant.v; y: vy.height - height - Math.max(52*e, vy.kant.n + 26*e); spacing: 3*e; z: 90
    Text { text: U.pa(s.namn); color: "#eef4fa"; opacity: .92; font.family: s.vy.typsnitt; font.weight: Font.ExtraLight; font.pixelSize: 44*s.e; font.letterSpacing: .5*s.e }
    Text { visible: text !== ""; text: U.pa(s.rad1); color: s.vy.ton("#c3d0de"); opacity: .8 + .15*s.vy.dag; font.family: s.vy.typsnitt; font.pixelSize: 14.5*s.e; font.letterSpacing: .3; font.features: ({"tnum": 1}) }
    Text { visible: text !== ""; text: U.pa(s.rad2); color: s.vy.ton("#9fb0c2"); opacity: .8 + .15*s.vy.dag; font.family: s.vy.typsnitt; font.pixelSize: 13*s.e; font.letterSpacing: .3; font.features: ({"tnum": 1}) }
}
