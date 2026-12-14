/* =========================================================
   MÓDULO · MI PERFIL
   Datos personales, objetivo físico, nivel de experiencia y zonas prioritarias.
   ========================================================= */
PS.pages = PS.pages || {};
PS.pages.perfil = (() => {
  const U = PS.utils, UI = PS.ui, Dm = PS.domain, S = PS.store;
  const D = () => S.data;

  function render(view) {
    const p = D().profile;
    const g = PS.game.compute();
    const w = Dm.currentWeight();
    const bmi = w && p.height ? w / Math.pow(p.height / 100, 2) : null;
    const since = D().createdAt ? U.dateKey(new Date(D().createdAt)) : null;
    const firstActivity = [...g.activeDays].sort()[0];
    view.innerHTML = `
      <div class="page-head"><div><span class="eyebrow red">IDENTIDAD PRIME</span><h1>Mi <span>perfil.</span></h1><p>Tus datos personalizan las metas, misiones y estimaciones de la plataforma.</p></div></div>
      <section class="grid g-1-2">
        <article class="panel profile-card" style="--aura:${g.rank.aura}">
          <div class="profile-avatar">${U.esc((p.name || "SSJ").trim().split(/\s+/).map((x) => x[0]).slice(0, 2).join("").toUpperCase())}</div>
          <h2>${U.esc(p.name || "Guerrero sin nombre")}</h2>
          <span class="tag gold">${g.rank.name} · NIVEL ${g.level}</span>
          <div class="profile-stats">
            <div><small>Edad</small><strong>${p.age ? p.age + " años" : "—"}</strong></div>
            <div><small>Estatura</small><strong>${p.height ? p.height + " cm" : "—"}</strong></div>
            <div><small>Peso</small><strong>${w ? U.fmtSmart(w) + " kg" : "—"}</strong></div>
            <div><small>IMC*</small><strong>${bmi ? U.fmtSmart(bmi) : "—"}</strong></div>
          </div>
          <div class="profile-goal"><span class="eyebrow">OBJETIVO</span><strong>${U.esc(S.GOALS[p.goal] || "—")}</strong><small>${U.esc(S.LEVELS[p.experience] || "")} · ${p.weeklyTarget || "—"} entrenamientos/semana</small></div>
          ${p.focusAreas?.length ? `<div class="chips center">${p.focusAreas.map((a) => `<span class="chip">${UI.icon("target")} ${U.esc(a)}</span>`).join("")}</div>` : ""}
          <p class="small muted">Activo desde ${U.fmtDate(firstActivity && firstActivity < since ? firstActivity : since, { month: "long", year: "numeric" })} · ${D().sessions.length} sesiones registradas.</p>
          <p class="small muted">*El IMC es una referencia general: no distingue músculo de grasa.</p>
        </article>

        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">DATOS PERSONALES</span><h3>Editar perfil</h3></div></div>
          <form id="profileForm" class="form-body" novalidate>
            <div class="form-grid">
              <label class="field"><span>Nombre *</span><input name="name" maxlength="40" required value="${U.esc(p.name)}" placeholder="Tu nombre"></label>
              <label class="field"><span>Edad</span><input name="age" type="number" inputmode="numeric" min="12" max="100" step="1" value="${p.age ?? ""}"></label>
              <label class="field"><span>Estatura (cm)</span><input name="height" type="number" inputmode="numeric" min="100" max="250" step="1" value="${p.height ?? ""}"></label>
              <label class="field"><span>Sexo (para estimaciones)</span><select name="sex"><option value="">Prefiero no indicarlo</option><option value="hombre" ${p.sex === "hombre" ? "selected" : ""}>Hombre</option><option value="mujer" ${p.sex === "mujer" ? "selected" : ""}>Mujer</option></select></label>
              <label class="field"><span>Peso actual (kg)</span><input name="weight" type="number" inputmode="decimal" min="20" max="400" step="0.1" value="${w ?? ""}"></label>
              <label class="field"><span>Peso objetivo (kg)</span><input name="targetWeight" type="number" inputmode="decimal" min="20" max="400" step="0.1" value="${p.targetWeight ?? ""}"></label>
            </div>
            <label class="check-line"><input type="checkbox" name="logWeight"> Registrar también el peso actual en mi historial de hoy</label>
            <div class="form-grid g3">
              <label class="field"><span>Objetivo físico</span><select name="goal">${Object.entries(S.GOALS).map(([k, l]) => `<option value="${k}" ${p.goal === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>
              <label class="field"><span>Experiencia</span><select name="experience">${Object.entries(S.LEVELS).map(([k, l]) => `<option value="${k}" ${p.experience === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>
              <label class="field"><span>Entrenos por semana</span><input name="weeklyTarget" type="number" inputmode="numeric" min="1" max="7" step="1" value="${p.weeklyTarget ?? 4}"></label>
            </div>
            <div class="field"><span>Zonas prioritarias</span><div class="pill-checks">${S.FOCUS_AREAS.map((a) => `<label><input type="checkbox" name="focus" value="${U.esc(a)}" ${p.focusAreas?.includes(a) ? "checked" : ""}><span>${U.esc(a)}</span></label>`).join("")}</div></div>
            <label class="field"><span>Mis objetivos de entrenamiento</span><textarea name="goalText" rows="3" maxlength="400" placeholder="Describe tu meta…">${U.esc(p.goalText || "")}</textarea></label>
            <button class="btn primary full">${UI.icon("check")} Guardar perfil</button>
          </form>
        </article>
      </section>`;

    U.$("#profileForm", view).addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.target;
      const name = f.name.value.trim();
      if (name.length < 2) return UI.formError(f, "Escribe tu nombre (mínimo 2 caracteres).");
      const checks = [["age", 12, 100, true, "Edad"], ["height", 100, 250, true, "Estatura"], ["weight", 20, 400, false, "Peso actual"], ["targetWeight", 20, 400, false, "Peso objetivo"], ["weeklyTarget", 1, 7, true, "Entrenos por semana"]];
      const v = {};
      for (const [k, min, max, integer, label] of checks) {
        v[k] = U.num(f[k].value, { min, max, integer });
        if (Number.isNaN(v[k])) return UI.formError(f, `${label}: valor entre ${min} y ${max}${integer ? " (número entero)" : ""}.`);
      }
      if (f.logWeight.checked && !v.weight) return UI.formError(f, "Introduce tu peso actual para registrarlo en el historial.");
      S.update((d) => {
        Object.assign(d.profile, {
          name, age: v.age, height: v.height, weight: v.weight, targetWeight: v.targetWeight, sex: f.sex.value, goal: f.goal.value, experience: f.experience.value,
          weeklyTarget: v.weeklyTarget || 4, focusAreas: [...f.querySelectorAll("input[name=focus]:checked")].map((x) => x.value), goalText: f.goalText.value.trim()
        });
        if (f.logWeight.checked && v.weight) {
          d.weights = d.weights.filter((x) => x.date !== U.today());
          d.weights.push({ date: U.today(), value: Math.round(v.weight * 10) / 10 });
          d.weights.sort((a, b) => a.date.localeCompare(b.date));
        }
      });
      UI.toast("Perfil guardado.");
    });
  }

  return { render };
})();
