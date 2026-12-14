/* =========================================================
   MY PRIME SSJ · Arranque de la aplicación y navegación
   Enrutado por hash (#/seccion) para conservar la sección al recargar.
   ========================================================= */
(() => {
  const U = PS.utils, UI = PS.ui;

  const NAV = [
    { id: "inicio", label: "Inicio", icon: "home", eyebrow: "TU CENTRO DE CONTROL" },
    { id: "entrenamiento", label: "Entrenamiento", icon: "dumbbell", eyebrow: "SESIONES Y EJERCICIOS" },
    { id: "rutinas", label: "Rutinas", icon: "list", eyebrow: "PLANIFICACIÓN" },
    { id: "progreso", label: "Progreso físico", icon: "chart", eyebrow: "EVOLUCIÓN Y ESTADÍSTICAS" },
    { id: "nutricion", label: "Nutrición", icon: "food", eyebrow: "COMBUSTIBLE" },
    { id: "recuperacion", label: "Recuperación", icon: "heart", eyebrow: "DESCANSA PARA CRECER" },
    { id: "logros", label: "Logros", icon: "trophy", eyebrow: "GAMIFICACIÓN SSJ" },
    { id: "perfil", label: "Mi perfil", icon: "user", eyebrow: "IDENTIDAD PRIME" },
    { id: "configuracion", label: "Configuración", icon: "settings", eyebrow: "DATOS Y PREFERENCIAS" }
  ];
  const BOTTOM = ["inicio", "entrenamiento", "rutinas", "progreso"];

  let current = { page: "inicio", param: null };
  let lastLevel = null;

  /* ---------- Shell ---------- */
  function buildNav() {
    U.$("#mainNav").innerHTML = `<span class="side-label">MENÚ PRINCIPAL</span>` + NAV.map((n, i) =>
      `${i === 7 ? '<span class="side-label">CUENTA</span>' : ""}<a class="nav-link" href="#/${n.id}" data-nav="${n.id}">${UI.icon(n.icon)}<span>${n.label}</span></a>`).join("");
    U.$("#bottomNav").innerHTML = BOTTOM.map((id) => {
      const n = NAV.find((x) => x.id === id);
      return `<a href="#/${id}" data-nav="${id}">${UI.icon(n.icon)}<span>${id === "progreso" ? "Progreso" : id === "entrenamiento" ? "Entrenar" : n.label}</span></a>`;
    }).join("") + `<button type="button" id="moreBtn">${UI.icon("more")}<span>Más</span></button>`;
  }

  const openDrawer = (open) => { document.body.classList.toggle("drawer-open", open); };

  function updateChrome() {
    const g = PS.game.compute();
    const d = PS.store.data;
    U.$("#levelChip").innerHTML = `<span class="lv">NV ${g.level}</span><span class="lv-bar"><i style="width:${g.levelXp / g.levelSize * 100}%"></i></span><span class="lv-rank">${g.rank.name}</span>`;
    U.$("#sideLevel").innerHTML = `
      <div class="side-level-top"><span class="eyebrow">RANGO ACTUAL</span><span class="streak-mini">${UI.icon("fire")} ${g.streak}</span></div>
      <strong style="--aura:${g.rank.aura}">${g.rank.name}</strong>
      <div class="track gold"><i style="width:${g.levelXp / g.levelSize * 100}%"></i></div>
      <small>Nivel ${g.level} · ${g.levelXp}/${g.levelSize} XP</small>`;
    const name = (d.profile.name || "").trim();
    U.$("#avatar").textContent = name ? name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase() : "SSJ";
    const live = U.$("#liveChip");
    live.hidden = !d.activeWorkout || current.page === "entrenamiento";
    if (lastLevel !== null && g.level > lastLevel) levelUp(g);
    lastLevel = g.level;
  }

  function levelUp(g) {
    const fx = document.createElement("div");
    fx.className = "levelup-fx";
    fx.innerHTML = `<div><span class="eyebrow">¡NUEVO NIVEL!</span><strong>NIVEL ${g.level}</strong><small>${g.rank.name}</small></div>`;
    document.body.appendChild(fx);
    UI.vibrate([80, 60, 120]);
    setTimeout(() => fx.remove(), 2600);
  }

  /* ---------- Enrutado ---------- */
  function parseHash() {
    const [page, param] = location.hash.replace(/^#\/?/, "").split("/");
    return { page: NAV.some((n) => n.id === page) ? page : "inicio", param: param || null };
  }

  function render({ keepScroll = false } = {}) {
    const mod = PS.pages[current.page];
    const nav = NAV.find((n) => n.id === current.page);
    const view = U.$("#view");
    const y = window.scrollY;
    U.$("#topTitle").textContent = nav.label;
    U.$("#topEyebrow").textContent = nav.eyebrow;
    document.title = `${nav.label} · MY PRIME SSJ`;
    U.$$("[data-nav]").forEach((a) => a.classList.toggle("active", a.dataset.nav === current.page));
    U.$("#moreBtn").classList.toggle("active", !BOTTOM.includes(current.page));
    try {
      view.innerHTML = "";
      mod.render(view, current.param);
      view.dataset.page = current.page;
    } catch (e) {
      console.error(e);
      view.innerHTML = UI.empty("Ocurrió un error al mostrar esta sección. Tus datos siguen guardados. Recarga la página o exporta una copia desde Configuración.", "alert");
    }
    updateChrome();
    if (keepScroll) window.scrollTo(0, y);
  }

  function onRoute() {
    const next = parseHash();
    const changed = next.page !== current.page || next.param !== current.param;
    current = next;
    openDrawer(false);
    render();
    if (changed) { window.scrollTo({ top: 0 }); U.$("#view").classList.remove("enter"); void U.$("#view").offsetWidth; U.$("#view").classList.add("enter"); }
  }

  /** Permite a los módulos navegar: PS.go("entrenamiento", "vivo") */
  PS.go = (page, param) => { const h = `#/${page}${param ? "/" + param : ""}`; if (location.hash === h) onRoute(); else location.hash = h; };
  PS.rerender = () => render({ keepScroll: true });
  PS.refreshChrome = updateChrome;

  /* ---------- Inicio ---------- */
  function init() {
    PS.pages = PS.pages || {};
    PS.store.load();
    document.documentElement.classList.toggle("reduce-motion", !!PS.store.data.settings.reduceMotion);
    buildNav();
    PS.timer.init();
    PS.store.on(() => render({ keepScroll: true }));

    U.$("#menuBtn").addEventListener("click", () => openDrawer(true));
    U.$("#moreBtn").addEventListener("click", () => openDrawer(!document.body.classList.contains("drawer-open")));
    U.$("#scrim").addEventListener("click", () => openDrawer(false));
    U.$("#liveChip").addEventListener("click", () => PS.go("entrenamiento", "vivo"));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") openDrawer(false); });
    window.addEventListener("hashchange", onRoute);
    // Reloj del chip "en vivo"
    setInterval(() => {
      const aw = PS.store.data.activeWorkout, chip = U.$("#liveChip");
      if (aw && !chip.hidden) chip.innerHTML = `<i class="pulse"></i>EN VIVO · ${U.fmtDuration((Date.now() - aw.startedAt) / 1000)}`;
    }, 1000);
    // Sincroniza si los datos cambian en otra pestaña
    window.addEventListener("storage", (e) => { if (e.key === PS.store.STORE_KEY) { PS.store.load(); render({ keepScroll: true }); } });

    onRoute();
    if (PS.store.migrated) UI.toast("Datos de la V5 migrados. Se guardó una copia de seguridad del formato anterior.", "ok");

    if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register("sw.js").catch(() => { /* opcional */ });
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
