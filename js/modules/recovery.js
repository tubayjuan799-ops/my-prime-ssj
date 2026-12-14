/* =========================================================
   MÓDULO · RECUPERACIÓN
   Sueño, calidad del descanso, energía, estrés y fatiga muscular por zonas.
   Un registro por fecha. Puntuación orientativa (no es un diagnóstico médico).
   ========================================================= */
PS.pages = PS.pages || {};
PS.pages.recuperacion = (() => {
  const U = PS.utils, UI = PS.ui, Dm = PS.domain, S = PS.store;
  const D = () => S.data;
  let day = U.today();
  const SORE = ["Nada", "Leve", "Media", "Alta"];

  const scale = (name, value, labels) => `<div class="scale" role="radiogroup">${labels.map((l, i) => `<label class="${value === i + 1 ? "on" : ""}"><input type="radio" name="${name}" value="${i + 1}" ${value === i + 1 ? "checked" : ""}><span>${i + 1}</span><small>${l}</small></label>`).join("")}</div>`;

  function render(view) {
    if (day > U.today()) day = U.today();
    const rec = Dm.recoveryOn(day);
    const score = Dm.recoveryScore(rec);
    const adv = Dm.recoveryAdvice(score);
    const cons = Dm.consecutiveTrainingDays();
    const planned = Dm.plannedDay(day);
    const soreHigh = Object.entries(rec?.soreness || {}).filter(([, v]) => v >= 2).map(([k]) => k);
    const last14 = U.range(14).map((i) => U.addDays(U.today(), i - 13));
    const ws = U.weekStart();
    const weekRecs = D().recovery.filter((r) => r.date >= ws);
    const trainDays = Dm.trainingDatesBetween(ws, U.addDays(ws, 6)).size;
    const elapsed = U.weekdayIndex(U.today()) + 1;

    view.innerHTML = `
      <div class="page-head">
        <div><span class="eyebrow red">DESCANSA PARA CRECER</span><h1>Protocolo de <span>recuperación.</span></h1><p>El músculo se construye entrenando y se desarrolla descansando.</p></div>
        <div class="date-nav">
          <button class="icon-btn" data-day="-1" aria-label="Día anterior">${UI.icon("left")}</button>
          <span><b>${day === U.today() ? "Hoy" : U.fmtDate(day, { weekday: "short", day: "numeric", month: "short" })}</b></span>
          <button class="icon-btn" data-day="1" aria-label="Día siguiente" ${day >= U.today() ? "disabled" : ""}>${UI.icon("right")}</button>
        </div>
      </div>

      ${cons >= 6 ? `<div class="notice warn">${UI.icon("alert")}<span><b>Llevas ${cons} días seguidos entrenando.</b> Programa un día de descanso para evitar el sobreentrenamiento. Las misiones semanales premian respetar el descanso.</span></div>` : ""}

      <section class="grid g-1-2">
        <article class="panel score-panel tone-${adv.tone}">
          <div class="panel-head"><div><span class="eyebrow">ESTADO ${day === U.today() ? "DE HOY" : "DEL DÍA"}</span><h3>${adv.label}</h3></div></div>
          ${UI.ring(score ?? 0, `<strong>${score ?? "—"}</strong><small>recuperación</small>`, { size: 170, color: score === null ? "var(--dim)" : score >= 75 ? "var(--gold)" : score >= 50 ? "var(--orange)" : "var(--red)" })}
          <p>${adv.text}</p>
          ${planned && soreHigh.length ? `<p class="notice slim warn">${UI.icon("info")}<span>Hoy toca <b>${U.esc(planned.name)}</b> y reportas fatiga en ${soreHigh.join(", ").toLowerCase()}. Si coinciden, reduce series o intensidad.</span></p>` : ""}
          <div class="stat-row">
            <div><small>Entrenos semana</small><strong>${trainDays}</strong></div>
            <div><small>Descansos</small><strong>${Math.max(0, elapsed - trainDays)}</strong></div>
            <div><small>Sueño medio</small><strong>${weekRecs.filter((r) => r.sleep != null).length ? U.fmtSmart(U.avg(weekRecs.filter((r) => r.sleep != null).map((r) => r.sleep))) + " h" : "—"}</strong></div>
          </div>
        </article>

        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">${rec ? "EDITAR REGISTRO" : "NUEVO REGISTRO"}</span><h3>¿Cómo te recuperaste?</h3></div>${rec ? `<span class="tag gold">${UI.icon("check")} GUARDADO</span>` : ""}</div>
          <form id="recForm" class="form-body" novalidate>
            <label class="field"><span>Horas de sueño *</span><input name="sleep" type="number" inputmode="decimal" min="0" max="24" step="0.25" required value="${rec?.sleep ?? ""}" placeholder="Ej. 7,5"></label>
            <div class="field"><span>Calidad del sueño</span>${scale("sleepQuality", rec?.sleepQuality, ["Muy mala", "Mala", "Normal", "Buena", "Excelente"])}</div>
            <div class="form-grid">
              <div class="field"><span>Nivel de energía</span>${scale("energy", rec?.energy, ["Agotado", "Bajo", "Normal", "Bueno", "A tope"])}</div>
              <div class="field"><span>Estrés</span>${scale("stress", rec?.stress, ["Nada", "Poco", "Medio", "Alto", "Muy alto"])}</div>
            </div>
            <div class="field"><span>Fatiga / agujetas por zona</span>
              <div class="sore-grid">${S.SORENESS_GROUPS.map((g) => { const v = rec?.soreness?.[g] ?? 0; return `<div class="sore-row"><span>${g}</span><div class="seg sm">${SORE.map((l, i) => `<label class="${v === i ? "on lvl" + i : ""}"><input type="radio" name="sore-${g}" value="${i}" ${v === i ? "checked" : ""}>${l}</label>`).join("")}</div></div>`; }).join("")}</div>
            </div>
            <label class="field"><span>Notas (opcional)</span><textarea name="notes" rows="2" maxlength="300" placeholder="Molestias, siestas, estiramientos…">${U.esc(rec?.notes || "")}</textarea></label>
            <div class="form-actions">${rec ? `<button type="button" class="btn ghost danger-text" id="delRec">${UI.icon("trash")} Eliminar</button>` : "<span></span>"}<button class="btn primary">${UI.icon("check")} ${rec ? "Actualizar" : "Guardar"} registro</button></div>
          </form>
        </article>
      </section>

      <section class="grid g-2-1">
        <article class="panel"><div class="panel-head"><div><span class="eyebrow">ÚLTIMOS 14 DÍAS</span><h3>Horas de sueño</h3></div><span class="tag">META 7–9 H</span></div><div class="chart-wrap"><canvas id="sleepChart" height="220"></canvas></div></article>
        <article class="panel"><div class="panel-head"><div><span class="eyebrow">MAPA DE FATIGA</span><h3>Últimos 3 días</h3></div></div>
          <div class="heat">${S.SORENESS_GROUPS.map((g) => { const vals = U.range(3).map((i) => Dm.recoveryOn(U.addDays(U.today(), -i))?.soreness?.[g] || 0); const v = Math.max(...vals); return `<div class="heat-cell lvl${v}"><strong>${g}</strong><small>${SORE[v]}</small></div>`; }).join("")}</div>
          <p class="small muted">Úsalo para decidir qué grupos entrenar y cuáles dejar descansar.</p>
        </article>
      </section>

      <section class="grid g-2">
        <article class="panel"><div class="panel-head"><div><span class="eyebrow">HISTORIAL</span><h3>Registros recientes</h3></div></div>
          ${D().recovery.length ? `<div class="rows compact">${[...D().recovery].reverse().slice(0, 10).map((r) => { const sc = Dm.recoveryScore(r); return `<button class="row as-btn" data-goto-day="${r.date}"><span class="row-main"><strong>${U.fmtDate(r.date, { weekday: "short", day: "numeric", month: "short" })}</strong><small>${r.sleep != null ? U.fmtSmart(r.sleep) + " h de sueño" : "Sin horas"}${r.energy ? " · energía " + r.energy + "/5" : ""}</small></span><span class="row-end"><strong class="${sc >= 75 ? "gold-text" : ""}">${sc ?? "—"}</strong><small>puntos</small></span></button>`; }).join("")}</div>` : UI.empty("Aún no hay registros de recuperación.", "moon")}
        </article>
        <article class="panel"><div class="panel-head"><div><span class="eyebrow">ENTRENA CON INTELIGENCIA</span><h3>Recordatorios</h3></div></div>
          <ul class="tips">
            <li>${UI.icon("moon")} Prioriza 7–9 horas de sueño y un horario constante.</li>
            <li>${UI.icon("calendar")} Respeta al menos 1–2 días de descanso por semana.</li>
            <li>${UI.icon("food")} Proteína suficiente y repartida en el día favorece la recuperación.</li>
            <li>${UI.icon("bolt")} Calienta antes de entrenar y cuida la técnica en cada serie.</li>
            <li>${UI.icon("alert")} Si aparece dolor agudo, detén el ejercicio y consulta a un profesional.</li>
          </ul>
        </article>
      </section>`;

    PS.charts.bars(U.$("#sleepChart"), { labels: last14.map((k) => U.fmtDate(k, { day: "numeric" })), values: last14.map((k) => Dm.recoveryOn(k)?.sleep || 0), unit: " h", goal: 7, highlight: last14.indexOf(day), height: 220, dec: 1 });

    view.querySelectorAll("[data-day]").forEach((b) => b.addEventListener("click", () => { day = U.addDays(day, Number(b.dataset.day)); PS.rerender(); }));
    view.querySelectorAll("[data-goto-day]").forEach((b) => b.addEventListener("click", () => { day = b.dataset.gotoDay; PS.rerender(); window.scrollTo({ top: 0, behavior: "smooth" }); }));
    // Resalta la opción elegida en escalas y segmentos al instante
    view.querySelectorAll(".scale input, .sore-row input").forEach((i) => i.addEventListener("change", () => {
      i.closest(".scale, .seg").querySelectorAll("label").forEach((l) => { l.className = ""; });
      i.parentElement.className = i.closest(".seg") ? `on lvl${i.value}` : "on";
    }));
    U.$("#delRec", view)?.addEventListener("click", async () => {
      if (!(await UI.confirm(`¿Eliminar el registro de recuperación del ${U.fmtDate(day)}?`, { okText: "Eliminar", danger: true }))) return;
      S.update((d) => { d.recovery = d.recovery.filter((r) => r.date !== day); });
    });
    U.$("#recForm", view).addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.target;
      const sleep = U.num(f.sleep.value, { min: 0, max: 24 });
      if (sleep === null || Number.isNaN(sleep)) return UI.formError(f, "Indica las horas de sueño (0–24).");
      const radio = (n) => { const r = f.querySelector(`input[name="${n}"]:checked`); return r ? Number(r.value) : null; };
      const soreness = {};
      S.SORENESS_GROUPS.forEach((g) => { const v = radio(`sore-${g}`); if (v) soreness[g] = v; });
      const entry = { date: day, sleep, sleepQuality: radio("sleepQuality"), energy: radio("energy"), stress: radio("stress"), soreness, notes: f.notes.value.trim().slice(0, 300) };
      const existed = !!rec;
      S.update((d) => { d.recovery = d.recovery.filter((r) => r.date !== day); d.recovery.push(entry); d.recovery.sort((a, b) => a.date.localeCompare(b.date)); });
      UI.toast(existed ? "Registro actualizado." : "Recuperación registrada · +10 XP", existed ? "ok" : "xp");
    });
  }

  return { render };
})();
