import { useEffect, useRef } from "react";

// ============================================================================
// GPU-ACCELERATED WEBGL SHADER STARFIELD (1 Draw Call, 0% CPU Per-Star Loop!)
// Automatically pauses when #game is active so 100% GPU goes to the 3D FPS.
// ============================================================================

const VERT_SRC = `
  attribute vec2 aPos;
  attribute float aDepth;
  attribute float aPhase;
  attribute vec3 aColor;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uRes;
  uniform float uDpr;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float y = mod(aPos.y - uTime * 0.018 * aDepth, 2.0) - 1.0;
    float x = aPos.x + uMouse.x * 0.065 * aDepth;
    float py = y - uMouse.y * 0.065 * aDepth;
    gl_Position = vec4(x, py, 0.0, 1.0);
    gl_PointSize = (4.5 + aDepth * 8.5) * uDpr;
    vColor = aColor;
    vAlpha = 0.34 + 0.62 * abs(sin(uTime * 0.9 * aDepth + aPhase));
  }
`;

const FRAG_SRC = `
  precision mediump float;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.06, d);
    float glow = core * core * vAlpha;
    gl_FragColor = vec4(vColor * glow, glow);
  }
`;

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

function Stars({ paused = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || paused) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gpuTier = document.documentElement.dataset.gpuTier || "medium";

    // Low-VRAM WebGL GPU Renderer
    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });

    if (gl) {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
      if (vs && fs) {
        const prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        gl.useProgram(prog);

        const count = gpuTier === "high" ? 68 : gpuTier === "low" ? 28 : 46;
        const palette = [
          [1.0, 0.25, 0.42], // Crimson
          [0.0, 0.9, 1.0],   // Electric Cyan
          [0.72, 0.45, 1.0], // Chakra Violet
          [0.98, 0.96, 1.0], // Starlight White
        ];

        // Interleaved GPU vertex buffer: [x, y, depth, phase, r, g, b] = 7 floats/star
        const data = new Float32Array(count * 7);
        for (let i = 0; i < count; i++) {
          const off = i * 7;
          const col = palette[i % palette.length];
          data[off] = Math.random() * 2 - 1;
          data[off + 1] = Math.random() * 2 - 1;
          data[off + 2] = 0.2 + Math.random() * 0.8;
          data[off + 3] = Math.random() * 6.2831;
          data[off + 4] = col[0];
          data[off + 5] = col[1];
          data[off + 6] = col[2];
        }

        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);

        const stride = 7 * 4;
        const bindAttr = (name, size, offsetFloats) => {
          const loc = gl.getAttribLocation(prog, name);
          if (loc >= 0) {
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offsetFloats * 4);
          }
        };
        bindAttr("aPos", 2, 0);
        bindAttr("aDepth", 1, 2);
        bindAttr("aPhase", 1, 3);
        bindAttr("aColor", 3, 4);

        const uTime = gl.getUniformLocation(prog, "uTime");
        const uMouse = gl.getUniformLocation(prog, "uMouse");
        const uRes = gl.getUniformLocation(prog, "uRes");
        const uDpr = gl.getUniformLocation(prog, "uDpr");

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);

        const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
        let dpr = 1;
        let rafId = 0;
        let resizeTimer = null;
        let lastFrame = 0;
        const minInterval = gpuTier === "low" ? 66 : 45;

        const resize = () => {
          dpr = 1.0;
          const w = Math.max(1, Math.floor(window.innerWidth * dpr));
          const h = Math.max(1, Math.floor(window.innerHeight * dpr));
          canvas.width = w;
          canvas.height = h;
          gl.viewport(0, 0, w, h);
          gl.uniform2f(uRes, w, h);
          gl.uniform1f(uDpr, dpr);
        };

        const onResize = () => {
          clearTimeout(resizeTimer);
          resizeTimer = setTimeout(resize, 150);
        };

        const onMove = (e) => {
          mouse.tx = e.clientX / Math.max(1, window.innerWidth) - 0.5;
          mouse.ty = e.clientY / Math.max(1, window.innerHeight) - 0.5;
        };

        const render = (now) => {
          if (document.hidden) {
            rafId = 0;
            return;
          }
          rafId = requestAnimationFrame(render);
          if (now - lastFrame < minInterval) return;
          lastFrame = now;

          mouse.x += (mouse.tx - mouse.x) * 0.08;
          mouse.y += (mouse.ty - mouse.y) * 0.08;

          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.uniform1f(uTime, reduce ? 0.0 : now * 0.001);
          gl.uniform2f(uMouse, reduce ? 0.0 : mouse.x, reduce ? 0.0 : mouse.y);
          gl.drawArrays(gl.POINTS, 0, count);
        };

        const onVis = () => {
          if (document.hidden) {
            if (rafId) {
              cancelAnimationFrame(rafId);
              rafId = 0;
            }
          } else if (!rafId) {
            rafId = requestAnimationFrame(render);
          }
        };

        resize();
        window.addEventListener("resize", onResize, { passive: true });
        document.addEventListener("visibilitychange", onVis);
        if (!reduce) window.addEventListener("pointermove", onMove, { passive: true });
        if (!document.hidden) rafId = requestAnimationFrame(render);

        return () => {
          if (rafId) cancelAnimationFrame(rafId);
          clearTimeout(resizeTimer);
          window.removeEventListener("resize", onResize);
          document.removeEventListener("visibilitychange", onVis);
          window.removeEventListener("pointermove", onMove);
          gl.deleteBuffer(buf);
          gl.deleteProgram(prog);
          gl.deleteShader(vs);
          gl.deleteShader(fs);
          gl.getExtension("WEBGL_lose_context")?.loseContext();
        };
      }
    }

    // Lightweight 2D Canvas fallback only if WebGL is disabled
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return undefined;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return undefined;
  }, [paused]);

  if (paused) return null;
  return <canvas id="stars" ref={canvasRef} aria-hidden="true" />;
}

export default Stars;
