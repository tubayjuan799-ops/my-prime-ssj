/* =========================================================
   MY PRIME SSJ · Lógica de dominio compartida
   Cálculos sobre los datos reales del usuario (sin datos ficticios).
   ========================================================= */
PS.domain = (() => {
  const U = PS.utils;
  const D = () => PS.store.data;

  /* ---------- Rutinas y ejercicios ---------- */
  const exercise = (id) => D().exercises.find((e) => e.id === id);
  const exerciseName = (id) => exercise(id)?.name || "Ejercicio eliminado";
  const activeRoutine = () => D().routines.find((r) => r.id === D().activeRoutineId) || null;
  const routine = (id) => D().routines.find((r) => r.id === id);
  const findDay = (dayId) => {
    for (const r of D().routines) { const day = r.days.find((x) => x.id === dayId); if (day) return { routine: r, day }; }
    return null;
  };
  /** Día de entrenamiento planificado para una fecha según la rutina activa. */
  const plannedDay = (key = U.today()) => {
    const r = activeRoutine();
    if (!r) return null;
    return r.days.find((d) => d.weekday === U.weekdayIndex(key) && d.type === "train") || null;
  };
  const plannedTrainingDays = () => (activeRoutine()?.days || []).filter((d) => d.type === "train" && d.weekday !== null).length;
  const weeklyTarget = () => {
    const p = Number(D().profile.weeklyTarget) || 0;
    const planned = plannedTrainingDays();
    return U.clamp(p || planned || 4, 1, 7);
  };

  /* ---------- Sesiones ---------- */
  const sessionsOn = (key) => D().sessions.filter((s) => s.date === key);
  const trainedOn = (key) => D().sessions.some((s) => s.date === key);
  const setDone = (st) => st.done || (st.reps > 0);
  const sessionVolume = (s) => U.sum(s.exercises || [], (ex) => U.sum(ex.sets || [], (st) => (setDone(st) ? (st.weight || 0) * (st.reps || 0) : 0)));
  const sessionSets = (s) => U.sum(s.exercises || [], (ex) => (ex.sets || []).filter(setDone).length);
  const sessionsBetween = (from, to) => D().sessions.filter((s) => s.date >= from && s.date <= to);
  const trainingDatesBetween = (from, to) => new Set(sessionsBetween(from, to).map((s) => s.date));

  /** Siguiente entrenamiento según los días asignados de la rutina activa. */
  function nextWorkout() {
    const r = activeRoutine();
    if (!r) return null;
    const t = U.today();
    for (let i = 0; i < 7; i++) {
      const key = U.addDays(t, i);
      const day = r.days.find((d) => d.weekday === U.weekdayIndex(key) && d.type === "train");
      if (day && !(i === 0 && D().sessions.some((s) => s.date === key && s.dayId === day.id))) return { day, date: key, routine: r, inDays: i };
    }
    const first = r.days.find((d) => d.type === "train");
    return first ? { day: first, date: null, routine: r, inDays: null } : null;
  }

  /** Último registro de cada ejercicio (para mostrar "anterior" en el modo en vivo). */
  function lastPerformance(exerciseId, name, beforeDate = "9999-12-31") {
    const key = U.normName(name);
    for (const s of D().sessions) {
      if (s.date >= beforeDate) continue;
      const ex = (s.exercises || []).find((e) => e.exerciseId === exerciseId || U.normName(e.name) === key);
      if (ex && ex.sets.some(setDone)) return { date: s.date, sets: ex.sets.filter(setDone) };
    }
    return null;
  }

  /** Récords personales: mayor peso y 1RM estimado por ejercicio (sesiones + registros manuales). */
  function records() {
    const best = {};
    const consider = (name, weight, reps, date, source) => {
      if (!(weight > 0 && reps > 0)) return;
      const k = U.normName(name);
      const est = U.e1rm(weight, reps);
      const cur = best[k];
      if (!cur) best[k] = { key: k, name: name.trim(), weight, reps, date, e1rm: est, source };
      else {
        if (weight > cur.weight || (weight === cur.weight && reps > cur.reps)) Object.assign(cur, { weight, reps, date, source });
        if (est > cur.e1rm) cur.e1rm = est;
      }
    };
    D().lifts.forEach((l) => consider(l.name, Number(l.weight), Number(l.reps), l.date, "manual"));
    D().sessions.forEach((s) => (s.exercises || []).forEach((ex) => (ex.sets || []).filter(setDone).forEach((st) => consider(ex.name, st.weight, st.reps, s.date, "sesión"))));
    return Object.values(best).sort((a, b) => b.e1rm - a.e1rm);
  }

  /** Series efectivas por grupo muscular en un rango (guía de hipertrofia: ~10–20 por semana). */
  function setsByMuscle(from, to) {
    const out = {};
    sessionsBetween(from, to).forEach((s) => (s.exercises || []).forEach((ex) => {
      const m = ex.muscle || exercise(ex.exerciseId)?.muscle || PS.store.guessMuscle(ex.name);
      out[m] = (out[m] || 0) + (ex.sets || []).filter(setDone).length;
    }));
    return out;
  }

  /* ---------- Cuerpo ---------- */
  const latestWeight = () => D().weights[D().weights.length - 1] || null;
  const currentWeight = () => latestWeight()?.value ?? D().profile.weight ?? null;

  /* ---------- Nutrición ---------- */
  function nutritionTotals(key = U.today()) {
    const foods = D().foods[key] || [];
    return { kcal: U.sum(foods, (f) => f.kcal), protein: U.sum(foods, (f) => f.protein), carbs: U.sum(foods, (f) => f.carbs), fat: U.sum(foods, (f) => f.fat), count: foods.length };
  }
  const proteinGoalMet = (key) => { const g = D().settings.proteinGoal; return g > 0 && nutritionTotals(key).protein >= g; };
  const waterGoalMet = (key) => (D().water[key] || 0) >= (D().settings.waterGoal || 8);

  /* ---------- Recuperación ---------- */
  const recoveryOn = (key) => D().recovery.find((r) => r.date === key) || null;
  /**
   * Puntuación de recuperación (0–100) orientativa a partir de sueño, calidad, energía, estrés y agujetas.
   * No es un diagnóstico médico.
   */
  function recoveryScore(r) {
    if (!r) return null;
    const parts = [];
    if (r.sleep !== null && r.sleep !== undefined) parts.push([U.clamp((r.sleep - 4) / 4, 0, 1), 0.35]);
    if (r.sleepQuality) parts.push([(r.sleepQuality - 1) / 4, 0.15]);
    if (r.energy) parts.push([(r.energy - 1) / 4, 0.2]);
    if (r.stress) parts.push([1 - (r.stress - 1) / 4, 0.1]);
    const sore = Object.values(r.soreness || {});
    if (sore.length) parts.push([1 - Math.max(...sore) / 3 * 0.7 - (U.avg(sore) / 3) * 0.3, 0.2]);
    if (!parts.length) return null;
    const w = U.sum(parts, (p) => p[1]);
    return Math.round(U.sum(parts, (p) => p[0] * p[1]) / w * 100);
  }
  function recoveryAdvice(score) {
    if (score === null) return { label: "Sin datos", text: "Registra tu sueño y sensaciones para recibir una recomendación.", tone: "neutral" };
    if (score >= 75) return { label: "Listo para entrenar", text: "Buena recuperación. Puedes entrenar con intensidad según tu plan.", tone: "good" };
    if (score >= 50) return { label: "Entrena con control", text: "Recuperación moderada. Mantén la técnica y evita llegar al fallo en todas las series.", tone: "mid" };
    return { label: "Prioriza recuperar", text: "Recuperación baja. Considera reducir volumen, hacer movilidad o descansar hoy.", tone: "low" };
  }
  /** Días seguidos entrenando hasta hoy (para avisar de posible sobreentrenamiento). */
  function consecutiveTrainingDays() {
    let n = 0, key = U.today();
    if (!trainedOn(key)) key = U.addDays(key, -1);
    while (trainedOn(key) && n < 60) { n++; key = U.addDays(key, -1); }
    return n;
  }

  return {
    exercise, exerciseName, activeRoutine, routine, findDay, plannedDay, plannedTrainingDays, weeklyTarget,
    sessionsOn, trainedOn, setDone, sessionVolume, sessionSets, sessionsBetween, trainingDatesBetween, nextWorkout, lastPerformance, records, setsByMuscle,
    latestWeight, currentWeight, nutritionTotals, proteinGoalMet, waterGoalMet, recoveryOn, recoveryScore, recoveryAdvice, consecutiveTrainingDays
  };
})();
