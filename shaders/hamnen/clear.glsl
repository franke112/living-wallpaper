// Reading the clear sky of pass 1c. d: world direction, unit. Needs hg() and PI from air.glsl.
vec3 oneLight(sampler2D t, vec3 d, vec3 s, bool disc) {
    float el = asin(clamp(d.z, 0., 1.)), az = abs(mod(atan(d.x, d.y) - atan(s.x, s.y) + PI, 2.*PI) - PI), c = dot(d, s);
    vec2 q = vec2(clamp(az/PI, 0., 1.)*127. + .5, sqrt(el/(.5*PI))*127. + .5)/vec2(256., 128.);
    return textureLod(t, q, 0.).rgb*(3./(16.*PI)*(1. + c*c)) + textureLod(t, q + vec2(.5, 0.), 0.).rgb*(.62*hg(c, .62) + (disc ? .195*hg(c, .93) + .005*hg(c, .992) : .20*hg(c, .85)));
}
