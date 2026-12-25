#version 440
// The real sky: the Milky Way (NASA, Gaia) and 100,000 stars from the Hipparcos catalogue, each drawn as a point at its true place, brightness and colour.
// hx, hy, hz = right, up, forward in the equator frame of J2000. STEREO: a wide view that keeps round things round (Himlen).
layout(location=0) in vec2 qt_TexCoord0; layout(location=0) out vec4 ut;
layout(std140, binding=0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float pix; float vg; float styrka; vec4 ruta; vec3 hx; float mgr; vec3 hy; float t; vec3 hz; float blink; vec3 zen; float mark; vec4 skiva; };                                         // skiva: no stars shine through the Moon (STEREO)
layout(binding=1) uniform sampler2D vintergata; layout(binding=2) uniform sampler2D starka; layout(binding=3) uniform sampler2D svaga;
#include "noise.glsl"
#include "karta.glsl"
vec3 punkter(sampler2D s, int N, vec2 q, float ra, float de, float stor){
    int H = N/2; float v = (.5 - de/PI)*float(H); int r0 = int(floor(v)), rs = fract(v) < .5 ? -1 : 1; vec3 ljus = vec3(0.);
    for (int j = 0; j < 2; j++){
        int r = r0 + j*rs; if (r < 0 || r >= H) continue; float dc = (90. - (float(r) + .5)*180./float(H))*PI/180.; int n = max(3, int(float(N)*cos(dc))); float f = ra/(2.*PI)*float(n); int c0 = int(floor(f)), cs = fract(f) < .5 ? -1 : 1;
        for (int i = 0; i < 2; i++){
            int c = (c0 + i*cs + n)%n; vec4 a = texelFetch(s, ivec2(2*c, r), 0); if (a.b < .002) continue;
            float sr = (float(c) + a.r)/float(n)*2.*PI, sd = PI*.5 - (float(r) + a.g)*PI/float(H); vec3 dir = vec3(cos(sd)*cos(sr), cos(sd)*sin(sr), sin(sd)); float z = dot(dir, hz); if (z < -.9) continue; vec2 b = vec2(dot(dir, hx), dot(dir, hy))/
#ifdef STEREO
                (1. + z)*2.;
#else
                max(z, .01);
#endif
            float d = length(b - q)/pix; if (d > stor) continue;                                                          // measured in the picture, so a star is round in the corners too
            float m = (255. - a.b*255.)/20. - 2.; if (m > mgr) continue; float fl = pow(10., -.46*(m - 4.3)); vec3 k = texelFetch(s, ivec2(2*c + 1, r), 0).rgb; k = mix(vec3(1.), k*k/max(max(k.r*k.r, k.g*k.g), k.b*k.b), .75);
            float bl = 1.; if (blink > 0.){ float hz1 = dot(dir, zen); float sv = blink*(.10 + .55*pow(clamp(1. - hz1, 0., 1.), 5.)); bl = 1. + sv*sin(t*(5. + 6.*a.r) + 40.*a.g)*sin(t*(3.1 + 4.*a.g) + 17.*a.r); }
            float w = .78 + .20*pow(fl, .22), karna = exp(-d*d/(w*w))*min(fl*1.7, 10.)/(w*w), kv = d/(1.0 + .34*pow(fl, .30)); float gl = .22*pow(fl, .70)/pow(1. + kv*kv, 1.32);
            ljus += k*(karna + gl*smoothstep(stor, stor*.45, d))*bl*smoothstep(mgr, mgr - .8, m);
        }
    }
    return ljus;
}
void main(){
    vec2 q = ruta.xy + qt_TexCoord0*ruta.zw;
#ifdef STEREO
    float k = dot(q, q); vec3 rd = (4.*(q.x*hx + q.y*hy) + (4. - k)*hz)/(4. + k);
#else
    vec3 rd = normalize(hz + q.x*hx + q.y*hy);
#endif
    float ra = atan(rd.y, rd.x); if (ra < 0.) ra += 2.*PI; float de = asin(clamp(rd.z, -1., 1.)); vec3 c = vec3(0.);
    if (vg > 0.){
        vec2 uv = vec2(fract(.5 - ra/(2.*PI)), .5 - de/PI); vec3 v = farg(vintergata, mjuk(vintergata, uv), 3.); v = v*v; float Y = dot(v, vec3(.3, .6, .1));      // the map is stored as a square root of light
        v = max(mix(vec3(Y), v, 1.15), 0.)*smoothstep(.012, .15, Y)*1.12; c += vg*v*.34*vec3(1.0, .97, 1.02);
    }
    c += styrka*(punkter(starka, 120, q, ra, de, 46.) + punkter(svaga, 1440, q, ra, de, 5.));
#ifdef STEREO
    float hz1 = dot(rd, zen); c *= smoothstep(-.01, .10, hz1)*exp(-.16/max(hz1 + .03, .03)*mark)*smoothstep(skiva.z - pix, skiva.z + pix, length(q - skiva.xy));
    ut = vec4(1. - exp(-c), 0.)*qt_Opacity;                                                                    // light on top of the sky behind
#else
    c += vec3(.0011, .0014, .0022); ut = vec4(korn(film(c*.8), gl_FragCoord.xy), 1.)*qt_Opacity;
#endif
}
