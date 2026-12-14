/* =========================================================
   MÓDULO · PROGRESO FÍSICO
   Pestañas: peso · medidas · fuerza · estadísticas
   Registros únicos por fecha (si ya existe, se actualiza en lugar de duplicar).
   ========================================================= */
PS.pages = PS.pages || {};
PS.pages.progreso = (() => {
  const U = PS.utils, UI = PS.ui, Dm = PS.domain, S = PS.store;
  const D = () => S.data;
  const st = { range: 90, metric: "waist", cmpA: null, cmpB: null, lift: null, liftMode: "weight" };
  const TABS = [["peso", "Peso", "scale"], ["medidas", "Medidas", "ruler"], ["fuerza", "Fuerza", "trophy"], ["estadisticas", "Estadísticas", "chart"]];

  function render(view, param) {
    const tab = TABS.some((t) => t[0] === param) ? param : "peso";
    view.innerHTML = `
      <div class="page-head"><div><span class="eyebrow red">MIDE TU EVOLUCIÓN</span><h1>Progreso <span>físico.</span></h1><p>Los datos convierten el esfuerzo en decisiones inteligentes.</p></div></div>
      <nav class="tabs">${TABS.map(([id, l, ic]) => `<a href="#/progreso/${id}" class="${id === tab ? "active" : ""}">${UI.icon(ic)}${l}</a>`).join("")}</nav>
      <div id="progBody"></div>`;
    const body = U.$("#progBody", view);
    ({ peso: renderWeight, medidas: renderMeasures, fuerza: renderStrength, estadisticas: renderStats })[tab](body);
  }

  /* ---------- PESO ---------- */
  function renderWeight(el) {
    const ws = D().weights;
    const last = ws[ws.length - 1], first = ws[0];
    const cutoff = st.range ? U.addDays(U.today(), -st.range) : "0000";
    const shown = ws.filter((w) => w.date >= cutoff);
    const prev30 = [...ws].reverse().find((w) => w.date <= U.addDays(U.today(), -30));
    const target = Number(D().profile.targetWeight) || null;
    const last7 = ws.slice(-7).map((w) => w.value);
    el.innerHTML = `
      <section class="kpi-grid">
        <article class="kpi"><div class="kpi-top"><span class="kpi-ic">${UI.icon("scale")}</span><span>Peso actual</span></div><strong>${last ? U.fmtSmart(last.value) : "—"}<small> kg</small></strong><p>${last ? U.fmtDate(last.date, { day: "numeric", month: "long" }) : "Sin registros"}</p></article>
        <article class="kpi"><div class="kpi-top"><span class="kpi-ic">${UI.icon("flag")}</span><span>Cambio total</span></div><strong>${last && first && ws.length > 1 ? (last.value - first.value > 0 ? "+" : "") + U.fmtSmart(last.value - first.value) : "—"}<small> kg</small></strong><p>Desde ${first ? U.fmtDate(first.date) : "—"}</p></article>
        <article class="kpi"><div class="kpi-top"><span class="kpi-ic">${UI.icon("calendar")}</span><span>Últimos 30 días</span></div><strong>${last && prev30 ? (last.value - prev30.value > 0 ? "+" : "") + U.fmtSmart(last.value - prev30.value) : "—"}<small> kg</small></strong><p>${prev30 ? "Respecto a " + U.fmtDate(prev30.date) : "Necesitas más historial"}</p></article>
        <article class="kpi"><div class="kpi-top"><span class="kpi-ic gold">${UI.icon("target")}</span><span>Media (últ. 7 registros)</span></div><strong>${last7.length ? U.fmtSmart(U.avg(last7)) : "—"}<small> kg</small></strong><p>${target ? `Objetivo: ${U.fmtSmart(target)} kg` : `<a href="#/perfil">Define un peso objetivo</a>`}</p></article>
      </section>
      <section class="grid g-1-2">
        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">NUEVO REGISTRO</span><h3>Peso corporal</h3></div></div>
          <form id="weightForm" class="form-body" novalidate>
            <div class="form-grid">
              <label class="field"><span>Fecha</span><input name="date" type="date" required value="${U.today()}" max="${U.today()}"></label>
              <label class="field"><span>Peso (kg) *</span><input name="value" type="number" inputmode="decimal" min="20" max="400" step="0.1" required placeholder="Ej. 72,5"></label>
            </div>
            <button class="btn primary full">${UI.icon("check")} Guardar peso</button>
            <p class="small muted">Consejo: pésate en condiciones similares (por la mañana, en ayunas) para comparar mejor.</p>
          </form>
        </article>
        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">EVOLUCIÓN</span><h3>Gráfica de peso</h3></div>
            <div class="seg">${[[30, "30 d"], [90, "90 d"], [365, "1 año"], [0, "Todo"]].map(([v, l]) => `<button data-range="${v}" class="${st.range === v ? "on" : ""}">${l}</button>`).join("")}</div></div>
          ${shown.length ? `<div class="chart-wrap"><canvas id="weightChart" height="240"></canvas></div>` : UI.empty(ws.length ? "No hay registros en este periodo." : "Registra tu primer peso para ver tu evolución.", "chart")}
        </article>
      </section>
      <section class="panel">
        <div class="panel-head"><div><span class="eyebrow">HISTORIAL</span><h3>Registros de peso</h3></div><span class="tag">${ws.length} REGISTROS</span></div>
        ${ws.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>Fecha</th><th>Peso</th><th>Cambio</th><th></th></tr></thead><tbody>
          ${[...ws].reverse().slice(0, 30).map((w, i, a) => `<tr><td>${U.fmtDate(w.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</td><td><b>${U.fmtSmart(w.value)} kg</b></td><td>${a[i + 1] ? UI.delta(w.value - a[i + 1].value, { unit: " kg" }) : "—"}</td><td><button class="icon-btn xs danger" data-delw="${w.date}" aria-label="Eliminar registro">${UI.icon("trash")}</button></td></tr>`).join("")}
        </tbody></table></div>` : UI.empty("Aún no hay registros.", "scale")}
      </section>`;

    if (shown.length) PS.charts.line(U.$("#weightChart"), { points: shown.map((w) => ({ label: U.fmtDate(w.date), sub: U.fmtDate(w.date, { day: "numeric", month: "short", year: "numeric" }), value: w.value })), unit: " kg", height: 240, goal: target || undefined });
    el.querySelectorAll("[data-range]").forEach((b) => b.addEventListener("click", () => { st.range = Number(b.dataset.range); renderWeight(el); }));
    U.$("#weightForm", el).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      const value = U.num(f.value.value, { min: 20, max: 400 });
      const date = f.date.value;
      if (!U.isDateKey(date) || date > U.today()) return UI.formError(f, "Selecciona una fecha válida (no futura).");
      if (value === null || Number.isNaN(value)) return UI.formError(f, "Introduce un peso entre 20 y 400 kg.");
      const exists = ws.find((w) => w.date === date);
      if (exists && !(await UI.confirm(`Ya tienes ${U.fmtSmart(exists.value)} kg registrado el ${U.fmtDate(date)}. ¿Actualizarlo a ${U.fmtSmart(value)} kg?`, { okText: "Actualizar" }))) return;
      S.update((d) => { d.weights = d.weights.filter((w) => w.date !== date); d.weights.push({ date, value: Math.round(value * 10) / 10 }); d.weights.sort((a, b) => a.date.localeCompare(b.date)); });
      UI.toast(exists ? "Peso actualizado." : "Peso registrado.", "ok");
    });
    el.querySelectorAll("[data-delw]").forEach((b) => b.addEventListener("click", async () => {
      if (!(await UI.confirm(`¿Eliminar el registro del ${U.fmtDate(b.dataset.delw)}?`, { okText: "Eliminar", danger: true }))) return;
      S.update((d) => { d.weights = d.weights.filter((w) => w.date !== b.dataset.delw); });
    }));
  }

  /* ---------- MEDIDAS ---------- */
  function renderMeasures(el) {
    const ms = D().measurements;
    const dates = ms.map((m) => m.date);
    if (!dates.includes(st.cmpA)) st.cmpA = dates[0] || null;
    if (!dates.includes(st.cmpB)) st.cmpB = dates[dates.length - 1] || null;
    const A = ms.find((m) => m.date === st.cmpA), B = ms.find((m) => m.date === st.cmpB);
    const shown = ms.filter((m) => m[st.metric]);
    const label = Object.fromEntries(S.MEASURES)[st.metric];
    el.innerHTML = `
      <section class="grid g-1-2">
        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">NUEVO REGISTRO</span><h3>Medidas corporales (cm)</h3></div></div>
          <form id="measureForm" class="form-body" novalidate>
            <label class="field"><span>Fecha</span><input name="date" type="date" value="${U.today()}" max="${U.today()}" required></label>
            <div class="form-grid g3">${S.MEASURES.map(([k, l]) => `<label class="field"><span>${l}</span><input name="${k}" type="number" inputmode="decimal" min="5" max="300" step="0.1" placeholder="cm"></label>`).join("")}</div>
            <button class="btn primary full">${UI.icon("check")} Guardar medidas</button>
            <p class="small muted">Completa solo las medidas que tomes. Mide relajado, con la cinta horizontal y siempre en el mismo punto.</p>
          </form>
        </article>
        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">COMPARAR</span><h3>Antes vs. ahora</h3></div></div>
          ${ms.length >= 1 ? `
            <div class="form-grid">
              <label class="field"><span>Registro anterior</span><select id="cmpA">${dates.map((x) => `<option value="${x}" ${x === st.cmpA ? "selected" : ""}>${U.fmtDate(x, { day: "numeric", month: "short", year: "numeric" })}</option>`).join("")}</select></label>
              <label class="field"><span>Registro actual</span><select id="cmpB">${dates.map((x) => `<option value="${x}" ${x === st.cmpB ? "selected" : ""}>${U.fmtDate(x, { day: "numeric", month: "short", year: "numeric" })}</option>`).join("")}</select></label>
            </div>
            <div class="table-wrap"><table class="table compare"><thead><tr><th>Medida</th><th>Anterior</th><th>Actual</th><th>Diferencia</th></tr></thead><tbody>
              ${S.MEASURES.filter(([k]) => A?.[k] || B?.[k]).map(([k, l]) => `<tr><td>${l}</td><td>${A?.[k] ? U.fmtSmart(A[k]) + " cm" : "—"}</td><td><b>${B?.[k] ? U.fmtSmart(B[k]) + " cm" : "—"}</b></td><td>${A?.[k] && B?.[k] ? UI.delta(B[k] - A[k], { unit: " cm", invert: k === "waist" }) : "—"}</td></tr>`).join("")}
            </tbody></table></div>
            <p class="small muted">En cintura, una reducción se muestra como positiva (en dorado); en el resto, un aumento.</p>`
          : UI.empty("Registra tus medidas para poder comparar resultados.", "ruler")}
        </article>
      </section>
      <section class="panel">
        <div class="panel-head"><div><span class="eyebrow">EVOLUCIÓN</span><h3>${label}</h3></div>
          <label class="field inline"><select id="metricSel">${S.MEASURES.map(([k, l]) => `<option value="${k}" ${k === st.metric ? "selected" : ""}>${l}</option>`).join("")}</select></label></div>
        ${shown.length ? `<div class="chart-wrap"><canvas id="measureChart" height="230"></canvas></div>` : UI.empty(`Aún no hay registros de ${label.toLowerCase()}.`, "chart")}
      </section>
      <section class="panel">
        <div class="panel-head"><div><span class="eyebrow">HISTORIAL</span><h3>Registros de medidas</h3></div></div>
        ${ms.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>Fecha</th>${S.MEASURES.map(([, l]) => `<th>${l}</th>`).join("")}<th></th></tr></thead><tbody>
          ${[...ms].reverse().map((m) => `<tr><td>${U.fmtDate(m.date, { day: "numeric", month: "short", year: "numeric" })}</td>${S.MEASURES.map(([k]) => `<td>${m[k] ? U.fmtSmart(m[k]) : "—"}</td>`).join("")}<td><button class="icon-btn xs danger" data-delm="${m.date}" aria-label="Eliminar">${UI.icon("trash")}</button></td></tr>`).join("")}
        </tbody></table></div>` : UI.empty("Aún no hay medidas registradas.", "ruler")}
      </section>`;
    if (shown.length) PS.charts.line(U.$("#measureChart"), { points: shown.map((m) => ({ label: U.fmtDate(m.date), value: m[st.metric] })), unit: " cm", height: 230 });
    U.$("#metricSel", el).addEventListener("change", (e) => { st.metric = e.target.value; renderMeasures(el); });
    U.$("#cmpA", el)?.addEventListener("change", (e) => { st.cmpA = e.target.value; renderMeasures(el); });
    U.$("#cmpB", el)?.addEventListener("change", (e) => { st.cmpB = e.target.value; renderMeasures(el); });
    U.$("#measureForm", el).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target, date = f.date.value;
      if (!U.isDateKey(date) || date > U.today()) return UI.formError(f, "Selecciona una fecha válida (no futura).");
      const entry = { date };
      for (const [k, l] of S.MEASURES) {
        const v = U.num(f[k].value, { min: 5, max: 300 });
        if (Number.isNaN(v)) return UI.formError(f, `${l}: introduce un valor entre 5 y 300 cm.`);
        entry[k] = v;
      }
      if (S.MEASURES.every(([k]) => entry[k] === null)) return UI.formError(f, "Introduce al menos una medida.");
      const exists = ms.find((m) => m.date === date);
      if (exists && !(await UI.confirm(`Ya hay medidas del ${U.fmtDate(date)}. Se combinarán: los campos nuevos reemplazan a los anteriores.`, { okText: "Combinar y guardar" }))) return;
      S.update((d) => {
        const old = d.measurements.find((m) => m.date === date);
        if (old) S.MEASURES.forEach(([k]) => { if (entry[k] !== null) old[k] = entry[k]; });
        else { d.measurements.push(entry); d.measurements.sort((a, b) => a.date.localeCompare(b.date)); }
      });
      st.cmpB = date;
      UI.toast("Medidas guardadas.");
    });
    el.querySelectorAll("[data-delm]").forEach((b) => b.addEventListener("click", async () => {
      if (!(await UI.confirm(`¿Eliminar las medidas del ${U.fmtDate(b.dataset.delm)}?`, { okText: "Eliminar", danger: true }))) return;
      S.update((d) => { d.measurements = d.measurements.filter((m) => m.date !== b.dataset.delm); });
    }));
  }

  /* ---------- FUERZA ---------- */
  function renderStrength(el) {
    const recs = Dm.records();
    if (!recs.some((r) => r.key === st.lift)) st.lift = recs[0]?.key || null;
    const points = liftSeries(st.lift);
    el.innerHTML = `
      <section class="panel">
        <div class="panel-head"><div><span class="eyebrow">RÉCORDS PERSONALES</span><h3>Tus mejores marcas</h3></div><span class="tag gold">${recs.length} EJERCICIOS</span></div>
        ${recs.length ? `<div class="table-wrap"><table class="table"><thead><tr><th>Ejercicio</th><th>Mejor serie</th><th>1RM estimado</th><th>Fecha</th><th>Origen</th></tr></thead><tbody>
          ${recs.map((r, i) => `<tr><td>${i < 3 ? `<span class="medal m${i}">${i + 1}</span>` : ""}<b>${U.esc(r.name)}</b></td><td>${U.fmtSmart(r.weight)} kg × ${r.reps}</td><td class="gold-text">${U.fmtSmart(r.e1rm)} kg</td><td>${U.fmtDate(r.date, { day: "numeric", month: "short", year: "numeric" })}</td><td><span class="chip sm">${r.source}</span></td></tr>`).join("")}
        </tbody></table></div><p class="small muted">1RM estimado con la fórmula de Epley; es una referencia, no una indicación para probar tu máximo.</p>` : UI.empty("Completa sesiones con peso o añade un récord manual para generar tus marcas.", "trophy")}
      </section>
      <section class="grid g-2-1">
        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">EVOLUCIÓN DE FUERZA</span><h3>Por ejercicio</h3></div>
            <div class="seg"><button data-mode="weight" class="${st.liftMode === "weight" ? "on" : ""}">Peso máx.</button><button data-mode="e1rm" class="${st.liftMode === "e1rm" ? "on" : ""}">1RM est.</button></div></div>
          ${recs.length ? `<label class="field"><span>Ejercicio</span><select id="liftSel">${recs.map((r) => `<option value="${U.esc(r.key)}" ${r.key === st.lift ? "selected" : ""}>${U.esc(r.name)}</option>`).join("")}</select></label>` : ""}
          ${points.length ? `<div class="chart-wrap"><canvas id="liftChart" height="230"></canvas></div>` : UI.empty("Sin datos de fuerza todavía.", "chart")}
        </article>
        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">REGISTRO MANUAL</span><h3>Añadir récord</h3></div></div>
          <form id="liftForm" class="form-body" novalidate>
            <label class="field"><span>Ejercicio *</span><input name="name" list="exList" maxlength="70" required placeholder="Ej. Press inclinado"></label>
            <datalist id="exList">${D().exercises.map((e) => `<option value="${U.esc(e.name)}">`).join("")}</datalist>
            <div class="form-grid g3">
              <label class="field"><span>Peso (kg) *</span><input name="weight" type="number" inputmode="decimal" min="0.5" max="1000" step="0.5" required></label>
              <label class="field"><span>Reps *</span><input name="reps" type="number" inputmode="numeric" min="1" max="100" step="1" required></label>
              <label class="field"><span>Fecha</span><input name="date" type="date" value="${U.today()}" max="${U.today()}"></label>
            </div>
            <button class="btn primary full">${UI.icon("plus")} Añadir récord</button>
          </form>
          ${D().lifts.length ? `<div class="rows compact">${D().lifts.slice(0, 8).map((l) => `<div class="row"><span class="row-main"><strong>${U.esc(l.name)}</strong><small>${U.fmtDate(l.date)} · ${l.reps} reps</small></span><span class="row-end"><strong>${U.fmtSmart(l.weight)} kg</strong></span><button class="icon-btn xs danger" data-dell="${l.id}" aria-label="Eliminar">${UI.icon("trash")}</button></div>`).join("")}</div>` : ""}
        </article>
      </section>`;
    if (points.length) PS.charts.line(U.$("#liftChart"), { points, unit: " kg", height: 230, color: getComputedStyle(document.documentElement).getPropertyValue("--gold").trim() });
    U.$("#liftSel", el)?.addEventListener("change", (e) => { st.lift = e.target.value; renderStrength(el); });
    el.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => { st.liftMode = b.dataset.mode; renderStrength(el); }));
    U.$("#liftForm", el).addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.target, name = f.name.value.trim();
      const weight = U.num(f.weight.value, { min: 0.5, max: 1000 }), reps = U.num(f.reps.value, { min: 1, max: 100, integer: true });
      const date = f.date.value || U.today();
      if (name.length < 2) return UI.formError(f, "Escribe el nombre del ejercicio.");
      if (!weight || Number.isNaN(weight)) return UI.formError(f, "Peso no válido (0,5–1000 kg).");
      if (!reps || Number.isNaN(reps)) return UI.formError(f, "Repeticiones no válidas (1–100).");
      if (!U.isDateKey(date) || date > U.today()) return UI.formError(f, "Fecha no válida.");
      if (D().lifts.some((l) => U.normName(l.name) === U.normName(name) && l.date === date && l.weight === weight && l.reps === reps)) return UI.formError(f, "Ese récord ya está registrado.");
      S.update((d) => d.lifts.unshift({ id: U.uid("pr"), name, weight, reps, date }));
      st.lift = U.normName(name);
      UI.toast("Récord registrado.");
    });
    el.querySelectorAll("[data-dell]").forEach((b) => b.addEventListener("click", async () => {
      if (!(await UI.confirm("¿Eliminar este récord manual?", { okText: "Eliminar", danger: true }))) return;
      S.update((d) => { d.lifts = d.lifts.filter((l) => l.id !== b.dataset.dell); });
    }));
  }

  function liftSeries(key) {
    if (!key) return [];
    const byDate = {};
    const add = (date, w, r) => {
      const v = st.liftMode === "e1rm" ? U.e1rm(w, r) : w;
      if (v > 0 && (!byDate[date] || v > byDate[date])) byDate[date] = v;
    };
    D().lifts.filter((l) => U.normName(l.name) === key).forEach((l) => add(l.date, l.weight, l.reps));
    D().sessions.forEach((s) => (s.exercises || []).filter((e) => U.normName(e.name) === key).forEach((e) => e.sets.filter(Dm.setDone).forEach((x) => add(s.date, x.weight, x.reps))));
    return Object.entries(byDate).sort((a, b) => a[0].localeCompare(b[0])).slice(-20).map(([date, v]) => ({ label: U.fmtDate(date), value: Math.round(v * 10) / 10 }));
  }

  /* ---------- ESTADÍSTICAS ---------- */
  function renderStats(el) {
    const ss = D().sessions;
    const weeks = U.range(8).map((i) => U.addDays(U.weekStart(), -7 * (7 - i)));
    const wl = weeks.map((w) => U.fmtDate(w));
    const vol = weeks.map((w) => U.sum(Dm.sessionsBetween(w, U.addDays(w, 6)), Dm.sessionVolume));
    const cnt = weeks.map((w) => Dm.trainingDatesBetween(w, U.addDays(w, 6)).size);
    const ws = U.weekStart();
    const muscles = Dm.setsByMuscle(ws, U.addDays(ws, 6));
    const muscles4 = Dm.setsByMuscle(U.addDays(ws, -21), U.addDays(ws, 6));
    const durations = ss.map((s) => s.duration).filter(Boolean);
    const exCount = {};
    ss.forEach((s) => (s.exercises || []).forEach((e) => { exCount[e.name] = (exCount[e.name] || 0) + 1; }));
    const fav = Object.entries(exCount).sort((a, b) => b[1] - a[1])[0];
    const keyMuscles = ["Pecho", "Espalda", "Hombros", "Bíceps", "Tríceps", "Cuádriceps", "Femorales", "Glúteos", "Pantorrillas", "Abdomen"];
    el.innerHTML = `
      <section class="kpi-grid">
        <article class="kpi"><div class="kpi-top"><span class="kpi-ic">${UI.icon("dumbbell")}</span><span>Sesiones totales</span></div><strong>${ss.length}</strong><p>Desde ${ss.length ? U.fmtDate(ss[ss.length - 1].date, { month: "short", year: "numeric" }) : "—"}</p></article>
        <article class="kpi"><div class="kpi-top"><span class="kpi-ic">${UI.icon("chart")}</span><span>Volumen total</span></div><strong>${U.fmtNum(U.sum(ss, Dm.sessionVolume) / 1000, 1)}<small> t</small></strong><p>Toneladas movidas</p></article>
        <article class="kpi"><div class="kpi-top"><span class="kpi-ic">${UI.icon("clock")}</span><span>Duración media</span></div><strong>${durations.length ? Math.round(U.avg(durations) / 60) : "—"}<small> min</small></strong><p>Sesiones en vivo</p></article>
        <article class="kpi"><div class="kpi-top"><span class="kpi-ic gold">${UI.icon("star")}</span><span>Ejercicio favorito</span></div><strong class="kpi-text">${fav ? U.esc(fav[0]) : "—"}</strong><p>${fav ? fav[1] + " sesiones" : "Sin datos"}</p></article>
      </section>
      <section class="grid g-2">
        <article class="panel"><div class="panel-head"><div><span class="eyebrow">ÚLTIMAS 8 SEMANAS</span><h3>Volumen semanal (kg)</h3></div></div><div class="chart-wrap"><canvas id="volChart" height="220"></canvas></div></article>
        <article class="panel"><div class="panel-head"><div><span class="eyebrow">ÚLTIMAS 8 SEMANAS</span><h3>Días entrenados</h3></div><span class="tag">META ${Dm.weeklyTarget()}</span></div><div class="chart-wrap"><canvas id="freqChart" height="220"></canvas></div></article>
      </section>
      <section class="panel">
        <div class="panel-head"><div><span class="eyebrow">HIPERTROFIA</span><h3>Series efectivas por grupo muscular</h3></div><span class="tag">ESTA SEMANA · MEDIA 4 SEM.</span></div>
        <div class="muscle-bars">${keyMuscles.map((m) => { const n = muscles[m] || 0, avg4 = Math.round((muscles4[m] || 0) / 4); return `
          <div class="mb-row"><span>${m}</span>${UI.bar(n / 24 * 100, n >= 10 && n <= 20 ? "gold" : n > 20 ? "" : "dim")}<b>${n}</b><small class="muted">media ${avg4}</small></div>`; }).join("")}</div>
        <p class="small muted">Rango orientativo de 10–20 series semanales por grupo para hipertrofia (dorado = dentro del rango). Prioriza tus zonas objetivo: ${U.esc((D().profile.focusAreas || []).join(", ") || "defínelas en tu perfil")}.</p>
      </section>`;
    PS.charts.bars(U.$("#volChart"), { labels: wl, values: vol, unit: " kg", highlight: 7, height: 220 });
    PS.charts.bars(U.$("#freqChart"), { labels: wl, values: cnt, unit: " días", highlight: 7, height: 220, goal: Dm.weeklyTarget() });
  }

  return { render };
})();
