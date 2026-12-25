#version 440
// All out: the dust in front of Betelgeuse as a volume, lit from behind by the star: black where it is thick, a soft red glow where it is thin enough for
// light to get through and be scattered. The same clump as in Quiet (rymd-ros.frag), now with depth. Drawn once into a kept texture.
// Out: rgb = scattered light (linear), a = optical depth along the sight line (rymd-ros-full.frag makes the colour of what comes through).
layout(location=0) in vec2 qt_TexCoord0; layout(location=0) out vec4 ut;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; vec4 ruta; vec4 skiva; vec4 farg; vec4 moln;
};
#include "noise.glsl"
const mat3 VRID = mat3(.36, .48, -.80, -.80, .60, .0, .48, .64, .60);
float fn(vec3 p, int n){ float s = 0., a = .5; p = VRID*p; for (int i = 0; i < n; i++){ s += a*gn(p); p = VRID*p*2.03 + 7.1; a *= .52; } return s; }
// density at m (the clump's own units, x y across, z towards the viewer)
float tathet(vec3 m, int okt){
    vec3 q = vec3(m.x*(moln.z/moln.w)*1.4, m.y*1.4, 2.7 + m.z*.9);              // drawn out a little along the sight line, or the average over the depth is a soft blob
    vec3 w = vec3(fn(q*.9, okt), fn(q*.9 + 9., okt), 0.);
    vec3 q2 = q + w*.55;
    float tat = 1. - length(vec3(m.xy + w.xy*.55, m.z*2.3)) + 1.25*fn(q2*1.6, okt) + .55*fn(q2*4.3, okt);
    if (okt > 4){
        vec3 w2 = vec3(fn(q2*5., 3), fn(q2*5. + 4., 3), fn(q2*5. + 8., 3));
        tat += .42*fn(q2*9. + w2*2.2, 3);                                        // torn: threads and holes
    }
    return smoothstep(.10, .50, tat) + .05*smoothstep(-.4, .3, tat);
}
void main(){
    vec2 px = ruta.xy + qt_TexCoord0*ruta.zw; vec2 m = (px - moln.xy)/moln.zw;
    if (dot(m, m) > 5.){ ut = vec4(0.); return; }
    vec3 lj = normalize(vec3((skiva.xy - px)/moln.zw*.35, -1.));                  // towards the light: behind, and a little towards the middle of the star
    float bakom = exp(-max(length(px - skiva.xy)/skiva.z - 1., 0.)/.28), hel = max(farg.r, max(farg.g, farg.b)); vec3 ton = farg.rgb/max(hel, 1e-4);
    const int N = 110; const float Z = .75; float steg = 2.*Z/float(N), j = h21(gl_FragCoord.xy);
    vec3 c = vec3(0.); float tau = 0.;
    for (int k = 0; k < N && tau < 9.; k++){
        vec3 p = vec3(m, Z - (float(k) + j)*steg);                                // from the viewer inwards
        float d = tathet(p, 5); if (d <= .001) continue;
        float dt = d*steg*12.;
        // how much dust lies between this point and the star
        float bak = tathet(p + lj*.06, 3)*.10 + tathet(p + lj*.18, 3)*.16 + tathet(p + lj*.40, 3)*.28 + tathet(p + lj*.75, 3)*.40;
        vec3 Tb = exp(-bak*10.*vec3(.72, 1.0, 1.35));
        c += ton*vec3(1., .72, .55)*hel*bakom*Tb*exp(-tau*vec3(.72, 1.0, 1.3))*(1. - exp(-dt))*.15;
        tau += dt;
    }
    ut = vec4(c, tau)*qt_Opacity;
}
