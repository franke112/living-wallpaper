#version 440
// Same as Qt's own, but built for the same GLSL versions as our fragment shaders: Qt then picks 300 es / 330 instead of falling back to 100 es.
layout(location=0) in vec4 qt_Vertex; layout(location=1) in vec2 qt_MultiTexCoord0; layout(location=0) out vec2 qt_TexCoord0;
layout(std140, binding=0) uniform vbuf { mat4 qt_Matrix; float qt_Opacity; } vb;
void main(){ qt_TexCoord0 = qt_MultiTexCoord0; gl_Position = vb.qt_Matrix*qt_Vertex; }
