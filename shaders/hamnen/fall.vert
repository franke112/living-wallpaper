#version 440
// Rain and snow: every drop or flake is a small quad of its own, placed by this shader (no full-screen pass, so only the pixels of the drops are drawn).
// The mesh is a GridMesh of 4n-1 x 1 cells: four columns per particle, the cells between particles have no area. One varying only: x = 4*k + 1 + across (k = strength 0..255), y = along.
layout(location=0) in vec4 qt_Vertex; layout(location=1) in vec2 qt_MultiTexCoord0; layout(location=0) out vec2 qt_TexCoord0;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float n; float share; float seed; float kind; float time; float horizon; float skyShare;
    vec2 off; vec2 dir; vec4 size; vec4 place; vec4 wave; vec3 tint; vec3 balance; vec4 curve; vec4 colour; vec3 flash;
};      // size, place, wave: kind 0 a drop's streak, 1 a flake, 2 where a drop hits the ground or the sea.  size: length px, width px, alpha, sky band px.  place: zoom, x, y of frame (0,0) in the item.  wave: sway px, curtain strength, curtain phase, curtain length px
vec3 hash3(float i, float s) { vec3 p = fract(vec3(i, i, i)*vec3(.1031, .1030, .0973) + s*vec3(.317, .571, .829)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx)*p.zyx); }
void main() {
    int i = int(qt_MultiTexCoord0.x*(4.*n - 1.) + .5), k = i/4, c = i - 4*k; float row = qt_MultiTexCoord0.y;
    vec2 q = c == 0 ? vec2(0., 0.) : c == 1 ? vec2(0., row) : c == 2 ? vec2(1., row) : vec2(1., 1.);
    vec3 a = hash3(float(k) + 1., seed), b = hash3(float(k) + 7001., seed + 3.);
    if (b.x >= share) { gl_Position = vec4(2., 2., 2., 1.); qt_TexCoord0 = vec2(1., 0.); return; }
    float f = 1. + floor(a.z*9. - 4.)/16.;                                       // its own speed: a whole number of sixteenths, so that the wrapped offset never jumps
    const float M = 150.; vec2 F = vec2(3840. + 2.*M, 2160. + 2.*M), p = fract(a.xy + off*f)*F - M;
    float v = .55 + .45*b.y;
    vec2 at;
    if (kind > 1.5) {                                                            // a drop hits: a small crown of water, a new place every time
        float t = time*floor(2600. + 1500.*b.z)/1800. + a.z, id = floor(t), ph = fract(t)*3.; vec3 h = hash3(float(k) + 1. + mod(id, 977.)*13., seed + mod(id, 31.)); if (ph > 1.) { gl_Position = vec4(2., 2., 2., 1.); qt_TexCoord0 = vec2(1., 0.); return; }
        float deep = pow(h.y, .62); p = vec2(h.x*(3840. + 2.*M) - M, horizon + 60. + deep*(2260. - horizon)); float near = (p.y - horizon)/700., w = size.y*near*(.6 + .7*ph)*(.7 + .7*h.z);
        at = p + vec2((q.x - .5)*w*1.5, (q.y - 1.)*w*(.5 + 1.1*ph*(2. - ph))); v = (1. - ph*ph)*(.5 + .5*h.z)*min(1., near*2.2); qt_TexCoord0 = vec2(4.*floor(clamp(v, 0., 1.)*255.) + 1. + q.x, q.y); gl_Position = qt_Matrix*vec4(at*place.x + place.yz, 0., 1.); return;
    }
    if (kind < .5) {
        vec2 d = normalize(dir + vec2((b.z - .5)*.045, 0.)), s = vec2(d.y, -d.x);
        at = p + d*size.x*(.6 + .9*b.y*b.y)*(q.y - .5) + s*size.y*(.7 + .6*b.y)*(q.x - .5);
    } else {
        float w = 6.2831853*floor(280. + 500.*b.z)/1800.;                         // whole turns in the 1800 s the clock wraps at
        p.x += wave.x*(sin(time*w + a.z*40.) + .4*sin(time*w*2. + b.y*40.)); p.y += wave.x*.25*sin(time*w*2. + a.x*40.);
        at = p + (q - .5)*size.y*(.65 + .9*b.z*b.z);
    }
    // curtains: the rain is thicker in some places, and they travel with the wind
    v *= 1. + wave.y*sin((p.x - .45*p.y)*6.2831853/wave.w - wave.z)*sin((p.x + .2*p.y)*6.2831853/(wave.w*2.7) - wave.z*.37 + 2.);
    v *= mix(skyShare, 1., smoothstep(horizon - size.w, horizon + 30., p.y));      // against the bright sky a drop is hardly seen
    qt_TexCoord0 = vec2(4.*floor(clamp(v, 0., 1.)*255.) + 1. + q.x, q.y);
    gl_Position = qt_Matrix*vec4(at*place.x + place.yz, 0., 1.);
}
