import QtQuick
import QtQuick.Window
import "../../panel/contents/ui/vader.js" as V
import "texter.js" as Ord
import "../../paket/contents/settings/places.js" as Ps

// The menu by the clock: the counterpart of panel/contents/ui/main.qml in Linux, with the same choices, pictures and rules, drawn without KDE. It only tells samlare (scene, weather, mode) and program (screens, start with Windows) what was chosen; the answer comes back to it and to the wallpaper alike.
// Everything is seen at once, with no scrolling: 660 high at the most, and on a screen lower than that all of it is drawn smaller. bakgrund.py puts it above the taskbar (put_menu) and does so again when its height changes.
Window {
    id: root
    readonly property var o: Ord.ord(Qt.locale().name)
    property string vy; property string planet; property string plats; property string mode; property string show
    property string vader; property string tid; property string arstid                      // "" = as it is, "-" = something else
    property var ort: null                                                                  // {namn, lat, lon}: the town whose weather is shown; null = Malmö itself
    readonly property string ortNamn: ort ? ort.namn : "Malmö"
    property bool soker: false; property var traffar: []; property string svarat; property bool natfel: false      // the town is being chosen; what the search found, and for which words
    onSokerChanged: { traffar = []; svarat = ""; natfel = false; falt.text = ""; if (soker) falt.forceActiveFocus(); }
    function tagOrt(t) { samlare.setOrt(t ? JSON.stringify(t) : ""); soker = false; }
    property real hojdMax: 2000                                                             // the room there is on the screen, from bakgrund.py
    readonly property var shows: { const r = {}; for (const t of show.split(" ")) if (t) r[t.split("=")[0]] = t.split("=")[1]; return r; }
    readonly property var skarmar: JSON.parse(program.skarmar)                              // [{id, namn, x, y, w, h, on}]
    readonly property bool av: shows.wall === "off"
    property bool valjer: false; property bool fragar: false                                 // "my pictures" was clicked, but there are none yet; the window for choosing them is open
    readonly property string visad: valjer ? "egna" : vy
    readonly property var platsen: Ps.places[visad] ?? null                                  // one of the other places (settings/places.js)
    readonly property bool iHamnen: visad === "hamnen" || !!platsen
    onVisibleChanged: if (visible) { if (!fragar) valjer = false; fragar = false; } else soker = false
    readonly property color accent: "#3daee9"
    readonly property real b: 700; readonly property real kol: 116                          // the width of it all, and of the headings to the left
    readonly property real krymp: Math.min(1, hojdMax/(allt.height + 28))
    width: Math.ceil((b + 32)*krymp); height: Math.ceil((allt.height + 28)*krymp); flags: Qt.Tool | Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint; color: "transparent"; title: "Living wallpaper"
    onActiveChanged: if (!active) gom.restart()                                              // a click beside it closes it
    Timer { id: gom; interval: 120; onTriggered: if (!root.active) root.hide() }
    function bild(n) { return n === "egna" ? egna.prov : Qt.resolvedUrl("../../panel/contents/bild/" + n + ".jpg"); }
    function visaVader(v, t, a) { samlare.force(V.ihop(v === "-" ? "" : v, t === "-" ? "" : t, a === "-" ? "" : a)); }
    function valj(id) { valjer = id === "egna" && !egna.antal; if (valjer) return; if (av) samlare.setShow("wall=on"); if (id !== "hamnen" && !Ps.places[id] && (vader || tid || arstid)) samlare.force("off"); samlare.setView(id); }
    function passa() { valen.forceLayout(); allt.forceLayout(); }                            // before it is shown: its height is right from the first picture
    Connections {
        target: samlare
        function onSvar(s) { const d = JSON.parse(s), f = V.delar(d.force?.spec); root.vy = d.vy; root.planet = d.planet || "saturnus"; root.plats = d.place; root.mode = d.mode; root.show = d.show; root.vader = f.vader; root.tid = f.tid; root.arstid = f.arstid; if (JSON.stringify(root.ort) !== JSON.stringify(d.town ?? null)) root.ort = d.town ?? null; }
        function onOrter(s) { const d = JSON.parse(s); if (d.fraga !== falt.text || !root.soker) return; root.traffar = d.svar; root.natfel = d.fel; root.svarat = d.fraga; }      // an answer to letters that have been changed since is too late
    }

    component Ordet: Text { color: "#e8edf3"; font.pixelSize: 14; elide: Text.ElideRight }
    component Not: Ordet { font.pixelSize: 12; opacity: .7; elide: Text.ElideNone; wrapMode: Text.Wrap }
    component Rubrik: Ordet { font.weight: Font.DemiBold; opacity: .9; width: root.kol - 10; wrapMode: Text.Wrap; elide: Text.ElideNone }
    component Rundad: ShaderEffect {                                                         // a picture with round corners. corner: share of the height, .5 = a circle
        property url bilden; property var source: k; property real corner: .5; property real aspect: width/height; property real pic: k.implicitHeight > 0 ? k.implicitWidth/k.implicitHeight : 1
        vertexShader: Qt.resolvedUrl("../../paket/contents/shaders/plan.vert.qsb"); fragmentShader: Qt.resolvedUrl("../../paket/contents/shaders/hornen.frag.qsb")
        Image { id: k; visible: false; source: parent.bilden; asynchronous: true; mipmap: true; autoTransform: true; sourceSize.width: 480 }
    }
    component Rund_: Item {                                                                 // a round picture with a name under it
        id: r
        property string bilden; property string namn; property bool vald
        signal valj()
        width: (root.b - root.kol)/7; height: 71; activeFocusOnTab: true
        Accessible.role: Accessible.RadioButton; Accessible.name: namn; Accessible.checkable: true; Accessible.checked: vald; Accessible.onPressAction: valj(); Accessible.onToggleAction: valj()
        Keys.onSpacePressed: valj(); Keys.onReturnPressed: valj()
        Rectangle { anchors.horizontalCenter: parent.horizontalCenter; y: 25 - height/2; width: r.vald ? 49 : 43; height: width; radius: width/2; color: r.vald ? root.accent : r.activeFocus || m.containsMouse ? "#a0ffffff" : "#38ffffff"
            Behavior on width { NumberAnimation { duration: 140; easing.type: Easing.OutCubic } }
            Rundad { anchors { fill: parent; margins: r.vald ? 3 : 1 } visible: r.bilden !== ""; bilden: r.bilden ? root.bild(r.bilden) : "" }
            Rectangle { visible: r.bilden === ""; anchors { fill: parent; margins: r.vald ? 3 : 1 } radius: width/2; color: "#0a0f18"
                Rectangle { anchors.centerIn: parent; width: 20; height: 20; radius: 10; color: "transparent"; border { width: 2; color: "#e6eef8" }
                    Rectangle { x: 9; y: 4; width: 2; height: 7; color: "#e6eef8" } Rectangle { x: 9; y: 9; width: 6; height: 2; color: "#e6eef8" } } }
        }
        Ordet { y: 51; width: parent.width; horizontalAlignment: Text.AlignHCenter; text: r.namn; font.pixelSize: 12; fontSizeMode: Text.HorizontalFit; minimumPixelSize: 9; opacity: r.vald ? 1 : .8 }
        MouseArea { id: m; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: r.valj() }
    }
    component Knapp: Rectangle {
        id: kn
        property string text; property bool vald; property bool val: true                    // val: one of several, else a button that does something
        signal valj()
        width: Math.max(50, kt.implicitWidth + 20); height: 26; radius: 5; color: vald ? "#2f6f93" : km.containsMouse ? "#3a4350" : "#2b323c"; border { width: 1; color: vald || activeFocus ? root.accent : "#465060" } activeFocusOnTab: true
        Accessible.role: val ? Accessible.RadioButton : Accessible.Button; Accessible.name: text; Accessible.checkable: val; Accessible.checked: vald; Accessible.onPressAction: valj(); Accessible.onToggleAction: valj()
        Keys.onSpacePressed: valj(); Keys.onReturnPressed: valj()
        Ordet { id: kt; anchors.centerIn: parent; text: kn.text; font.pixelSize: 13 }
        MouseArea { id: km; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: kn.valj() }
    }
    component Reglage: Row {                                                                 // on or off, with words beside it
        id: rg
        property bool on; property string text; property bool stor
        signal bytt()
        function byt() { bytt(); }
        spacing: 10; height: 26; activeFocusOnTab: true; Keys.onSpacePressed: byt()
        Accessible.role: Accessible.CheckBox; Accessible.name: text; Accessible.checkable: true; Accessible.checked: on; Accessible.onPressAction: byt(); Accessible.onToggleAction: byt()
        Rectangle { width: rg.stor ? 46 : 38; height: rg.stor ? 24 : 20; radius: height/2; color: rg.on ? root.accent : "#465060"; border { width: rg.activeFocus ? 1 : 0; color: "white" } anchors.verticalCenter: parent.verticalCenter
            Rectangle { x: rg.on ? parent.width - width - 3 : 3; y: 3; width: parent.height - 6; height: width; radius: height/2; color: "white"; Behavior on x { NumberAnimation { duration: 120 } } }
            MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor; onClicked: rg.byt() } }
        Ordet { text: rg.text; font.pixelSize: rg.stor ? 15 : 13; anchors.verticalCenter: parent.verticalCenter; MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor; onClicked: rg.byt() } }
    }
    component Rad: Item {                                                                    // a heading, and the round pictures to choose from beside it. val: [[key, picture, name]]
        id: rd
        property string rubrik; property var val: []; property string nu
        signal valt(string v)
        width: root.b; height: 71
        Rubrik { text: rd.rubrik; y: 25 - height/2 }
        Row { x: root.kol; Repeater { model: rd.val; Rund_ { required property var modelData; bilden: modelData[1]; namn: modelData[2]; vald: rd.nu === modelData[0]; onValj: rd.valt(modelData[0]) } } }
    }

    Rectangle {
        width: root.b + 32; height: allt.height + 28; scale: root.krymp; transformOrigin: Item.TopLeft
        radius: 10; color: "#1b2027"; border { width: 1; color: "#3b4450" } focus: true; Keys.onEscapePressed: root.hide()
        Column {
            id: allt; x: 16; y: 14; width: root.b; spacing: 8
            Item { width: parent.width; height: 28
                Reglage { id: pa; stor: true; on: !root.av; text: root.o.pa; anchors.verticalCenter: parent.verticalCenter; onBytt: samlare.setShow(root.av ? "wall=on" : "wall=off") }
                Not { visible: root.av; text: root.o.av; anchors { left: pa.right; leftMargin: 14; verticalCenter: parent.verticalCenter } }
                Knapp { visible: !root.av && !root.platsen; val: false; vald: root.soker; text: root.o.ort + (root.ortNamn.length > 32 ? root.ortNamn.slice(0, 31) + "…" : root.ortNamn); anchors { right: parent.right; verticalCenter: parent.verticalCenter } onValj: root.soker = !root.soker }
            }
            Column { id: ortval; visible: root.soker && !root.av; width: parent.width; spacing: 8      // the town whose weather it is: in the place of everything else while it is chosen
                Ordet { text: root.o.ort_; font { pixelSize: 15; weight: Font.DemiBold } }
                Rectangle { width: parent.width; height: 36; radius: 6; color: "#12161c"; border { width: 1; color: falt.activeFocus ? root.accent : "#465060" }
                    TextInput { id: falt; anchors { fill: parent; leftMargin: 12; rightMargin: 12 } verticalAlignment: TextInput.AlignVCenter; color: "#e8edf3"; font.pixelSize: 15; selectByMouse: true; selectionColor: "#2f6f93"; clip: true; maximumLength: 80; activeFocusOnTab: true
                        Accessible.role: Accessible.EditableText; Accessible.name: root.o.ort_
                        onTextChanged: { if (text.trim().length > 1) skriver.restart(); else { skriver.stop(); root.traffar = []; root.svarat = ""; root.natfel = false; } }
                        Keys.onReturnPressed: if (root.traffar.length && root.svarat === text) root.tagOrt(root.traffar[0])
                        Keys.onEnterPressed: if (root.traffar.length && root.svarat === text) root.tagOrt(root.traffar[0])
                        Keys.onEscapePressed: root.soker = false
                        Timer { id: skriver; interval: 350; onTriggered: samlare.sokOrt(falt.text) } }                      // not at every letter
                    Ordet { visible: !falt.text; text: root.o.sok; opacity: .5; font.pixelSize: 15; anchors { left: parent.left; leftMargin: 12; verticalCenter: parent.verticalCenter } } }
                Item { width: parent.width; height: 6*34                                      // room for six from the beginning: the menu does not jump while one types
                    Not { x: 12; y: 8; visible: !!root.svarat && !root.traffar.length; text: root.natfel ? root.o.natfel : root.o.ingen }
                    Column { width: parent.width
                        Repeater { model: root.traffar
                            Rectangle { id: tr; required property var modelData; required property int index
                                property string text: modelData.namn; signal valj(); onValj: root.tagOrt(modelData)
                                width: parent.width; height: 34; radius: 5; color: trm.containsMouse || activeFocus ? "#2f6f93" : index === 0 ? "#262d37" : "transparent"; activeFocusOnTab: true; Keys.onReturnPressed: valj(); Keys.onSpacePressed: valj()
                                Accessible.role: Accessible.Button; Accessible.name: modelData.namn + ", " + modelData["var"]; Accessible.onPressAction: valj()
                                Row { x: 12; spacing: 10; anchors.verticalCenter: parent.verticalCenter
                                    Ordet { id: trn; text: tr.modelData.namn; font { pixelSize: 14; weight: Font.DemiBold } width: Math.min(implicitWidth, 300) }
                                    Ordet { text: tr.modelData["var"]; opacity: .7; font.pixelSize: 13; width: Math.min(implicitWidth, tr.width - trn.width - 40); anchors.verticalCenter: parent.verticalCenter } }
                                MouseArea { id: trm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: tr.valj() } } } } }
                Row { spacing: 6
                    Knapp { val: false; vald: !root.ort; text: root.o.hem; onValj: root.tagOrt(null) }
                    Knapp { val: false; text: root.o.stang; onValj: root.soker = false } }
                Not { width: parent.width; text: root.o.ortnot }
            }
            Column { id: valen; visible: !ortval.visible; width: parent.width; spacing: 8; opacity: root.av ? .45 : 1; enabled: !root.av
                Grid { columns: 4; spacing: 9                                                  // the scenes
                    Repeater {
                        model: ["hamnen", "sahara", "giza", "nyc", "tokyo", "cabin", "rymden", "fonster", "egna"].filter(k => !(k in root.o.nya) || Ps.places[k])
                        Item {
                            id: kort
                            required property string modelData
                            readonly property bool vald: root.visad === modelData
                            width: (root.b - 27)/4; height: 88; activeFocusOnTab: true
                            Accessible.role: Accessible.RadioButton; Accessible.name: root.o[modelData][0]; Accessible.description: root.o[modelData][1]; Accessible.checkable: true; Accessible.checked: vald; Accessible.onPressAction: root.valj(modelData); Accessible.onToggleAction: root.valj(modelData)
                            Keys.onSpacePressed: root.valj(modelData); Keys.onReturnPressed: root.valj(modelData)
                            Rectangle { anchors.fill: parent; radius: 10; color: kort.vald ? root.accent : kort.activeFocus || km2.containsMouse ? "#90ffffff" : "#28ffffff" }
                            Rundad { visible: bilden != ""; anchors { fill: parent; margins: kort.vald ? 3 : 1 } corner: 8/height; bilden: root.bild(kort.modelData) }
                            Rectangle { visible: kort.modelData === "egna" && !egna.antal; anchors { fill: parent; margins: kort.vald ? 3 : 1 } radius: 8; gradient: Gradient { GradientStop { position: 0; color: "#24405e" } GradientStop { position: 1; color: "#152335" } }      // no picture yet: two of them, drawn
                                Rectangle { x: parent.width/2 - 10; y: 8; width: 36; height: 27; radius: 3; rotation: 9; color: "#5b7c9c" }
                                Rectangle { x: parent.width/2 - 26; y: 10; width: 36; height: 27; radius: 3; rotation: -5; color: "#e8edf3"
                                    Rectangle { anchors { fill: parent; margins: 3 } color: "#5fa8d8"; clip: true
                                        Rectangle { x: 20; y: 3; width: 6; height: 6; radius: 3; color: "#ffd98a" } Rectangle { x: 1; y: 13; width: 18; height: 18; rotation: 45; color: "#2f6f93" } Rectangle { x: 15; y: 16; width: 16; height: 16; rotation: 45; color: "#245673" } } } }
                            Rectangle { anchors { left: parent.left; right: parent.right; bottom: parent.bottom; margins: kort.vald ? 3 : 1 } height: 60; bottomLeftRadius: 8; bottomRightRadius: 8
                                gradient: Gradient { GradientStop { position: 0; color: "#00040810" } GradientStop { position: .5; color: "#a0040810" } GradientStop { position: 1; color: "#e8040810" } } }
                            Column { x: 11; width: parent.width - 20; anchors { bottom: parent.bottom; bottomMargin: 8 }
                                Ordet { width: parent.width; text: root.o[kort.modelData][0]; font { pixelSize: 15; weight: Font.DemiBold } color: "white" }
                                Ordet { width: parent.width; text: kort.modelData === "hamnen" && root.ort ? root.o.medvader + root.ortNamn : root.o[kort.modelData][1]; font.pixelSize: 12; color: "#d2dce8" } }
                            MouseArea { id: km2; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: root.valj(kort.modelData) }
                        }
                    }
                }
                Item { id: skarmval; visible: root.skarmar.length > 1; width: parent.width; height: 48          // the screens as they stand on the desk: a click takes the wallpaper away from one, or puts it back
                    readonly property var l: root.skarmar
                    readonly property real x0: Math.min(...l.map(s => s.x)); readonly property real y0: Math.min(...l.map(s => s.y))
                    readonly property real bredd: Math.max(...l.map(s => s.x + s.w)) - x0; readonly property real hojd: Math.max(...l.map(s => s.y + s.h)) - y0
                    readonly property real k: l.length ? Math.min(46/hojd, 330/bredd) : 1
                    Rubrik { text: root.o.skarmar; anchors.verticalCenter: parent.verticalCenter }
                    Repeater { model: skarmval.l
                        Item { id: sk
                            required property var modelData; required property int index
                            readonly property string namn: root.o.skarm + " " + (index + 1)
                            signal valj()
                            onValj: program.valjSkarm(modelData.id, !modelData.on)
                            x: root.kol + 8 + (modelData.x - skarmval.x0)*skarmval.k; y: 1 + (modelData.y - skarmval.y0)*skarmval.k; width: modelData.w*skarmval.k - 3; height: modelData.h*skarmval.k; activeFocusOnTab: true
                            Accessible.role: Accessible.CheckBox; Accessible.name: namn; Accessible.description: modelData.namn; Accessible.checkable: true; Accessible.checked: modelData.on; Accessible.onPressAction: valj(); Accessible.onToggleAction: valj()
                            Keys.onSpacePressed: valj(); Keys.onReturnPressed: valj()
                            Rectangle { anchors.fill: parent; radius: 5; color: sk.modelData.on ? root.accent : sk.activeFocus || skm.containsMouse ? "#90ffffff" : "#465060" }
                            Rundad { visible: sk.modelData.on; anchors { fill: parent; margins: 2 } corner: 4/height; bilden: { egna.prov; return root.vy === "egna" ? egna.bild(sk.modelData.nr) : root.vy ? root.bild(root.vy) : ""; } }
                            Rectangle { anchors { fill: parent; margins: sk.modelData.on ? 2 : 1 } radius: 4; color: sk.modelData.on ? "#50040810" : "#1b2027" }
                            Column { anchors.centerIn: parent
                                Ordet { anchors.horizontalCenter: parent.horizontalCenter; text: sk.index + 1; font { pixelSize: 15; weight: Font.DemiBold } }
                                Ordet { anchors.horizontalCenter: parent.horizontalCenter; visible: sk.height > 36; text: sk.modelData.on ? root.o.on : root.o.off; font.pixelSize: 11; opacity: .85 } }
                            MouseArea { id: skm; anchors.fill: parent; hoverEnabled: true; cursorShape: Qt.PointingHandCursor; onClicked: sk.valj() }
                        }
                    }
                    Not { x: root.kol + 8 + skarmval.bredd*skarmval.k + 14; width: parent.width - x; text: root.o.skarmar_; anchors.verticalCenter: parent.verticalCenter }
                }
                Column { visible: root.iHamnen; width: parent.width
                    Rad { rubrik: root.o.vader; nu: root.vader; val: Object.keys(V.spec).filter(k => k !== "sno" || root.platsen?.kind !== "desert").map(k => [k, k && "vader-" + k, root.o[k || "nu"]]); onValt: v => root.visaVader(v, root.tid, root.arstid) }
                    Rad { rubrik: root.o.tid; nu: root.tid; val: Object.keys(V.tid).map(k => [k, k && "vader-" + k, root.o[k || "nu"]]); onValt: v => root.visaVader(root.vader, v, root.arstid) }
                    Rad { visible: root.platsen?.kind !== "desert"; rubrik: root.o.arstid; nu: root.arstid; val: Object.keys(V.arstid).map(k => [k, k && "vader-" + k, root.o[k || "nu"]]); onValt: v => root.visaVader(root.vader, root.tid, v) }
                    Not { x: root.kol + 8; width: parent.width - x; text: root.o.not; topPadding: 2 }
                }
                Column { visible: root.visad === "egna"; width: parent.width; spacing: 8; topPadding: 6
                    Item { width: parent.width; height: 26
                        Rubrik { text: root.o.bilder; anchors.verticalCenter: parent.verticalCenter }
                        Row { id: valja; x: root.kol + 8; spacing: 6; anchors.verticalCenter: parent.verticalCenter
                            Knapp { val: false; vald: !egna.antal; text: root.o.filer; onValj: { root.fragar = true; egna.valj(false); } }
                            Knapp { val: false; vald: !egna.antal; text: root.o.mapp; onValj: { root.fragar = true; egna.valj(true); } } }
                        Not { anchors { left: valja.right; leftMargin: 14; right: parent.right; verticalCenter: parent.verticalCenter } text: egna.ord; maximumLineCount: 2 } }
                    Item { width: parent.width; height: 26; visible: egna.antal > 1
                        Rubrik { text: root.o.byt; anchors.verticalCenter: parent.verticalCenter }
                        Row { id: ofta; x: root.kol + 8; spacing: 3; Repeater { model: [300, 1800, 3600, 86400]; Knapp { required property int modelData; text: root.o["s" + modelData]; vald: egna.ofta === modelData; Accessible.name: root.o.byt + ": " + text; onValj: egna.setOfta(modelData) } } }
                        Knapp { anchors { left: ofta.right; leftMargin: 14 } val: false; text: root.o.nasta; onValj: egna.nasta() } }
                    Item { width: parent.width; height: 26; visible: egna.antal > 0
                        Rubrik { text: root.o.visas; anchors.verticalCenter: parent.verticalCenter }
                        Row { id: ovan; x: root.kol + 8; spacing: 3; Repeater { model: ["allt", "klocka", "inget"]; Knapp { required property string modelData; text: root.o[modelData]; vald: egna.visas === modelData; Accessible.name: root.o.visas + ": " + text; onValj: egna.setVisas(modelData) } } }
                        Not { visible: egna.visas === "allt"; anchors { left: ovan.right; leftMargin: 14; right: parent.right; verticalCenter: parent.verticalCenter } text: root.o.vadret + root.ortNamn + "."; maximumLineCount: 1; elide: Text.ElideRight } }
                }
                Rad { visible: root.visad === "rymden"; rubrik: root.o.plats; nu: root.plats; val: ["", "alfa", "kepler16", "betelgeuse", "trappist", "orion"].map(k => [k, k && "plats-" + k, root.o[k || "dagens"]]); onValt: v => samlare.setPlace(v) }
                Rad { visible: root.visad === "fonster"; rubrik: root.o.planet; nu: root.planet; val: ["merkurius", "venus", "jorden", "manen", "mars", "jupiter", "saturnus"].map(k => [k, "planet-" + k, root.o[k]]); onValt: v => samlare.setPlanet(v) }
                Item { visible: root.iHamnen; width: parent.width; height: 48
                    Rubrik { text: root.o.himmel }
                    Row { x: root.kol + 8; spacing: 3; Repeater { model: ["auto", "off", ...(root.platsen?.skies ?? ["sunset", "rays", "thunder", "aurora", "rainbow"])]; Knapp { required property string modelData; text: root.o[modelData + "_" + root.visad] ?? root.o[modelData]; vald: (root.shows.sky ?? "auto") === modelData; Accessible.name: root.o.himmel + ": " + text; onValj: samlare.setShow("sky=" + modelData) } } }
                    Not { x: root.kol + 8; y: 30; text: root.o.himmel_ }
                }
                Item { visible: root.iHamnen; width: parent.width; height: Math.max(80, saker.height)
                    Column { spacing: 4
                        Rubrik { text: root.o.ibild }
                        Not { width: root.kol - 10; text: root.o.auto_ }
                        Knapp { val: false; text: root.o.noll; visible: Object.keys(root.shows).some(k => k !== "wall"); onValj: samlare.setShow("auto") }
                    }
                    Grid { id: saker; x: root.kol + 8; columns: 2; columnSpacing: 24; rowSpacing: 4
                        Repeater { model: root.platsen?.things ?? ["people", "planes", "homes", "boats", "lamps", "birds", "bridge", "meteors", "fireworks"]
                            Item { id: sak; required property string modelData; readonly property string nu: root.shows[modelData] ?? "auto"; width: (root.b - root.kol - 32)/2; height: 26
                                Ordet { text: root.o[sak.modelData + "_" + root.visad] ?? root.o[sak.modelData]; font.pixelSize: 13; anchors.verticalCenter: parent.verticalCenter }
                                Row { anchors.right: parent.right; spacing: 3; Repeater { model: ["auto", "off", "on"]; Knapp { required property string modelData; text: root.o[modelData]; vald: sak.nu === modelData; Accessible.name: root.o[sak.modelData] + ": " + text; onValj: samlare.setShow(sak.modelData + "=" + modelData) } } }
                            } }
                    }
                }
                Item { width: parent.width; height: 26
                    Rubrik { text: root.o.lage; anchors.verticalCenter: parent.verticalCenter }
                    Row { id: lagen; x: root.kol + 8; spacing: 3; Repeater { model: ["quiet", "full"]; Knapp { required property string modelData; text: root.o[modelData]; vald: root.mode === modelData; onValj: samlare.setMode(modelData) } } }
                    Not { anchors { left: lagen.right; leftMargin: 14; verticalCenter: parent.verticalCenter } text: root.o.lage_ }
                }
            }
            Rectangle { width: parent.width; height: 1; color: "#3b4450" }
            Item { width: parent.width; height: 26
                Reglage { visible: program.kanStarta; on: program.auto; text: root.o.start; anchors.verticalCenter: parent.verticalCenter; onBytt: program.setAuto(!program.auto) }
                Row { anchors.right: parent.right; spacing: 6
                    Knapp { val: false; text: root.o.fel; onValj: { root.hide(); program.rapport(); } }
                    Knapp { val: false; text: root.o.kallor; onValj: { root.hide(); program.kallor(); } }
                    Knapp { val: false; text: root.o.avsluta; onValj: program.avsluta() }
                }
            }
        }
    }
}
