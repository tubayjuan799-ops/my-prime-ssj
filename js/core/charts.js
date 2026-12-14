/* =========================================================
   MY PRIME SSJ · Gráficas en Canvas (sin librerías)
   - line(): evolución (peso, medidas, fuerza, sueño)
   - bars(): comparativas (volumen semanal, calorías)
   Se redibujan al cambiar el tamaño y muestran un tooltip al tocar.
   ========================================================= */
PS.charts = (() => {
  const U = PS.utils;
  const registry = new Map(); // canvas → config

  const css = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  const palette = () => ({
    red: css("--red", "#e3122f"), gold: css("--gold", "#ffc53d"), text: css("--text", "#f5f1f1"),
    muted: css("--muted", "#9b8f91"), grid: "rgba(255,255,255,0.06)", panel: css("--panel", "#120b0d")
  });

  function setup(canvas, height) {
    const w = canvas.clientWidth || canvas.parentElement?.clientWidth || 320;
    const h = height || Number(canvas.getAttribute("height")) || 200;
    const dpr = window.devicePixelRatio || 1;
    canvas.style.height = `${h}px`;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }

  function niceRange(min, max, pad = 0.12) {
    if (min === max) { const d = Math.abs(min) * 0.05 || 1; return [min - d, max + d]; }
    const span = max - min;
    return [min - span * pad, max + span * pad];
  }

  function gridAndAxis(ctx, w, h, m, min, max, unit, P) {
    ctx.font = "500 10px Inter, system-ui, sans-serif";
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    for (let i = 0; i <= 3; i++) {
      const y = m.t + (h - m.t - m.b) * (i / 3);
      ctx.strokeStyle = P.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(m.l, y); ctx.lineTo(w - m.r, y); ctx.stroke();
      const v = max - (max - min) * (i / 3);
      ctx.fillStyle = P.muted; ctx.fillText(`${U.fmtSmart(v, Math.abs(max - min) < 3 ? 1 : 0)}`, m.l - 6, y);
    }
  }

  /**
   * Gráfica de líneas.
   * cfg: { points:[{label, value, sub}], unit, color, height, goal, area, dec }
   */
  function line(canvas, cfg) {
    if (!canvas) return;
    registry.set(canvas, { type: "line", cfg });
    const P = palette();
    const { ctx, w, h } = setup(canvas, cfg.height);
    const pts = (cfg.points || []).filter((p) => Number.isFinite(p.value));
    if (!pts.length) return;
    const vals = pts.map((p) => p.value);
    if (Number.isFinite(cfg.goal)) vals.push(cfg.goal);
    const [min, max] = niceRange(Math.min(...vals), Math.max(...vals));
    const m = { l: 40, r: 14, t: 18, b: 26 };
    gridAndAxis(ctx, w, h, m, min, max, cfg.unit, P);
    const X = (i) => m.l + (pts.length === 1 ? (w - m.l - m.r) / 2 : i * (w - m.l - m.r) / (pts.length - 1));
    const Y = (v) => m.t + (max - v) / (max - min) * (h - m.t - m.b);
    const color = cfg.color || P.red;

    if (Number.isFinite(cfg.goal)) {
      ctx.setLineDash([5, 5]); ctx.strokeStyle = P.gold; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(m.l, Y(cfg.goal)); ctx.lineTo(w - m.r, Y(cfg.goal)); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = P.gold; ctx.textAlign = "right"; ctx.textBaseline = "bottom"; ctx.fillText(`Meta ${U.fmtSmart(cfg.goal)}${cfg.unit || ""}`, w - m.r, Y(cfg.goal) - 3);
    }
    // Área degradada
    if (cfg.area !== false && pts.length > 1) {
      const g = ctx.createLinearGradient(0, m.t, 0, h - m.b);
      g.addColorStop(0, hexA(color, 0.35)); g.addColorStop(1, hexA(color, 0));
      ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(X(i), Y(p.value)) : ctx.moveTo(X(i), Y(p.value))));
      ctx.lineTo(X(pts.length - 1), h - m.b); ctx.lineTo(X(0), h - m.b); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    }
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(X(i), Y(p.value)) : ctx.moveTo(X(i), Y(p.value))));
    ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.lineJoin = "round"; ctx.stroke();

    const step = Math.ceil(pts.length / Math.max(2, Math.floor((w - m.l) / 58)));
    pts.forEach((p, i) => {
      ctx.beginPath(); ctx.arc(X(i), Y(p.value), i === pts.length - 1 ? 5 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = i === pts.length - 1 ? P.gold : color; ctx.fill();
      ctx.strokeStyle = P.panel; ctx.lineWidth = 2; ctx.stroke();
      if (i % step === 0 || i === pts.length - 1) {
        ctx.fillStyle = P.muted; ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.font = "500 10px Inter, system-ui, sans-serif";
        ctx.fillText(p.label, X(i), h - m.b + 8);
      }
    });
    const last = pts[pts.length - 1];
    ctx.fillStyle = P.text; ctx.font = "700 11px Inter, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    ctx.fillText(`${U.fmtSmart(last.value, cfg.dec ?? 1)}${cfg.unit || ""}`, U.clamp(X(pts.length - 1), m.l + 20, w - m.r - 20), Y(last.value) - 9);

    canvas._hit = pts.map((p, i) => ({ x: X(i), y: Y(p.value), text: `${p.sub || p.label}: ${U.fmtSmart(p.value, cfg.dec ?? 1)}${cfg.unit || ""}` }));
    bindTooltip(canvas);
  }

  /**
   * Gráfica de barras.
   * cfg: { labels:[], values:[], unit, height, highlight (índice), goal, color }
   */
  function bars(canvas, cfg) {
    if (!canvas) return;
    registry.set(canvas, { type: "bars", cfg });
    const P = palette();
    const { ctx, w, h } = setup(canvas, cfg.height);
    const vals = cfg.values.map((v) => Number(v) || 0);
    const rawMax = Math.max(...vals, Number.isFinite(cfg.goal) ? cfg.goal : 0);
    const maxV = rawMax > 0 ? rawMax * 1.12 : 4;
    const m = { l: 40, r: 10, t: 16, b: 26 };
    gridAndAxis(ctx, w, h, m, 0, maxV, cfg.unit, P);
    const n = vals.length, slot = (w - m.l - m.r) / n, bw = Math.min(34, slot * 0.58);
    const Y = (v) => m.t + (maxV - v) / maxV * (h - m.t - m.b);
    if (Number.isFinite(cfg.goal) && cfg.goal > 0) {
      ctx.setLineDash([5, 5]); ctx.strokeStyle = P.gold; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(m.l, Y(cfg.goal)); ctx.lineTo(w - m.r, Y(cfg.goal)); ctx.stroke(); ctx.setLineDash([]);
    }
    const hits = [];
    vals.forEach((v, i) => {
      const x = m.l + slot * i + (slot - bw) / 2, y = Y(v), bh = h - m.b - y;
      const isHi = i === cfg.highlight;
      const g = ctx.createLinearGradient(0, y, 0, h - m.b);
      const c = isHi ? P.gold : (cfg.color || P.red);
      g.addColorStop(0, c); g.addColorStop(1, hexA(c, 0.25));
      ctx.fillStyle = v > 0 ? g : "rgba(255,255,255,0.05)";
      roundRect(ctx, x, v > 0 ? y : h - m.b - 3, bw, v > 0 ? bh : 3, 5);
      ctx.fill();
      ctx.fillStyle = isHi ? P.gold : P.muted; ctx.font = `${isHi ? 700 : 500} 10px Inter, system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "top";
      ctx.fillText(cfg.labels[i], x + bw / 2, h - m.b + 8);
      hits.push({ x: x + bw / 2, y: Math.min(y, h - m.b - 3), text: `${cfg.labels[i]}: ${U.fmtSmart(v, cfg.dec ?? 0)}${cfg.unit || ""}` });
    });
    canvas._hit = hits;
    bindTooltip(canvas);
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, Math.abs(h) / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function hexA(color, a) {
    const m = /^#([0-9a-f]{6})$/i.exec(color.trim());
    if (!m) return color;
    const n = parseInt(m[1], 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  function bindTooltip(canvas) {
    if (canvas._tooltipBound) return;
    canvas._tooltipBound = true;
    const wrap = canvas.parentElement;
    const tip = document.createElement("div");
    tip.className = "chart-tip";
    wrap.appendChild(tip);
    const show = (ev) => {
      const r = canvas.getBoundingClientRect();
      const x = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
      const hits = canvas._hit || [];
      if (!hits.length) return;
      const best = hits.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
      tip.textContent = best.text;
      tip.style.left = `${U.clamp(best.x, 50, r.width - 50)}px`;
      tip.style.top = `${best.y}px`;
      tip.classList.add("show");
    };
    canvas.addEventListener("pointermove", show);
    canvas.addEventListener("pointerdown", show);
    canvas.addEventListener("pointerleave", () => tip.classList.remove("show"));
  }

  function redrawAll() {
    registry.forEach(({ type, cfg }, canvas) => {
      if (!canvas.isConnected) { registry.delete(canvas); return; }
      if (canvas.offsetParent === null) return;
      type === "line" ? line(canvas, cfg) : bars(canvas, cfg);
    });
  }
  window.addEventListener("resize", U.debounce(redrawAll, 150));

  return { line, bars, redrawAll };
})();
