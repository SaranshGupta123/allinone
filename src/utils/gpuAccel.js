// ============================================================================
// BATTAMIZDILL HARDWARE GPU / CPU / RAM ACCELERATION CONTROLLER
// ============================================================================

const GPU_MODE_KEY = "battamiz_gpu_mode_v1"; // "auto" | "max" | "eco"

let cachedProfile = null;

export function detectWebsiteHardware() {
  if (cachedProfile) return cachedProfile;

  const cpuCores = Number(navigator.hardwareConcurrency || 4);
  const ramGb = Number(navigator.deviceMemory || 0);
  let gpuName = "GPU Accelerated";
  let gpuTier = "medium";
  let webglAvailable = false;

  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { powerPreference: "high-performance", failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { powerPreference: "high-performance" });

    if (gl) {
      webglAvailable = true;
      const dbg = gl.getExtension("WEBGL_debug_renderer_info");
      if (dbg) {
        gpuName = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "WebGL GPU");
      }
      const lower = gpuName.toLowerCase();
      if (/(rtx|rx\s*[6789]\d00|apple\s*m[2-5]|gtx\s*16|gtx\s*10[78]|radeon\s*pro)/i.test(lower)) {
        gpuTier = "high";
      } else if (/(gtx|rx\s*5|arc|iris\s*xe|apple\s*m1|radeon\s*vega|mx[345]50)/i.test(lower)) {
        gpuTier = "medium";
      } else if (/(swiftshader|llvmpipe|software|intel.*uhd|intel.*hd|mali|adreno|basic)/i.test(lower)) {
        gpuTier = "low";
      }
      const loseCtx = gl.getExtension("WEBGL_lose_context");
      loseCtx?.loseContext();
    }
  } catch { }

  if (cpuCores <= 2 || (ramGb > 0 && ramGb <= 4)) {
    gpuTier = "low";
  }

  const shortGpu = gpuName
    .replace(/^ANGLE\s*\([^,]+,\s*/i, "")
    .replace(/Direct3D11.*$/i, "")
    .replace(/OpenGL.*$/i, "")
    .replace(/\)$/, "")
    .trim()
    .slice(0, 26);

  cachedProfile = {
    gpuName: shortGpu || "GPU",
    gpuTier,
    cpuCores,
    ramGb: ramGb || null,
    webglAvailable,
  };
  return cachedProfile;
}

export function getSavedGpuMode() {
  const v = localStorage.getItem(GPU_MODE_KEY);
  return v === "max" || v === "eco" || v === "auto" ? v : "auto";
}

export function applyWebsiteGpuMode(mode = "auto") {
  const hw = detectWebsiteHardware();
  const cleanMode = mode === "max" || mode === "eco" ? mode : "auto";
  try {
    localStorage.setItem(GPU_MODE_KEY, cleanMode);
  } catch { }

  const effectiveTier =
    cleanMode === "max" ? "high" : cleanMode === "eco" ? "low" : hw.gpuTier;

  const root = document.documentElement;
  root.dataset.gpuTier = effectiveTier;
  root.dataset.gpuMode = cleanMode;
  root.dataset.gpuAccel = hw.webglAvailable ? "webgl" : "css";

  return { hw, mode: cleanMode, effectiveTier };
}
