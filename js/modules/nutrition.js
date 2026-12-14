/* =========================================================
   MÓDULO · NUTRICIÓN
   Registro de comidas (kcal y macros), metas, favoritos, agua y checklist diario.
   ========================================================= */
PS.pages = PS.pages || {};
PS.pages.nutricion = (() => {
  const U = PS.utils, UI = PS.ui, Dm = PS.domain, S = PS.store;
  const D = () => S.data;
  let day = U.today();

  function render(view) {
    if (day > U.today()) day = U.today();
    const set = D().settings;
    const tot = Dm.nutritionTotals(day);
    const foods = D().foods[day] || [];
    const water = D().water[day] || 0;
    const checks = D().nutrition[day] || [];
    const hasGoals = set.kcalGoal > 0 || set.proteinGoal > 0;
    const macro = (label, val, goal, cls) => `<div class="macro"><div class="macro-top"><span>${label}</span><b>${U.fmtNum(val)}${goal ? ` / ${goal}` : ""} g</b></div>${UI.bar(goal ? val / goal * 100 : 0, cls)}</div>`;
    const last7 = U.range(7).map((i) => U.addDays(day, i - 6));

    view.innerHTML = `
      <div class="page-head">
        <div><span class="eyebrow red">COMBUSTIBLE PARA CRECER</span><h1>Nutrición <span>y energía.</span></h1><p>Registra lo que comes para alimentar tu hipertrofia con datos reales.</p></div>
        <div class="date-nav">
          <button class="icon-btn" data-day="-1" aria-label="Día anterior">${UI.icon("left")}</button>
          <span><b>${day === U.today() ? "Hoy" : U.fmtDate(day, { weekday: "short", day: "numeric", month: "short" })}</b></span>
          <button class="icon-btn" data-day="1" aria-label="Día siguiente" ${day >= U.today() ? "disabled" : ""}>${UI.icon("right")}</button>
        </div>
      </div>

      <section class="grid g-1-2">
        <article class="panel macro-panel">
          <div class="panel-head"><div><span class="eyebrow">RESUMEN DEL DÍA</span><h3>Calorías y macros</h3></div><button class="text-btn" id="goalsBtn">${UI.icon("target")} Metas</button></div>
          <div class="macro-wrap">
            ${UI.ring(set.kcalGoal ? tot.kcal / set.kcalGoal * 100 : 0, `<strong>${U.fmtNum(tot.kcal)}</strong><small>${set.kcalGoal ? `de ${set.kcalGoal} kcal` : "kcal"}</small>`, { size: 150 })}
            <div class="macros">
              ${macro("Proteína", tot.protein, set.proteinGoal, "gold")}
              ${macro("Carbohidratos", tot.carbs, set.carbsGoal, "")}
              ${macro("Grasas", tot.fat, set.fatGoal, "dim")}
            </div>
          </div>
          ${!hasGoals ? `<p class="notice slim">${UI.icon("info")}<span>Define tus metas diarias para medir tu progreso y activar la misión de proteína.</span></p>` : set.proteinGoal ? `<p class="small ${tot.protein >= set.proteinGoal ? "gold-text" : "muted"}">${tot.protein >= set.proteinGoal ? "¡Meta de proteína cumplida!" : `Te faltan ${U.fmtNum(set.proteinGoal - tot.protein)} g de proteína.`}</p>` : ""}
        </article>

        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">AÑADIR ALIMENTO</span><h3>Registro de comidas</h3></div></div>
          <form id="foodForm" class="form-body" novalidate>
            <div class="form-grid">
              <label class="field"><span>Alimento *</span><input name="name" maxlength="60" required placeholder="Ej. Pechuga de pollo 150 g"></label>
              <label class="field"><span>Comida</span><select name="meal">${S.MEALS.map((m) => `<option>${m}</option>`).join("")}</select></label>
            </div>
            <div class="form-grid g4">
              <label class="field"><span>Kcal</span><input name="kcal" type="number" inputmode="numeric" min="0" max="5000" step="1" placeholder="0"></label>
              <label class="field"><span>Proteína (g)</span><input name="protein" type="number" inputmode="decimal" min="0" max="500" step="0.1" placeholder="0"></label>
              <label class="field"><span>Carbos (g)</span><input name="carbs" type="number" inputmode="decimal" min="0" max="1000" step="0.1" placeholder="0"></label>
              <label class="field"><span>Grasas (g)</span><input name="fat" type="number" inputmode="decimal" min="0" max="500" step="0.1" placeholder="0"></label>
            </div>
            <div class="form-actions"><label class="check-line"><input type="checkbox" name="fav"> Guardar en favoritos</label><button class="btn primary">${UI.icon("plus")} Añadir</button></div>
          </form>
          ${D().favoriteFoods.length ? `<div class="fav-list"><span class="eyebrow">FAVORITOS · TOCA PARA AÑADIR</span><div class="chips">${D().favoriteFoods.map((f) => `<span class="chip fav"><button data-fav="${f.id}">${U.esc(f.name)} · ${U.fmtNum(f.kcal)} kcal</button><button class="x" data-unfav="${f.id}" aria-label="Quitar de favoritos">${UI.icon("x")}</button></span>`).join("")}</div></div>` : ""}
        </article>
      </section>

      <section class="panel">
        <div class="panel-head"><div><span class="eyebrow">${day === U.today() ? "HOY" : U.fmtDate(day).toUpperCase()}</span><h3>Comidas registradas</h3></div><span class="tag">${foods.length} ALIMENTOS</span></div>
        ${foods.length ? S.MEALS.filter((m) => foods.some((f) => f.meal === m)).map((m) => `
          <div class="meal-group"><div class="meal-title"><span>${m}</span><small>${U.fmtNum(U.sum(foods.filter((f) => f.meal === m), (f) => f.kcal))} kcal</small></div>
          ${foods.filter((f) => f.meal === m).map((f) => `<div class="row"><span class="row-main"><strong>${U.esc(f.name)}</strong><small>P ${U.fmtSmart(f.protein)} g · C ${U.fmtSmart(f.carbs)} g · G ${U.fmtSmart(f.fat)} g</small></span><span class="row-end"><strong>${U.fmtNum(f.kcal)} kcal</strong></span><button class="icon-btn xs danger" data-delf="${f.id}" aria-label="Eliminar alimento">${UI.icon("trash")}</button></div>`).join("")}</div>`).join("")
        : UI.empty("Aún no registraste comidas este día.", "food")}
      </section>

      <section class="grid g-2">
        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">HIDRATACIÓN</span><h3>Agua</h3></div><span class="tag ${water >= set.waterGoal ? "gold" : ""}">${water} / ${set.waterGoal} VASOS</span></div>
          <div class="glasses">${U.range(Math.max(set.waterGoal, water)).map((i) => `<span class="${i < water ? "on" : ""}">${UI.icon("drop")}</span>`).join("")}</div>
          <div class="water-actions"><button class="btn ghost" id="waterMinus" aria-label="Quitar un vaso">${UI.icon("minus")}</button><button class="btn primary" id="waterPlus">${UI.icon("plus")} Añadir vaso (${set.glassMl} ml)</button></div>
          <p class="small muted">${U.fmtNum(water * set.glassMl / 1000, 2)} L de ${U.fmtNum(set.waterGoal * set.glassMl / 1000, 2)} L. Referencia de seguimiento, no una prescripción.</p>
        </article>
        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">HÁBITOS</span><h3>Lista de alimentación</h3></div><span class="tag">${checks.length} / ${S.NUTRITION_HABITS.length}</span></div>
          <div class="check-list">${S.NUTRITION_HABITS.map((h, i) => `<label class="check-item ${checks.includes(i) ? "on" : ""}"><input type="checkbox" data-nh="${i}" ${checks.includes(i) ? "checked" : ""}><span class="box">${UI.icon("check")}</span><span>${h}</span></label>`).join("")}</div>
        </article>
      </section>

      <section class="grid g-2">
        <article class="panel"><div class="panel-head"><div><span class="eyebrow">7 DÍAS</span><h3>Calorías</h3></div></div><div class="chart-wrap"><canvas id="kcalChart" height="200"></canvas></div></article>
        <article class="panel"><div class="panel-head"><div><span class="eyebrow">7 DÍAS</span><h3>Proteína (g)</h3></div></div><div class="chart-wrap"><canvas id="protChart" height="200"></canvas></div></article>
      </section>`;

    const lbl = last7.map((k) => U.WEEKDAYS_SHORT[U.weekdayIndex(k)]);
    PS.charts.bars(U.$("#kcalChart"), { labels: lbl, values: last7.map((k) => Dm.nutritionTotals(k).kcal), unit: " kcal", highlight: 6, goal: set.kcalGoal || undefined, height: 200 });
    PS.charts.bars(U.$("#protChart"), { labels: lbl, values: last7.map((k) => Dm.nutritionTotals(k).protein), unit: " g", highlight: 6, goal: set.proteinGoal || undefined, height: 200, color: getComputedStyle(document.documentElement).getPropertyValue("--gold").trim() });

    view.querySelectorAll("[data-day]").forEach((b) => b.addEventListener("click", () => { day = U.addDays(day, Number(b.dataset.day)); PS.rerender(); }));
    U.$("#goalsBtn", view).addEventListener("click", goalsForm);
    U.$("#foodForm", view).addEventListener("submit", addFood);
    view.querySelectorAll("[data-fav]").forEach((b) => b.addEventListener("click", () => {
      const f = D().favoriteFoods.find((x) => x.id === b.dataset.fav);
      S.update((d) => { (d.foods[day] = d.foods[day] || []).push({ ...f, id: U.uid("food"), meal: f.meal || "Snack" }); });
      UI.toast(`${f.name} añadido.`);
    }));
    view.querySelectorAll("[data-unfav]").forEach((b) => b.addEventListener("click", () => S.update((d) => { d.favoriteFoods = d.favoriteFoods.filter((x) => x.id !== b.dataset.unfav); })));
    view.querySelectorAll("[data-delf]").forEach((b) => b.addEventListener("click", () => S.update((d) => { d.foods[day] = (d.foods[day] || []).filter((x) => x.id !== b.dataset.delf); if (!d.foods[day].length) delete d.foods[day]; })));
    U.$("#waterPlus", view).addEventListener("click", () => S.update((d) => { d.water[day] = Math.min(30, (d.water[day] || 0) + 1); }));
    U.$("#waterMinus", view).addEventListener("click", () => S.update((d) => { d.water[day] = Math.max(0, (d.water[day] || 0) - 1); }));
    view.querySelectorAll("[data-nh]").forEach((c) => c.addEventListener("change", () => S.update((d) => {
      const s = new Set(d.nutrition[day] || []); c.checked ? s.add(Number(c.dataset.nh)) : s.delete(Number(c.dataset.nh)); d.nutrition[day] = [...s].sort();
    })));
  }

  function addFood(e) {
    e.preventDefault();
    const f = e.target;
    const name = f.name.value.trim();
    const vals = {};
    for (const [k, max, label] of [["kcal", 5000, "Kcal"], ["protein", 500, "Proteína"], ["carbs", 1000, "Carbohidratos"], ["fat", 500, "Grasas"]]) {
      const v = U.num(f[k].value, { min: 0, max });
      if (Number.isNaN(v)) return UI.formError(f, `${label}: valor no válido (0–${max}).`);
      vals[k] = v || 0;
    }
    if (name.length < 2) return UI.formError(f, "Escribe el nombre del alimento.");
    if (!vals.kcal && !vals.protein && !vals.carbs && !vals.fat) return UI.formError(f, "Introduce al menos las calorías o un macronutriente.");
    // Si no indicas kcal, se estiman con los macros (4/4/9 kcal por gramo)
    if (!vals.kcal) vals.kcal = Math.round(vals.protein * 4 + vals.carbs * 4 + vals.fat * 9);
    const meal = f.meal.value;
    S.update((d) => {
      (d.foods[day] = d.foods[day] || []).push({ id: U.uid("food"), name, meal, ...vals });
      if (f.fav.checked && !d.favoriteFoods.some((x) => U.normName(x.name) === U.normName(name))) d.favoriteFoods.push({ id: U.uid("fav"), name, meal, ...vals });
    });
    UI.toast("Alimento registrado.");
  }

  function goalsForm() {
    const s = D().settings, p = D().profile;
    UI.openModal({
      eyebrow: "METAS DIARIAS", title: "Calorías y macronutrientes", submitText: "Guardar metas",
      body: `
        <div class="form-grid">
          <label class="field"><span>Calorías (kcal)</span><input name="kcal" type="number" min="800" max="8000" step="10" value="${s.kcalGoal ?? ""}"></label>
          <label class="field"><span>Proteína (g)</span><input name="protein" type="number" min="20" max="500" step="1" value="${s.proteinGoal ?? ""}"></label>
          <label class="field"><span>Carbohidratos (g)</span><input name="carbs" type="number" min="0" max="1500" step="1" value="${s.carbsGoal ?? ""}"></label>
          <label class="field"><span>Grasas (g)</span><input name="fat" type="number" min="0" max="500" step="1" value="${s.fatGoal ?? ""}"></label>
        </div>
        <button type="button" class="btn ghost full" id="estimateBtn">${UI.icon("bolt")} Calcular una estimación con mi perfil</button>
        <p class="small muted" id="estimateNote">La estimación usa la fórmula de Mifflin-St Jeor con tu edad, estatura, peso y sexo del perfil. Es orientativa: ajústala según tu evolución de peso.</p>`,
      onOpen: (m) => U.$("#estimateBtn", m).addEventListener("click", () => {
        const w = Dm.currentWeight();
        if (!w || !p.age || !p.height || !p.sex) { U.$("#estimateNote", m).textContent = "Para estimar necesitas edad, estatura, sexo y peso en tu perfil (o un registro de peso)."; U.$("#estimateNote", m).classList.add("danger-text"); return; }
        const bmr = 10 * w + 6.25 * p.height - 5 * p.age + (p.sex === "hombre" ? 5 : -161);
        const activity = 1.375 + Math.min(5, Dm.weeklyTarget()) * 0.035;
        const adj = { hipertrofia: 1.1, recomposicion: 1, definicion: 0.85, fuerza: 1.05 }[p.goal] || 1;
        const kcal = Math.round(bmr * activity * adj / 10) * 10;
        const protein = Math.round(w * (p.goal === "definicion" ? 2.2 : 1.8));
        const fat = Math.round(w * 0.9);
        const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
        const f = m.querySelector("form");
        f.kcal.value = kcal; f.protein.value = protein; f.carbs.value = carbs; f.fat.value = fat;
        U.$("#estimateNote", m).textContent = `Estimación orientativa para "${S.GOALS[p.goal] || p.goal}". Revisa y guarda si te parece adecuada.`;
      }),
      onSubmit: (f) => {
        const lim = { kcal: [800, 8000], protein: [20, 500], carbs: [0, 1500], fat: [0, 500] };
        const out = {};
        for (const k of Object.keys(lim)) {
          const v = U.num(f[k].value, { min: lim[k][0], max: lim[k][1] });
          if (Number.isNaN(v)) return UI.formError(f, `Valor fuera de rango en ${k} (${lim[k][0]}–${lim[k][1]}).`);
          out[k] = v === null ? null : Math.round(v);
        }
        S.update((d) => Object.assign(d.settings, { kcalGoal: out.kcal, proteinGoal: out.protein, carbsGoal: out.carbs, fatGoal: out.fat }));
        UI.toast("Metas nutricionales guardadas.");
      }
    });
  }

  return { render };
})();
