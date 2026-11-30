import React, { useEffect, useRef } from 'react';
import { GlassOpticsConfig, computeAdaptiveBackingDpr } from '../utils/glassOptics';
import { DesktopSceneState, renderDesktopScene } from '../scene/desktopRenderer';

export interface LiquidGlassSurfaceProps {
  /** Source desktop canvas fallback */
  sceneCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  /** Direct scene state for zero-loss vector rendering at up to 6x zoom DPR */
  sceneState: DesktopSceneState;
  /** Loaded desktop wallpaper image reference */
  wallpaperImgRef: React.RefObject<HTMLImageElement | null>;
  /** Viewport logical CSS dimensions */
  viewportWidth: number;
  viewportHeight: number;
  /** Dock capsule position in viewport CSS coordinates */
  dockLeft: number;
  dockTop: number;
  dockWidth: number;
  dockHeight: number;
  /** Physical optics configuration */
  optics: GlassOpticsConfig;
  /** Monotonically increasing render counter triggering an on-demand GPU draw */
  renderVersion: number;
  /** Effective zoom scale (DPR * pinch-zoom * Close-Up zoom) for ultra-sharp backing store */
  effectiveZoomScale: number;
}

const VERTEX_SHADER_SRC = `#version 300 es
precision highp float;

layout(location = 0) in vec2 a_pos;
out vec2 v_uv;

void main() {
  v_uv = a_pos * 0.5 + 0.5;
  // Flip Y so UV (0,0) is top-left matching CSS/Canvas2D coordinates
  v_uv.y = 1.0 - v_uv.y;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

/**
 * Physically-based macOS Tahoe Liquid Glass Optical Fragment Shader:
 * - Continuous squircle SDF with soft floating drop shadow
 * - Plano-convex curved meniscus bevel height profile & 3D surface normal
 * - Exact Snell's Law 3D refraction + Cauchy RGB chromatic dispersion
 * - 12-tap Golden-Angle Vogel disk Gaussian optical blur (lighter at glossy rim, velvety in body)
 * - Adaptive optical vibrancy (zero muddy gray wash over dark windows!)
 * - Scene-coupled Fresnel specular rim illumination + top/bottom glass caustic highlights
 */
const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform sampler2D u_bgTex;
uniform vec2 u_dockSize;
uniform vec2 u_canvasSize;
uniform float u_margin;

uniform float u_ior;
uniform float u_bevelWidth;
uniform float u_refractionDepth;
uniform float u_bevelPower;
uniform float u_dispersion;
uniform float u_blurRadius;
uniform float u_specularIntensity;
uniform float u_saturation;
uniform float u_tintOpacity;
uniform float u_cornerRadius;
uniform float u_dpr;

// Continuous macOS Tahoe capsule corner SDF (exact measured corner curvature n = 2.05)
float sdSquircleBox(vec2 p, vec2 halfSize, float r) {
  float cr = min(r, min(halfSize.x, halfSize.y));
  vec2 q = abs(p) - (halfSize - vec2(cr));
  vec2 m = max(q, 0.0);
  const float n = 2.05;
  float outDist = pow(pow(m.x, n) + pow(m.y, n), 1.0 / n);
  float inDist = min(max(q.x, q.y), 0.0);
  return outDist + inDist - cr;
}

vec2 sdGrad(vec2 p, vec2 halfSize, float r) {
  const float e = 0.55;
  float dx = sdSquircleBox(p + vec2(e, 0.0), halfSize, r) - sdSquircleBox(p - vec2(e, 0.0), halfSize, r);
  float dy = sdSquircleBox(p + vec2(0.0, e), halfSize, r) - sdSquircleBox(p - vec2(0.0, e), halfSize, r);
  vec2 g = vec2(dx, dy);
  float len = length(g);
  return len > 1e-5 ? g / len : vec2(0.0);
}

// Exact Snell's Law 3D refraction offset projected onto background plane
vec2 snellOffset(vec3 N, float ior, float depth) {
  float eta = 1.0 / max(1.01, ior);
  float cosI = clamp(N.z, 0.14, 1.0);
  float sinT2 = eta * eta * max(0.0, 1.0 - cosI * cosI);
  float cosT = sqrt(max(0.02, 1.0 - sinT2));
  float factor = eta * cosI - cosT; // negative when ior > 1 -> bends background rays inward around curved edge
  vec3 R = vec3(factor * N.xy, -eta + factor * N.z);
  float invZ = depth / max(0.35, abs(R.z));
  return R.xy * invZ;
}

float schlickFresnel(float cosTheta, float ior) {
  float r0 = (1.0 - ior) / (1.0 + ior);
  r0 = r0 * r0;
  return r0 + (1.0 - r0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 4.6);
}

// 16-tap Golden-Angle Vogel disk Gaussian blur — silky smooth velvety optical frost
vec3 sampleBlurredChromatic(vec2 uvR, vec2 uvG, vec2 uvB, float blurPx, vec2 texSize) {
  vec2 pxToUv = 1.0 / texSize;
  vec2 minUv = vec2(0.002);
  vec2 maxUv = vec2(0.998);

  if (blurPx < 0.25) {
    float r = texture(u_bgTex, clamp(uvR, minUv, maxUv)).r;
    float g = texture(u_bgTex, clamp(uvG, minUv, maxUv)).g;
    float b = texture(u_bgTex, clamp(uvB, minUv, maxUv)).b;
    return vec3(r, g, b);
  }

  const float GOLDEN_ANGLE = 2.39996323;
  vec3 accum = vec3(0.0);
  float weightSum = 0.0;

  // Center sample
  {
    float w = 1.25;
    float r = texture(u_bgTex, clamp(uvR, minUv, maxUv)).r;
    float g = texture(u_bgTex, clamp(uvG, minUv, maxUv)).g;
    float b = texture(u_bgTex, clamp(uvB, minUv, maxUv)).b;
    accum += vec3(r, g, b) * w;
    weightSum += w;
  }

  for (int i = 0; i < 16; i++) {
    float fi = float(i) + 0.5;
    float radNorm = sqrt(fi / 16.0);
    float angle = fi * GOLDEN_ANGLE;
    vec2 dir = vec2(cos(angle), sin(angle)) * (radNorm * blurPx) * pxToUv;
    float w = exp(-1.95 * radNorm * radNorm);

    float r = texture(u_bgTex, clamp(uvR + dir, minUv, maxUv)).r;
    float g = texture(u_bgTex, clamp(uvG + dir, minUv, maxUv)).g;
    float b = texture(u_bgTex, clamp(uvB + dir, minUv, maxUv)).b;
    accum += vec3(r, g, b) * w;
    weightSum += w;
  }

  return accum / weightSum;
}

vec3 adjustSaturation(vec3 color, float sat) {
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  return mix(vec3(luma), color, sat);
}

void main() {
  vec2 px = v_uv * u_canvasSize;
  vec2 halfSize = u_dockSize * 0.5;
  vec2 p = px - (vec2(u_margin) + halfSize);

  float d = sdSquircleBox(p, halfSize, u_cornerRadius);

  // Ultra-clean floating ambient shadow (barely-there grounding under dock, zero heavy dark outline)
  float dShadow = sdSquircleBox(p - vec2(0.0, 5.5), halfSize - vec2(1.5, 1.5), u_cornerRadius);
  float shadowAlpha = exp(-max(dShadow, 0.0) * 0.10) * 0.24 * smoothstep(-0.5, 2.5, d);

  if (d > 36.0) {
    outColor = vec4(0.0);
    return;
  }

  if (d > 1.0) {
    outColor = vec4(0.0, 0.0, 0.0, shadowAlpha);
    return;
  }

  float edgeDist = max(0.0, -d);
  vec2 grad = sdGrad(p, halfSize, u_cornerRadius);

  // === AUTHENTIC MACOS TAHOE LIQUID GLASS LENS PROFILE ===
  // Flat translucent crystal center + smooth convex optical meniscus strictly in 0..bevelWidth.
  // Near the outer rim, steeper lens curvature pulls & bends nearby light/objects (snow ridge,
  // tractor cab, text) smoothly around the curved perimeter with genuine optical thickness.
  float bevelW = max(u_bevelWidth, 1.0);
  float t = clamp(edgeDist / bevelW, 0.0, 1.0);
  float u = 1.0 - t;
  // Spherical-cap lens slope: steep right at the glass edge, tapering organically to 0 at bevelWidth
  float rimSlope = clamp(pow(u, max(1.15, u_bevelPower - 0.35)) * 0.92, 0.0, 0.93);

  vec2 nXY = grad * rimSlope;
  vec3 N = normalize(vec3(nXY, sqrt(max(0.08, 1.0 - dot(nXY, nXY)))));

  // Exact Snell refraction + subtle Cauchy RGB chromatic dispersion along the curved meniscus
  float iorR = max(1.02, u_ior - u_dispersion * 0.9);
  float iorG = max(1.02, u_ior);
  float iorB = max(1.02, u_ior + u_dispersion * 1.15);

  vec2 offR = snellOffset(N, iorR, u_refractionDepth);
  vec2 offG = snellOffset(N, iorG, u_refractionDepth);
  vec2 offB = snellOffset(N, iorB, u_refractionDepth);

  vec2 uvR = (px + offR) / u_canvasSize;
  vec2 uvG = (px + offG) / u_canvasSize;
  vec2 uvB = (px + offB) / u_canvasSize;

  // Authentic Tahoe blur profile: glossy clearer refraction in the outer curved lens lip,
  // transitioning seamlessly into velvety translucent frosted glass in the interior
  float localBlur = u_blurRadius * mix(0.32, 1.0, smoothstep(0.0, bevelW * 0.85, edgeDist));
  vec3 refracted = sampleBlurredChromatic(uvR, uvG, uvB, localBlur, u_canvasSize);

  // Sample exterior scene right outside the curved edge for physical light-piping & rim coupling
  vec2 extUv = clamp((px + grad * 6.0) / u_canvasSize, vec2(0.002), vec2(0.998));
  vec3 extSample = texture(u_bgTex, extUv).rgb;
  float rimBgLuma = dot(extSample, vec3(0.2126, 0.7152, 0.0722));
  float refLuma = dot(refracted, vec3(0.2126, 0.7152, 0.0722));

  // Vivid optical color transmission
  vec3 glassColor = adjustSaturation(refracted, u_saturation);

  // Clean cool-crystal vibrancy veil (keeps dark Spotify deep obsidian glass while giving bright scenes cool Tahoe lucidity)
  vec3 clearGlassVeil = vec3(0.86, 0.91, 1.0);
  float veilAmount = u_tintOpacity * (0.14 + 0.86 * smoothstep(0.05, 0.72, refLuma));
  glassColor = mix(glassColor, clearGlassVeil, veilAmount);

  // === SUBTLE INTERNAL LIGHT-PIPING INSIDE THE CURVED RIM ===
  // Real thick glass gathers bright light from the scene right behind the rim (snow ridge, yellow tractor)
  // and gently brightens the curved meniscus lip — NO fake dark grooves, NO uniform chalky stroke!
  float rimLensBand = pow(u, 2.6) * smoothstep(0.0, 2.2, edgeDist);
  vec3 pipedLight = max(extSample, refracted) * rimLensBand * 0.16 * smoothstep(0.08, 0.75, max(rimBgLuma, refLuma));
  glassColor += pipedLight;

  // === ANISOTROPIC APPLE LIQUID GLASS SPECULAR RIM ===
  // Delicate, glossy glass edge reflection strongest along top/top-left and bottom internal reflection,
  // tapering softly to near-invisible smoky glass over dark windows (zero flat CSS border look!)
  float fresnel = schlickFresnel(N.z, u_ior);
  float outerGloss = smoothstep(1.6, 0.18, edgeDist);
  float innerLipSheen = smoothstep(4.5, 0.4, edgeDist);

  float topRim = pow(clamp(-grad.y * 0.94 + 0.08, 0.0, 1.0), 1.45);
  float bottomRim = pow(clamp(grad.y * 0.94 + 0.08, 0.0, 1.0), 1.50);
  float diagHighlightA = pow(clamp(dot(grad, normalize(vec2(-0.62, -0.78))), 0.0, 1.0), 2.6);
  float diagHighlightB = pow(clamp(dot(grad, normalize(vec2(0.62, 0.78))), 0.0, 1.0), 2.8);
  float directional =
    0.08 +
    0.72 * max(topRim * 0.92, bottomRim * 0.78) +
    diagHighlightA * 0.46 +
    diagHighlightB * 0.24;

  // Strongly scene-coupled luminance: almost invisible dark crystal over pure black Spotify,
  // crisp luminous ice-glass edge over bright twilight snow & tractor
  float localBrightness = max(rimBgLuma, refLuma * 0.9);
  float sceneGain = 0.14 + 0.92 * smoothstep(0.03, 0.65, localBrightness);

  vec3 rimTint = mix(vec3(0.91, 0.95, 1.0), max(extSample, refracted) * 0.55 + vec3(0.55), 0.42);
  float rimLight =
    (outerGloss * 0.40 + innerLipSheen * 0.10 + fresnel * pow(u, 2.0) * 0.18) *
    directional *
    sceneGain *
    u_specularIntensity;

  glassColor += rimTint * rimLight;

  // Clean resolution-adaptive anti-aliased capsule silhouette (always ~0.75 physical px sharp at any zoom!)
  float aa = clamp(0.75 / max(u_dpr, 1.0), 0.14, 0.75);
  float capsuleAlpha = 1.0 - smoothstep(-aa, aa, d);
  vec3 finalRgb = mix(vec3(0.0), clamp(glassColor, 0.0, 1.0), capsuleAlpha);
  float finalAlpha = max(capsuleAlpha, shadowAlpha * (1.0 - capsuleAlpha));

  outColor = vec4(finalRgb, finalAlpha);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('LiquidGlass shader compile error:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

interface GlState {
  gl: WebGL2RenderingContext;
  program: WebGLProgram;
  vao: WebGLVertexArrayObject;
  texture: WebGLTexture;
  cropCanvas: HTMLCanvasElement;
  cropCtx: CanvasRenderingContext2D;
  uniforms: Record<string, WebGLUniformLocation | null>;
  isSoftwareGl: boolean;
  maxTextureSize: number;
}

const MARGIN_CSS = 72;

export const LiquidGlassSurface: React.FC<LiquidGlassSurfaceProps> = ({
  sceneCanvasRef,
  sceneState,
  wallpaperImgRef,
  viewportWidth,
  viewportHeight,
  dockLeft,
  dockTop,
  dockWidth,
  dockHeight,
  optics,
  renderVersion,
  effectiveZoomScale,
}) => {
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const glStateRef = useRef<GlState | null>(null);
  const contextLostRef = useRef(false);

  // Initialize WebGL2 pipeline once
  useEffect(() => {
    const canvas = glCanvasRef.current;
    if (!canvas) return;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      contextLostRef.current = true;
    };
    const handleContextRestored = () => {
      contextLostRef.current = false;
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: true,
    });

    if (!gl) {
      return () => {
        canvas.removeEventListener('webglcontextlost', handleContextLost);
        canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      };
    }

    // Detect software WebGL (SwiftShader/llvmpipe) to cap DPR cleanly at 1.25 for crisp yet instant renders
    let isSoftwareGl = false;
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugExt) {
      const rendererName = String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '');
      isSoftwareGl = /swiftshader|llvmpipe|software|mesa/i.test(rendererName);
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('LiquidGlass program link error:', gl.getProgramInfoLog(program));
      gl.deleteProgram(program);
      return;
    }

    const vao = gl.createVertexArray();
    const vbo = gl.createBuffer();
    if (!vao || !vbo) return;

    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    const texture = gl.createTexture();
    if (!texture) return;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const cropCanvas = document.createElement('canvas');
    const cropCtx = cropCanvas.getContext('2d');
    if (!cropCtx) return;

    const uniformNames = [
      'u_bgTex',
      'u_dockSize',
      'u_canvasSize',
      'u_margin',
      'u_ior',
      'u_bevelWidth',
      'u_refractionDepth',
      'u_bevelPower',
      'u_dispersion',
      'u_blurRadius',
      'u_specularIntensity',
      'u_saturation',
      'u_tintOpacity',
      'u_cornerRadius',
      'u_dpr',
    ];
    const uniforms: Record<string, WebGLUniformLocation | null> = {};
    for (const name of uniformNames) {
      uniforms[name] = gl.getUniformLocation(program, name);
    }

    const maxTextureSize = Math.min(4096, Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 4096);

    glStateRef.current = {
      gl,
      program,
      vao,
      texture,
      cropCanvas,
      cropCtx,
      uniforms,
      isSoftwareGl,
      maxTextureSize,
    };

    return () => {
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      gl.deleteBuffer(vbo);
      gl.deleteVertexArray(vao);
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
      glStateRef.current = null;
    };
  }, []);

  // On-demand render whenever desktop scene, dock position/size, zoom density, or optics change
  useEffect(() => {
    const state = glStateRef.current;
    const glCanvas = glCanvasRef.current;
    if (!state || !glCanvas || contextLostRef.current) return;
    if (dockWidth <= 0 || dockHeight <= 0 || viewportWidth <= 0 || viewportHeight <= 0) {
      return;
    }

    const {
      gl,
      program,
      vao,
      texture,
      cropCanvas,
      cropCtx,
      uniforms,
      isSoftwareGl,
      maxTextureSize,
    } = state;

    const cssW = Math.ceil(dockWidth + MARGIN_CSS * 2);
    const cssH = Math.ceil(dockHeight + MARGIN_CSS * 2);
    // Keep glass razor sharp at any zoom level: up to 6x native supersampling on hardware GPUs
    // (capped cleanly at 2.5x only on software SwiftShader so headless renders stay instant)
    const desiredScale = Math.max(effectiveZoomScale, isSoftwareGl ? 1.5 : 2.0);
    const dpr = computeAdaptiveBackingDpr(
      desiredScale,
      1,
      1,
      cssW,
      cssH,
      maxTextureSize,
      isSoftwareGl ? 2.5 : 6.0,
    );
    const targetW = Math.max(1, Math.round(cssW * dpr));
    const targetH = Math.max(1, Math.round(cssH * dpr));

    if (glCanvas.width !== targetW || glCanvas.height !== targetH) {
      glCanvas.width = targetW;
      glCanvas.height = targetH;
    }

    if (cropCanvas.width !== targetW || cropCanvas.height !== targetH) {
      cropCanvas.width = targetW;
      cropCanvas.height = targetH;
    }

    const srcCssX = dockLeft - MARGIN_CSS;
    const srcCssY = dockTop - MARGIN_CSS;

    // Fill edge fallback with dark twilight hue so refraction near bottom viewport edge never samples empty void
    cropCtx.setTransform(1, 0, 0, 1, 0, 0);
    cropCtx.clearRect(0, 0, targetW, targetH);
    cropCtx.fillStyle = '#1b203e';
    cropCtx.fillRect(0, 0, targetW, targetH);

    // Direct vector + full-res wallpaper render into cropCanvas at native zoom DPR (up to 6x!)
    // Zero upscaling loss even when zooming 500% right into the curved glass rim!
    cropCtx.save();
    const visibleTopPx = Math.max(0, Math.round((0 - srcCssY) * dpr));
    const visibleBottomPx = Math.min(targetH, Math.round((viewportHeight - srcCssY) * dpr));
    const visibleLeftPx = Math.max(0, Math.round((0 - srcCssX) * dpr));
    const visibleRightPx = Math.min(targetW, Math.round((viewportWidth - srcCssX) * dpr));

    if (visibleRightPx > visibleLeftPx && visibleBottomPx > visibleTopPx) {
      cropCtx.beginPath();
      cropCtx.rect(
        visibleLeftPx,
        visibleTopPx,
        visibleRightPx - visibleLeftPx,
        visibleBottomPx - visibleTopPx,
      );
      cropCtx.clip();
      cropCtx.setTransform(dpr, 0, 0, dpr, -srcCssX * dpr, -srcCssY * dpr);
      renderDesktopScene(
        cropCtx,
        viewportWidth,
        viewportHeight,
        sceneState,
        wallpaperImgRef.current,
      );
    } else if (sceneCanvasRef.current) {
      // Fallback copy if viewport bounds degenerate
      cropCtx.drawImage(sceneCanvasRef.current, 0, 0, targetW, targetH);
    }
    cropCtx.restore();

    // Mirror-pad below viewport bottom edge so bottom bevel refraction naturally reflects the snow strip
    const bottomGap = targetH - visibleBottomPx;
    if (bottomGap > 1 && visibleBottomPx > visibleTopPx && visibleRightPx > visibleLeftPx) {
      cropCtx.save();
      cropCtx.setTransform(1, 0, 0, 1, 0, 0);
      cropCtx.translate(0, visibleBottomPx);
      cropCtx.scale(1, -1);
      const stripH = Math.min(visibleBottomPx - visibleTopPx, bottomGap + 2);
      cropCtx.drawImage(
        cropCanvas,
        visibleLeftPx,
        Math.max(visibleTopPx, visibleBottomPx - stripH),
        visibleRightPx - visibleLeftPx,
        stripH,
        visibleLeftPx,
        -stripH,
        visibleRightPx - visibleLeftPx,
        stripH,
      );
      cropCtx.restore();
    }

    // Upload ultra-high-resolution cropped desktop texture to WebGL2
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cropCanvas);

    // Draw Liquid Glass optical quad
    gl.viewport(0, 0, targetW, targetH);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(program);

    gl.uniform1i(uniforms.u_bgTex, 0);
    gl.uniform2f(uniforms.u_dockSize, dockWidth, dockHeight);
    gl.uniform2f(uniforms.u_canvasSize, cssW, cssH);
    gl.uniform1f(uniforms.u_margin, MARGIN_CSS);

    gl.uniform1f(uniforms.u_ior, optics.ior);
    gl.uniform1f(uniforms.u_bevelWidth, optics.bevelWidth);
    gl.uniform1f(uniforms.u_refractionDepth, optics.refractionDepth);
    gl.uniform1f(uniforms.u_bevelPower, optics.bevelPower);
    gl.uniform1f(uniforms.u_dispersion, optics.dispersion);
    gl.uniform1f(uniforms.u_blurRadius, optics.blurRadius);
    gl.uniform1f(uniforms.u_specularIntensity, optics.specularIntensity);
    gl.uniform1f(uniforms.u_saturation, optics.saturation);
    gl.uniform1f(uniforms.u_tintOpacity, optics.tintOpacity);
    gl.uniform1f(uniforms.u_cornerRadius, optics.cornerRadius);
    gl.uniform1f(uniforms.u_dpr, dpr);

    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindVertexArray(null);
  }, [
    sceneCanvasRef,
    sceneState,
    wallpaperImgRef,
    viewportWidth,
    viewportHeight,
    dockLeft,
    dockTop,
    dockWidth,
    dockHeight,
    optics,
    renderVersion,
    effectiveZoomScale,
  ]);

  const cssW = Math.ceil(dockWidth + MARGIN_CSS * 2);
  const cssH = Math.ceil(dockHeight + MARGIN_CSS * 2);

  return (
    <canvas
      ref={glCanvasRef}
      data-testid="liquid-glass-canvas"
      aria-hidden="true"
      className="pointer-events-none absolute block"
      style={{
        left: -MARGIN_CSS,
        top: -MARGIN_CSS,
        width: cssW,
        height: cssH,
      }}
    />
  );
};
