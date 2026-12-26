#version 440
// Northern lights: one curtain, a band of 320 x 4 cells that hangs from the sky. Seen from above it is a line over the ground (X to the side, Z away from us, in 100 km) with folds that wander along it; its lower edge is 105 km up. So it is large and high where it comes near, and low and small far away, and where a fold turns we look along it: there it is brightest.
layout(location=0) in vec4 qt_Vertex; layout(location=1) in vec2 qt_MultiTexCoord0; layout(location=0) out vec4 on_;
layout(std140, binding=0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float time; vec4 cam; vec4 part; vec4 size; vec4 line; vec4 fold; vec4 look; };      // size: width, height of the item.  line: X from, to, Z, how much nearer it is at one end than at the other.  fold: how large, how many, turns in half an hour, phase.  look: strength, tallness 100 km, seed, rays
const float TAU = 6.2831853;
vec2 plan(float u) { float t = time/1800., w = u*TAU; return vec2(mix(line.x, line.y, u) + fold.x*(sin(w*fold.y + TAU*t*fold.z + fold.w) + .45*sin(w*fold.y*2.3 - TAU*t*fold.z*2. + fold.w*2.)), line.z + line.w*((u - .5)*1.5 + .55*sin(w*1.55 + TAU*t*7. + fold.w*1.7) + .16*sin(w*4.1 - TAU*t*11. + fold.w)) + fold.x*.5*cos(w*fold.y + TAU*t*fold.z + fold.w) + fold.x*.3*cos(w*fold.y*2.3 - TAU*t*fold.z*2. + 1.)); }
float away(vec2 p) { return p.x/max(p.y, 1.); }
void main() {
    float u = qt_MultiTexCoord0.x, f = mix(-.10, 1.45, 1. - qt_MultiTexCoord0.y); vec2 p = plan(u); float x = away(p), dx = (away(plan(u + .0015)) - x)/.0015, Z = max(p.y, 1.), far = sqrt(p.x*p.x + p.y*p.y);
    float e = (1.05 + look.y*f)/far - far*.0078;                                     // the Earth is round: far away they sink
    vec2 px = vec2(1920. + cam.x*x, cam.z - cam.x*e*sqrt(1. + x*x)); vec2 at = (px - part.xy)/part.zw*size.xy;
    on_ = vec4(u, f, .70 + min(1.5, .40/max(abs(dx), .10)), far); gl_Position = qt_Matrix*vec4(at, 0., 1.);
}
