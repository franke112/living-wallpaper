#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// The sky of a dark place: the stars of stars.frag, many more of them, and the Milky Way as it really stands there (NASA, Gaia), linear light over the sky part of the picture.
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float limit; vec4 cam; vec4 part; vec3 hx; float gain; vec3 hy; float river; vec3 hz; float dust; vec2 tile; };      // river: how strong the Milky Way is; dust: the stars too faint to be told apart; tile: which two of the four pieces of the fine map (tools/maps/milky.py) are in bandA and bandB
layout(binding = 1) uniform sampler2D strong; layout(binding = 2) uniform sampler2D weak; layout(binding = 3) uniform sampler2D milky; layout(binding = 4) uniform sampler2D bandA; layout(binding = 5) uniform sampler2D bandB;
const float PI = 3.14159265;
vec3 soft(sampler2D t, vec2 uv) {      // B-spline in four looks: the map is five times coarser than the picture
    vec2 s = vec2(textureSize(t, 0)), p = uv*s - .5, f = fract(p); p -= f; vec2 w0 = (1. - f)*(1. - f)*(1. - f)/6., w1 = (4. - 6.*f*f + 3.*f*f*f)/6., w3 = f*f*f/6., w2 = 1. - w0 - w1 - w3, g0 = w0 + w1, g1 = w2 + w3, h0 = p - .5 + w1/g0, h1 = p + 1.5 + w3/g1; h0 = (h0 + .0)/s; h1 = h1/s;
    return (textureLod(t, vec2(h0.x, h0.y), 0.).rgb*g0.x + textureLod(t, vec2(h1.x, h0.y), 0.).rgb*g1.x)*g0.y + (textureLod(t, vec2(h0.x, h1.y), 0.).rgb*g0.x + textureLod(t, vec2(h1.x, h1.y), 0.).rgb*g1.x)*g1.y;
}
vec3 points(sampler2D s, int N, vec2 q, float ra, float de, float far) {
    int H = N/2; float v = (.5 - de/PI)*float(H); int r0 = int(floor(v)), rs = fract(v) < .5 ? -1 : 1; vec3 sum = vec3(0.);
    for (int j = 0; j < 2; j++) {
        int r = r0 + j*rs; if (r < 0 || r >= H) continue; float dc = (90. - (float(r) + .5)*180./float(H))*PI/180.; int n = max(3, int(float(N)*cos(dc))); float f = ra/(2.*PI)*float(n); int c0 = int(floor(f)), cs = fract(f) < .5 ? -1 : 1;
        for (int i = 0; i < 2; i++) {
            int c = (c0 + i*cs + n) % n; vec4 a = texelFetch(s, ivec2(2*c, r), 0); if (a.b < .002) continue; float m = (255. - a.b*255.)/20. - 2.; if (m > limit) continue;
            float sr = (float(c) + a.r)/float(n)*2.*PI, sd = PI*.5 - (float(r) + a.g)*PI/float(H); vec3 d = vec3(cos(sd)*cos(sr), cos(sd)*sin(sr), sin(sd)); float z = dot(d, hz); if (z < .1) continue;
            float l = length((vec2(dot(d, hx), dot(d, hy))/z - q)*cam.x); if (l > far) continue; float fl = pow(10., -.36*(m - 3.4)); vec3 k = texelFetch(s, ivec2(2*c + 1, r), 0).rgb; k = mix(vec3(1.), k*k/max(max(k.r*k.r, k.g*k.g), k.b*k.b), .72);
            float w = .92 + .30*pow(fl, .30); sum += k*fl*(exp(-l*l/(w*w)) + .016/(1. + l*l*.10))*smoothstep(far, far*.35, l)*smoothstep(limit, limit - 1., m);
        }
    }
    return sum;
}
vec3 h3(vec2 p) { vec3 q = fract(vec3(p.xyx)*vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz)*q.zyx); }
void main() {
    vec2 px = part.xy + qt_TexCoord0*part.zw, q = vec2(px.x - 1920., cam.z - px.y)/cam.x; vec3 d = normalize(hz + q.x*hx + q.y*hy); float ra = atan(d.y, d.x); if (ra < 0.) ra += 2.*PI; float de = asin(clamp(d.z, -1., 1.)), el = q.y/length(vec3(q, 1.));
    vec3 c = (points(strong, 120, q, ra, de, 40.) + points(weak, 1440, q, ra, de, 5.))*gain;
    vec3 G = vec3(dot(d, vec3(-.0548756, -.8734371, -.4838350)), dot(d, vec3(.4941094, -.4448296, .7469822)), dot(d, vec3(-.8676661, -.1980764, .4559838))); float b = asin(clamp(G.z, -1., 1.))*180./PI, u = (.5 - atan(G.y, G.x)/(2.*PI))*4., k = floor(u), near_ = smoothstep(19.5, 14., abs(b));
    vec3 v = soft(milky, vec2(fract(.5 - ra/(2.*PI)), .5 - de/PI)); v *= v; vec2 at = vec2((fract(u)*4096. + 4.)/4104., (912. - b*45.511)/1824.); bool A = abs(k - tile.x) < .5, B = abs(k - tile.y) < .5;
    if (near_ > 0. && (A || B)) { vec3 f = A ? textureLod(bandA, at, 0.).rgb : textureLod(bandB, at, 0.).rgb; v = mix(v, f*f, near_); }
    float Y = dot(v, vec3(.3, .6, .1)), in_ = smoothstep(.02, .30, Y); v = max(mix(vec3(Y), v, 1.3), 0.); c += v*(mix(.10, .46, near_) + .95*in_)*river*vec3(1.03, .98, 1.05);
    vec2 g = floor(px*.77); vec3 r = h3(g), r2 = h3(g + 71.); float many = .003 + .05*in_; if (r.x < many) { vec2 o = fract(px*.77) - .25 - .5*r2.xy; c += mix(vec3(1., .82, .66), vec3(.76, .87, 1.), r2.z)*dust*pow(r.y, 5.)*exp(-dot(o, o)*7.); }
    fragColor = vec4(c*exp(-.13/max(el + .015, .015)), 1.);
}
