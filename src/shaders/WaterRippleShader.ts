import * as THREE from 'three'

export const WATER_RIPPLE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const WATER_RIPPLE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uIsDivine;
  uniform vec2 uRippleCenter;
  uniform float uRippleTime;
  varying vec2 vUv;

  void main() {
    vec2 centered = vUv - vec2(0.5);
    float edgeMask = smoothstep(0.5, 0.14, length(centered));

    // Ambient gentle surface undulation
    float waveA = sin(vUv.x * 26.0 + uTime * 1.1) * cos(vUv.y * 22.0 - uTime * 0.85);
    float waveB = sin((vUv.x - vUv.y) * 34.0 - uTime * 1.4);
    float ambientWave = (waveA + waveB * 0.5) * 0.03;

    // Interactive click/pointer concentric ripple
    float rDist = distance(vUv, uRippleCenter);
    float age = max(0.0, uTime - uRippleTime);
    float ringFront = age * 0.34;
    float ringBand = exp(-pow((rDist - ringFront) * 18.0, 2.0)) * exp(-age * 1.25);
    float interactiveRipple = sin((rDist - ringFront) * 70.0) * ringBand;

    // Reflected motion shimmer representing the 6 panoramic gallery rows & overhead stream
    float galleryBands = sin(vUv.x * 22.0 + uTime * 0.9 + interactiveRipple * 3.0) * 0.5 + 0.5;
    float overheadBand = sin(vUv.y * 16.0 - uTime * 1.35 + ambientWave * 8.0) * 0.5 + 0.5;
    float reflection = (galleryBands * 0.55 + overheadBand * 0.45);

    vec3 divineBase = vec3(0.99, 0.93, 0.88);
    vec3 divineGold = vec3(0.92, 0.78, 0.42);
    vec3 divineAnkh = vec3(0.25, 0.88, 0.82);

    vec3 twilightBase = vec3(0.03, 0.02, 0.06);
    vec3 twilightCyan = vec3(0.0, 0.94, 1.0);
    vec3 twilightRose = vec3(1.0, 0.16, 0.52);

    vec3 divineCol = mix(divineBase, divineGold, reflection * 0.36);
    divineCol = mix(divineCol, divineAnkh, max(0.0, interactiveRipple) * 0.55);

    vec3 twilightCol = mix(twilightBase, twilightCyan, galleryBands * 0.24);
    twilightCol = mix(twilightCol, twilightRose, overheadBand * 0.22);
    twilightCol += (twilightCyan * 0.65 + twilightRose * 0.35) * max(0.0, interactiveRipple) * 0.85;

    vec3 col = mix(twilightCol, divineCol, uIsDivine);
    float spec = pow(max(0.0, 0.5 + ambientWave * 6.0 + interactiveRipple * 0.8), 4.0) * 0.28;
    col += spec;

    gl_FragColor = vec4(col, edgeMask * mix(0.88, 0.82, uIsDivine));
  }
`

export function createWaterRippleMaterial(isDivine: boolean): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: WATER_RIPPLE_VERTEX,
    fragmentShader: WATER_RIPPLE_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uIsDivine: { value: isDivine ? 1.0 : 0.0 },
      uRippleCenter: { value: new THREE.Vector2(0.5, 0.5) },
      uRippleTime: { value: -10.0 },
    },
    transparent: true,
    depthWrite: false,
  })
}
