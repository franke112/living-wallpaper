#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 5b: one tile of sea: slope east, slope north, height m, slope squared. Mipmaps give the mean slope and what is left of the slope under a pixel.
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float tile; float size; float chop; float peaked; };      // chop: 0 round waves, 1 water that gathers in the crests: they are sharp and the troughs wide (All out). peaked: the same for every mode and nearly free: height h -> h + peaked*h*h/2 (in standard deviations)
layout(binding = 1) uniform sampler2D par;
void main() {
    int t = int(tile); float rot = tile*.73, c = cos(rot), s = sin(rot), h = 0.; vec2 sl = vec2(0.);
    if (chop > 0.) {
        vec2 x = qt_TexCoord0*size, x0 = x; float a = 0., b = 0., d = 0.;
        for (int n = 0; n < 2; n++) { vec2 m = vec2(0.); for (int i = 0; i < 96; i++) { vec4 w = texelFetch(par, ivec2(i, t), 0); if (w.z < 1e-5) continue; m += normalize(w.xy)*w.z*sin(6.2831853/size*dot(w.xy, x0) + w.w); } x0 = x + m*chop; }      // where the water that is here now rests
        for (int i = 0; i < 96; i++) { vec4 w = texelFetch(par, ivec2(i, t), 0); if (w.z < 1e-5) continue; vec2 kv = 6.2831853/size*w.xy, u = normalize(w.xy); float k = length(kv), p = dot(kv, x0) + w.w, co = w.z*cos(p); h += co; sl -= kv*w.z*sin(p); co *= k*chop; a += co*u.x*u.x; b += co*u.y*u.y; d += co*u.x*u.y; }
        float jx = max(1. - a, .25), jy = max(1. - b, .25), det = max(jx*jy - d*d, .12); sl = vec2(jy*sl.x + d*sl.y, d*sl.x + jx*sl.y)/det; sl *= min(1., .75/max(length(sl), 1e-4));
    } else for (int i = 0; i < 96; i++) {
        vec4 w = texelFetch(par, ivec2(i, t), 0); if (w.z < 1e-5) continue;
        vec2 kv = 6.2831853/size*w.xy; float k = length(kv), p = 6.2831853*dot(w.xy, qt_TexCoord0) + w.w, st = min(k*w.z, .2), co = cos(p), si = sin(p);
        h += w.z*(co + st*(co*co - .5)); sl -= kv*(w.z*si*(1. + 2.*st*co));
    }
    float sg = max(texelFetch(par, ivec2(96, t), 0).x, 1e-5), up = clamp(h/sg, -2.6, 2.6); sl *= max(1. + peaked*up, .04); h += peaked*sg*(up*up - 1.)*.5;
    sl = vec2(c*sl.x - s*sl.y, s*sl.x + c*sl.y); fragColor = vec4(sl, h, dot(sl, sl));
}
