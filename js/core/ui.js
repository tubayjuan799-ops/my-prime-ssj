/* =========================================================
   MY PRIME SSJ · Componentes de interfaz reutilizables
   Iconos, avisos (toast), ventanas modales y confirmaciones.
   ========================================================= */
PS.ui = (() => {
  const U = PS.utils;

  /** Icono SVG del sprite definido en index.html */
  const icon = (name, cls = "") => `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

  let toastTimer;
  function toast(message, type = "ok") {
    const el = U.$("#toast");
    el.className = `toast show ${type}`;
    el.innerHTML = `${icon(type === "error" ? "alert" : type === "xp" ? "bolt" : "check")}<span>${U.esc(message)}</span>`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2800);
  }

  /* ---------- Modal genérico ---------- */
  const modal = () => U.$("#modal");
  let onClose = null;

  /**
   * Abre una ventana modal.
   * @param {object} o { title, body (HTML), submitText, onSubmit(form) → false para no cerrar, wide, onOpen(el) }
   */
  function openModal(o) {
    const m = modal();
    m.classList.toggle("wide", !!o.wide);
    m.innerHTML = `
      <form class="modal-card" novalidate>
        <header class="modal-head">
          <div>${o.eyebrow ? `<span class="eyebrow">${U.esc(o.eyebrow)}</span>` : ""}<h3>${U.esc(o.title || "")}</h3></div>
          <button type="button" class="icon-btn" data-close aria-label="Cerrar">${icon("x")}</button>
        </header>
        <div class="modal-body">${o.body || ""}</div>
        ${o.onSubmit || o.footer ? `<footer class="modal-foot">${o.footer || ""}
          ${o.onSubmit ? `<button type="button" class="btn ghost" data-close>Cancelar</button><button type="submit" class="btn ${o.danger ? "danger" : "primary"}">${U.esc(o.submitText || "Guardar")}</button>` : ""}
        </footer>` : ""}
      </form>`;
    const form = m.querySelector("form");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!o.onSubmit) return closeModal();
      const result = o.onSubmit(form);
      if (result !== false) closeModal();
    });
    m.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => closeModal()));
    onClose = o.onClose || null;
    if (typeof m.showModal === "function") { if (!m.open) m.showModal(); } else m.setAttribute("open", "");
    document.body.classList.add("modal-open");
    o.onOpen?.(m);
    const first = m.querySelector(".modal-body input:not([type=hidden]), .modal-body select, .modal-body textarea");
    if (first && window.matchMedia("(pointer:fine)").matches) first.focus();
    return m;
  }
  function closeModal() {
    const m = modal();
    if (m.open && typeof m.close === "function") m.close(); else m.removeAttribute("open");
    document.body.classList.remove("modal-open");
    const cb = onClose; onClose = null; cb?.();
  }

  /** Confirmación con promesa: await PS.ui.confirm("¿Seguro?") */
  function confirm(message, { title = "Confirmar acción", okText = "Confirmar", danger = false } = {}) {
    return new Promise((resolve) => {
      let answered = false;
      openModal({
        title, eyebrow: danger ? "ACCIÓN IRREVERSIBLE" : "CONFIRMACIÓN", danger,
        body: `<p class="confirm-text">${U.esc(message)}</p>`, submitText: okText,
        onSubmit: () => { answered = true; resolve(true); },
        onClose: () => { if (!answered) resolve(false); }
      });
    });
  }

  /** Muestra un error de validación junto al formulario. */
  function formError(form, message) {
    let box = form.querySelector(".form-error");
    if (!box) { box = document.createElement("p"); box.className = "form-error"; box.setAttribute("role", "alert"); form.querySelector(".modal-body, .form-body")?.appendChild(box) || form.appendChild(box); }
    box.textContent = message;
    box.hidden = !message;
    if (message) toast(message, "error");
    return false;
  }

  /** Anillo de progreso (conic-gradient) */
  const ring = (pct, inner, { size = 120, color = "var(--red)", cls = "" } = {}) =>
    `<div class="ring ${cls}" style="--p:${U.clamp(pct || 0, 0, 100)};--size:${size}px;--ring-color:${color}"><div class="ring-inner">${inner}</div></div>`;
  const bar = (pct, cls = "") => `<div class="track ${cls}"><i style="width:${U.clamp(pct || 0, 0, 100)}%"></i></div>`;
  const empty = (text, ic = "info", action = "") => `<div class="empty">${icon(ic)}<p>${U.esc(text)}</p>${action}</div>`;
  const delta = (value, { unit = "", invert = false, dec = 1 } = {}) => {
    if (value === null || value === undefined || Number.isNaN(value)) return `<span class="delta neutral">—</span>`;
    if (Math.abs(value) < 1e-9) return `<span class="delta neutral">= 0${unit}</span>`;
    const good = invert ? value < 0 : value > 0;
    return `<span class="delta ${good ? "up" : "down"}">${value > 0 ? "▲ +" : "▼ "}${U.fmtSmart(value, dec)}${unit}</span>`;
  };

  /** Pequeño sonido de aviso usando Web Audio (sin archivos externos). */
  let audioCtx;
  function beep(times = 3) {
    if (!PS.store.data.settings.sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      for (let i = 0; i < times; i++) {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = "sine"; o.frequency.value = i === times - 1 ? 1046 : 784;
        const t = audioCtx.currentTime + i * 0.28;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t + 0.24);
      }
    } catch { /* sin audio disponible */ }
  }
  function vibrate(pattern = [200, 100, 200]) { if (PS.store.data.settings.vibration && navigator.vibrate) navigator.vibrate(pattern); }
  /** Desbloquea el audio en móviles tras la primera interacción del usuario. */
  document.addEventListener("pointerdown", () => { try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === "suspended") audioCtx.resume(); } catch { /* */ } }, { once: true });

  /** Descarga un archivo generado en el navegador. */
  function download(filename, text, type = "application/json") {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return { icon, toast, openModal, closeModal, confirm, formError, ring, bar, empty, delta, beep, vibrate, download };
})();
