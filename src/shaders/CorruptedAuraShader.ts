import * as THREE from 'three'

export const CORRUPTED_AURA_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const CORRUPTED_AURA_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSmokeColor;
  uniform vec3 uRimCyan;
  uniform vec3 uRimRose;
  uniform float uOpacity;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 centered = vUv - vec2(0.5);
    float dist = length(centered);
    float radial = smoothstep(0.52, 0.08, dist);

    vec2 flow = vUv * 3.2 + vec2(sin(uTime * 0.25) * 0.4, -uTime * 0.32);
    float n1 = fbm(flow);
    float n2 = fbm(flow * 1.6 - vec2(0.0, uTime * 0.2));
    float wisp = smoothstep(0.32, 0.85, n1 * 0.65 + n2 * 0.35);

    vec3 col = mix(uSmokeColor, uRimCyan, smoothstep(0.45, 0.9, n2) * 0.45);
    col = mix(col, uRimRose, smoothstep(0.55, 0.95, n1) * 0.35);

    float alpha = radial * wisp * uOpacity;
    gl_FragColor = vec4(col, alpha);
  }
`

export function createCorruptedAuraMaterial(opacity = 0.45): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: CORRUPTED_AURA_VERTEX,
    fragmentShader: CORRUPTED_AURA_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uSmokeColor: { value: new THREE.Color('#7B2CBF') },
      uRimCyan: { value: new THREE.Color('#00F0FF') },
      uRimRose: { value: new THREE.Color('#FF2A85') },
      uOpacity: { value: opacity },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  })
}
