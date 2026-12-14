/* =========================================================
   MÓDULO · ENTRENAMIENTO
   Subsecciones (#/entrenamiento/<tab>):
   - hoy:        iniciar sesión (rutina o libre) + cronómetro de descanso
   - vivo:       modo de entrenamiento en tiempo real (series, peso, reps, descanso)
   - ejercicios: biblioteca de ejercicios (crear, editar, eliminar)
   - historial:  sesiones guardadas (ver detalle, eliminar)
   El borrador en curso se guarda en data.activeWorkout: no se pierde al recargar.
   ========================================================= */
PS.pages = PS.pages || {};
PS.pages.entrenamiento = (() => {
  const U = PS.utils, UI = PS.ui, Dm = PS.domain, S = PS.store;
  const D = () => S.data;
  let liveClock = null;
  let libFilter = { q: "", muscle: "" };
  let histMonth = null;

  const TABS = [["hoy", "Entrenar", "play"], ["vivo", "En vivo", "bolt"], ["ejercicios", "Ejercicios", "book"], ["historial", "Historial", "history"]];

  function render(view, param) {
    clearInterval(liveClock);
    const tab = TABS.some((t) => t[0] === param) ? param : (D().activeWorkout ? "vivo" : "hoy");
    view.innerHTML = `
      <div class="page-head">
        <div><span class="eyebrow red">ENTRENAMIENTO</span><h1>Cada serie <span>cuenta.</span></h1><p>Registra series, repeticiones, peso y descansos en tiempo real.</p></div>
      </div>
      <nav class="tabs" role="tablist">${TABS.map(([id, label, ic]) => `<a role="tab" href="#/entrenamiento/${id}" class="${id === tab ? "active" : ""}">${UI.icon(ic)}${label}${id === "vivo" && D().activeWorkout ? '<i class="pulse"></i>' : ""}</a>`).join("")}</nav>
      <div id="trainBody"></div>`;
    const body = U.$("#trainBody", view);
    ({ hoy: renderStart, vivo: renderLive, ejercicios: renderLibrary, historial: renderHistory })[tab](body);
  }

  /* =====================================================
     INICIAR SESIÓN
     ===================================================== */
  function renderStart(el) {
    const r = Dm.activeRoutine();
    const planned = Dm.plannedDay();
    const aw = D().activeWorkout;
    el.innerHTML = `
      ${aw ? `<a class="notice" href="#/entrenamiento/vivo">${UI.icon("bolt")}<span><b>Tienes un entrenamiento en curso:</b> ${U.esc(aw.dayName)}. Toca para continuar.</span>${UI.icon("right")}</a>` : ""}
      <section class="grid g-2-1">
        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">${r ? U.esc(r.name).toUpperCase() : "SIN RUTINA ACTIVA"}</span><h3>Elige tu sesión</h3></div><a class="text-btn" href="#/rutinas">Rutinas ${UI.icon("right")}</a></div>
          ${r ? `<div class="day-pick">${r.days.map((day) => {
            const doneToday = D().sessions.some((s) => s.date === U.today() && s.dayId === day.id);
            return `<button class="day-card ${planned?.id === day.id ? "planned" : ""} ${day.type === "rest" ? "rest" : ""}" data-start="${day.id}" ${day.type === "rest" ? "disabled" : ""}>
              <span class="dc-day">${day.weekday !== null ? U.WEEKDAYS_SHORT[day.weekday] : "—"}</span>
              <span class="dc-main"><strong>${U.esc(day.name)}</strong><small>${day.type === "rest" ? "Día de recuperación" : `${day.exercises.length} ejercicios · ${U.sum(day.exercises, (x) => x.sets)} series`}</small></span>
              <span class="dc-end">${doneToday ? `<span class="tag gold">${UI.icon("check")} HECHO HOY</span>` : planned?.id === day.id ? '<span class="tag red">HOY</span>' : ""}${day.type === "rest" ? "" : UI.icon("play")}</span>
            </button>`;
          }).join("")}</div>` : UI.empty("No tienes una rutina activa.", "list", `<a class="btn primary" href="#/rutinas">Crear rutina</a>`)}
          <button class="btn ghost full" id="freeWorkout">${UI.icon("plus")} Sesión libre (sin rutina)</button>
        </article>
        <article class="panel timer-panel">
          <div class="panel-head"><div><span class="eyebrow">HERRAMIENTA</span><h3>Cronómetro de descanso</h3></div></div>
          <div class="timer-face"><strong id="timerBig">${U.fmtDuration(PS.timer.active ? PS.timer.remaining() : D().settings.restDefault)}</strong><small>${PS.timer.active ? "en curso" : "listo"}</small></div>
          <div class="preset-grid">${[45, 60, 90, 120, 150, 180].map((s) => `<button class="btn ghost" data-timer="${s}">${s < 60 ? s + " s" : (s / 60).toString().replace(".", ",") + " min"}</button>`).join("")}</div>
          <p class="small muted">El aviso suena y vibra al terminar (configurable). Sigue funcionando aunque cambies de sección.</p>
        </article>
      </section>`;
    el.querySelectorAll("[data-start]").forEach((b) => b.addEventListener("click", () => startFromDay(b.dataset.start)));
    U.$("#freeWorkout", el).addEventListener("click", () => startFree());
    el.querySelectorAll("[data-timer]").forEach((b) => b.addEventListener("click", () => PS.timer.start(Number(b.dataset.timer))));
    clearInterval(liveClock);
    liveClock = setInterval(() => { const t = U.$("#timerBig"); if (!t) return clearInterval(liveClock); if (PS.timer.active) t.textContent = U.fmtDuration(PS.timer.remaining()); }, 500);
  }

  async function startFromDay(dayId) {
    if (D().activeWorkout) {
      const ok = await UI.confirm("Ya tienes un entrenamiento en curso. ¿Quieres descartarlo y empezar uno nuevo?", { okText: "Descartar y empezar", danger: true });
      if (!ok) return PS.go("entrenamiento", "vivo");
    }
    const found = Dm.findDay(dayId);
    if (!found) return UI.toast("No se encontró ese día de la rutina.", "error");
    const { routine, day } = found;
    S.update((d) => {
      d.activeWorkout = {
        id: U.uid("ses"), date: U.today(), routineId: routine.id, dayId: day.id, dayName: day.name, startedAt: Date.now(), notes: "",
        exercises: day.exercises.map((it) => {
          const ex = Dm.exercise(it.exerciseId);
          return { exerciseId: it.exerciseId, name: ex?.name || "Ejercicio", muscle: ex?.muscle || "Otro", targetReps: it.reps, rest: it.rest, sets: U.range(it.sets).map(() => ({ weight: "", reps: "", done: false })) };
        })
      };
    }, { silent: true });
    PS.go("entrenamiento", "vivo");
    UI.toast(`Sesión iniciada: ${day.name}. ¡A entrenar!`);
  }
  async function startFree() {
    if (D().activeWorkout) {
      const ok = await UI.confirm("Ya tienes un entrenamiento en curso. ¿Descartarlo y empezar una sesión libre?", { okText: "Descartar y empezar", danger: true });
      if (!ok) return;
    }
    S.update((d) => { d.activeWorkout = { id: U.uid("ses"), date: U.today(), routineId: null, dayId: null, dayName: "Sesión libre", startedAt: Date.now(), notes: "", exercises: [] }; }, { silent: true });
    PS.go("entrenamiento", "vivo");
  }

  /* =====================================================
     MODO EN VIVO
     ===================================================== */
  function renderLive(el) {
    const aw = D().activeWorkout;
    if (!aw) {
      el.innerHTML = UI.empty("No hay ningún entrenamiento en curso.", "bolt", `<a class="btn primary" href="#/entrenamiento/hoy">${UI.icon("play")} Empezar sesión</a>`);
      return;
    }
    const totalSets = U.sum(aw.exercises, (e) => e.sets.length);
    const doneSets = U.sum(aw.exercises, (e) => e.sets.filter((s) => s.done).length);
    el.innerHTML = `
      <section class="live-head panel">
        <div>
          <span class="eyebrow red"><i class="pulse"></i> EN VIVO · ${U.fmtDate(aw.date, { weekday: "long", day: "numeric", month: "long" }).toUpperCase()}</span>
          <h2>${U.esc(aw.dayName)}</h2>
        </div>
        <div class="live-stats">
          <div><small>Tiempo</small><strong id="liveElapsed">${U.fmtDuration((Date.now() - aw.startedAt) / 1000)}</strong></div>
          <div><small>Series</small><strong id="liveSets">${doneSets}/${totalSets}</strong></div>
          <div><small>Volumen</small><strong id="liveVol">${U.fmtNum(liveVolume(aw))} kg</strong></div>
        </div>
        ${UI.bar(totalSets ? doneSets / totalSets * 100 : 0, "gold live-progress")}
      </section>
      <div class="live-list" id="liveList">${aw.exercises.map((ex, i) => liveExercise(ex, i, aw)).join("") || UI.empty("Sesión sin ejercicios. Añade el primero.", "dumbbell")}</div>
      <div class="live-add panel">
        <label class="field grow"><span>Añadir ejercicio a la sesión</span>
          <select id="liveAddSelect"><option value="">Selecciona de tu biblioteca…</option>${libraryOptions()}</select></label>
        <button class="btn ghost" id="liveAddBtn">${UI.icon("plus")} Añadir</button>
      </div>
      <label class="field panel"><span>Notas de la sesión (opcional)</span><textarea id="liveNotes" rows="2" maxlength="300" placeholder="Sensaciones, técnica, molestias…">${U.esc(aw.notes || "")}</textarea></label>
      <div class="live-foot">
        <button class="btn ghost danger-text" id="liveCancel">${UI.icon("trash")} Descartar</button>
        <button class="btn primary lg" id="liveFinish">${UI.icon("flag")} Terminar y guardar</button>
      </div>`;

    clearInterval(liveClock);
    liveClock = setInterval(() => { const e = U.$("#liveElapsed"); if (!e || !D().activeWorkout) return clearInterval(liveClock); e.textContent = U.fmtDuration((Date.now() - D().activeWorkout.startedAt) / 1000); }, 1000);

    const list = U.$("#liveList", el);
    // Entradas de peso/reps: guardado silencioso (sin redibujar para no perder el foco)
    list.addEventListener("input", (e) => {
      const inp = e.target.closest("[data-f]");
      if (!inp) return;
      const { ei, si, f } = inp.dataset;
      S.update((d) => { d.activeWorkout.exercises[ei].sets[si][f] = inp.value === "" ? "" : Number(inp.value); }, { silent: true });
      updateLiveStats();
    });
    list.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const ei = Number(b.dataset.ei), si = Number(b.dataset.si);
      if (b.dataset.act === "done") toggleSet(ei, si);
      if (b.dataset.act === "addset") S.update((d) => { const sets = d.activeWorkout.exercises[ei].sets; const last = sets[sets.length - 1]; sets.push({ weight: last?.weight ?? "", reps: "", done: false }); });
      if (b.dataset.act === "delset") S.update((d) => { const sets = d.activeWorkout.exercises[ei].sets; if (sets.length > 1) sets.splice(si, 1); else UI.toast("Cada ejercicio necesita al menos una serie.", "error"); });
      if (b.dataset.act === "copy") S.update((d) => { const sets = d.activeWorkout.exercises[ei].sets; const prev = sets[si - 1]; if (prev) Object.assign(sets[si], { weight: prev.weight, reps: prev.reps }); });
      if (b.dataset.act === "rest") PS.timer.start(D().activeWorkout.exercises[ei].rest || D().settings.restDefault, D().activeWorkout.exercises[ei].name);
      if (b.dataset.act === "delex") removeExercise(ei);
      if (b.dataset.act === "up" || b.dataset.act === "down") S.update((d) => { const a = d.activeWorkout.exercises; const j = b.dataset.act === "up" ? ei - 1 : ei + 1; if (j >= 0 && j < a.length) [a[ei], a[j]] = [a[j], a[ei]]; });
    });
    U.$("#liveAddBtn", el).addEventListener("click", () => {
      const id = U.$("#liveAddSelect").value;
      if (!id) return UI.toast("Selecciona un ejercicio de la lista.", "error");
      const ex = Dm.exercise(id);
      if (D().activeWorkout.exercises.some((x) => x.exerciseId === id)) return UI.toast("Ese ejercicio ya está en la sesión. Añade series en su tarjeta.", "error");
      S.update((d) => d.activeWorkout.exercises.push({ exerciseId: id, name: ex.name, muscle: ex.muscle, targetReps: "8–12", rest: d.settings.restDefault, sets: U.range(3).map(() => ({ weight: "", reps: "", done: false })) }));
    });
    U.$("#liveNotes", el).addEventListener("input", U.debounce((e) => S.update((d) => { d.activeWorkout.notes = e.target.value.slice(0, 300); }, { silent: true }), 300));
    U.$("#liveCancel", el).addEventListener("click", cancelWorkout);
    U.$("#liveFinish", el).addEventListener("click", finishWorkout);
  }

  function liveExercise(ex, ei, aw) {
    const prev = Dm.lastPerformance(ex.exerciseId, ex.name, aw.date);
    const done = ex.sets.filter((s) => s.done).length;
    return `<article class="live-ex panel ${done === ex.sets.length && done ? "complete" : ""}">
      <header>
        <div><span class="chip sm">${U.esc(ex.muscle || "")}</span><h4>${U.esc(ex.name)}</h4>
          <small>Objetivo: ${ex.sets.length} × ${U.esc(ex.targetReps || "—")} · descanso ${ex.rest || 0} s${prev ? ` · <span class="gold-text">Anterior (${U.fmtDate(prev.date)}): ${prev.sets.map((s) => `${U.fmtSmart(s.weight)}×${s.reps}`).join(", ")}</span>` : ""}</small></div>
        <div class="ex-tools">
          <button class="icon-btn sm" data-act="up" data-ei="${ei}" aria-label="Subir">${UI.icon("up")}</button>
          <button class="icon-btn sm" data-act="down" data-ei="${ei}" aria-label="Bajar">${UI.icon("down")}</button>
          <button class="icon-btn sm danger" data-act="delex" data-ei="${ei}" aria-label="Quitar ejercicio">${UI.icon("trash")}</button>
        </div>
      </header>
      <div class="set-head"><span>SERIE</span><span>KG</span><span>REPS</span><span></span></div>
      ${ex.sets.map((s, si) => `
        <div class="set-row ${s.done ? "done" : ""}">
          <span class="set-n">${si + 1}${si > 0 ? `<button class="copy-btn" data-act="copy" data-ei="${ei}" data-si="${si}" title="Copiar serie anterior" aria-label="Copiar serie anterior">${UI.icon("copy")}</button>` : ""}</span>
          <input type="number" inputmode="decimal" min="0" max="1000" step="0.5" placeholder="${prev?.sets[si] ? U.fmtSmart(prev.sets[si].weight) : "0"}" value="${s.weight}" data-ei="${ei}" data-si="${si}" data-f="weight" aria-label="Peso serie ${si + 1}">
          <input type="number" inputmode="numeric" min="0" max="200" step="1" placeholder="${prev?.sets[si] ? prev.sets[si].reps : "0"}" value="${s.reps}" data-ei="${ei}" data-si="${si}" data-f="reps" aria-label="Repeticiones serie ${si + 1}">
          <span class="set-actions">
            <button class="check-btn ${s.done ? "on" : ""}" data-act="done" data-ei="${ei}" data-si="${si}" aria-label="Marcar serie ${si + 1} como hecha">${UI.icon("check")}</button>
            ${ex.sets.length > 1 ? `<button class="icon-btn xs" data-act="delset" data-ei="${ei}" data-si="${si}" aria-label="Eliminar serie">${UI.icon("x")}</button>` : ""}
          </span>
        </div>`).join("")}
      <footer>
        <button class="btn ghost sm" data-act="addset" data-ei="${ei}">${UI.icon("plus")} Serie</button>
        <button class="btn ghost sm" data-act="rest" data-ei="${ei}">${UI.icon("clock")} Descanso ${ex.rest || D().settings.restDefault} s</button>
      </footer>
    </article>`;
  }

  function toggleSet(ei, si) {
    const ex = D().activeWorkout.exercises[ei];
    const st = ex.sets[si];
    // Si se marca sin datos, usa los valores sugeridos (marcador de posición) de la sesión anterior.
    if (!st.done && (st.reps === "" || st.reps === 0)) {
      const prev = Dm.lastPerformance(ex.exerciseId, ex.name, D().activeWorkout.date);
      const p = prev?.sets[si];
      if (!p) return UI.toast("Introduce las repeticiones de la serie antes de marcarla.", "error");
      S.update((d) => { const s = d.activeWorkout.exercises[ei].sets[si]; if (s.weight === "") s.weight = p.weight; s.reps = p.reps; }, { silent: true });
    }
    const nowDone = !st.done;
    S.update((d) => { d.activeWorkout.exercises[ei].sets[si].done = nowDone; });
    if (nowDone) {
      UI.vibrate(40);
      const isLastSet = si === ex.sets.length - 1;
      const isLastEx = ei === D().activeWorkout.exercises.length - 1;
      if (!(isLastSet && isLastEx)) PS.timer.start(ex.rest || D().settings.restDefault, ex.name);
    }
  }

  async function removeExercise(ei) {
    const ex = D().activeWorkout.exercises[ei];
    if (!(await UI.confirm(`¿Quitar "${ex.name}" de esta sesión? (no se elimina de tu rutina)`, { okText: "Quitar" }))) return;
    S.update((d) => d.activeWorkout.exercises.splice(ei, 1));
  }

  const liveVolume = (aw) => U.sum(aw.exercises, (e) => U.sum(e.sets, (s) => (s.done ? (Number(s.weight) || 0) * (Number(s.reps) || 0) : 0)));
  function updateLiveStats() {
    const aw = D().activeWorkout;
    const v = U.$("#liveVol"); if (v) v.textContent = `${U.fmtNum(liveVolume(aw))} kg`;
  }

  async function cancelWorkout() {
    if (!(await UI.confirm("Se descartará la sesión en curso y los datos introducidos en ella.", { okText: "Descartar sesión", danger: true }))) return;
    PS.timer.stop();
    S.update((d) => { d.activeWorkout = null; }, { silent: true });
    PS.go("entrenamiento", "hoy");
    UI.toast("Sesión descartada.");
  }

  async function finishWorkout() {
    const aw = D().activeWorkout;
    // Validación: valores numéricos coherentes
    for (const ex of aw.exercises) for (const s of ex.sets) {
      if ((s.weight !== "" && (s.weight < 0 || s.weight > 1000)) || (s.reps !== "" && (s.reps < 0 || s.reps > 200))) return UI.toast(`Revisa los valores de "${ex.name}".`, "error");
    }
    const sets = aw.exercises.map((ex) => ({ ...ex, sets: ex.sets.filter((s) => s.done || (Number(s.reps) > 0)).map((s) => ({ weight: Number(s.weight) || 0, reps: Number(s.reps) || 0, done: true })) })).filter((ex) => ex.sets.length);
    if (!sets.length) return UI.toast("Registra al menos una serie con repeticiones para guardar la sesión.", "error");
    const pending = U.sum(aw.exercises, (e) => e.sets.filter((s) => !s.done && !(Number(s.reps) > 0)).length);
    if (pending && !(await UI.confirm(`Quedan ${pending} series sin registrar. Solo se guardarán las series con datos. ¿Terminar la sesión?`, { okText: "Terminar y guardar" }))) return;

    // Evita duplicados: misma fecha + mismo día de rutina → se actualiza la sesión existente
    const dup = aw.dayId ? D().sessions.find((s) => s.date === aw.date && s.dayId === aw.dayId) : null;
    if (dup && !(await UI.confirm(`Ya guardaste "${aw.dayName}" hoy. ¿Reemplazar esa sesión con esta?`, { okText: "Reemplazar" }))) return;

    const before = PS.game.compute();
    const session = { id: dup?.id || aw.id, date: aw.date, routineId: aw.routineId, dayId: aw.dayId, dayName: aw.dayName, startedAt: aw.startedAt, endedAt: Date.now(), duration: Math.round((Date.now() - aw.startedAt) / 1000), notes: aw.notes || "", exercises: sets };
    const prsBefore = new Map(Dm.records().map((r) => [r.key, r.weight]));
    S.update((d) => {
      d.sessions = d.sessions.filter((s) => s.id !== session.id);
      d.sessions.unshift(session);
      d.sessions.sort((a, b) => b.date.localeCompare(a.date) || (b.endedAt || 0) - (a.endedAt || 0));
      d.activeWorkout = null;
      // Hábito diario "Entrenar según mi planificación" se marca automáticamente
      const h = new Set(d.habits[session.date] || []); h.add(0); d.habits[session.date] = [...h];
    }, { silent: true });
    PS.timer.stop();
    const after = PS.game.compute();
    const newPRs = Dm.records().filter((r) => r.weight > (prsBefore.get(r.key) || 0));
    PS.go("entrenamiento", "historial");
    showSummary(session, after.totalXp - before.totalXp, newPRs);
  }

  function showSummary(s, xp, prs) {
    UI.openModal({
      eyebrow: "SESIÓN COMPLETADA", title: `¡Buen trabajo! ${s.dayName}`,
      body: `<div class="summary-grid">
          <div><small>Duración</small><strong>${U.fmtDuration(s.duration)}</strong></div>
          <div><small>Series</small><strong>${Dm.sessionSets(s)}</strong></div>
          <div><small>Volumen</small><strong>${U.fmtNum(Dm.sessionVolume(s))} kg</strong></div>
          <div class="gold-text"><small>Experiencia</small><strong>+${Math.max(0, xp)} XP</strong></div>
        </div>
        ${prs.length ? `<div class="pr-box">${UI.icon("trophy")}<div><b>¡Nuevos récords!</b><br>${prs.slice(0, 5).map((p) => `${U.esc(p.name)}: ${U.fmtSmart(p.weight)} kg × ${p.reps}`).join("<br>")}</div></div>` : ""}
        ${xp <= 0 ? `<p class="small muted">Ya obtuviste la experiencia de entrenamiento de hoy (máx. 1 sesión con XP por día y 6 por semana, para premiar la constancia sin incentivar el sobreentrenamiento).</p>` : ""}`,
      footer: `<button type="button" class="btn primary" data-close>Continuar</button>`
    });
    UI.toast(`Sesión guardada${xp > 0 ? ` · +${xp} XP` : ""}.`, "xp");
  }

  /* =====================================================
     BIBLIOTECA DE EJERCICIOS
     ===================================================== */
  const libraryOptions = (selected = "") => S.MUSCLES.map((m) => {
    const list = D().exercises.filter((e) => e.muscle === m).sort((a, b) => a.name.localeCompare(b.name, "es"));
    return list.length ? `<optgroup label="${m}">${list.map((e) => `<option value="${e.id}" ${e.id === selected ? "selected" : ""}>${U.esc(e.name)}</option>`).join("")}</optgroup>` : "";
  }).join("");

  function renderLibrary(el) {
    const q = U.normName(libFilter.q);
    const list = D().exercises.filter((e) => (!libFilter.muscle || e.muscle === libFilter.muscle) && (!q || U.normName(e.name).includes(q))).sort((a, b) => a.name.localeCompare(b.name, "es"));
    const usage = (id) => U.sum(D().routines, (r) => U.sum(r.days, (d) => d.exercises.filter((x) => x.exerciseId === id).length));
    const recs = new Map(Dm.records().map((r) => [r.key, r]));
    el.innerHTML = `
      <div class="toolbar panel">
        <label class="field grow"><span>Buscar</span><input id="libSearch" type="search" placeholder="Nombre del ejercicio…" value="${U.esc(libFilter.q)}"></label>
        <label class="field"><span>Grupo muscular</span><select id="libMuscle"><option value="">Todos</option>${S.MUSCLES.map((m) => `<option ${m === libFilter.muscle ? "selected" : ""}>${m}</option>`).join("")}</select></label>
        <button class="btn primary" id="libNew">${UI.icon("plus")} Nuevo ejercicio</button>
      </div>
      <p class="small muted">${list.length} de ${D().exercises.length} ejercicios.</p>
      ${list.length ? `<div class="lib-grid">${list.map((e) => {
        const pr = recs.get(U.normName(e.name));
        return `<article class="lib-card">
          <div class="lib-top"><span class="chip sm">${U.esc(e.muscle)}</span><span class="muted small">${U.esc(e.equipment)}</span></div>
          <strong>${U.esc(e.name)}</strong>
          ${e.notes ? `<p class="small muted">${U.esc(e.notes)}</p>` : ""}
          <div class="lib-meta"><span>${UI.icon("list")} En ${usage(e.id)} rutina(s)</span>${pr ? `<span class="gold-text">${UI.icon("trophy")} ${U.fmtSmart(pr.weight)} kg × ${pr.reps}</span>` : ""}</div>
          <div class="lib-actions"><button class="btn ghost sm" data-edit="${e.id}">${UI.icon("edit")} Editar</button><button class="icon-btn sm danger" data-del="${e.id}" aria-label="Eliminar ${U.esc(e.name)}">${UI.icon("trash")}</button></div>
        </article>`;
      }).join("")}</div>` : UI.empty("No hay ejercicios que coincidan con el filtro.", "book")}`;
    const search = U.$("#libSearch", el);
    search.addEventListener("input", U.debounce(() => { libFilter.q = search.value; renderLibrary(el); const s = U.$("#libSearch"); s.focus(); s.setSelectionRange(s.value.length, s.value.length); }, 250));
    U.$("#libMuscle", el).addEventListener("change", (e) => { libFilter.muscle = e.target.value; renderLibrary(el); });
    U.$("#libNew", el).addEventListener("click", () => exerciseForm());
    el.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => exerciseForm(b.dataset.edit)));
    el.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => deleteExercise(b.dataset.del)));
  }

  /** Formulario de ejercicio (crear/editar). onCreated(ex) permite reutilizarlo desde Rutinas. */
  function exerciseForm(id = null, onCreated = null) {
    const ex = id ? Dm.exercise(id) : null;
    UI.openModal({
      eyebrow: ex ? "EDITAR EJERCICIO" : "NUEVO EJERCICIO", title: ex ? ex.name : "Añadir a tu biblioteca", submitText: ex ? "Guardar cambios" : "Crear ejercicio",
      body: `
        <label class="field"><span>Nombre *</span><input name="name" maxlength="70" required value="${U.esc(ex?.name || "")}" placeholder="Ej. Press inclinado en máquina"></label>
        <div class="form-grid">
          <label class="field"><span>Grupo muscular *</span><select name="muscle">${S.MUSCLES.map((m) => `<option ${m === (ex?.muscle || "Pecho") ? "selected" : ""}>${m}</option>`).join("")}</select></label>
          <label class="field"><span>Equipamiento</span><select name="equipment">${S.EQUIPMENT.map((m) => `<option ${m === (ex?.equipment || "Mancuernas") ? "selected" : ""}>${m}</option>`).join("")}</select></label>
        </div>
        <label class="field"><span>Notas técnicas (opcional)</span><textarea name="notes" rows="2" maxlength="300" placeholder="Agarre, tempo, ajustes de máquina…">${U.esc(ex?.notes || "")}</textarea></label>`,
      onSubmit: (f) => {
        const name = f.name.value.trim();
        if (name.length < 2) return UI.formError(f, "El nombre debe tener al menos 2 caracteres.");
        const dup = D().exercises.find((e) => U.normName(e.name) === U.normName(name) && e.id !== id);
        if (dup) return UI.formError(f, `Ya existe un ejercicio llamado "${dup.name}".`);
        let created;
        S.update((d) => {
          if (ex) {
            const target = d.exercises.find((e) => e.id === id);
            Object.assign(target, { name, muscle: f.muscle.value, equipment: f.equipment.value, notes: f.notes.value.trim() });
          } else {
            created = { id: U.uid("ex"), name, muscle: f.muscle.value, equipment: f.equipment.value, notes: f.notes.value.trim() };
            d.exercises.push(created);
          }
        });
        UI.toast(ex ? "Ejercicio actualizado." : "Ejercicio creado.");
        if (created && onCreated) setTimeout(() => onCreated(created), 50);
      }
    });
  }

  async function deleteExercise(id) {
    const ex = Dm.exercise(id);
    const uses = U.sum(D().routines, (r) => U.sum(r.days, (d) => d.exercises.filter((x) => x.exerciseId === id).length));
    const msg = uses ? `"${ex.name}" está en ${uses} día(s) de tus rutinas y se quitará de ellas. Tu historial de sesiones se conserva.` : `¿Eliminar "${ex.name}" de tu biblioteca? Tu historial de sesiones se conserva.`;
    if (!(await UI.confirm(msg, { okText: "Eliminar", danger: true }))) return;
    S.update((d) => {
      d.exercises = d.exercises.filter((e) => e.id !== id);
      d.routines.forEach((r) => r.days.forEach((day) => { day.exercises = day.exercises.filter((x) => x.exerciseId !== id); }));
    });
    UI.toast("Ejercicio eliminado.");
  }

  /* =====================================================
     HISTORIAL
     ===================================================== */
  function renderHistory(el) {
    const sessions = D().sessions;
    const months = [...new Set(sessions.map((s) => s.date.slice(0, 7)))];
    if (histMonth && !months.includes(histMonth)) histMonth = null;
    const list = histMonth ? sessions.filter((s) => s.date.startsWith(histMonth)) : sessions;
    const monthLabel = (m) => new Intl.DateTimeFormat("es", { month: "long", year: "numeric" }).format(U.parseKey(m + "-01"));
    el.innerHTML = `
      <section class="kpi-grid k3">
        <article class="kpi"><div class="kpi-top"><span class="kpi-ic">${UI.icon("dumbbell")}</span><span>Sesiones</span></div><strong>${list.length}</strong><p>${histMonth ? monthLabel(histMonth) : "En total"}</p></article>
        <article class="kpi"><div class="kpi-top"><span class="kpi-ic">${UI.icon("chart")}</span><span>Volumen</span></div><strong>${U.fmtNum(U.sum(list, Dm.sessionVolume))}<small> kg</small></strong><p>Peso × repeticiones</p></article>
        <article class="kpi"><div class="kpi-top"><span class="kpi-ic gold">${UI.icon("target")}</span><span>Series</span></div><strong>${U.sum(list, Dm.sessionSets)}</strong><p>Series registradas</p></article>
      </section>
      <section class="panel">
        <div class="panel-head"><div><span class="eyebrow">HISTORIAL</span><h3>Tus sesiones</h3></div>
          ${months.length ? `<label class="field inline"><select id="histMonth"><option value="">Todos los meses</option>${months.map((m) => `<option value="${m}" ${m === histMonth ? "selected" : ""}>${monthLabel(m)}</option>`).join("")}</select></label>` : ""}</div>
        ${list.length ? `<div class="rows">${list.map((s) => `
          <div class="row">
            <span class="row-ic">${UI.icon("dumbbell")}</span>
            <button class="row-main as-btn" data-view="${s.id}"><strong>${U.esc(s.dayName || "Entrenamiento")}</strong><small>${U.fmtDate(s.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · ${(s.exercises || []).length} ejercicios${s.duration ? " · " + U.fmtDuration(s.duration) : ""}${s.migrated ? " · importada V5" : ""}</small></button>
            <span class="row-end"><strong>${U.fmtNum(Dm.sessionVolume(s))} kg</strong><small>${Dm.sessionSets(s)} series</small></span>
            <button class="icon-btn sm danger" data-del="${s.id}" aria-label="Eliminar sesión">${UI.icon("trash")}</button>
          </div>`).join("")}</div>` : UI.empty("Todavía no has guardado sesiones.", "history", `<a class="btn primary" href="#/entrenamiento/hoy">Empezar a entrenar</a>`)}
      </section>`;
    U.$("#histMonth", el)?.addEventListener("change", (e) => { histMonth = e.target.value || null; renderHistory(el); });
    el.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => viewSession(b.dataset.view)));
    el.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", async () => {
      if (!(await UI.confirm("¿Eliminar esta sesión del historial? La experiencia se recalculará.", { okText: "Eliminar", danger: true }))) return;
      S.update((d) => { d.sessions = d.sessions.filter((s) => s.id !== b.dataset.del); });
      UI.toast("Sesión eliminada.");
    }));
  }

  function viewSession(id) {
    const s = D().sessions.find((x) => x.id === id);
    if (!s) return;
    UI.openModal({
      eyebrow: U.fmtLongDate(s.date).toUpperCase(), title: s.dayName || "Entrenamiento", wide: true,
      body: `<div class="summary-grid">
          <div><small>Duración</small><strong>${s.duration ? U.fmtDuration(s.duration) : "—"}</strong></div>
          <div><small>Series</small><strong>${Dm.sessionSets(s)}</strong></div>
          <div><small>Volumen</small><strong>${U.fmtNum(Dm.sessionVolume(s))} kg</strong></div>
        </div>
        ${(s.exercises || []).map((ex) => `<div class="detail-ex"><strong>${U.esc(ex.name)}</strong><span class="chip sm">${U.esc(ex.muscle || "")}</span>
          <div class="detail-sets">${ex.sets.map((st, i) => `<span>S${i + 1}: <b>${U.fmtSmart(st.weight)} kg × ${st.reps}</b></span>`).join("")}</div></div>`).join("") || '<p class="muted">Sesión sin detalle de series.</p>'}
        ${s.notes ? `<p class="session-notes">${UI.icon("info")} ${U.esc(s.notes)}</p>` : ""}`,
      footer: `<button type="button" class="btn primary" data-close>Cerrar</button>`
    });
  }

  return { render, startFromDay, exerciseForm, libraryOptions };
})();
