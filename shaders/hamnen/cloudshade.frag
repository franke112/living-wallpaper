#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 2b: how much of the sun gets through the clouds, seen along the sun's direction, over 32768 x 32768 m that repeat. Moves with the wind by itself (the reader subtracts the drift).
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float vis; float age; float moonOn;
    vec4 cloud; vec4 look; vec4 cam; vec4 part;
    vec3 sunDir; float cirrus; vec3 moonDir; float storm; vec3 sunTop; float steps; vec3 moonTop; float dome;
    vec3 grey; vec3 glow; vec3 glowUp; vec3 airglow; vec2 drift; vec2 windTo; vec4 thin; vec4 thin2; vec4 sunset; vec4 back; vec4 high; vec4 band; vec4 nightC; vec4 bandHue; vec4 blueUp; vec4 blueLow; vec4 blueBand; float veilShade; float shut; float slope; float least;
};
layout(binding = 1) uniform sampler2D airT;
layout(binding = 2) uniform sampler2D skyS;
layout(binding = 3) uniform sampler2D skyM;
layout(binding = 4) uniform sampler2D cnoise;
#include "air.glsl"
#include "clear.glsl"
#include "view.glsl"
#include "clouds.glsl"
#include "sky.glsl"
void main() {
    vec2 q = qt_TexCoord0*32768.; float od = 0.; vec3 s = normalize(vec3(sunDir.xy, max(sunDir.z, slope)));
    for (int i = 0; i < 12; i++) { float h = (float(i) + .5)/12.; od += density(cnoise, vec3(q + s.xy/s.z*(h - .5)*cloud.z, h), i%3 == 1 ? .01 : 0.); }
    od *= cloud.z/12./s.z*.035; float t = mix(least, 1., exp(-od*.5)); fragColor = vec4(vec3(mix(t*exp(-veilShade*cloud.x*evening()), 0., max(max(cloud.w, storm), shut))), 1.);      // a cloud is white all through: it lets some light down whatever its thickness. The thin field takes an even share: its shadow is too soft to see
}
