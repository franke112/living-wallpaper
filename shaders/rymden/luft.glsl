// All out: the air of a planet, integrated along the look. Single scattering of two suns, the planet's own shadow in it, and the light reddened on its long
// way through: blue at the day limb, warm where the sun only grazes. The planet is the unit ball; H = the scale height in radii, beta = the air's
// extinction at the ground for red, green and blue.

// the air (density times length, ground density 1) between p and a sun in direction s; -> how much of that sun is seen at all in y
vec2 solvag(vec3 p, vec3 s, float H){
    float r = length(p), mu = dot(p, s)/r, skal = sqrt(.6366*H), t = exp(-max(r - 1., -2.*H)/H), od = t*H/(abs(mu) + skal);
    if (mu >= 0.) return vec2(od, 1.);
    float lagst = r*sqrt(max(1. - mu*mu, 0.));                                  // the ray passes this close before it gets out
    return vec2(max(sqrt(6.2832*H)*exp(-max(lagst - 1., -2.*H)/H) - od, 0.), smoothstep(1. - 1.5*H, 1. + .5*H, lagst));
}
// o = the camera, d = the look, ner = it ends on the ground. -> the light the air itself sends; kvar = what is left of the light from behind
vec3 luften(vec3 o, vec3 d, bool ner, vec3 beta, float H, vec3 s1, vec3 e1, vec3 s2, vec3 e2, out vec3 kvar){
    float tn = -dot(o, d), h2 = max(dot(o, o) - tn*tn, 0.), topp = 1. + 7.*H; kvar = vec3(1.);
    if (h2 >= topp*topp) return vec3(0.);
    float halv = sqrt(topp*topp - h2), t0 = tn - halv, t1 = ner ? tn - sqrt(max(1. - h2, 0.)) : tn + halv;
    vec2 m1 = vec2(dot(d, s1), dot(d, s2)), fas = .62*(1. + m1*m1) + .10/pow(1.49 - 1.4*m1, vec2(1.5));       // air and a little haze that throws the light forward
    vec3 in_ = vec3(0.); float od = 0., forra = t0;
    const int N = 40;
    for (int i = 1; i <= N; i++){
        float u = float(i)/float(N), v = ner ? 1. - (1. - u)*(1. - u) : .5 + .5*(2.*u - 1.)*abs(2.*u - 1.);      // close steps where the air is thick
        float t = mix(t0, t1, v), ds = t - forra; vec3 p = o + d*(t - .5*ds); forra = t;
        float tat = exp(-max(length(p) - 1., 0.)/H), lager = tat*ds; if (lager < 1e-7){ od += lager; continue; }
        vec3 T = exp(-beta*(od + .5*lager)); od += lager;
        vec2 a = solvag(p, s1, H), b = solvag(p, s2, H);
        in_ += T*beta*lager*(e1*fas.x*a.y*exp(-beta*a.x) + e2*fas.y*b.y*exp(-beta*b.x));
    }
    kvar = exp(-beta*od);
    return in_;
}
// the colour a sun has left when its light reaches the ground at this point of the unit ball, 1 with the sun overhead
vec3 markljus(vec3 n, vec3 s, vec3 beta, float H){ vec2 a = solvag(n, s, H); return exp(-beta*.55*max(a.x - H, 0.)); }
