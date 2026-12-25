import QtQuick
// The picture a pass draws into: linear light in half floats, drawn again only when scheduleUpdate() is called.
ShaderEffectSource {
    property int w: 64
    property int h: 64
    width: w; height: h; textureSize: Qt.size(w, h); format: ShaderEffectSource.RGBA16F; live: false; smooth: true
}
