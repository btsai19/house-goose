// Film finish: bloom, AgX with a firmer contrast, vignette, grain.
import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const Finish = { uniforms: { tDiffuse: { value: null }, exposure: { value: 1.46 }, t: { value: 0 }, aspect: { value: 1.78 }, fade: { value: 1 } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float exposure,t,aspect,fade;
  const mat3 A=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859),B=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405),
  C=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956),D=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
  vec3 curve(vec3 x){vec3 a=x*x,b=a*a;return 15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;}
  vec3 agx(vec3 c){c=A*(C*c);c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.);c=curve(c);
    float l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*1.26;c=max(c,0.);c=mix(c,c*c*(3.-2.*c),.74);  // firmer mid contrast
    c=B*c;c=pow(max(c,0.),vec3(2.2));return clamp(D*c,0.,1.);}
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec3 c=texture2D(tDiffuse,u).rgb*exposure*fade;vec2 d=(u-.5)*vec2(min(aspect,1.78)/1.78,1.);c*=1.-.62*smoothstep(.36,.82,length(d));c=agx(c);c=pow(c,vec3(1./2.2));c+=(h(gl_FragCoord.xy+fract(t)*61.)-.5)*.022;gl_FragColor=vec4(c,1.);}` };

export function buildPost(renderer, scene, camera, tier) {
  const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: tier.msaa }), c = new EffectComposer(renderer, rt); c.addPass(new RenderPass(scene, camera));
  let bloom = null; if (tier.bloom) { bloom = new UnrealBloomPass(new T.Vector2(256, 256), .20, .72, 1.05); c.addPass(bloom); }
  const finish = new ShaderPass(Finish); c.addPass(finish);
  return { finish: finish.uniforms, size(w, h, pr) { c.setPixelRatio(pr); c.setSize(w, h); if (bloom) bloom.setSize(w * pr * tier.bloom, h * pr * tier.bloom); finish.uniforms.aspect.value = w / h; }, render(dt) { finish.uniforms.t.value += dt; c.render(dt); } };
}
