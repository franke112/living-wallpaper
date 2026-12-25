import QtQuick
import "../../paket/contents/ui/gemensamt"

// The pictures somebody has chosen (windows/egna.py), with the clock and the weather on top. In the calm mode nothing at all is drawn between two pictures and two minutes; all out the picture drifts, slowly.
// No picture is held larger than the screen, and only two at a time while one becomes the other. What cannot be read is passed over.
Rum {
    id: rum
    property int skarm: 0                                       // every screen has its own
    property bool far: true                                     // the picture may change: somebody sees it, and the computer has nothing better to do
    readonly property bool ror: mode.fps > 30
    readonly property string vill: { egna.antal; return egna.bild(skarm); }
    property Foto fram: null                                    // the one that is seen
    readonly property var visar: fram && fram.opacity === 1 ? [fram.url, fram.matt.width, fram.matt.height, annan().url] : null      // for the test: what is seen, how large it is held, and what more is held
    aktiv: far && ror; fps: 30
    showClock: egna.visas !== "inget"
    dag: 1; klocka.plain: true                                          // only the words, in white. The picture is made darker under them if it is bright (egen.frag)
    function taEmot(d) { if (d.vader) lab = egna.visas === "allt" ? d : ({}); sparad = d; }
    property var sparad: null
    Connections { target: egna; function onAndrat() { if (rum.sparad) rum.taEmot(rum.sparad); } }

    function byt() {
        if (!far) return;
        if (!vill) { if (fram) { fram.opacity = 0; fram.url = ""; fram = null; } return; }
        if (fram?.url === vill) { annan().url = ""; return; }
        annan().url = vill;
    }
    function annan() { return fram === ett ? tva : ett; }
    onVillChanged: Qt.callLater(byt)
    onFarChanged: Qt.callLater(byt)
    Component.onCompleted: byt()

    Rectangle { anchors.fill: parent; gradient: Gradient { GradientStop { position: 0; color: "#0b1626" } GradientStop { position: 1; color: "#1c3350" } } }      // there is no picture (a disk that has been taken out)

    component Foto: Item {
        id: f
        property string url
        readonly property real pic: smal.implicitHeight > 0 ? smal.implicitWidth/smal.implicitHeight : 1
        readonly property real form: rum.width/Math.max(1, rum.height)
        readonly property bool hel: 1 - Math.min(pic, form)/Math.max(pic, form) > .4                  // so much would be cut away (a picture on end, a panorama) that it is shown whole instead, on itself out of focus
        readonly property size matt: Qt.size(stor.implicitWidth, stor.implicitHeight)
        readonly property bool klar: stor.status === Image.Ready
        anchors.fill: parent; opacity: 0; visible: opacity > 0
        onUrlChanged: if (!url) opacity = 0
        onKlarChanged: if (klar) { rum.fram && (rum.fram.z = 0); z = 1; rum.fram = f; in_.restart(); }
        NumberAnimation { id: in_; target: f; property: "opacity"; from: 0; to: 1; duration: 1600; easing.type: Easing.InOutSine; onFinished: if (rum.fram === f) rum.annan().url = "" }
        Image { id: smal; visible: false; source: f.url; sourceSize.width: 96; asynchronous: true; cache: false; autoTransform: true; mipmap: true; onStatusChanged: if (status === Image.Error) egna.dalig(f.url) }
        Image { id: stor; visible: false; source: smal.status === Image.Ready ? f.url : ""; asynchronous: true; cache: false; autoTransform: true; onStatusChanged: if (status === Image.Error) egna.dalig(f.url)
            readonly property bool bred: f.hel ? f.pic > f.form : f.pic < f.form                      // which side of the picture goes by the screen; the other follows
            sourceSize: bred ? Qt.size(Math.ceil(rum.width*rum.dpr), 0) : Qt.size(0, Math.ceil(rum.height*rum.dpr)) }
        ShaderEffect {
            anchors.fill: parent; blending: f.opacity < 1
            property var source: stor; property var liten: smal
            property real aspect: f.form; property real pic: stor.implicitHeight > 0 ? stor.implicitWidth/stor.implicitHeight : 1; property real hel: f.hel ? 1 : 0; property real sloja: rum.showClock ? 1 : 0
            property vector4d ruta: Qt.vector4d(.5, ((rum.kant.u ?? 0) + rum.height - (rum.kant.n ?? 0))/2/rum.height, .9*(rum.height - (rum.kant.u ?? 0) - (rum.kant.n ?? 0))/rum.height, 0)      // a whole picture: its middle, and the share of the height it may take
            property vector4d ord: Qt.vector4d((rum.kant.v + 24*rum.enhet)/rum.width, (rum.kant.u + 14*rum.enhet)/rum.height, 340*rum.enhet/rum.width, (egna.visas === "allt" ? 236 : 148)*rum.enhet/rum.height)
            property vector4d drift: rum.ror ? Qt.vector4d(Math.sin(rum.tid/47)*.8, Math.sin(rum.tid/61 + 1)*.8, 1.06 + .03*Math.sin(rum.tid/38), 0) : Qt.vector4d(0, 0, 1, 0)
            vertexShader: Qt.resolvedUrl("../../paket/contents/shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../paket/contents/shaders/egen.frag.qsb")
        }
    }
    Foto { id: ett }
    Foto { id: tva }
}
