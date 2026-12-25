#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 3b: the whole sky with clouds, for the light on the town and for rough water. x: azimuth 0..360 degrees, y: 1 - root of (height/90): horizon at the bottom.
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float vis; float age; float moonOn;
    vec4 cloud; vec4 look; vec4 cam; vec4 part;
    vec3 sunDir; float cirrus; vec3 moonDir; float storm; vec3 sunTop; float steps; vec3 moonTop; float dome;
    vec3 grey; vec3 glow; vec3 glowUp; vec3 airglow; vec2 drift; vec2 windTo; vec4 thin; vec4 thin2; vec4 sunset; vec4 back; vec4 high; vec4 band; vec4 nightC; vec4 bandHue; vec4 blueUp; vec4 blueLow; vec4 blueBand;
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
    float az = qt_TexCoord0.x*2.*PI, v = 1. - qt_TexCoord0.y, el = v*v*PI*.5; vec3 d = vec3(sin(az)*cos(el), cos(az)*cos(el), sin(el));
    vec4 c = cloudsAt(d, 20, 3, .5); fragColor = vec4(clearSky(d, false)*(1. - c.a) + c.rgb, 1.);
}
