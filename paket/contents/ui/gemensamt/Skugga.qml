import QtQuick

// Every shader in the wallpaper: with our own vertex shader (see shaders/plan.vert). sparas: the result is kept as a texture and only drawn
// again when one of its numbers changes. Every such update makes Qt draw one extra frame, so everything that is kept follows the same slow beat
// (Scen: nu, tidK); what moves faster is drawn directly.
ShaderEffect { property bool sparas: true; layer.enabled: sparas; layer.smooth: true; vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb") }
