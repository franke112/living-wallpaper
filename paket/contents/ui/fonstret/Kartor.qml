import QtQuick
import QtCore

// The maps. Only those in `behov` are in memory: the Moon and the Earth take 270-360 MB each while they are shown, nothing afterwards.
// The big ones (tools/maps/bygg-kartor.sh) when they are there, otherwise the compact ones that come with the wallpaper.
Item {
    id: k
    property var behov: []
    readonly property string mapp: StandardPaths.writableLocation(StandardPaths.GenericDataLocation) + "/hemmabild/bilder/"
    readonly property url kompakt: Qt.resolvedUrl("../../assets/maps/")
    visible: false
    Repeater {
        id: r
        model: ["merkurius.ktx", "merkurius-relief.ktx", "venus.ktx", "jorden.ktx", "moln.ktx", "natt.ktx", "manen.ktx", "manen-relief.ktx", "mars.ktx", "mars-relief.ktx",
                "jupiter.ktx", "saturnus.ktx", "ringar.png", "uranus.png", "neptunus.png", "vintergatan.ktx"]
        Karta { required property string modelData; readonly property string namn: modelData.split(".")[0]; fil: k.mapp + modelData; reserv: modelData.endsWith(".ktx") ? k.kompakt + namn + ".jpg" : k.kompakt + modelData; behovs: k.behov.indexOf(namn) >= 0; mipmap: saknas || modelData.endsWith(".png"); smooth: true }
    }
    function laser() { for (let i = 0; i < r.count; i++) { const b = r.itemAt(i); if (b && b.status === Image.Loading) return true; } return false; }      // main.qml waits for this before the scene is thrown away
    function ta(namn) { for (let i = 0; i < r.count; i++) { const b = r.itemAt(i); if (b && b.namn === namn) return b; } return null; }
}
