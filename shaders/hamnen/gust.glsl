// Gusts: the same field and the same numbers as light.js gustAt(). -1..1, mean 0; the wind there is wind + (gust - wind)*gustAt(p)
float gcell(ivec2 c, int s) { uint h = uint((c.x & 255) + (c.y & 255)*57 + s*131 + 1)*374761393u; h ^= h >> 13; h *= 1274126177u; h ^= h >> 16; return float(h & 65535u)/65535.; }
float gvalue(vec2 p, int s) { ivec2 i = ivec2(floor(p)); vec2 f = fract(p); f = f*f*f*(f*(f*6. - 15.) + 10.); return mix(mix(gcell(i, s), gcell(i + ivec2(1, 0), s), f.x), mix(gcell(i + ivec2(0, 1), s), gcell(i + ivec2(1, 1), s), f.x), f.y); }
float gustAt(vec2 p, vec2 to, vec3 drift, vec4 len) {      // len: the three lengths and how narrow
    vec2 q = vec2(dot(p, to), dot(p, vec2(-to.y, to.x)));
    return clamp((.38*gvalue(q/vec2(len.x, len.x*len.w) - vec2(drift.x, 0.), 0) + .34*gvalue(q/vec2(len.y, len.y*len.w) - vec2(drift.y, 0.), 1) + .28*gvalue(q/vec2(len.z, len.z*len.w) - vec2(drift.z, 0.), 2) - .5)*3.2, -1., 1.);
}
float gustFar(vec2 p, vec2 to, vec3 drift, vec4 len, float foot) {      // the same for a pixel that covers `foot` metres: a gust smaller than that melts into the mean
    vec2 q = vec2(dot(p, to), dot(p, vec2(-to.y, to.x))); vec3 k = 1. - smoothstep(vec3(.25), vec3(.9), foot/(len.xyz*len.w));
    return clamp((.38*k.x*(gvalue(q/vec2(len.x, len.x*len.w) - vec2(drift.x, 0.), 0) - .5) + .34*k.y*(gvalue(q/vec2(len.y, len.y*len.w) - vec2(drift.y, 0.), 1) - .5) + .28*k.z*(gvalue(q/vec2(len.z, len.z*len.w) - vec2(drift.z, 0.), 2) - .5))*3.2, -1., 1.);
}
