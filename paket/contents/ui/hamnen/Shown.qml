import QtQuick

// One choice of the panel's "I bilden": "auto" = as it really is now, "off" = never, "on" = to look at, now. It changes softly: `now` follows `want` when `level` has gone down to 0.
Item {
    id: sh
    required property string name
    required property var rum
    readonly property string want: rum.shows[name] ?? "auto"
    property string now: "auto"
    property real level: 1
    readonly property bool off: now === "off"
    readonly property bool on: now === "on"
    signal changed()
    property bool ready: false
    Component.onCompleted: { now = want; level = off ? 0 : 1; ready = true; }
    onWantChanged: if (ready) { up.stop(); down.restart(); }
    NumberAnimation { id: down; target: sh; property: "level"; to: 0; duration: 500*sh.level + 1; easing.type: Easing.InOutSine; onFinished: { sh.now = sh.want; sh.changed(); if (!sh.off) up.restart(); } }
    NumberAnimation { id: up; target: sh; property: "level"; to: 1; duration: 1200; easing.type: Easing.InOutSine }
}
