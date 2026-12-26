#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// A shooting star: a bright head, a tail that is green behind it and dies out golden, and for the big ones a trace that stays a moment. Added to the picture (a = 0), behind clouds and town.
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; vec4 path; vec4 at; vec4 skyPart; vec4 rTown; };      // path: where it starts and its direction, pixels of the frame. at: length of the item, 0..1 of its way, how big, s since it went out
layout(binding = 1) uniform sampler2D lowT;
layout(binding = 2) uniform sampler2D townS;
void main() {
    float s = qt_TexCoord0.x*at.x, y = (qt_TexCoord0.y - .5)*80., L = at.x - 80., head = L*min(at.y, 1.), b = head - s, len = 170. + 420.*at.z, k = min(at.y, 1.);
    float shine = smoothstep(0., .25, k)*(1. - .5*smoothstep(.8, 1., k))*(.65 + .8*at.z), gone = exp(-at.w*9.), w = 1.2 + 1.5*at.z, tail = b > 0. ? exp(-b/len) : 0.;
    float core = tail*exp(-y*y/(w*w*(.35 + .65*tail)))*1.7 + tail*tail*.10*exp(-abs(y)/6.), r2 = b*b*.18 + y*y, spot = exp(-r2/(w*w*4.))*3. + .30*exp(-sqrt(r2)/(5. + 7.*at.z));
    vec3 c = (core*mix(vec3(1., .72, .42), vec3(.55, 1., .82), smoothstep(.15, .7, tail)) + spot*vec3(.92, 1., 1.05))*shine*gone;
    if (at.z > .25 && b > 0.) c += vec3(.35, .8, .62)*.22*at.z*exp(-y*y/(5. + 26.*at.w))*exp(-at.w*1.3)*smoothstep(0., .3, s/L)*smoothstep(L, L*.7, s);
    vec2 p = path.xy + path.zw*s + vec2(-path.w, path.z)*y, q = (p - skyPart.xy)/skyPart.zw, t = (p - rTown.xy)/rTown.zw; c *= clamp(texture(lowT, q).a*1.3 - .3, 0., 1.)*smoothstep(1., .80, q.y); if (all(greaterThan(t, vec2(0.))) && all(lessThan(t, vec2(1.)))) c *= 1. - texture(townS, t).r;
    fragColor = vec4(1. - exp(-c), 0.)*qt_Opacity;
}
