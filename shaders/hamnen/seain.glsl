// What the sea's shaders are given: water.frag (Quiet) and waterfull.frag (All out)
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float time; float wind; float gust; vec4 part; vec4 cam; vec4 tiles; vec4 gustLen; vec4 capil; vec4 lowPart; vec4 mirPart; vec4 pic;
    vec3 gustDrift; float vis; vec3 sunDir; float shareSun; vec3 sunIll; vec3 moonDir; float mirrorSoft; vec3 moonIll; float rain; vec3 body; float foggy; vec3 fogCol; float cloudBase; vec3 foamCol; float samples; vec3 skyAmb; float hs;
    vec2 windTo; vec2 drift; vec2 camXY; float moonGlit; float snow; vec4 shore; vec2 lee; vec2 foamDrift; float fogUp; float wrinkles;      // wrinkles: All out: a fourth size of waves, the smallest, close to the camera
    vec4 glint; vec4 glint2; vec4 foamy; vec4 foamLen; float calmer; float lampLight; vec4 crests; vec4 look; vec4 lacy; vec3 seaTint; vec3 flashSea; vec4 rTown; vec4 surf; vec2 sweep; vec4 train; float slant; vec3 stirred;      // train, slant: surf.glsl; stirred: light from the depth in the shallows.   calmer: All out: steps of smoothing of the smallest waves in light wind; look.js: sea.glint, sea.foamLook; foamLen.w and mirrorSoft: modes.js
};
layout(binding = 1) uniform sampler2D w0;
layout(binding = 2) uniform sampler2D w1;
layout(binding = 3) uniform sampler2D w2;
layout(binding = 4) uniform sampler2D lowT;
layout(binding = 5) uniform sampler2D domeT;
layout(binding = 6) uniform sampler2D mir0;
layout(binding = 7) uniform sampler2D mir1;
layout(binding = 8) uniform sampler2D mir2;
layout(binding = 9) uniform sampler2D mir3;
layout(binding = 10) uniform sampler2D shadeT;
layout(binding = 11) uniform sampler2D cnoise;
layout(binding = 12) uniform sampler2D foamA;
layout(binding = 13) uniform sampler2D foamB;
layout(binding = 14) uniform sampler2D foamT;
layout(binding = 15) uniform sampler2D solidT;
layout(binding = 16) uniform sampler2D townS;
