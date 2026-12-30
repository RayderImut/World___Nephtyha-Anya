import * as THREE from 'three'

export const REALM_MORPH_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

export const REALM_MORPH_FRAGMENT = /* glsl */ `
  uniform float uProgress;
  uniform vec3 uColorPrimary;
  uniform vec3 uColorSecondary;
  varying vec2 vUv;

  void main() {
    vec2 centered = vUv - vec2(0.5);
    float d = length(centered);

    float radius = uProgress * 1.15;
    float ring = exp(-pow((d - radius) * 14.0, 2.0));
    float trail = smoothstep(radius, max(0.0, radius - 0.28), d) * (1.0 - uProgress);
    float fadeOut = 1.0 - smoothstep(0.75, 1.0, uProgress);

    vec3 col = mix(uColorPrimary, uColorSecondary, smoothstep(0.0, 0.65, d));
    float alpha = (ring * 0.72 + trail * 0.22) * fadeOut;

    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col, alpha);
  }
`

export function createRealmMorphMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: REALM_MORPH_VERTEX,
    fragmentShader: REALM_MORPH_FRAGMENT,
    uniforms: {
      uProgress: { value: 0 },
      uColorPrimary: { value: new THREE.Color('#F6D365') },
      uColorSecondary: { value: new THREE.Color('#00F0FF') },
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
}
