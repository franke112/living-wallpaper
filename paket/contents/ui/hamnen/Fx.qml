import QtQuick
// One shader of a pass. Never seen itself, only through a Pass.
ShaderEffect { property string name: ""; visible: false; blending: false; vertexShader: Qt.resolvedUrl("../../shaders/plan.vert.qsb"); fragmentShader: name ? Qt.resolvedUrl("../../shaders/" + name + ".frag.qsb") : "" }
