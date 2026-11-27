import { useEffect, useRef } from "react";

// Pre-render a glowing star sprite once so we NEVER call context.shadowBlur in the render loop
function createStarSprite(colorRgba, glowRgba) {
  const size = 20;
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const ctx = off.getContext("2d");
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0.5, half, half, half);
  grad.addColorStop(0, colorRgba);
  grad.addColorStop(0.35, glowRgba);
  grad.addColorStop(1, "rgba(0,0,0,0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return off;
}

function Stars() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d", { alpha: true });
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const sprites = {
      red: createStarSprite("rgba(255, 64, 106, 1)", "rgba(255, 36, 83, 0.45)"),
      blue: createStarSprite("rgba(110, 240, 255, 1)", "rgba(0, 210, 255, 0.45)"),
      purple: createStarSprite("rgba(200, 140, 255, 1)", "rgba(168, 85, 247, 0.4)"),
      white: createStarSprite("rgba(250, 244, 255, 0.95)", "rgba(255, 255, 255, 0.25)"),
    };

    let width = 0;
    let height = 0;
    const mouse = { x: 0, y: 0 };
    let animationFrame = 0;
    let lastFrameTime = 0;
    let stars = [];
    let shooting = null;
    let resizeTimer = null;

    const buildStars = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      const isCompact = width <= 768;
      const maxStars = isCompact ? 38 : 72;
      const count = Math.min(maxStars, Math.max(24, Math.floor((width * height) / 22000)));

      stars = Array.from({ length: count }, () => {
        const seed = Math.random();
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          z: Math.random() * 0.85 + 0.15,
          p: Math.random() * 6.28,
          sprite:
            seed < 0.26
              ? sprites.red
              : seed < 0.52
                ? sprites.blue
                : seed < 0.68
                  ? sprites.purple
                  : sprites.white,
        };
      });
    };

    const handleResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(buildStars, 180);
    };

    const move = (event) => {
      if (!width || !height) return;
      mouse.x = event.clientX / width - 0.5;
      mouse.y = event.clientY / height - 0.5;
    };

    // Cap background starfield at ~30 FPS — smooth visually, halves GPU/CPU work
    const FRAME_INTERVAL = 33;

    const tick = (time) => {
      animationFrame = requestAnimationFrame(tick);

      if (document.hidden || time - lastFrameTime < FRAME_INTERVAL) {
        return;
      }
      lastFrameTime = time;

      context.clearRect(0, 0, width, height);

      for (let i = 0; i < stars.length; i++) {
        const star = stars[i];
        const px = star.x + mouse.x * 28 * star.z;
        const py = star.y + mouse.y * 28 * star.z;
        const alpha =
          0.35 + 0.6 * Math.abs(Math.sin((time / 1100) * star.z + star.p));
        const drawSize = 5 + star.z * 7;

        context.globalAlpha = alpha;
        context.drawImage(
          star.sprite,
          px - drawSize * 0.5,
          py - drawSize * 0.5,
          drawSize,
          drawSize,
        );

        if (!reduce) {
          star.y += star.z * 0.12;
          if (star.y > height + 8) star.y = -8;
        }
      }

      context.globalAlpha = 1;

      if (!reduce && !shooting && Math.random() < 0.008) {
        shooting = {
          x: Math.random() * width,
          y: Math.random() * height * 0.4,
          l: 0,
          isBlue: Math.random() < 0.5,
        };
      }

      if (shooting) {
        const gradient = context.createLinearGradient(
          shooting.x,
          shooting.y,
          shooting.x - 100,
          shooting.y - 50,
        );
        if (shooting.isBlue) {
          gradient.addColorStop(0, "rgba(0, 229, 255, 0.9)");
          gradient.addColorStop(0.45, "rgba(168, 85, 247, 0.55)");
          gradient.addColorStop(1, "transparent");
        } else {
          gradient.addColorStop(0, "rgba(255, 36, 83, 0.9)");
          gradient.addColorStop(0.45, "rgba(0, 229, 255, 0.5)");
          gradient.addColorStop(1, "transparent");
        }
        context.strokeStyle = gradient;
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(shooting.x, shooting.y);
        context.lineTo(shooting.x - 100, shooting.y - 50);
        context.stroke();

        shooting.x += 22;
        shooting.y += 11;
        if (++shooting.l > 48) shooting = null;
      }
    };

    buildStars();
    window.addEventListener("resize", handleResize, { passive: true });
    if (!reduce) {
      window.addEventListener("pointermove", move, { passive: true });
    }
    animationFrame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animationFrame);
      clearTimeout(resizeTimer);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", move);
    };
  }, []);

  return <canvas id="stars" ref={canvasRef} aria-hidden="true" />;
}

export default Stars;
