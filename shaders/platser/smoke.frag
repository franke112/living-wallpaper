#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Smoke from a chimney (ui/platser/Smoke.qml). The mouth of the chimney is at the middle of the lower edge; metres = height of the picture in metres. lean: metres to the side for each metre up. Out: colour as the screen shows it, times coverage.
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float time; float lean; float metres; float wide; vec3 colour; float much; vec3 warm; };
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a*noise(p); p = mat2(1.6, 1.2, -1.2, 1.6)*p + 7.3; a *= .5; } return s; }
void main() {
    float h = (1. - qt_TexCoord0.y)*metres, x = (qt_TexCoord0.x - .5)*metres*wide; float up = .85*time;
    x -= lean*h*(.35 + .65*smoothstep(0., 5., h)) + (noise(vec2(h*.35 - up*.35, time*.05)) - .5)*.55*h*.45;
    float r = .16 + .17*h, a = exp(-x*x/(r*r)*1.6); vec2 q = vec2(x/(.35 + .16*h), h*1.1/(1. + .10*h) - up*.75);
    float n = fbm(q*1.5 + 1.3*fbm(q*.9 + vec2(0., time*.07))); a *= smoothstep(.20, .62, n)*smoothstep(-.05, .15, h)*exp(-h*.22)*smoothstep(metres, metres*.55, h)*much;
    fragColor = vec4(colour + warm*exp(-h*1.2), 1.)*clamp(a, 0., 1.)*qt_Opacity;
}
