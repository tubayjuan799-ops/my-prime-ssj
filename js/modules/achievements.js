/* =========================================================
   MÓDULO · LOGROS (gamificación SSJ)
   Rango, nivel, XP, racha, hábitos diarios, misiones diarias y semanales,
   insignias y ruta de transformación. Todo calculado desde datos reales.
   ========================================================= */
PS.pages = PS.pages || {};
PS.pages.logros = (() => {
  const U = PS.utils, UI = PS.ui, Dm = PS.domain, S = PS.store;
  const D = () => S.data;

  function render(view) {
    const g = PS.game.compute();
    const t = U.today();
    const habits = D().habits[t] || [];
    const daily = PS.game.dailyMissions(t);
    const weekly = PS.game.weeklyMissions();
    const ach = PS.game.achievements(g);
    const unlocked = ach.filter((a) => a.unlocked).length;
    const ws = U.weekStart();
    const xpToNextRank = g.nextRank ? (g.nextRank.min - 1) * g.levelSize - g.totalXp : 0;

    view.innerHTML = `
      <section class="transform panel" style="--aura:${g.rank.aura}">
        <div class="transform-copy">
          <span class="eyebrow">ESTADO DE TRANSFORMACIÓN</span>
          <div class="transform-rank">${g.rank.name}</div>
          <p>${g.rank.text}</p>
          <div class="lvl-line"><strong>NIVEL ${g.level}</strong><span>${g.levelXp} / ${g.levelSize} XP</span></div>
          ${UI.bar(g.levelXp / g.levelSize * 100, "gold big")}
          <small>${g.nextRank ? `Siguiente rango: <b>${g.nextRank.name}</b> · ${U.fmtNum(xpToNextRank)} XP restantes` : "Has alcanzado el rango máximo."}</small>
        </div>
        <div class="aura-emblem" aria-hidden="true"><span>${g.level}</span><i></i><b></b></div>
      </section>

      <section class="kpi-grid">
        <article class="kpi"><div class="kpi-top"><span class="kpi-ic gold">${UI.icon("bolt")}</span><span>Experiencia total</span></div><strong>${U.fmtNum(g.totalXp)}<small> XP</small></strong><p>Calculada desde tu historial</p></article>
        <article class="kpi"><div class="kpi-top"><span class="kpi-ic">${UI.icon("fire")}</span><span>Racha actual</span></div><strong>${g.streak}<small> días</small></strong><p>Mejor: ${g.bestStreak} días</p></article>
        <article class="kpi"><div class="kpi-top"><span class="kpi-ic">${UI.icon("star")}</span><span>Días perfectos</span></div><strong>${g.perfectDays}</strong><p>Todas las misiones del día</p></article>
        <article class="kpi"><div class="kpi-top"><span class="kpi-ic">${UI.icon("trophy")}</span><span>Insignias</span></div><strong>${unlocked}<small> / ${ach.length}</small></strong><p>Desbloqueadas</p></article>
      </section>

      <section class="grid g-2">
        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">LISTA DIARIA · +${PS.game.XP.habit} XP C/U</span><h3>Hábitos de disciplina</h3></div><span class="tag">${habits.length} / ${S.HABITS.length}</span></div>
          <div class="check-list">${S.HABITS.map((h, i) => `<label class="check-item ${habits.includes(i) ? "on" : ""}"><input type="checkbox" data-habit="${i}" ${habits.includes(i) ? "checked" : ""}><span class="box">${UI.icon("check")}</span><span>${h}</span></label>`).join("")}</div>
          <p class="small muted">El primer hábito se marca solo al guardar una sesión. Marcar y desmarcar no suma XP extra.</p>
        </article>
        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">MISIONES DIARIAS · DÍA PERFECTO +${PS.game.XP.perfectDay} XP</span><h3>Hoy</h3></div><span class="tag ${daily.every((m) => m.done) ? "gold" : ""}">${daily.filter((m) => m.done).length} / ${daily.length}</span></div>
          <ul class="missions">${daily.map((m) => `<li class="${m.done ? "done" : ""}"><span class="m-ic">${UI.icon(m.done ? "check" : m.icon)}</span><span>${U.esc(m.name)}</span><b>+${m.xp}</b></li>`).join("")}</ul>
        </article>
      </section>

      <section class="panel">
        <div class="panel-head"><div><span class="eyebrow">MISIONES SEMANALES · ${U.fmtDate(ws)} — ${U.fmtDate(U.addDays(ws, 6))}</span><h3>Desafíos de la semana</h3></div></div>
        <div class="week-cal">${U.range(7).map((i) => { const k = U.addDays(ws, i); const tr = Dm.trainedOn(k); const rc = !!Dm.recoveryOn(k); return `<div class="wc-day ${tr ? "trained" : rc && k <= t ? "rested" : ""} ${k === t ? "today" : ""}"><small>${U.WEEKDAYS_SHORT[i]}</small><strong>${U.parseKey(k).getDate()}</strong><span>${tr ? UI.icon("dumbbell") : rc && k <= t ? UI.icon("moon") : k === t ? "HOY" : "—"}</span></div>`; }).join("")}</div>
        <div class="challenges">${weekly.map((m) => `<div class="challenge ${m.done ? "done" : ""} ${m.failed ? "failed" : ""}">
          <div class="ch-head"><span class="m-ic">${UI.icon(m.done ? "check" : m.icon)}</span><div><strong>${U.esc(m.name)}</strong><small>${U.esc(m.detail)}</small></div><b>+${m.xp} XP</b></div>
          ${UI.bar(m.value / m.target * 100, m.done ? "gold" : "")}
          <span class="ch-status">${m.done ? "COMPLETADA" : m.failed ? "NO CUMPLIDA: descansa la próxima semana" : m.pending ? "SE VALIDA AL TERMINAR LA SEMANA" : `${m.value} / ${m.target}`}</span>
        </div>`).join("")}</div>
      </section>

      <section class="panel">
        <div class="panel-head"><div><span class="eyebrow">INSIGNIAS</span><h3>Logros desbloqueables</h3></div><span class="tag gold">${unlocked} OBTENIDAS</span></div>
        <div class="badges">${ach.map((a) => `<div class="badge ${a.unlocked ? "on" : ""}" title="${U.esc(a.desc)}">
          <span class="badge-ic">${UI.icon(a.icon)}</span><strong>${U.esc(a.name)}</strong><small>${U.esc(a.desc)}</small>
          ${a.unlocked ? `<span class="badge-state">${UI.icon("check")} OBTENIDA</span>` : `${UI.bar(a.value / a.target * 100, "dim")}<span class="badge-state">${U.fmtNum(a.value)} / ${U.fmtNum(a.target)}</span>`}
        </div>`).join("")}</div>
      </section>

      <section class="grid g-2-1">
        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">RUTA DE TRANSFORMACIÓN</span><h3>Rangos Prime</h3></div></div>
          <div class="road">${PS.game.RANKS.map((r, i) => `<div class="road-step ${g.level >= r.min ? "reached" : ""} ${g.rank.name === r.name ? "current" : ""}" style="--aura:${r.aura}"><span>${String(i + 1).padStart(2, "0")}</span><strong>${r.name}</strong><small>${g.level >= r.min ? "DESBLOQUEADO" : `NIVEL ${r.min}`}</small></div>`).join("")}</div>
        </article>
        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">CÓMO GANAS XP</span><h3>Desglose</h3></div></div>
          <div class="xp-break">${Object.entries(g.breakdown).map(([k, v]) => `<div><span>${k[0].toUpperCase() + k.slice(1)}</span><b>${U.fmtNum(v)} XP</b></div>`).join("")}</div>
          <ul class="rules small muted">
            <li>Sesión de entrenamiento: +${PS.game.XP.session} XP (máx. 1 al día y 6 por semana).</li>
            <li>Hábito diario: +${PS.game.XP.habit} · Recuperación: +${PS.game.XP.recovery} · Comidas: +${PS.game.XP.food} (+${PS.game.XP.protein} si cumples proteína).</li>
            <li>Peso: +${PS.game.XP.weight}/semana · Medidas: +${PS.game.XP.measure}/semana.</li>
            <li>El descanso también suma: respetar 1 día libre es una misión semanal.</li>
          </ul>
        </article>
      </section>`;

    view.querySelectorAll("[data-habit]").forEach((c) => c.addEventListener("change", () => {
      const i = Number(c.dataset.habit);
      S.update((d) => { const s = new Set(d.habits[t] || []); c.checked ? s.add(i) : s.delete(i); d.habits[t] = [...s].sort(); if (!d.habits[t].length) delete d.habits[t]; });
      if (c.checked) UI.toast(`Hábito completado · +${PS.game.XP.habit} XP`, "xp");
    }));
  }

  return { render };
})();
