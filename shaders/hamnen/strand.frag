#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Where the stones meet the sea, one number for every other column of the frame (3840 x 2160). r: the row, g: the same evened out (the way the shore runs), b: 1 where there is a shore
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; vec4 rTown; };
layout(binding = 1) uniform sampler2D townS;
float land(float x, float y) { vec2 q = (vec2(x, y) - rTown.xy)/rTown.zw; return any(lessThan(q, vec2(0.))) || any(greaterThan(q, vec2(1.))) ? 0. : textureLod(townS, q, 0.).r; }
float row(float x) { for (float y = 1800.; y > 1560.; y -= 5.) if (land(x, y) > .5) { for (int k = 0; k < 5; k++) { y += 1.; if (land(x, y) < .5) break; } return y; } return 0.; }      // from below: the first stone
void main() {
    float x = qt_TexCoord0.x*3840., y = row(x), a = 0., w = 0.; for (int k = -7; k <= 7; k++) { float r = row(x + float(k)*6.), g = exp(-.035*float(k*k)); if (r > 0.) { a += r*g; w += g; } }
    fragColor = vec4(y, w > 0. ? a/w : 0., step(1., y), 1.);
}
