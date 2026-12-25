#version 440
// A picture with round corners, cut to the shape it is shown in: the menu of the Windows version (windows/ui/Meny.qml).
layout(location=0) in vec2 qt_TexCoord0; layout(location=0) out vec4 fragColor;
layout(std140, binding=0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float corner; float aspect; float pic; };      // corner: radius as a share of the height; aspect: width/height as shown; pic: of the picture itself
layout(binding=1) uniform sampler2D source;
void main() {
    vec2 uv = qt_TexCoord0 - .5; vec2 p = uv*vec2(aspect, 1.); vec2 q = abs(p) - (vec2(aspect, 1.)*.5 - corner);
    float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - corner, a = clamp(.5 - d/max(fwidth(d), 1e-5), 0., 1.);
    if (pic > aspect) uv.x *= aspect/pic; else uv.y *= pic/aspect;
    fragColor = vec4(texture(source, uv + .5).rgb, 1.)*a*qt_Opacity;
}
