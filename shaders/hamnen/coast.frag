#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// The shore as it runs in the world, bends and all: one point for every 32 pixels of the frame, from the row where the stones begin (strand.frag). xy: metres east and north of the camera, z: metres along the shore from its outermost point, w: 1 where there is a shore
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; vec4 cam; };
layout(binding = 1) uniform sampler2D strandT;
const int N = 121;
vec3 at(int i) { float x = min(float(i)*32., 3838.); vec4 s = texelFetch(strandT, ivec2(int(x*.5), 0), 0); if (s.b < .5) return vec3(0.); float h = atan((x - 1920.)/cam.x), d = cam.w*cam.x/((s.g - cam.z)*cos(h)); return vec3(d*sin(cam.y + h), d*cos(cam.y + h), 1.); }
void main() {
    int i = int(qt_TexCoord0.x*float(N)); vec3 p = at(i), a = p; float l = 0.;
    for (int k = i + 1; k < N; k++) { vec3 b = at(k); if (b.z < .5) break; l += distance(a.xy, b.xy); a = b; }
    fragColor = vec4(p.xy, l, p.z);
}
