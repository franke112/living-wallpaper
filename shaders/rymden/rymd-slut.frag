#version 440
// The last pass of the space scene, every frame: the stars, the points and the discs of the suns, and on top of them the globe that was drawn into a texture
// (rymd-sten / rymd-gas / rymd-ros). The drift of the camera only moves things here, with sub-pixel accuracy. All light is linear until the film curve.
layout(location=0) in vec2 qt_TexCoord0; layout(location=0) out vec4 ut;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float tid; float korn; float blossa;
    vec2 duk; vec2 drift; vec4 film_; vec4 rect; vec4 stjarnor;                  // duk: size in pixels; rect: where the kept globe lies; stjarnor: xy drift, z share of cells with one, w the brightest
    vec4 skiva0; vec4 skiva1; vec4 farg0; vec4 farg1; vec4 rand0;                // the suns: centre xy, radius, limb darkening; colour*light, halo; rand0: x,y halo of each, z granulation, w: a near sun-like star (1), in All out with its surface (2)
    vec4 p0; vec4 p1; vec4 p2; vec4 p3; vec4 p4; vec4 c0; vec4 c1; vec4 c2; vec4 c3; vec4 c4;      // points: x, y, peak, sigma; colour, faint glow round it
    vec4 prick;                                                                  // a planet crossing the first sun: x, y, radius
    vec4 halv0; vec4 halv1; vec4 halvljus;                                       // tiny worlds beyond the star, almost full: x, y, radius, light; halvljus: xy towards the sun on the screen
};
layout(binding=1) uniform sampler2D klot;
#include "noise.glsl"
#include "film.glsl"
vec3 stjarnfalt(vec2 p){
    const float R = 74.; vec2 q = p/R, cell = floor(q); vec3 h = h33(vec3(cell, 17.)); if (h.z > stjarnor.z) return vec3(0.);
    vec2 pos = (cell + .06 + .88*h.xy)*R; vec2 d = p - pos; float r2 = dot(d, d); if (r2 > 14.) return vec3(0.);
    vec3 k = h33(vec3(cell, 61.)); float m = k.x*k.x; float ljus = .0022 + stjarnor.w*.55*m*m*m + (k.y > .965 ? stjarnor.w*(k.y - .965)*13. : 0.);
    vec3 f = k.z < .5 ? mix(vec3(1., .72, .48), vec3(1., .92, .84), k.z*2.) : mix(vec3(1., .92, .84), vec3(.70, .80, 1.), k.z*2. - 1.);
    return f*ljus*exp(-r2/1.28);
}
vec3 punkt(vec2 p, vec4 s, vec4 c){
    if (s.z <= 0.) return vec3(0.); vec2 d = p - s.xy; float r2 = dot(d, d), g = s.w*s.w; if (r2 > 3600.) return vec3(0.);
    return c.rgb*(s.z*exp(-r2/(2.*g)) + c.a*s.z*exp(-sqrt(r2)/(s.w*4.))*smoothstep(60., 20., sqrt(r2)));
}
// cells for the granulation: x = distance to the nearest middle, y = to the next, z = the nearest one's own brightness. They boil in whole turns of 1800 s.
vec3 celler(vec3 p){
    const float VARV = 6.2831853/1800.;
    vec3 i = floor(p), f = fract(p); float d1 = 9., d2 = 9., v = 0.;
    for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int l = -1; l <= 1; l++){
        vec3 g = vec3(l, j, k), h = h33(i + g + 19.7); vec3 n = floor(3. + 5.*h33(i + g + 3.1));
        vec3 o = g + .5 + .34*sin(tid*VARV*n + 6.2831853*h) - f; float d = dot(o, o);
        if (d < d1){ d2 = d1; d1 = d; v = h.z - .5; } else if (d < d2) d2 = d;
    }
    return vec3(sqrt(d1), sqrt(d2), v);
}
// All out, a sun-like star close by: granules, the faint network round them, faculae near the limb and one small group of spots. a = the point on the unit disc
float yta(vec2 a, float mu){
    vec3 q = vec3(a, mu);
    vec3 w = vec3(gn(q*23.), gn(q*23. + 9.), gn(q*23. + 17.));
    vec3 A = celler(q*52. + w*.7);
    float syns = smoothstep(.08, .55, mu);                                      // towards the limb the cells are thinner than a pixel
    float l = 1. + (.115*(smoothstep(.0, .42, A.y - A.x) - .62) + .045*A.z)*syns;
    l *= 1. + .030*fb(q*9. + w*.15, 4)*(.4 + .6*syns);
    float fack = smoothstep(.08, .45, fb(q*13. + w*.6 + 31., 4))*smoothstep(.34, .10, abs(a.y + .20 - .15*a.x) - .12);
    l *= 1. + fack*.17*smoothstep(.85, .25, mu)*(.5 + .9*smoothstep(.1, .5, A.y - A.x));
    // the spots: a dark middle, a threaded grey collar, ragged; a pore beside it
    vec2 d = (a - vec2(.50, -.205))*vec2(1./max(mu, .3), 1.);
    d += .0045*vec2(gn(q*120.), gn(q*120. + 5.));
    float r = length(d), tr = gn(vec3(d/max(r, 1e-4)*7., r*60.));
    float halvskugga = smoothstep(.031, .026, r*(1. + .10*tr)), karna = smoothstep(.0145, .0095, r);
    l *= 1. - halvskugga*(.30 + .14*tr) - karna*.45;
    vec2 e = a - vec2(.553, -.190) + .003*vec2(gn(q*150.), gn(q*150. + 7.));
    l *= 1. - .55*smoothstep(.0105, .0050, length(e)) - .30*smoothstep(.0075, .003, length(e - vec2(.017, -.010)));
    return l;
}
// A sun as a disc: darker towards the limb, the edge one pixel soft; round it only the eye's own glow, very weak, three radii out
void skiva(inout vec3 c, vec2 p, vec4 s, vec4 f, float halo, float korning, float sort){
    if (s.z <= 0.) return; vec2 d = p - s.xy; float x = length(d)/s.z; if (x > 4.) return;
    c += f.rgb/max(max(f.r, f.g), max(f.b, 1e-4))*halo*pow(max(1. - (x - 1.)/3., 0.), 3.)*step(1., x);
    float a = clamp((1. - x)*s.z + .5, 0., 1.); if (a <= 0.) return;
    float mu = sqrt(max(1. - x*x, 0.)); vec3 l = f.rgb*(1. - s.w*(1. - vec3(mu)*vec3(1., .93, .84)));
    if (sort > .5) l = f.rgb*(1. - s.w*(1. - mu)*vec3(.86, 1.02, 1.27));        // 5800 K: blue dims more than red towards the limb, so the edge is warmer
    if (sort > 1.5) l *= yta(d/s.z, mu);
    else if (korning > 0.){ vec3 q = vec3(d/s.z, mu); l *= 1. + korning*(gn(q*46. + vec3(0., 0., tid*.01)) + .6*gn(q*97. - vec3(tid*.016, 0., 0.)))*.5; }
    c = mix(c, l*blossa, a);
}
vec3 halv(vec2 p, vec4 s){
    if (s.z <= 0.) return vec3(0.); vec2 d = (p - s.xy)/s.z; float x = length(d); if (x > 1.6) return vec3(0.);
    float a = clamp((1. - x)*s.z + .5, 0., 1.), mu = sqrt(max(1. - x*x, 0.)); return farg0.rgb/max(farg0.r, 1e-3)*vec3(.95, .90, .84)*s.w*a*clamp(dot(d, halvljus.xy)*.45 + mu*.9, 0., 1.);
}
vec4 klotet(vec2 p){                                                            // the kept texture, Catmull-Rom: a sub-pixel drift must not soften it
    vec2 T = vec2(textureSize(klot, 0)), uv = (p - drift - rect.xy)/rect.zw; if (uv.x <= 0. || uv.y <= 0. || uv.x >= 1. || uv.y >= 1.) return vec4(0.);
    vec2 q = uv*T, m = floor(q - .5) + .5, f = q - m;
    vec2 w0 = f*(-.5 + f*(1. - .5*f)), w1 = 1. + f*f*(-2.5 + 1.5*f), w2 = f*(.5 + f*(2. - 1.5*f)), w3 = f*f*(-.5 + .5*f), w12 = w1 + w2;
    vec2 a = (m - 1.)/T, b = (m + w2/w12)/T, c = (m + 2.)/T;
    float k0 = w12.x*w0.y, k1 = w0.x*w12.y, k2 = w12.x*w12.y, k3 = w3.x*w12.y, k4 = w12.x*w3.y;
    vec4 r = textureLod(klot, vec2(b.x, a.y), 0.)*k0 + textureLod(klot, vec2(a.x, b.y), 0.)*k1 + textureLod(klot, vec2(b.x, b.y), 0.)*k2 + textureLod(klot, vec2(c.x, b.y), 0.)*k3 + textureLod(klot, vec2(b.x, c.y), 0.)*k4;
    r /= k0 + k1 + k2 + k3 + k4; return vec4(max(r.rgb, 0.), clamp(r.a, 0., 1.));
}
void main(){
    vec2 p = qt_TexCoord0*duk; vec4 k = klotet(p); vec3 c = vec3(0.);
    if (k.a < 1.){
        c = stjarnfalt(p - stjarnor.xy);
        c += punkt(p, p0, c0) + punkt(p, p1, c1) + punkt(p, p2, c2) + punkt(p, p3, c3) + punkt(p, p4, c4);
        skiva(c, p, skiva0, farg0, rand0.x, rand0.z, rand0.w); skiva(c, p, skiva1, farg1, rand0.y, 0., 0.);
        if (prick.z > 0.) c *= 1. - clamp((prick.z - length(p - prick.xy)) + .5, 0., 1.)*clamp((skiva0.z - length(p - skiva0.xy)) + .5, 0., 1.);
        c += halv(p, halv0) + halv(p, halv1);
    }
    c = c*(1. - k.a) + k.rgb;
    ut = vec4(srgb(film(c, film_)) + dither(floor(gl_FragCoord.xy), korn), 1.)*qt_Opacity;
}
