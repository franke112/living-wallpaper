// The waves that run in to the stones: the same clock for the sea (water.glsl) and for what is thrown up over the stones (surge.frag). Lengths in metres. l: along the shore from the point, s: out from the stones.
// train: phase (whole waves, grows with time), waves per metre, height of a crest over the mean m, how far out they are felt m. slant: waves per metre along the shore: they come in a little askew, with the wind.
float h11(float n) { return fract(sin(mod(n, 8191.)*12.9898 + 4.1)*43758.5453); }
const float ROUND = .0015339808;                                                    // 2 pi/4096: the clock starts again after 4096 waves, and then everything below is back where it was
float wobble(float l) {                                                            // no wave is a straight line, and no two are bent alike: the bends wander as the waves come in
    float p = train.x*ROUND; return .42*sin(l*.021 + 1.3 + p*241.) + .23*sin(l*.053 + 4.1 - p*397.) + .10*sin(l*.131 + p*613.); }
// 0..1.5: how much of a wave this one is, here. They come in groups, a few high ones and then calmer water; each is high in places of its own; and about one in eleven is a great one, over some sixty metres of the shore, wherever it likes
float force(float n, float l) {
    float x = l/(24. + 38.*h11(n*3.7 + .5)) + h11(n)*19., i = floor(x), f = x - i; f *= f*(3. - 2.*f); float here = mix(h11(i + n*131.), h11(i + 1. + n*131.), f)*(.30 + .75*(.5 + .5*sin(n*.71 + 1.9*sin(n*.23))));
    float k = floor(n/11.), at = 40. + 400.*h11(k*2.9 + 7.), wide = 20. + 26.*h11(k*1.3 + 3.), great = n - k*11. == floor(h11(k*5.3 + 1.)*11.) ? exp(-(l - at)*(l - at)/(wide*wide)) : 0.; return mix(here, .95 + .55*h11(k*7.1 + 5.), great); }
float breaks() { return 16. + 48.*train.z; }                                     // so far out from the stones the bottom is felt: there the waves break
float arrive(float l) { return train.x + wobble(l) - slant*l; }                    // a crest is at the stones when this is a whole number
