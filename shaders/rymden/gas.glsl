// The grade of the Orion gas, both modes, before the stars are added: thin gas reaches black sooner (the scene is black first), the core gives the hot star room, the middle tones are the warm red-brown of hydrogen seen by the eye.
vec3 gaston(vec3 c){
    float l = dot(c, vec3(.2126, .7152, .0722)), k = l/(l + .030)/(1. + .55*l);
    return c*k*mix(vec3(1.30, .80, .76), vec3(1.04, .985, .97), smoothstep(.10, .55, l));
}
