export const starVertexShader = /* glsl */ `
attribute vec3 aColor;
attribute float aSize;
attribute float aPhase;
attribute float aEmphasis;
varying vec3 vColor;
varying float vAlpha;
uniform float uTime;
uniform float uPaused;
uniform float uPixelRatio;
void main() {
  vec3 driftingPosition = position + vec3(sin(uTime * 0.07 + aPhase), cos(uTime * 0.06 + aPhase), sin(uTime * 0.04 + aPhase * 2.0)) * 0.08;
  vec4 mv = modelViewMatrix * vec4(driftingPosition, 1.0);
  float breath = 0.88 + 0.12 * sin(uTime * 0.55 + aPhase);
  float twinkle = 0.82 + 0.18 * sin(uTime * (0.9 + fract(aPhase) * 1.4) + aPhase * 4.0);
  float glow = mix(breath * twinkle, 1.0, uPaused);
  gl_PointSize = clamp(aSize * uPixelRatio * 78.0 / max(14.0, -mv.z), 1.0, 23.0);
  gl_Position = projectionMatrix * mv;
  vColor = aColor;
  vAlpha = aEmphasis * glow;
}
`;

export const starFragmentShader = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - vec2(0.5));
  float core = smoothstep(0.23, 0.01, d);
  float halo = exp(-d * d * 17.0) * 0.38;
  float alpha = (core + halo) * vAlpha;
  if (alpha < 0.01) discard;
  gl_FragColor = vec4(vColor * (0.72 + core * 0.45), alpha);
}
`;
