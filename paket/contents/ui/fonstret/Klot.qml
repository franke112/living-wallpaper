import QtQuick
import "../gemensamt/himlen.js" as H

// One planet, drawn by klot-*.frag. rita() is called once a frame with where the camera is; the item only covers the part of the screen the planet needs.
ShaderEffect {
    id: k
    property string kropp
    property var kartor
    readonly property var u: H.UTSEENDE[kropp]
    readonly property bool redo: !!karta && karta.status === Image.Ready && (!hojd || hojd.status === Image.Ready) && (!natt || natt.status === Image.Ready)
    property var karta: kartor.ta(u.karta)
    property var hojd: u.hojd ? kartor.ta(u.hojd) : null
    property var ringar: hojd
    property var natt: u.natt ? kartor.ta(u.natt) : null
    property real pix: .001; property real avpl: 1/(1 - H.KROPP[kropp].f); property real skala: u.skala || 1; property vector4d ruta
    property vector3d kam; property vector3d hx; property vector3d hy; property vector3d hz; property vector3d sol; property real t: 0
    property real relief: u.relief ?? 0; property real lager: u.lager; property real expo: u.expo*ljus; property real matt: u.matt; property real flode: u.flode ?? 0; property real disig: u.disig ?? 0
    property real ljus: 1; property real genom: 0
    property vector3d luft: Qt.vector3d(u.luft[0], u.luft[1], u.luft[2]); property vector3d ton: Qt.vector3d(u.ton[0], u.ton[1], u.ton[2]); property vector4d mane: Qt.vector4d(0, 0, 0, 0)
    vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../shaders/" + (u.skala ? "klot-" + u.sort : "klot-rgb") + ".frag.qsb")
    property bool syns: false
    visible: syns && redo
    readonly property real utom: u.sort === "ring" ? 2.36 : u.sort === "jord" ? 1.2 : 1.09
    // kam: from the body's centre to the camera, in radii. K: the camera's axes. A: the body's axes, S: toward the sun. All in the same frame. pu: picture plane per point, cx, cy: where the camera looks.
    function rita(kamera, K, S, A, pu, cx, cy, bw, bh, dpr) {
        const D = H.len(kamera), z = -H.dot(kamera, K.f), x = -H.dot(kamera, K.h), y = -H.dot(kamera, K.u);
        let x0 = 0, y0 = 0, x1 = bw, y1 = bh;
        if (D > utom*1.02) {
            const th = Math.atan2(Math.hypot(x, y), z), al = Math.asin(utom/D);
            if (th - al > 1.35) { syns = false; return; }
            if (th + al < 1.35) {
                const a = Math.tan(th - al), b = Math.tan(th + al), m = (a + b)/2, r = (b - a)/2*1.002/pu + 1, l = Math.hypot(x, y) || 1, mx = cx + m*x/l/pu, my = cy - m*y/l/pu;
                x0 = Math.max(0, mx - r); x1 = Math.min(bw, mx + r); y0 = Math.max(0, my - r); y1 = Math.min(bh, my + r);
            }
        }
        x0 = Math.floor(x0*dpr)/dpr; y0 = Math.floor(y0*dpr)/dpr; x1 = Math.ceil(x1*dpr)/dpr; y1 = Math.ceil(y1*dpr)/dpr;
        if (x1 - x0 < 1 || y1 - y0 < 1) { syns = false; return; }
        k.x = x0; k.y = y0; k.width = x1 - x0; k.height = y1 - y0; syns = true; pix = pu/dpr;
        ruta = Qt.vector4d((x0 - cx)*pu, (cy - y0)*pu, (x1 - x0)*pu, -(y1 - y0)*pu);
        const v = q => Qt.vector3d(H.dot(q, A.x), H.dot(q, A.y), H.dot(q, A.z));
        kam = v(kamera); hx = v(K.h); hy = v(K.u); hz = v(K.f); sol = v(S);
    }
}
