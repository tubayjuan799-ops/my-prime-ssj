/* =========================================================
   MÓDULO · RUTINAS
   - Lista de rutinas: crear (desde plantilla de división), activar, duplicar, eliminar
   - Editor (#/rutinas/<id>): días, días de la semana asignados, ejercicios por
     grupo muscular, series, repeticiones y descansos
   ========================================================= */
PS.pages = PS.pages || {};
PS.pages.rutinas = (() => {
  const U = PS.utils, UI = PS.ui, Dm = PS.domain, S = PS.store;
  const D = () => S.data;

  const TEMPLATE_INFO = {
    ppl_ul: "5 días · Empuje, Tirón, Piernas, Torso y Pierna. Ideal para hipertrofia con frecuencia 2.",
    ppl: "3 días · Empuje, Tirón y Piernas. Repite el ciclo o úsalo con poco tiempo.",
    upper_lower: "4 días · Torso y Pierna alternos. Frecuencia 2 por grupo muscular.",
    full_body: "3 días · Cuerpo completo. Muy eficiente para principiantes.",
    custom: "Empieza desde cero y diseña tu propia división."
  };

  function render(view, param) {
    const r = param ? Dm.routine(param) : null;
    if (param && !r) { PS.go("rutinas"); return; }
    r ? renderEditor(view, r) : renderList(view);
  }

  /* ---------- Lista ---------- */
  function renderList(view) {
    const d = D();
    view.innerHTML = `
      <div class="page-head">
        <div><span class="eyebrow red">PLANIFICACIÓN</span><h1>Tus <span>rutinas.</span></h1><p>Diseña tu división, asigna días y organiza los ejercicios por grupo muscular.</p></div>
        <button class="btn primary" id="newRoutine">${UI.icon("plus")} Nueva rutina</button>
      </div>
      ${d.routines.length ? `<div class="routine-grid">${d.routines.map((r) => {
        const active = r.id === d.activeRoutineId;
        const train = r.days.filter((x) => x.type === "train");
        return `<article class="panel routine-card ${active ? "active" : ""}">
          <div class="panel-head"><div><span class="eyebrow">${U.esc(r.split).toUpperCase()}</span><h3>${U.esc(r.name)}</h3></div>${active ? `<span class="tag gold">${UI.icon("check")} ACTIVA</span>` : ""}</div>
          <div class="week-strip">${U.range(7).map((i) => { const day = r.days.find((x) => x.weekday === i); return `<span class="${day ? (day.type === "rest" ? "rest" : "on") : ""}" title="${U.WEEKDAYS[i]}${day ? ": " + U.esc(day.name) : ""}"><b>${U.WEEKDAYS_SHORT[i]}</b><small>${day ? U.esc(day.name) : "—"}</small></span>`; }).join("")}</div>
          <div class="stat-row"><div><small>Días</small><strong>${train.length}</strong></div><div><small>Ejercicios</small><strong>${U.sum(train, (x) => x.exercises.length)}</strong></div><div><small>Series/sem.</small><strong>${U.sum(train, (x) => U.sum(x.exercises, (e) => e.sets))}</strong></div></div>
          <div class="card-actions">
            <a class="btn primary sm" href="#/rutinas/${r.id}">${UI.icon("edit")} Editar</a>
            ${active ? "" : `<button class="btn ghost sm" data-activate="${r.id}">${UI.icon("check")} Activar</button>`}
            <button class="icon-btn sm" data-dup="${r.id}" aria-label="Duplicar rutina" title="Duplicar">${UI.icon("copy")}</button>
            <button class="icon-btn sm danger" data-del="${r.id}" aria-label="Eliminar rutina" title="Eliminar">${UI.icon("trash")}</button>
          </div>
        </article>`;
      }).join("")}</div>` : UI.empty("Aún no tienes rutinas. Crea la primera a partir de una plantilla o desde cero.", "list")}
      <p class="small muted">Las plantillas son puntos de partida orientativos. Ajusta ejercicios, series y cargas según tu nivel, equipo y sensaciones.</p>`;
    U.$("#newRoutine", view).addEventListener("click", newRoutineForm);
    view.querySelectorAll("[data-activate]").forEach((b) => b.addEventListener("click", () => { S.update((d) => { d.activeRoutineId = b.dataset.activate; }); UI.toast("Rutina activada. Tu próximo entrenamiento se actualizó."); }));
    view.querySelectorAll("[data-dup]").forEach((b) => b.addEventListener("click", () => duplicate(b.dataset.dup)));
    view.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", () => removeRoutine(b.dataset.del)));
  }

  function newRoutineForm() {
    UI.openModal({
      eyebrow: "NUEVA RUTINA", title: "Elige una división", submitText: "Crear rutina", wide: true,
      body: `
        <label class="field"><span>Nombre de la rutina *</span><input name="name" maxlength="60" placeholder="Ej. Volumen 2026" required></label>
        <div class="template-grid">${Object.entries(S.TEMPLATES).map(([k, t], i) => `
          <label class="template-opt"><input type="radio" name="tpl" value="${k}" ${i === 0 ? "checked" : ""}><span><strong>${U.esc(t.split)}</strong><small>${TEMPLATE_INFO[k]}</small></span></label>`).join("")}</div>
        <label class="check-line"><input type="checkbox" name="activate" checked> Activar esta rutina al crearla</label>`,
      onSubmit: (f) => {
        const name = f.name.value.trim();
        if (name.length < 2) return UI.formError(f, "Escribe un nombre para la rutina.");
        if (D().routines.some((r) => U.normName(r.name) === U.normName(name))) return UI.formError(f, "Ya tienes una rutina con ese nombre.");
        let id;
        S.update((d) => {
          const r = S.routineFromTemplate(d, f.tpl.value);
          r.name = name;
          id = r.id;
          d.routines.push(r);
          if (f.activate.checked || !d.activeRoutineId) d.activeRoutineId = r.id;
        }, { silent: true });
        PS.go("rutinas", id);
        UI.toast("Rutina creada. Personalízala a tu gusto.");
      }
    });
  }

  function duplicate(id) {
    const src = Dm.routine(id);
    S.update((d) => {
      const copy = JSON.parse(JSON.stringify(src));
      copy.id = U.uid("rt"); copy.name = `${src.name} (copia)`; copy.createdAt = new Date().toISOString();
      copy.days.forEach((day) => { day.id = U.uid("day"); day.exercises.forEach((e) => { e.id = U.uid("it"); }); });
      d.routines.push(copy);
    });
    UI.toast("Rutina duplicada.");
  }

  async function removeRoutine(id) {
    const r = Dm.routine(id);
    if (!(await UI.confirm(`¿Eliminar la rutina "${r.name}"? Tu historial de sesiones se conserva.`, { okText: "Eliminar rutina", danger: true }))) return;
    S.update((d) => {
      d.routines = d.routines.filter((x) => x.id !== id);
      if (d.activeRoutineId === id) d.activeRoutineId = d.routines[0]?.id || null;
    });
    UI.toast("Rutina eliminada.");
  }

  /* ---------- Editor ---------- */
  function renderEditor(view, r) {
    const active = r.id === D().activeRoutineId;
    const muscleSets = {};
    r.days.filter((x) => x.type === "train").forEach((day) => day.exercises.forEach((it) => { const m = Dm.exercise(it.exerciseId)?.muscle || "Otro"; muscleSets[m] = (muscleSets[m] || 0) + it.sets; }));
    view.innerHTML = `
      <a class="back-link" href="#/rutinas">${UI.icon("left")} Todas las rutinas</a>
      <div class="page-head">
        <div><span class="eyebrow red">${U.esc(r.split).toUpperCase()}</span><h1>${U.esc(r.name)}</h1><p>${active ? "Rutina activa: define tu próximo entrenamiento y tus misiones." : "Esta rutina no está activa."}</p></div>
        <div class="head-actions">
          <button class="btn ghost" id="renameRt">${UI.icon("edit")} Nombre</button>
          ${active ? `<span class="tag gold">${UI.icon("check")} ACTIVA</span>` : `<button class="btn primary" id="activateRt">${UI.icon("check")} Activar</button>`}
        </div>
      </div>

      <section class="panel">
        <div class="panel-head"><div><span class="eyebrow">CALENDARIO</span><h3>Días de entrenamiento</h3></div><span class="tag">${r.days.filter((x) => x.type === "train" && x.weekday !== null).length} DÍAS / SEMANA</span></div>
        <div class="week-strip big">${U.range(7).map((i) => { const day = r.days.find((x) => x.weekday === i); return `<span class="${day ? (day.type === "rest" ? "rest" : "on") : ""}"><b>${U.WEEKDAYS_SHORT[i]}</b><small>${day ? U.esc(day.name) : "Descanso"}</small></span>`; }).join("")}</div>
      </section>

      <section class="panel">
        <div class="panel-head"><div><span class="eyebrow">VOLUMEN PLANIFICADO</span><h3>Series semanales por grupo muscular</h3></div><span class="tag">GUÍA: 10–20</span></div>
        ${Object.keys(muscleSets).length ? `<div class="muscle-bars">${Object.entries(muscleSets).sort((a, b) => b[1] - a[1]).map(([m, n]) => `
          <div class="mb-row"><span>${m}</span>${UI.bar(n / 24 * 100, n < 10 ? "dim" : n > 20 ? "" : "gold")}<b>${n}</b></div>`).join("")}</div>
          <p class="small muted">Referencia general para hipertrofia: unas 10–20 series semanales por grupo muscular, ajustadas a tu recuperación.</p>` : UI.empty("Añade ejercicios a los días para ver el volumen planificado.", "chart")}
      </section>

      <div class="days-editor">${r.days.map((day, di) => dayEditor(r, day, di)).join("")}</div>
      <button class="btn ghost full" id="addDay">${UI.icon("plus")} Añadir día</button>`;

    U.$("#renameRt", view).addEventListener("click", () => renameForm(r));
    U.$("#activateRt", view)?.addEventListener("click", () => { S.update((d) => { d.activeRoutineId = r.id; }); UI.toast("Rutina activada."); });
    U.$("#addDay", view).addEventListener("click", () => dayForm(r));

    const ed = U.$(".days-editor", view);
    ed.addEventListener("change", (e) => {
      const inp = e.target.closest("[data-item]");
      if (!inp) return;
      const { day, item, f } = inp.dataset;
      const lim = { sets: [1, 10, true], rest: [0, 600, true] }[f];
      let v = inp.value.trim();
      if (lim) { v = U.num(v, { min: lim[0], max: lim[1], integer: lim[2] }); if (v === null || Number.isNaN(v)) { UI.toast(f === "sets" ? "Las series deben estar entre 1 y 10." : "El descanso debe estar entre 0 y 600 s.", "error"); return PS.rerender(); } }
      else if (!v) { UI.toast("Indica las repeticiones objetivo (ej. 8–12).", "error"); return PS.rerender(); }
      S.update((d) => { const it = findItem(d, r.id, day, item); if (it) it[f] = f === "reps" ? v.slice(0, 20) : v; });
    });
    ed.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const { act, day, item } = b.dataset;
      if (act === "add") addExerciseToDay(r, day, b);
      if (act === "create") PS.pages.entrenamiento.exerciseForm(null, (ex) => S.update((d) => pushItem(d, r.id, day, ex.id)));
      if (act === "del") S.update((d) => { const dd = getDay(d, r.id, day); dd.exercises = dd.exercises.filter((x) => x.id !== item); });
      if (act === "up" || act === "down") S.update((d) => { const a = getDay(d, r.id, day).exercises; const i = a.findIndex((x) => x.id === item); const j = act === "up" ? i - 1 : i + 1; if (j >= 0 && j < a.length) [a[i], a[j]] = [a[j], a[i]]; });
      if (act === "sort") S.update((d) => { const order = S.MUSCLES; getDay(d, r.id, day).exercises.sort((a, b) => order.indexOf(Dm.exercise(a.exerciseId)?.muscle || "Otro") - order.indexOf(Dm.exercise(b.exerciseId)?.muscle || "Otro")); UI.toast("Ejercicios ordenados por grupo muscular."); });
      if (act === "editday") dayForm(r, day);
      if (act === "dupday") S.update((d) => { const rr = d.routines.find((x) => x.id === r.id); const src = getDay(d, r.id, day); const c = JSON.parse(JSON.stringify(src)); c.id = U.uid("day"); c.name = `${src.name} (copia)`; c.weekday = null; c.exercises.forEach((x) => { x.id = U.uid("it"); }); rr.days.push(c); });
      if (act === "delday") deleteDay(r, day);
      if (act === "start") PS.pages.entrenamiento.startFromDay(day);
    });
  }

  function dayEditor(r, day, di) {
    const groups = [...new Set(day.exercises.map((it) => Dm.exercise(it.exerciseId)?.muscle || "Otro"))];
    return `<article class="panel day-editor ${day.type === "rest" ? "rest" : ""}">
      <div class="panel-head">
        <div><span class="eyebrow">${day.weekday !== null ? U.WEEKDAYS[day.weekday].toUpperCase() : "SIN DÍA ASIGNADO"} · ${day.type === "rest" ? "RECUPERACIÓN" : "ENTRENAMIENTO"}</span><h3>${U.esc(day.name)}</h3><small class="muted">${U.esc(day.focus || "")}</small></div>
        <div class="ex-tools">
          ${day.type === "train" && day.exercises.length ? `<button class="icon-btn sm" data-act="start" data-day="${day.id}" title="Empezar esta sesión" aria-label="Empezar sesión">${UI.icon("play")}</button>` : ""}
          <button class="icon-btn sm" data-act="editday" data-day="${day.id}" title="Editar día" aria-label="Editar día">${UI.icon("edit")}</button>
          <button class="icon-btn sm" data-act="dupday" data-day="${day.id}" title="Duplicar día" aria-label="Duplicar día">${UI.icon("copy")}</button>
          <button class="icon-btn sm danger" data-act="delday" data-day="${day.id}" title="Eliminar día" aria-label="Eliminar día">${UI.icon("trash")}</button>
        </div>
      </div>
      ${groups.length ? `<div class="chips">${groups.map((g) => `<span class="chip sm">${g}</span>`).join("")}</div>` : ""}
      ${day.exercises.length ? `
        <div class="item-table">
          <div class="it-head"><span>Ejercicio</span><span>Series</span><span>Reps</span><span>Desc. (s)</span><span></span></div>
          ${day.exercises.map((it) => {
            const ex = Dm.exercise(it.exerciseId);
            return `<div class="it-row">
              <span class="it-name"><strong>${U.esc(ex?.name || "Ejercicio eliminado")}</strong><small>${U.esc(ex?.muscle || "")}</small></span>
              <input aria-label="Series" type="number" inputmode="numeric" min="1" max="10" value="${it.sets}" data-day="${day.id}" data-item="${it.id}" data-f="sets">
              <input aria-label="Repeticiones" type="text" maxlength="20" value="${U.esc(it.reps)}" data-day="${day.id}" data-item="${it.id}" data-f="reps">
              <input aria-label="Descanso en segundos" type="number" inputmode="numeric" min="0" max="600" step="15" value="${it.rest}" data-day="${day.id}" data-item="${it.id}" data-f="rest">
              <span class="it-tools">
                <button class="icon-btn xs" data-act="up" data-day="${day.id}" data-item="${it.id}" aria-label="Subir">${UI.icon("up")}</button>
                <button class="icon-btn xs" data-act="down" data-day="${day.id}" data-item="${it.id}" aria-label="Bajar">${UI.icon("down")}</button>
                <button class="icon-btn xs danger" data-act="del" data-day="${day.id}" data-item="${it.id}" aria-label="Quitar">${UI.icon("x")}</button>
              </span>
            </div>`;
          }).join("")}
        </div>` : `<p class="small muted">${day.type === "rest" ? "Día de recuperación: puedes añadir movilidad o cardio suave." : "Sin ejercicios todavía."}</p>`}
      <div class="add-row">
        <select aria-label="Ejercicio para añadir" id="sel-${day.id}"><option value="">Añadir ejercicio de la biblioteca…</option>${PS.pages.entrenamiento.libraryOptions()}</select>
        <button class="btn ghost sm" data-act="add" data-day="${day.id}">${UI.icon("plus")} Añadir</button>
        <button class="btn ghost sm" data-act="create" data-day="${day.id}">${UI.icon("book")} Crear nuevo</button>
        ${day.exercises.length > 1 ? `<button class="btn ghost sm" data-act="sort" data-day="${day.id}">${UI.icon("list")} Agrupar por músculo</button>` : ""}
      </div>
    </article>`;
  }

  const getDay = (d, rid, dayId) => d.routines.find((x) => x.id === rid).days.find((x) => x.id === dayId);
  const findItem = (d, rid, dayId, itemId) => getDay(d, rid, dayId)?.exercises.find((x) => x.id === itemId);
  function pushItem(d, rid, dayId, exId) {
    const day = getDay(d, rid, dayId);
    if (day.exercises.some((x) => x.exerciseId === exId)) { UI.toast("Ese ejercicio ya está en este día.", "error"); return; }
    day.exercises.push({ id: U.uid("it"), exerciseId: exId, sets: 3, reps: "8–12", rest: d.settings.restDefault || 90 });
  }
  function addExerciseToDay(r, dayId) {
    const sel = U.$(`#sel-${dayId}`);
    if (!sel.value) return UI.toast("Selecciona un ejercicio de la lista.", "error");
    S.update((d) => pushItem(d, r.id, dayId, sel.value));
  }

  function renameForm(r) {
    UI.openModal({
      eyebrow: "RUTINA", title: "Editar rutina", submitText: "Guardar",
      body: `<label class="field"><span>Nombre *</span><input name="name" maxlength="60" required value="${U.esc(r.name)}"></label>
             <label class="field"><span>División / tipo</span><input name="split" maxlength="40" value="${U.esc(r.split)}" placeholder="Ej. PPL, Torso/Pierna…"></label>`,
      onSubmit: (f) => {
        const name = f.name.value.trim();
        if (name.length < 2) return UI.formError(f, "Escribe un nombre válido.");
        if (D().routines.some((x) => x.id !== r.id && U.normName(x.name) === U.normName(name))) return UI.formError(f, "Ya tienes otra rutina con ese nombre.");
        S.update((d) => { const x = d.routines.find((y) => y.id === r.id); x.name = name; x.split = f.split.value.trim() || "Personalizada"; });
        UI.toast("Rutina actualizada.");
      }
    });
  }

  function dayForm(r, dayId = null) {
    const day = dayId ? r.days.find((x) => x.id === dayId) : null;
    UI.openModal({
      eyebrow: day ? "EDITAR DÍA" : "NUEVO DÍA", title: day ? day.name : "Añadir día a la rutina", submitText: day ? "Guardar" : "Añadir día",
      body: `<label class="field"><span>Nombre del día *</span><input name="name" maxlength="40" required value="${U.esc(day?.name || "")}" placeholder="Ej. Espalda y bíceps"></label>
        <label class="field"><span>Enfoque</span><input name="focus" maxlength="80" value="${U.esc(day?.focus || "")}" placeholder="Ej. Dorsal ancho · Bíceps · Deltoide posterior"></label>
        <div class="form-grid">
          <label class="field"><span>Día de la semana</span><select name="weekday"><option value="">Sin asignar</option>${U.WEEKDAYS.map((w, i) => `<option value="${i}" ${day?.weekday === i ? "selected" : ""}>${w}</option>`).join("")}</select></label>
          <label class="field"><span>Tipo</span><select name="type"><option value="train">Entrenamiento</option><option value="rest" ${day?.type === "rest" ? "selected" : ""}>Recuperación / descanso activo</option></select></label>
        </div>`,
      onSubmit: (f) => {
        const name = f.name.value.trim();
        if (name.length < 2) return UI.formError(f, "Escribe un nombre para el día.");
        const weekday = f.weekday.value === "" ? null : Number(f.weekday.value);
        const clash = weekday !== null ? r.days.find((x) => x.weekday === weekday && x.id !== dayId) : null;
        S.update((d) => {
          const rr = d.routines.find((x) => x.id === r.id);
          if (clash) rr.days.find((x) => x.id === clash.id).weekday = null; // un día de la semana = un día de rutina
          if (day) Object.assign(rr.days.find((x) => x.id === dayId), { name, focus: f.focus.value.trim(), weekday, type: f.type.value });
          else rr.days.push({ id: U.uid("day"), name, focus: f.focus.value.trim(), weekday, type: f.type.value, exercises: [] });
        });
        UI.toast(clash ? `${U.WEEKDAYS[weekday]} se reasignó: "${clash.name}" quedó sin día.` : day ? "Día actualizado." : "Día añadido.");
      }
    });
  }

  async function deleteDay(r, dayId) {
    const day = r.days.find((x) => x.id === dayId);
    if (!(await UI.confirm(`¿Eliminar el día "${day.name}" y sus ${day.exercises.length} ejercicios de esta rutina?`, { okText: "Eliminar día", danger: true }))) return;
    S.update((d) => { const rr = d.routines.find((x) => x.id === r.id); rr.days = rr.days.filter((x) => x.id !== dayId); });
    UI.toast("Día eliminado.");
  }

  return { render };
})();
