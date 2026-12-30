import * as THREE from 'three'

export const EDGE_FADE_CONVEYOR_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying float vWorldZ;
  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldZ = worldPos.z;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

export const EDGE_FADE_CONVEYOR_FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uCenterZ;
  uniform float uHalfSpan;
  uniform float uOpacity;
  uniform vec3 uBorderTint;
  varying vec2 vUv;
  varying float vWorldZ;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    float distZ = abs(vWorldZ - uCenterZ);
    float zFade = 1.0 - smoothstep(uHalfSpan * 0.55, uHalfSpan, distZ);

    float borderX = smoothstep(0.0, 0.025, vUv.x) * smoothstep(1.0, 0.975, vUv.x);
    float borderY = smoothstep(0.0, 0.04, vUv.y) * smoothstep(1.0, 0.96, vUv.y);
    float innerMask = borderX * borderY;

    vec3 col = mix(uBorderTint, tex.rgb, innerMask);
    gl_FragColor = vec4(col, tex.a * zFade * uOpacity);
  }
`

export function createEdgeFadeConveyorMaterial(
  map: THREE.Texture,
  centerZ: number,
  halfSpan: number,
  borderTint: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: EDGE_FADE_CONVEYOR_VERTEX,
    fragmentShader: EDGE_FADE_CONVEYOR_FRAGMENT,
    uniforms: {
      uMap: { value: map },
      uCenterZ: { value: centerZ },
      uHalfSpan: { value: halfSpan },
      uOpacity: { value: 0.94 },
      uBorderTint: { value: new THREE.Color(borderTint) },
    },
    transparent: true,
    side: THREE.DoubleSide,
  })
}
