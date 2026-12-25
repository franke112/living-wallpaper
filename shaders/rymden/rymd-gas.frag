#version 440
// A giant planet (Kepler-16 b): bands of cloud from a map, lit by two suns, with a thin haze at the limb. Drawn into a texture that is kept (Rymden.qml).
// Out: linear light, premultiplied by the coverage; the haze outside the limb is light with no coverage.
layout(location=0) in vec2 qt_TexCoord0; layout(location=0) out vec4 ut;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float foc; float dist; float t; float dis; vec4 ruta; vec2 mitt;
    vec3 mot; vec3 bx; vec3 by; vec3 bz; vec3 sol; vec3 solf; vec3 rim; vec3 rimf; float fint;
};
layout(binding=1) uniform sampler2D karta;
#include "noise.glsl"
const float PI = 3.14159265;
#include "luft.glsl"
// All out: the cloud deck in relief, threads and billows drawn out along the latitude
float moln(vec3 p, vec3 w, float fin_){ vec3 q = vec3(p.xy*26., p.z*84.) + w*1.5; vec3 r = q + gn(q*1.7)*.35; return .55*gn(r) + .30*gn(r*2.07 + w) + .17*fin_*gn(r*4.3 - w); }
// sunlight on the cloud deck: soft terminator (the air carries light a little past it), a little darker towards the limb
float ljus(float mu0, float mu){ return pow(max(mu0, 0.), .85)*pow(max(mu, .02), -.12)*smoothstep(-.02, .22, mu0 + .02); }
void main(){
    vec2 px = ruta.xy + qt_TexCoord0*ruta.zw; vec3 rd = normalize(vec3(px.x - mitt.x, mitt.y - px.y, foc));
    vec3 C = mot*dist; float tn = dot(rd, C); vec3 nara = rd*tn - C; float h = length(nara), fw = max(fwidth(h), 1e-6);
    float kant = clamp((1. - h)/fw + .5, 0., 1.);
    if (tn < 0. || h > 1.04){ ut = vec4(0.); return; }
    float ts = tn - sqrt(max(1. - h*h, 0.)); vec3 n = normalize(rd*ts - C);
    vec3 c = vec3(0.);
    const float H = .0026; const vec3 beta = vec3(.30, .52, 1.0)*27.;
    if (kant > 0.){
        vec3 q = vec3(dot(n, bx), dot(n, by), dot(n, bz));
        float lat = asin(clamp(q.z, -1., 1.)), lon = atan(q.y, q.x);
        float r2 = max(dot(q.xy, q.xy), 1e-5);
        vec3 dx = dFdx(q), dy = dFdy(q);
        // neighbouring bands sway past each other, slowly, a turn there and back in an hour
        float drag = .016*sin(t*2.*PI/3600.)*cos(lat*11.);
        vec2 uv = vec2(lon/(2.*PI) + .5 + drag, .5 - lat/PI);
        vec2 gx = clamp(vec2((q.x*dx.y - q.y*dx.x)/r2/(2.*PI), -dx.z/sqrt(r2)/PI), -.05, .05), gy = clamp(vec2((q.x*dy.y - q.y*dy.x)/r2/(2.*PI), -dy.z/sqrt(r2)/PI), -.05, .05);
        // small eddies finer than the map: push the look up by noise that follows the bands
        float a = lon + drag*2.*PI; vec3 p = vec3(cos(a)*cos(lat), sin(a)*cos(lat), sin(lat));
        vec3 w = vec3(gn(p*38.), gn(p*38. + 17.), gn(p*38. + 31.));
        float fin = gn(vec3(p.xy*46., p.z*210.) + w*1.6) + .5*gn(vec3(p.xy*105., p.z*470.) + w*3.);
        uv += vec2(w.x*.0012, w.z*.0022);
        vec3 fina = pow(textureGrad(karta, uv, gx*.8, gy*.8).rgb, vec3(2.2)), band = vec3(0.);
        for (int k = -5; k <= 5; k++) band += pow(textureLod(karta, vec2(uv.x + float(k)*.031, .5 - lat/PI), 4.5).rgb, vec3(2.2))/11.;      // what the winds have drawn out along the latitude: soft, straight
        vec3 al = mix(band, fina, .30)*(1. + .05*fin);                             // haze lies over the clouds, as on Saturn
        float mu = max(dot(n, -rd), 0.), mu0 = dot(n, sol), mu2 = dot(n, rim);
        if (fint > .5){
            float fot = max(length(dx), length(dy)), f1 = smoothstep(1.2, 3.0, .0036/max(fot, 1e-6));
            vec3 w2 = vec3(gn(p*17. + 3.), gn(p*17. + 23.), gn(p*17. + 41.)) + .35*w;
            float a0 = a; vec3 S1 = vec3(dot(sol, bx), dot(sol, by), dot(sol, bz)), S2 = vec3(dot(rim, bx), dot(rim, by), dot(rim, bz));
            // the sun's direction along the deck, in the same turned frame as p
            float cv = cos(a0 - lon), sv = sin(a0 - lon); S1.xy = mat2(cv, sv, -sv, cv)*S1.xy; S2.xy = mat2(cv, sv, -sv, cv)*S2.xy;
            float h0 = moln(p, w2, f1);
            vec3 t1 = normalize(S1 - p*dot(p, S1) + 1e-5), t2 = normalize(S2 - p*dot(p, S2) + 1e-5);
            mu0 += (h0 - moln(normalize(p + t1*.006), w2, f1))*.060;           // billows: lit on the sun's side, shaded behind
            mu2 += (h0 - moln(normalize(p + t2*.006), w2, f1))*.060;
            al = mix(band, fina, .46)*(1. + .05*fin + .085*h0);
            al *= mix(vec3(1.), vec3(1.07, .99, .90), smoothstep(.05, .55, gn(vec3(p.xy*9., p.z*48.) + w2*1.4)));      // the belts are not one colour
            c = al*(solf*ljus(mu0, mu)*markljus(n, sol, beta, H) + rimf*ljus(mu2, mu)*markljus(n, rim, beta, H));
        } else {
        c = al*(solf*ljus(mu0, mu) + rimf*ljus(mu2, mu));
        // the air above the clouds: bluish, seen where the look goes long through it
        float lang = pow(1. - mu, 3.);
        c = mix(c, vec3(.20, .28, .45)*(solf*smoothstep(-.08, .5, mu0) + rimf*smoothstep(-.08, .5, mu2))*.55, clamp(lang*dis, 0., .8));
        }
    }
    if (fint > .5){
        vec3 kvar, in_ = luften(-C, rd, h < 1., beta, H, sol, solf, rim, rimf, kvar)*(h < 1. ? mix(.21, .34, smoothstep(.985, 1., h)) : .34)*dis;
        in_ *= mix(vec3(1.09, .95, .93), vec3(1.), smoothstep(.985, 1.002, h));    // over the deck the grazing light and the blue air would add up to a green grey
        float tack = 1. - dot(kvar, vec3(.333));
        ut = vec4((c*kvar + in_)*kant + in_*(1. - kant), kant + (1. - kant)*tack)*qt_Opacity;
        return;
    }
    // and a thread of it outside the limb
    vec3 m = nara/max(h, 1e-6);
    vec3 dimma = vec3(.22, .32, .55)*(solf*smoothstep(-.12, .35, dot(m, sol)) + rimf*smoothstep(-.12, .35, dot(m, rim)))*.35*dis*exp(-max(h - 1., 0.)/.0035);
    ut = vec4(c*kant + dimma*(1. - kant), kant)*qt_Opacity;
}
