import { useEffect, useRef } from "react";
import "./SaleCelebration.css";

const VERT = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 6; i++) {
    v += a * noise(p);
    p = mat2(1.62, 1.18, -1.18, 1.62) * p;
    a *= 0.5;
  }
  return v;
}

vec3 fireRamp(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 c0 = vec3(0.12, 0.01, 0.0);
  vec3 c1 = vec3(0.62, 0.05, 0.0);
  vec3 c2 = vec3(0.96, 0.22, 0.02);
  vec3 c3 = vec3(1.0, 0.52, 0.06);
  vec3 c4 = vec3(1.0, 0.82, 0.28);
  vec3 c5 = vec3(1.0, 0.96, 0.78);
  if (t < 0.16) return mix(c0, c1, t / 0.16);
  if (t < 0.34) return mix(c1, c2, (t - 0.16) / 0.18);
  if (t < 0.54) return mix(c2, c3, (t - 0.34) / 0.20);
  if (t < 0.76) return mix(c3, c4, (t - 0.54) / 0.22);
  return mix(c4, c5, (t - 0.76) / 0.24);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float x = uv.x;
  float y = uv.y;
  float t = uTime;

  float bedNoise = fbm(vec2(x * 9.0 + t * 0.15, t * 0.35));
  float bed = exp(-y * 22.0) * (0.7 + bedNoise * 0.3);

  vec2 flow = vec2(x * 5.2, y * 1.6 - t * 0.7);
  float warp = fbm(flow);
  float n = fbm(vec2(x * 12.0 + (warp - 0.5) * 1.1, y * 2.8 - t * 1.25));
  float detail = fbm(vec2(x * 24.0 - warp * 0.6, y * 5.2 - t * 2.05));

  float crest = 0.07 + n * 0.26 + detail * 0.08;
  crest += 0.018 * sin(x * 38.0 + t * 2.4);
  crest = max(crest, 0.06);

  float rise = smoothstep(crest, crest - 0.06, y);
  float tongue = smoothstep(0.30, 0.68, n + detail * 0.15);
  rise *= mix(0.22, 1.0, tongue);
  rise *= smoothstep(-0.01, 0.02, y);

  float coreNoise = fbm(vec2(x * 18.0 + warp * 0.45, y * 3.8 - t * 1.8));
  float core = smoothstep(0.50, 0.88, coreNoise);
  core *= smoothstep(crest * 0.85, 0.015, y);

  float along = clamp(y / max(crest, 0.001), 0.0, 1.0);
  float heat = rise * (0.98 - along * 0.62) + core * (0.42 - along * 0.2);
  heat = max(heat, bed * (0.85 + bedNoise * 0.2));
  heat = clamp(heat, 0.0, 1.0);
  float alpha = smoothstep(0.05, 0.18, heat) * (0.34 + heat * 0.64);
  alpha *= 1.0 - smoothstep(0.32, 0.44, y);

  float spark = 0.0;
  for (int i = 0; i < 14; i++) {
    float fi = float(i);
    float sx = fract(hash(vec2(fi, 2.1)) + sin(t * 0.4 + fi) * 0.01);
    float sy = fract(hash(vec2(fi, 7.7)) + t * (0.07 + hash(vec2(fi, 1.3)) * 0.1));
    sy = sy * 0.38;
    float d = length(vec2((x - sx) * uRes.x / max(uRes.y, 1.0), y - sy));
    spark += smoothstep(0.012, 0.0, d) * (1.0 - sy / 0.38) * 0.7;
  }

  heat = clamp(heat + spark * 0.4, 0.0, 1.0);
  alpha = clamp(alpha + spark * 0.45, 0.0, 1.0);

  vec3 col = fireRamp(heat);
  gl_FragColor = vec4(col * alpha, alpha);
}
`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function resizeCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = Math.max(1, Math.floor(width * dpr));
  canvas.height = Math.max(1, Math.floor(height * dpr));
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  return { width: canvas.width, height: canvas.height, dpr };
}

function startWebglFire(canvas) {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    preserveDrawingBuffer: true,
  });
  if (!gl) return null;

  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;

  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW
  );

  const aPos = gl.getAttribLocation(program, "aPos");
  const uRes = gl.getUniformLocation(program, "uRes");
  const uTime = gl.getUniformLocation(program, "uTime");

  let frame = 0;
  let running = true;
  const start = performance.now();
  let size = resizeCanvas(canvas);

  const onResize = () => {
    size = resizeCanvas(canvas);
  };
  window.addEventListener("resize", onResize);

  const draw = (now) => {
    if (!running) return;
    gl.viewport(0, 0, size.width, size.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(program);
    gl.enableVertexAttribArray(aPos);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(uRes, size.width, size.height);
    gl.uniform1f(uTime, (now - start) / 1000);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    frame = window.requestAnimationFrame(draw);
  };

  frame = window.requestAnimationFrame(draw);

  return () => {
    running = false;
    window.cancelAnimationFrame(frame);
    window.removeEventListener("resize", onResize);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
  };
}

function startFallbackFire(canvas) {
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return () => {};

  let frame = 0;
  let running = true;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let width = window.innerWidth;
  let height = window.innerHeight;

  const fit = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  fit();
  window.addEventListener("resize", fit);

  const fireW = 480;
  const fireH = 220;
  const heat = new Float32Array(fireW * fireH);
  const fireCanvas = document.createElement("canvas");
  fireCanvas.width = fireW;
  fireCanvas.height = fireH;
  const fireCtx = fireCanvas.getContext("2d");
  const fireImage = fireCtx.createImageData(fireW, fireH);

  const draw = () => {
    if (!running) return;
    ctx.clearRect(0, 0, width, height);

    for (let x = 0; x < fireW; x += 1) {
      const edge = Math.min(x / 10, (fireW - 1 - x) / 10, 1);
      heat[(fireH - 1) * fireW + x] = edge * (0.78 + Math.random() * 0.22);
      heat[(fireH - 2) * fireW + x] = edge * (0.62 + Math.random() * 0.28);
    }

    for (let y = 0; y < fireH - 2; y += 1) {
      for (let x = 0; x < fireW; x += 1) {
        const srcX = Math.max(0, Math.min(fireW - 1, x + (Math.floor(Math.random() * 3) - 1)));
        const next =
          (heat[(y + 1) * fireW + Math.max(0, srcX - 1)] +
            heat[(y + 1) * fireW + srcX] * 2 +
            heat[(y + 1) * fireW + Math.min(fireW - 1, srcX + 1)] +
            heat[Math.min(fireH - 1, y + 2) * fireW + srcX]) /
            5 -
          (0.018 + Math.random() * 0.02);
        heat[y * fireW + x] = Math.max(0, next);
      }
    }

    const pixels = fireImage.data;
    for (let i = 0; i < heat.length; i += 1) {
      const t = heat[i];
      const p = i * 4;
      pixels[p] = Math.min(255, 40 + t * 280);
      pixels[p + 1] = Math.min(255, t * t * 210);
      pixels[p + 2] = Math.min(255, t * t * t * 80);
      pixels[p + 3] = t < 0.08 ? 0 : Math.min(255, 30 + t * 230);
    }
    fireCtx.putImageData(fireImage, 0, 0);

    const fireDrawH = height * 0.5;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(fireCanvas, 0, height - fireDrawH, width, fireDrawH + 4);
    frame = window.requestAnimationFrame(draw);
  };

  frame = window.requestAnimationFrame(draw);

  return () => {
    running = false;
    window.cancelAnimationFrame(frame);
    window.removeEventListener("resize", fit);
  };
}

function startFire(canvas) {
  return startWebglFire(canvas) || startFallbackFire(canvas);
}

export default function SaleCelebration({ event, onDone }) {
  const canvasRef = useRef(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!event) return undefined;
    const holdPreview = new URLSearchParams(window.location.search).has("salePreview");
    if (holdPreview) return undefined;
    const timer = window.setTimeout(() => onDoneRef.current?.(), 3800);
    return () => window.clearTimeout(timer);
  }, [event?.id]);

  useEffect(() => {
    if (!event || !canvasRef.current) return undefined;
    return startFire(canvasRef.current);
  }, [event?.id]);

  if (!event) return null;

  const isPreview = new URLSearchParams(window.location.search).has("salePreview");

  return (
    <div
      className={`sale-celebration theme-${event.theme} ${isPreview ? "is-preview" : ""}`}
      role="status"
      aria-live="assertive"
    >
      <div className="sale-flash" />
      <canvas ref={canvasRef} className="sale-fire-canvas" aria-hidden="true" />

      <div className="sale-copy">
        <p className="sale-kicker">Live sale update</p>
        <h2>{event.factionName}</h2>
        <p className="sale-team">{event.teamTitle}</p>
        <p className="sale-member">{event.memberName}</p>
        <p className="sale-delta">
          +{event.delta} SALE{event.delta > 1 ? "S" : ""}
        </p>
      </div>
    </div>
  );
}
