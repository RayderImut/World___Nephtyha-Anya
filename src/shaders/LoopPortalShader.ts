import * as THREE from 'three'

export const LOOP_PORTAL_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const LOOP_PORTAL_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uIsDivine;
  uniform float uIntensity;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv - vec2(0.5);
    float r = length(p);
    float angle = atan(p.y, p.x);

    float swirl = sin(angle * 8.0 + r * 20.0 - uTime * 3.2) * 0.5 + 0.5;
    float ring = smoothstep(0.5, 0.22, r) * smoothstep(0.05, 0.28, r);

    vec3 divineCol = mix(vec3(1.0, 0.96, 0.86), vec3(0.96, 0.82, 0.38), swirl);
    vec3 twilightCol = mix(vec3(0.0, 0.94, 1.0), vec3(1.0, 0.16, 0.52), swirl);
    twilightCol = mix(twilightCol, vec3(0.48, 0.17, 0.75), 0.35);

    vec3 col = mix(twilightCol, divineCol, uIsDivine);
    float alpha = ring * (0.28 + 0.72 * uIntensity) * (0.65 + 0.35 * swirl);

    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`

export function createLoopPortalMaterial(isDivine: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: LOOP_PORTAL_VERTEX,
    fragmentShader: LOOP_PORTAL_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uIsDivine: { value: isDivine ? 1.0 : 0.0 },
      uIntensity: { value: 0.45 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  })
}
