import QtQuick
import "../paket/contents/settings/modes.js" as M
import "../paket/contents/ui/fonstret"
import "../paket/contents/ui/rymden"
import "../paket/contents/ui/hamnen"
import "../paket/contents/ui/platser"
import "../paket/contents/settings/places.js" as Ps

// One scene without a window, for tests/windows-warp.py. Vagg.qml is a window and cannot be used here; the scenes are the same.
Item {
    id: root
    property var senast: null
    property string vy
    readonly property var lagen: Object.assign({}, M.modes[senast?.mode ?? "quiet"] ?? M.modes.quiet, extra)
    readonly property bool klar: scen.status === Loader.Ready
    readonly property real tid: scen.item?.tid ?? 0                          // seconds the scene has shown
    Component { id: cFonster; Fonstret { vald: root.senast.planet; aktiv: true; mode: root.lagen } }
    Component { id: cRymden; Rymden { vald: root.senast.place; aktiv: true; mode: root.lagen } }
    Component { id: cHamnen; Hamnen { aktiv: true; mode: root.lagen; shows: { const o = {}; for (const t of (root.senast?.show ?? "").split(" ")) if (t) o[t.split("=")[0]] = t.split("=")[1]; return o; } } }
    Component { id: cPlats; Plats { var_: root.vy; aktiv: true; mode: root.lagen; shows: { const o = {}; for (const t of (root.senast?.show ?? "").split(" ")) if (t) o[t.split("=")[0]] = t.split("=")[1]; return o; } } }
    Connections { target: samlare; function onSvar(s) { root.senast = JSON.parse(s); Ps.use(root.senast.vy); root.vy = root.senast.vy; scen.item?.taEmot(root.senast); } }
    Loader { id: scen; anchors.fill: parent; asynchronous: true; sourceComponent: ({fonster: cFonster, rymden: cRymden, hamnen: cHamnen})[root.vy] ?? (Ps.places[root.vy] ? cPlats : null); onLoaded: item.taEmot(root.senast) }
}
