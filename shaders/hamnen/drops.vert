#version 440
// Drops on the window glass: a few small quads (same trick as fall.vert). Numbers 0..3 are running drops, 4..7 their trails, the rest sit still.
// One varying: (4*centre + 1 + place in the quad) for each axis, centre in whole frame pixels.
layout(location=0) in vec4 qt_Vertex; layout(location=1) in vec2 qt_MultiTexCoord0; layout(location=0) out vec2 qt_TexCoord0;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float n; float wet; float seed; vec2 area; vec2 radii; vec4 place;
    vec4 run0; vec4 run1; vec4 run2; vec4 run3; vec4 tail0; vec4 tail1; vec4 tail2; vec4 tail3;
};      // area: the item's size.  place: as in fall.vert.  run: x, y (share of the item), radius (frame px), strength.  tail: x, y of the top, y of the bottom, strength
vec3 hash3(float i, float s) { vec3 p = fract(vec3(i, i, i)*vec3(.1031, .1030, .0973) + s*vec3(.317, .571, .829)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx)*p.zyx); }
void main() {
    int i = int(qt_MultiTexCoord0.x*(4.*n - 1.) + .5), k = i/4, c = i - 4*k; float row = qt_MultiTexCoord0.y;
    vec2 q = c == 0 ? vec2(0., 0.) : c == 1 ? vec2(0., row) : c == 2 ? vec2(1., row) : vec2(1., 1.);
    vec2 frame = vec2(3840., 2160.), at, size; float s = 1.;
    if (k < 4) { vec4 r = k == 0 ? run0 : k == 1 ? run1 : k == 2 ? run2 : run3; at = r.xy*frame; size = vec2(2.*r.z, 2.5*r.z); s = r.w; }
    else if (k < 8) { vec4 t = k == 4 ? tail0 : k == 5 ? tail1 : k == 6 ? tail2 : tail3; at = vec2(t.x, .5*(t.y + t.z))*frame; size = vec2(23., (t.z - t.y)*frame.y); s = t.w; }
    else {
        vec3 a = hash3(float(k) + 1., seed), b = hash3(float(k) + 911., seed + 5.);
        float there = smoothstep(b.x*.85, b.x*.85 + .15, wet);                 // it shrinks away when the glass dries
        float r = mix(radii.x, radii.y, a.z*a.z)*(.45 + .55*there); at = a.xy*frame; size = vec2(2.*r, 2.*r*(1. + .35*b.y)); s = there > .01 ? .55 + .45*b.z : 0.;
    }
    if (s < .004) { gl_Position = vec4(2., 2., 2., 1.); qt_TexCoord0 = vec2(1.); return; }
    at = floor(at);
    // the kind of quad goes with the centre: trails have an odd column
    at.x = floor(at.x*.5)*2. + (k >= 4 && k < 8 ? 1. : 0.);
    qt_TexCoord0 = 4.*at + 1. + q;
    gl_Position = qt_Matrix*vec4((at + (q - .5)*size)*place.x + place.yz, 0., 1.);
}
