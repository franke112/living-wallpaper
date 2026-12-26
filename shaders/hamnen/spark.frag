#version 440
// A star of spark.vert: a white hot core with its colour round it. Its tail is what it has thrown off: sparks that stay where they were left and go out one by one (tail_.y: how much of the tail is such glitter, the rest is an even glow). Added to the picture (a = 0), behind the town.
layout(location=0) in vec4 light_; layout(location=1) in vec4 where_; layout(location=2) in vec4 tail_; layout(location=0) out vec4 fragColor;
layout(std140, binding=0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float n; float wind; float open; vec4 place; vec4 at; vec4 make; vec4 form; vec4 colA; vec4 colB; vec4 rTown; };
layout(binding = 1) uniform sampler2D townS;
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
void main() {
    float s = tail_.x, k = floor(tail_.w*.5), burst = tail_.w - 2.*k, x = where_.z, past = where_.w, r2 = x*x + past*past; vec3 c;
    if (burst > .5) { float r = sqrt(r2); c = light_.rgb*light_.a*(exp(-r2*3.2)*2.6 + .20*exp(-r*1.5)*smoothstep(2.6, 1.6, r)) + vec3(1.)*light_.a*exp(-r2*7.)*1.4; }
    else {
        float old = 1. - s, even = exp(-r2*3.0/mix(.22, 1., s))*s*s*s, wide = 1. - .35*s, line = 0.;
        if (tail_.y > 0.) { float cell = tail_.z*95., j = floor(cell), f = fract(cell) - .5, on = h1(vec2(j, k + 3.)), off = (h1(vec2(j + 17., k))*2. - 1.)*(.25 + 1.0*old), flick = .45 + .55*h1(vec2(j, floor(at.w*30.) + k)); line = step(old*.92, on)*exp(-((x - off)*(x - off)*5. + f*f*9.))*(.35 + .65*s)*flick*1.5*wide; }
        float head = exp(-(x*x + past*past)*1.7)*smoothstep(.93, 1., s), halo = .09*exp(-sqrt(r2)*1.25)*s*s;
        c = light_.rgb*light_.a*(mix(even*1.25, line + even*.30, tail_.y) + head*1.7 + halo) + vec3(1., .97, .93)*light_.a*exp(-r2*5.)*smoothstep(.95, 1., s)*.75;
    }
    vec2 t = (where_.xy - rTown.xy)/rTown.zw; if (all(greaterThan(t, vec2(0.))) && all(lessThan(t, vec2(1.)))) c *= 1. - texture(townS, t).r;
    fragColor = vec4(1. - exp(-c*1.35), 0.)*qt_Opacity;
}
