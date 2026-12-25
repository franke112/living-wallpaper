// What thick air shows at frame column x and height z (sine of the elevation). Needs: vec3 fogCol; float fogUp (light.fogUp: above 0 by day, below 0 at night).
// By day a little lighter upwards. At night cool and dark above, and warm only low over the town, whose lamps light it.
vec3 fogAt(float x, float z) {
    float up = smoothstep(0., .5, z), n = clamp(-fogUp*2.2, 0., 1.), g = (x - 250.)/850.;
    return fogCol*(1. + max(fogUp, 0.)*up)*mix(vec3(1.), vec3(.46, .54, .64), n*smoothstep(0., .42, z))*(1. + n*vec3(1.15, .75, .35)*exp(-g*g - z*7.));
}
