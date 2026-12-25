import QtQuick

// The real sky behind everything (stjarnor.frag). K: the camera's axes in the equator frame.
Skugga {
    id: s
    property var kartor
    property bool stereo: false
    property var vintergata: kartor.ta("vintergatan"); property var starka: b1; property var svaga: b2
    property real pix: .0005; property real vg: 1; property real styrka: 1; property vector4d ruta; property real mgr: 9.0; property real t: 0; property real blink: 0; property real mark: 1
    property vector3d hx; property vector3d hy; property vector3d hz; property vector3d zen: Qt.vector3d(0, 0, 1); property vector4d skiva: Qt.vector4d(0, 0, -1, 0)
    anchors.fill: parent; blending: stereo; visible: b1.status === Image.Ready && b2.status === Image.Ready && !!vintergata && vintergata.status === Image.Ready
    fragmentShader: Qt.resolvedUrl("../../shaders/stjarnor-" + (stereo ? "stereo" : "plan") + ".frag.qsb")
    Image { id: b1; visible: false; smooth: false; source: s.kartor.kompakt + "stjarnor-starka.png" }
    Image { id: b2; visible: false; smooth: false; source: s.kartor.kompakt + "stjarnor-svaga.png" }
    function rita(K, pu, cx, cy, dpr) {
        const v = a => Qt.vector3d(a[0], a[1], a[2]); pix = pu/dpr; ruta = Qt.vector4d(-cx*pu, cy*pu, width*pu, -height*pu); hx = v(K.h); hy = v(K.u); hz = v(K.f);
    }
}
