import * as THREE from 'three'

export const ASTRAL_PARTICLE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  uniform float uPixelRatio;
  uniform float uSizeScale;
  attribute vec3 aStartPosition;
  attribute float aScale;
  attribute float aColorMix;
  varying float vColorMix;
  varying float vAlpha;

  void main() {
    vColorMix = aColorMix;
    float ease = smoothstep(0.0, 1.0, uProgress);
    vec3 pos = mix(aStartPosition, position, ease);

    float angle = uTime * (0.35 + aScale * 0.18) + length(pos.xz) * 0.15;
    pos.x += sin(angle) * 0.12 * (1.2 - ease * 0.5);
    pos.y += cos(angle * 0.85) * 0.12;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float depthSize = (28.0 * aScale * uSizeScale * uPixelRatio) / max(-mvPosition.z, 1.0);
    gl_PointSize = clamp(depthSize, 1.5, 42.0);
    vAlpha = clamp(0.45 + 0.55 * ease, 0.0, 1.0);
  }
`

export const ASTRAL_PARTICLE_FRAGMENT = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  varying float vColorMix;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float core = smoothstep(0.5, 0.06, d);
    float halo = pow(core, 2.1);
    vec3 col = mix(uColorA, uColorB, vColorMix);
    gl_FragColor = vec4(col * (1.0 + core * 0.35), halo * vAlpha * uOpacity);
  }
`

export function createAstralParticleMaterial(
  colorA = '#F6D365',
  colorB = '#00F0FF',
  sizeScale = 1.0
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: ASTRAL_PARTICLE_VERTEX,
    fragmentShader: ASTRAL_PARTICLE_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 1 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uSizeScale: { value: sizeScale },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
      uOpacity: { value: 0.9 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
}
