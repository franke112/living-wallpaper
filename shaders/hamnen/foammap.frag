#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 5c: where the foam lies on one tile of sea. A crest that is too steep breaks; what it leaves stays on the water where the wave passed, and thins out. Reads its own last picture.
// r: fresh foam 0..1, g: breaking at this moment, b: old foam, spread a little
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float dt; float tile; float size; float share; float time; vec4 fade; vec2 windTo; float kept; };      // fade: s fresh, s old, how much of the fresh becomes old, how torn the crests are
layout(binding = 1) uniform sampler2D waveT;
layout(binding = 2) uniform sampler2D par;
layout(binding = 3) uniform sampler2D last;
layout(binding = 4) uniform sampler2D lace;
void main() {
    vec2 q = qt_TexCoord0, e = 1./vec2(textureSize(last, 0)); vec3 sg = max(texelFetch(par, ivec2(96, int(tile)), 0).xyz, vec3(1e-6)); vec4 w = textureLod(waveT, q, 0.);
    float wa = clamp(share, 1e-5, .3), q0 = sqrt(-2.*log(wa)), thr = q0 - (2.30753 + .27061*q0)/(1. + .99229*q0 + .04481*q0*q0);       // the height that this share of the sea is above
    float n = textureLod(lace, q*3. + vec2(17., -11.)*time/1800.*4., 2.).a - .5, n2 = textureLod(lace, q*13. + vec2(-29., 23.)*time/1800.*4., 1.).a - .5;      // moves on, so that it is not always the same place that breaks
    float ro = tile*.73, h = 1.5/256.; vec2 ax = vec2(cos(ro), sin(ro)), ay = vec2(-ax.y, ax.x); float bent = (dot(textureLod(waveT, q - vec2(h, 0.), 0.).xy - textureLod(waveT, q + vec2(h, 0.), 0.).xy, ax) + dot(textureLod(waveT, q - vec2(0., h), 0.).xy - textureLod(waveT, q + vec2(0., h), 0.).xy, ay))/(2.*h*size);
    float x = .40*w.z/sg.x + .68*bent/sg.z - .55*dot(w.xy, windTo)/sg.y + (n*3.6 + n2*2.6)*fade.w, br = smoothstep(thr - .2, thr + 2.4, x);      // high, sharp, and the front of the crest, not its back
    vec4 o = textureLod(last, q, 0.)*kept; float r = textureLod(last, q + vec2(e.x, 0.), 0.).b + textureLod(last, q - vec2(e.x, 0.), 0.).b + textureLod(last, q + vec2(0., e.y), 0.).b + textureLod(last, q - vec2(0., e.y), 0.).b;
    float f = max(o.r*exp(-dt/fade.x), br), old = max(mix(o.b, r*.25, min(dt*1.5, .2))*exp(-dt/fade.y), f*fade.z); if (kept < .5) old = f*fade.z;
    fragColor = share < 1e-5 ? vec4(0., 0., 0., 1.) : vec4(f, br, old, 1.);
}
