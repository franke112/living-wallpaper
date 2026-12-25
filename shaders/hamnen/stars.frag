#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// The real stars of the Hipparcos catalogue (the pictures of shaders/gemensamt/stjarnor.frag), linear light, over the sky part of the picture. hx, hy, hz = right, up, forward in the equator frame.
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float limit; vec4 cam; vec4 part; vec3 hx; float gain; vec3 hy; vec3 hz; };
layout(binding = 1) uniform sampler2D strong;
layout(binding = 2) uniform sampler2D weak;
const float PI = 3.14159265;
vec3 points(sampler2D s, int N, vec2 q, float ra, float de, float far) {
    int H = N/2; float v = (.5 - de/PI)*float(H); int r0 = int(floor(v)), rs = fract(v) < .5 ? -1 : 1; vec3 sum = vec3(0.);
    for (int j = 0; j < 2; j++) {
        int r = r0 + j*rs; if (r < 0 || r >= H) continue; float dc = (90. - (float(r) + .5)*180./float(H))*PI/180.; int n = max(3, int(float(N)*cos(dc))); float f = ra/(2.*PI)*float(n); int c0 = int(floor(f)), cs = fract(f) < .5 ? -1 : 1;
        for (int i = 0; i < 2; i++) {
            int c = (c0 + i*cs + n) % n; vec4 a = texelFetch(s, ivec2(2*c, r), 0); if (a.b < .002) continue;
            float m = (255. - a.b*255.)/20. - 2.; if (m > limit) continue;
            float sr = (float(c) + a.r)/float(n)*2.*PI, sd = PI*.5 - (float(r) + a.g)*PI/float(H); vec3 d = vec3(cos(sd)*cos(sr), cos(sd)*sin(sr), sin(sd)); float z = dot(d, hz); if (z < .1) continue;
            float l = length((vec2(dot(d, hx), dot(d, hy))/z - q)*cam.x); if (l > far) continue;
            float fl = pow(10., -.4*(m - 3.)); vec3 k = texelFetch(s, ivec2(2*c + 1, r), 0).rgb; k = mix(vec3(1.), k*k/max(max(k.r*k.r, k.g*k.g), k.b*k.b), .6);
            float w = 1.05 + .16*pow(fl, .3); sum += k*fl*(exp(-l*l/(w*w)) + .010/(1. + l*l*.12))*smoothstep(far, far*.4, l)*smoothstep(limit, limit - 1., m);
        }
    }
    return sum;
}
void main() {
    vec2 px = part.xy + qt_TexCoord0*part.zw, q = vec2(px.x - 1920., cam.z - px.y)/cam.x; vec3 d = normalize(hz + q.x*hx + q.y*hy); float ra = atan(d.y, d.x); if (ra < 0.) ra += 2.*PI; float de = asin(clamp(d.z, -1., 1.));
    float el = q.y/length(vec3(q, 1.)); fragColor = vec4((points(strong, 120, q, ra, de, 24.) + points(weak, 1440, q, ra, de, 4.))*gain*exp(-.18/max(el + .02, .02)), 1.);
}
