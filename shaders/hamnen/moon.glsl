// The moon's face as seen from the Earth, 64 pixels wide in the first corner of clearpic.frag's alpha (960x738). u = -1..1 across the disc, y up.
const vec2 MOON_SIZE = vec2(960., 738.); const float MOON_R = 32.;
float moonMade(sampler2D map, vec2 uv) {      // map: 1024x512 with smaller copies; level 3 has as many points across the disc as this picture
    vec2 u = (uv*MOON_SIZE - MOON_R)/(MOON_R - 1.); if (max(u.x, u.y) > 1.1) return 1.; return textureLod(map, vec2(.5 + u.x*.25*(.9 + .1*min(1., dot(u, u))), .5 + u.y*.5), 3.).r;
}
float moonFace(sampler2D made, vec2 u) { return textureLod(made, (MOON_R + vec2(u.x, -u.y)*(MOON_R - 1.))/MOON_SIZE, 0.).a; }
