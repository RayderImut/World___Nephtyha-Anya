import * as THREE from 'three'

export const GOD_RAYS_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const GOD_RAYS_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    float beam1 = sin(vUv.x * 18.0 + uTime * 0.35) * 0.5 + 0.5;
    float beam2 = sin(vUv.x * 9.0 - uTime * 0.22 + 1.4) * 0.5 + 0.5;
    float shafts = mix(beam1, beam2, 0.5);

    float verticalFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
    float edgeFade = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);

    float alpha = shafts * verticalFade * edgeFade * uOpacity;
    gl_FragColor = vec4(uColor, alpha);
  }
`

export function createGodRaysMaterial(color = '#FCE7B2', opacity = 0.24): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: GOD_RAYS_VERTEX,
    fragmentShader: GOD_RAYS_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  })
}
