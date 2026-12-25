// The air: Hillaire 2020 (Rayleigh, Mie, ozone). Metres. Needs the uniform `vis` (m).
const float RG = 6360000., RT = 6460000., PI = 3.14159265;
const vec3 BR = vec3(5.802e-6, 13.558e-6, 33.1e-6);
vec3 BO = vec3(2.05e-6, 1.66e-6, .10e-6);                             // what the ozone takes, as the eye sees it; the passes that make the tables set it from look.js (air.ozone)
const vec3 AN = vec3(.84, 1., 1.24);                                 // haze of small particles scatters blue a little more
void medium(float h, out vec3 r, out float m, out vec3 e) {
    float bm = max(2e-6, 3.912/vis - BR.y)*.92; r = BR*exp(-h/8000.); m = bm*exp(-h/1200.);
    e = r + AN*(m*1.087) + BO*max(0., 1. - abs(h - 25000.)/15000.);
}
float toTop(float r, float mu) { return -r*mu + sqrt(max(0., r*r*(mu*mu - 1.) + RT*RT)); }
bool hitsGround(float r, float mu) { return mu < 0. && r*r*(mu*mu - 1.) + RG*RG >= 0.; }
vec3 trans(sampler2D t, float h, float mu) { return textureLod(t, vec2(clamp((mu + .2)/1.2, 0., 1.)*255. + .5, sqrt(clamp(h/1e5, 0., 1.))*63. + .5)/vec2(256., 64.), 0.).rgb; }
vec3 multi(sampler2D t, float h, float mu) { return textureLod(t, (vec2(clamp(.5 + .5*sign(mu)*sqrt(abs(mu)), 0., 1.), clamp(h/1e5, 0., 1.))*vec2(127., 31.) + .5)/vec2(128., 32.), 0.).rgb; }      // close steps where the sun is near the horizon: with even ones the dusk went out like a lamp
float hg(float c, float g) { float d = 1. + g*g - 2.*g*c; return (1. - g*g)/(4.*PI*d*sqrt(d)); }
