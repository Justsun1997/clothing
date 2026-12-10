// Interactive 3D Rotating Architectural Wireframe Pattern of Material Field Shell
export function initSpecsCanvas(canvas: HTMLCanvasElement | null): () => void {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let angle = 0;
  const targetSpeed = 0.007;
  let hoverBoost = 0;
  let rafId = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(canvas.clientWidth * dpr);
    const h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  };

  const onEnter = () => {
    hoverBoost = 0.016;
  };
  const onLeave = () => {
    hoverBoost = 0;
  };

  const parent = canvas.parentElement;
  parent?.addEventListener('pointerenter', onEnter);
  parent?.addEventListener('pointerleave', onLeave);
  window.addEventListener('resize', resize, { passive: true });
  resize();

  // Tailored 3-layer shell silhouette cross-sections (hem -> waist -> chest -> yoke -> storm collar)
  const rings = [
    { y: -0.92, rx: 0.62, rz: 0.44 }, // Tailored hem
    { y: -0.52, rx: 0.56, rz: 0.41 }, // Lower torso
    { y: -0.14, rx: 0.53, rz: 0.39 }, // Articulated waist
    { y: 0.24, rx: 0.61, rz: 0.44 },  // Chest & underarm gusset
    { y: 0.54, rx: 0.66, rz: 0.38 },  // Shoulder yoke
    { y: 0.72, rx: 0.36, rz: 0.33 },  // Collar base
    { y: 0.96, rx: 0.31, rz: 0.31 },  // High storm collar top
  ];

  const draw = () => {
    resize();
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    const strokeMain = isDark
      ? 'rgba(239, 243, 241, 0.24)'
      : 'rgba(17, 22, 20, 0.22)';
    const strokeAccent = isDark
      ? 'rgba(98, 146, 108, 0.88)'
      : 'rgba(61, 87, 64, 0.85)';

    const cx = w * 0.72;
    const cy = h * 0.47;
    const scaleY = Math.min(w, h) * 0.37;
    const scaleX = scaleY * 0.84;

    if (!prefersReduced) {
      angle += targetSpeed + hoverBoost;
    }

    ctx.lineWidth = Math.max(1.2, w / 440);

    // Draw horizontal garment pattern contour rings rotated in perspective
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const segs = 36;

    for (let i = 0; i < rings.length; i++) {
      const { y, rx, rz } = rings[i];
      ctx.beginPath();
      ctx.strokeStyle = i === 4 || i === 5 ? strokeAccent : strokeMain;
      for (let s = 0; s <= segs; s++) {
        const theta = (s / segs) * Math.PI * 2;
        const x0 = Math.cos(theta) * rx;
        const z0 = Math.sin(theta) * rz;
        const xr = x0 * cosA - z0 * sinA;
        const zr = x0 * sinA + z0 * cosA;
        const px = cx + xr * scaleX;
        const py = cy - y * scaleY + zr * scaleX * 0.24;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Vertical seam meridians (front zipper seam, princess seams, side gussets, center back)
    const meridians = 12;
    for (let m = 0; m < meridians; m++) {
      const theta = (m * Math.PI * 2) / meridians;
      ctx.beginPath();
      // Highlight center front zipper & side seam meridians
      ctx.strokeStyle = m % 3 === 0 ? strokeAccent : strokeMain;
      for (let i = 0; i < rings.length; i++) {
        const { y, rx, rz } = rings[i];
        const x0 = Math.cos(theta) * rx;
        const z0 = Math.sin(theta) * rz;
        const xr = x0 * cosA - z0 * sinA;
        const zr = x0 * sinA + z0 * cosA;
        const px = cx + xr * scaleX;
        const py = cy - y * scaleY + zr * scaleX * 0.24;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    if (!prefersReduced) {
      rafId = requestAnimationFrame(draw);
    }
  };

  rafId = requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(rafId);
    parent?.removeEventListener('pointerenter', onEnter);
    parent?.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('resize', resize);
  };
}
