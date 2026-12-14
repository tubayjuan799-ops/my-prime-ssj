/* =========================================================
   MY PRIME SSJ · Cronómetro de descanso global
   Flota sobre cualquier sección, sobrevive a recargas de página
   (guarda la hora de fin, no cuenta segundos en LocalStorage).
   ========================================================= */
PS.timer = (() => {
  const U = PS.utils;
  const KEY = "myPrimeSSJ_restTimer";
  let state = read(); // { endsAt, duration, paused, remaining, label }
  let tick = null;

  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } }
  function write() { try { state ? localStorage.setItem(KEY, JSON.stringify(state)) : localStorage.removeItem(KEY); } catch { /* */ } }

  const remaining = () => {
    if (!state) return 0;
    return state.paused ? state.remaining : Math.max(0, Math.round((state.endsAt - Date.now()) / 1000));
  };

  function start(seconds, label = "Descanso") {
    seconds = U.clamp(Math.round(seconds) || 90, 5, 900);
    state = { endsAt: Date.now() + seconds * 1000, duration: seconds, paused: false, remaining: seconds, label };
    write(); run(); render();
  }
  function add(sec) {
    if (!state) return start(Math.max(15, sec));
    if (state.paused) state.remaining = Math.max(1, state.remaining + sec);
    else state.endsAt = Math.max(Date.now() + 1000, state.endsAt + sec * 1000);
    state.duration = Math.max(state.duration, remaining());
    write(); render();
  }
  function togglePause() {
    if (!state) return;
    if (state.paused) { state.endsAt = Date.now() + state.remaining * 1000; state.paused = false; }
    else { state.remaining = remaining(); state.paused = true; }
    write(); render();
  }
  function stop() { state = null; write(); clearInterval(tick); tick = null; render(); }

  function finish() {
    const label = state?.label;
    stop();
    PS.ui.beep(3); PS.ui.vibrate();
    PS.ui.toast(`${label ? label + ": " : ""}¡descanso terminado! A por la siguiente serie.`, "xp");
  }

  function run() {
    clearInterval(tick);
    tick = setInterval(() => {
      if (!state) return clearInterval(tick);
      if (!state.paused && remaining() <= 0) return finish();
      render();
    }, 250);
  }

  function render() {
    const el = U.$("#restTimer");
    if (!el) return;
    if (!state) { el.hidden = true; document.body.classList.remove("has-timer"); return; }
    const r = remaining();
    const pct = state.duration ? (1 - r / state.duration) * 100 : 0;
    el.hidden = false;
    document.body.classList.add("has-timer");
    el.querySelector("[data-t-time]").textContent = U.fmtDuration(r);
    el.querySelector("[data-t-label]").textContent = state.paused ? "En pausa" : state.label || "Descanso";
    el.querySelector("[data-t-bar]").style.width = `${pct}%`;
    el.querySelector("[data-t-pause]").innerHTML = PS.ui.icon(state.paused ? "play" : "pause");
    el.classList.toggle("ending", !state.paused && r <= 5);
  }

  function init() {
    const el = U.$("#restTimer");
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.tAdd) add(Number(b.dataset.tAdd));
      if (b.hasAttribute("data-t-pause")) togglePause();
      if (b.hasAttribute("data-t-stop")) stop();
    });
    if (state) {
      if (!state.paused && remaining() <= 0) { state = null; write(); }
      else run();
    }
    render();
  }

  return { init, start, add, stop, togglePause, remaining, get active() { return !!state; } };
})();
