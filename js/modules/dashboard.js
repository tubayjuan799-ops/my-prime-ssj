/* =========================================================
   MÓDULO · INICIO (panel principal)
   Resumen semanal, racha, nivel, XP, progreso físico y próximo entrenamiento.
   ========================================================= */
PS.pages = PS.pages || {};
PS.pages.inicio = (() => {
  const U = PS.utils, UI = PS.ui, Dm = PS.domain;

  function render(view) {
    const d = PS.store.data;
    const g = PS.game.compute();
    const t = U.today();
    const ws = U.weekStart(t);
    const weekDays = U.range(7).map((i) => U.addDays(ws, i));
    const weekSessions = Dm.sessionsBetween(ws, U.addDays(ws, 6));
    const trainDays = new Set(weekSessions.map((s) => s.date)).size;
    const target = Dm.weeklyTarget();
    const weekVolume = U.sum(weekSessions, Dm.sessionVolume);
    const weekSets = U.sum(weekSessions, Dm.sessionSets);
    const next = Dm.nextWorkout();
    const w = Dm.latestWeight();
    const firstW = d.weights[0];
    const rec = Dm.recoveryOn(t);
    const score = Dm.recoveryScore(rec);
    const adv = Dm.recoveryAdvice(score);
    const missions = PS.game.dailyMissions(t);
    const missionsDone = missions.filter((m) => m.done).length;
    const name = (d.profile.name || "").trim().split(/\s+/)[0];
    const hour = new Date().getHours();
    const hello = hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";
    const sleepWeek = weekDays.map((k) => Dm.recoveryOn(k)?.sleep).filter((x) => x !== null && x !== undefined);

    view.innerHTML = `
      <section class="hero">
        <div class="hero-copy">
          <span class="eyebrow red">${U.esc(U.fmtLongDate(t)).toUpperCase()}</span>
          <h1>${hello}${name ? `, <span>${U.esc(name)}</span>` : ""}.</h1>
          <p>${g.streak > 0 ? `Llevas <b>${g.streak} ${g.streak === 1 ? "día" : "días"}</b> de racha. Ningún día en cero.` : "Hoy es un buen día para empezar tu racha. Ningún día en cero."}</p>
          <div class="hero-actions">
            ${d.activeWorkout
              ? `<a class="btn primary lg" href="#/entrenamiento/vivo">${UI.icon("play")} Continuar entrenamiento</a>`
              : next ? `<button class="btn primary lg" data-start="${next.day.id}">${UI.icon("play")} Empezar ${U.esc(next.day.name)}</button>` : `<a class="btn primary lg" href="#/rutinas">${UI.icon("plus")} Crear mi rutina</a>`}
            <a class="btn ghost lg" href="#/progreso">${UI.icon("chart")} Ver progreso</a>
          </div>
        </div>
        <a class="hero-rank" href="#/logros" style="--aura:${g.rank.aura}">
          ${UI.ring(g.levelXp / g.levelSize * 100, `<small>NIVEL</small><strong>${g.level}</strong><span>${g.levelXp}/${g.levelSize} XP</span>`, { size: 150, color: "var(--gold)" })}
          <div><span class="eyebrow">RANGO</span><strong class="rank-name">${g.rank.name}</strong><small>${g.nextRank ? `Siguiente: ${g.nextRank.name} · nivel ${g.nextRank.min}` : "Rango máximo alcanzado"}</small></div>
        </a>
      </section>

      ${!d.profile.name ? `<a class="notice" href="#/perfil">${UI.icon("user")}<span><b>Completa tu perfil</b> para personalizar tus objetivos, metas y recomendaciones.</span>${UI.icon("right")}</a>` : ""}
      ${Dm.consecutiveTrainingDays() >= 6 ? `<div class="notice warn">${UI.icon("alert")}<span><b>${Dm.consecutiveTrainingDays()} días seguidos entrenando.</b> Programa un día de descanso: el músculo crece cuando se recupera.</span></div>` : ""}

      <section class="kpi-grid">
        <article class="kpi">
          <div class="kpi-top"><span class="kpi-ic">${UI.icon("dumbbell")}</span><span>Entrenamientos</span></div>
          <strong>${trainDays}<small> / ${target}</small></strong>
          <p>Esta semana</p>
          <div class="week-dots">${weekDays.map((k, i) => `<span class="${Dm.trainedOn(k) ? "on" : ""} ${k === t ? "today" : ""}" title="${U.WEEKDAYS[i]}">${"LMXJVSD"[i]}</span>`).join("")}</div>
        </article>
        <article class="kpi">
          <div class="kpi-top"><span class="kpi-ic gold">${UI.icon("fire")}</span><span>Racha de disciplina</span></div>
          <strong>${g.streak}<small> ${g.streak === 1 ? "día" : "días"}</small></strong>
          <p>Mejor racha: ${g.bestStreak} días</p>
          ${UI.bar(g.bestStreak ? g.streak / g.bestStreak * 100 : 0, "gold")}
        </article>
        <article class="kpi">
          <div class="kpi-top"><span class="kpi-ic">${UI.icon("bolt")}</span><span>Experiencia</span></div>
          <strong>${U.fmtNum(g.totalXp)}<small> XP</small></strong>
          <p>Faltan ${g.levelSize - g.levelXp} XP para el nivel ${g.level + 1}</p>
          ${UI.bar(g.levelXp / g.levelSize * 100)}
        </article>
        <article class="kpi">
          <div class="kpi-top"><span class="kpi-ic">${UI.icon("scale")}</span><span>Peso corporal</span></div>
          <strong>${w ? U.fmtSmart(w.value) : "—"}<small> kg</small></strong>
          <p>${w ? `${UI.delta(firstW && firstW !== w ? w.value - firstW.value : null, { unit: " kg" })} desde el inicio` : "Sin registros aún"}</p>
          <div class="spark"><canvas id="dashSpark" height="46"></canvas></div>
        </article>
      </section>

      <section class="grid g-3">
        <article class="panel next-card">
          <div class="panel-head"><div><span class="eyebrow">PRÓXIMO ENTRENAMIENTO</span><h3>${next ? U.esc(next.day.name) : "Sin rutina activa"}</h3></div>${next ? `<span class="tag ${next.inDays === 0 ? "red" : ""}">${next.inDays === 0 ? "HOY" : next.inDays === 1 ? "MAÑANA" : next.date ? U.WEEKDAYS[U.weekdayIndex(next.date)].toUpperCase() : "SIN DÍA"}</span>` : ""}</div>
          ${next ? `
            <p class="muted">${U.esc(next.day.focus || "")}</p>
            <ul class="mini-list">${next.day.exercises.slice(0, 5).map((it) => `<li><span>${U.esc(Dm.exerciseName(it.exerciseId))}</span><b>${it.sets} × ${U.esc(it.reps)}</b></li>`).join("")}${next.day.exercises.length > 5 ? `<li class="muted">+${next.day.exercises.length - 5} ejercicios más</li>` : ""}</ul>
            <div class="next-meta"><span>${UI.icon("list")} ${next.day.exercises.length} ejercicios</span><span>${UI.icon("target")} ${U.sum(next.day.exercises, (x) => x.sets)} series</span></div>
            ${d.activeWorkout ? `<a class="btn primary full" href="#/entrenamiento/vivo">${UI.icon("play")} Continuar sesión en curso</a>` : `<button class="btn primary full" data-start="${next.day.id}">${UI.icon("play")} Empezar ahora</button>`}`
          : UI.empty("Crea o activa una rutina para ver tu próximo entrenamiento.", "list", `<a class="btn ghost" href="#/rutinas">Ir a Rutinas</a>`)}
        </article>

        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">ACTIVIDAD SEMANAL</span><h3>Volumen por día</h3></div><a class="text-btn" href="#/entrenamiento/historial">Historial ${UI.icon("right")}</a></div>
          <div class="chart-wrap"><canvas id="dashWeekChart" height="170"></canvas></div>
          <div class="stat-row">
            <div><small>Volumen</small><strong>${U.fmtNum(weekVolume)} kg</strong></div>
            <div><small>Series</small><strong>${weekSets}</strong></div>
            <div><small>Sueño medio</small><strong>${sleepWeek.length ? U.fmtSmart(U.avg(sleepWeek)) + " h" : "—"}</strong></div>
          </div>
        </article>

        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">MISIONES DE HOY</span><h3>${missionsDone} / ${missions.length} completadas</h3></div><a class="text-btn" href="#/logros">Logros ${UI.icon("right")}</a></div>
          <ul class="missions">${missions.map((m) => `<li class="${m.done ? "done" : ""}"><span class="m-ic">${UI.icon(m.done ? "check" : m.icon)}</span><span>${U.esc(m.name)}</span><b>+${m.xp}</b></li>`).join("")}</ul>
          ${UI.bar(missionsDone / missions.length * 100, "gold")}
        </article>
      </section>

      <section class="grid g-3-2">
        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">RESUMEN FÍSICO</span><h3>Peso y medidas</h3></div><a class="text-btn" href="#/progreso">Registrar ${UI.icon("right")}</a></div>
          ${d.weights.length ? `<div class="chart-wrap"><canvas id="dashWeightChart" height="180"></canvas></div>` : UI.empty("Registra tu peso corporal para ver tu evolución aquí.", "scale")}
          ${measureSummary(d)}
        </article>
        <article class="panel recovery-mini">
          <div class="panel-head"><div><span class="eyebrow">RECUPERACIÓN DE HOY</span><h3>${adv.label}</h3></div><a class="text-btn" href="#/recuperacion">${rec ? "Editar" : "Registrar"} ${UI.icon("right")}</a></div>
          <div class="rec-row">
            ${UI.ring(score ?? 0, `<strong>${score ?? "—"}</strong><small>/100</small>`, { size: 110, color: score === null ? "var(--dim)" : score >= 75 ? "var(--gold)" : score >= 50 ? "var(--orange)" : "var(--red)" })}
            <div><p>${adv.text}</p>${rec?.sleep != null ? `<span class="chip">${UI.icon("moon")} ${U.fmtSmart(rec.sleep)} h de sueño</span>` : ""}</div>
          </div>
        </article>
      </section>

      <section class="panel">
        <div class="panel-head"><div><span class="eyebrow">ÚLTIMAS SESIONES</span><h3>Entrenamientos recientes</h3></div><a class="text-btn" href="#/entrenamiento/historial">Ver todo ${UI.icon("right")}</a></div>
        ${d.sessions.length ? `<div class="rows">${d.sessions.slice(0, 4).map(sessionRow).join("")}</div>` : UI.empty("Todavía no has guardado entrenamientos. Empieza una sesión y aparecerá aquí.", "dumbbell")}
      </section>`;

    // Gráficas
    const recentW = d.weights.slice(-20);
    PS.charts.line(U.$("#dashSpark"), { points: recentW.map((x) => ({ label: "", value: x.value })), height: 46, area: true, unit: " kg" });
    if (recentW.length < 2) U.$("#dashSpark").parentElement.style.visibility = "hidden";
    PS.charts.bars(U.$("#dashWeekChart"), {
      labels: U.WEEKDAYS_SHORT, values: weekDays.map((k) => U.sum(Dm.sessionsOn(k), Dm.sessionVolume)), unit: " kg", highlight: U.weekdayIndex(t), height: 170
    });
    if (d.weights.length) PS.charts.line(U.$("#dashWeightChart"), { points: d.weights.slice(-14).map((x) => ({ label: U.fmtDate(x.date), value: x.value })), unit: " kg", height: 180 });

    view.querySelectorAll("[data-start]").forEach((b) => b.addEventListener("click", () => PS.pages.entrenamiento.startFromDay(b.dataset.start)));
  }

  function measureSummary(d) {
    const ms = d.measurements;
    if (!ms.length) return `<p class="small muted">Aún no hay medidas corporales registradas.</p>`;
    const last = ms[ms.length - 1], first = ms[0];
    const items = PS.store.MEASURES.filter(([k]) => last[k]).slice(0, 4);
    return `<div class="measure-mini">${items.map(([k, label]) => `<div><small>${label}</small><strong>${U.fmtSmart(last[k])} cm</strong>${first !== last && first[k] ? UI.delta(last[k] - first[k], { unit: " cm", invert: k === "waist" }) : ""}</div>`).join("")}</div>`;
  }

  function sessionRow(s) {
    const vol = Dm.sessionVolume(s);
    return `<a class="row" href="#/entrenamiento/historial">
      <span class="row-ic">${UI.icon("dumbbell")}</span>
      <span class="row-main"><strong>${U.esc(s.dayName || "Entrenamiento")}</strong><small>${U.fmtDate(s.date, { weekday: "short", day: "numeric", month: "short" })} · ${(s.exercises || []).length} ejercicios${s.duration ? " · " + U.fmtDuration(s.duration) : ""}</small></span>
      <span class="row-end"><strong>${U.fmtNum(vol)} kg</strong><small>${Dm.sessionSets(s)} series</small></span></a>`;
  }

  return { render, sessionRow };
})();
