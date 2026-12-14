/* =========================================================
   MY PRIME SSJ · Gamificación (XP, niveles, rangos, misiones, logros)
   La experiencia se CALCULA desde el historial real, no se guarda:
   - Marcar/desmarcar repetidamente no genera XP extra.
   - Máximo 1 sesión con XP por día y 6 por semana (el descanso también cuenta).
   ========================================================= */
PS.game = (() => {
  const U = PS.utils, Dm = PS.domain;
  const D = () => PS.store.data;
  const LEVEL_XP = 250;

  const XP = { session: 50, habit: 10, weight: 15, measure: 25, recovery: 10, food: 10, protein: 10, water: 5, perfectDay: 25, weekly: 100 };

  const RANKS = [
    { name: "INICIADO", min: 1, aura: "#9b8f91", text: "El primer paso ya está dado." },
    { name: "DISCIPLINADO", min: 4, aura: "#d8d0d0", text: "La constancia empieza a formar tu carácter." },
    { name: "GUERRERO", min: 7, aura: "#ff6b3d", text: "Tu esfuerzo se convierte en fuerza." },
    { name: "ÉLITE", min: 10, aura: "#ff3a4f", text: "La disciplina ya es parte de tu identidad." },
    { name: "SSJ", min: 13, aura: "#ffc53d", text: "Has superado tu límite anterior." },
    { name: "SSJ2", min: 16, aura: "#ffd86b", text: "Una nueva etapa de determinación." },
    { name: "SSJ GOD", min: 19, aura: "#ff2d55", text: "Control, paciencia y evolución." },
    { name: "SSJ BLUE", min: 22, aura: "#3dc8ff", text: "Tu progreso refleja años de constancia." },
    { name: "ULTRA INSTINTO", min: 25, aura: "#e8ecff", text: "Tu máximo nivel de dominio personal." }
  ];

  /* ---------- Misiones diarias ---------- */
  function dailyMissions(key = U.today()) {
    const d = D();
    const planned = Dm.plannedDay(key);
    const trained = Dm.trainedOn(key);
    const rec = Dm.recoveryOn(key);
    const habitsDone = (d.habits[key] || []).length;
    const pGoal = d.settings.proteinGoal;
    const list = [];
    if (planned) list.push({ id: "train", icon: "dumbbell", name: `Entrenar: ${planned.name}`, done: trained, xp: XP.session });
    else list.push({ id: "rest", icon: "moon", name: "Día de descanso: recupera y registra cómo te sientes", done: !!rec, xp: XP.recovery });
    list.push({ id: "recovery", icon: "heart", name: "Registrar sueño y recuperación", done: !!rec, xp: XP.recovery });
    list.push({ id: "water", icon: "drop", name: `Beber ${d.settings.waterGoal} vasos de agua`, done: Dm.waterGoalMet(key), xp: XP.water });
    if (pGoal > 0) list.push({ id: "protein", icon: "food", name: `Alcanzar ${pGoal} g de proteína`, done: Dm.proteinGoalMet(key), xp: XP.protein });
    else list.push({ id: "food", icon: "food", name: "Registrar tus comidas del día", done: (d.foods[key] || []).length > 0, xp: XP.food });
    list.push({ id: "habits", icon: "check", name: `Completar los ${PS.store.HABITS.length} hábitos diarios`, done: habitsDone >= PS.store.HABITS.length, xp: XP.habit * PS.store.HABITS.length });
    // Evita que el día de descanso cuente dos veces la misma acción
    if (!planned) list.splice(1, 1);
    return list;
  }

  /* ---------- Misiones semanales ---------- */
  function weeklyMissions(start = U.weekStart()) {
    const d = D();
    const end = U.addDays(start, 6);
    const days = U.range(7).map((i) => U.addDays(start, i));
    const trainDays = Dm.trainingDatesBetween(start, end).size;
    const target = Dm.weeklyTarget();
    const finished = end < U.today();
    const sleepNights = days.filter((k) => (Dm.recoveryOn(k)?.sleep || 0) >= 7).length;
    const pGoal = d.settings.proteinGoal;
    const nutritionDays = days.filter((k) => (pGoal > 0 ? Dm.proteinGoalMet(k) : (d.foods[k] || []).length > 0)).length;
    const weighed = d.weights.some((w) => w.date >= start && w.date <= end);
    const restOk = trainDays <= 6;
    return [
      { id: "freq", icon: "dumbbell", name: `Completar ${target} entrenamientos`, detail: "Según tu frecuencia objetivo", value: Math.min(trainDays, target), target, done: trainDays >= target, xp: XP.weekly },
      { id: "rest", icon: "moon", name: "Respetar al menos 1 día de descanso", detail: "Crecer también requiere recuperar", value: restOk ? (finished || trainDays < 7 ? 1 : 0) : 0, target: 1, done: finished ? restOk && trainDays > 0 : false, pending: !finished && restOk, failed: !restOk, xp: XP.weekly / 2 },
      { id: "sleep", icon: "heart", name: "Dormir 7 h o más en 4 noches", detail: "Registrado en Recuperación", value: Math.min(sleepNights, 4), target: 4, done: sleepNights >= 4, xp: XP.weekly },
      { id: "nutrition", icon: "food", name: pGoal > 0 ? "Alcanzar tu proteína 4 días" : "Registrar tus comidas 4 días", detail: "Nutrición para la hipertrofia", value: Math.min(nutritionDays, 4), target: 4, done: nutritionDays >= 4, xp: XP.weekly },
      { id: "weigh", icon: "scale", name: "Registrar tu peso corporal", detail: "Una vez por semana es suficiente", value: weighed ? 1 : 0, target: 1, done: weighed, xp: XP.weekly / 2 }
    ];
  }

  /** Conjunto de días con alguna actividad registrada (para la racha). */
  function activeDays() {
    const d = D();
    const set = new Set();
    d.sessions.forEach((s) => set.add(s.date));
    Object.entries(d.habits).forEach(([k, v]) => v.length && set.add(k));
    d.recovery.forEach((r) => set.add(r.date));
    Object.entries(d.foods).forEach(([k, v]) => v.length && set.add(k));
    return set;
  }

  function streaks(set) {
    let current = 0, key = U.today();
    if (!set.has(key)) key = U.addDays(key, -1);
    while (set.has(key) && current < 3650) { current++; key = U.addDays(key, -1); }
    const sorted = [...set].sort();
    let best = 0, run = 0, prev = null;
    sorted.forEach((k) => { run = prev && U.daysBetween(prev, k) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = k; });
    return { current, best: Math.max(best, current) };
  }

  /** Cálculo completo de experiencia desde el historial. */
  function compute() {
    const d = D();
    const breakdown = { sesiones: 0, hábitos: 0, cuerpo: 0, recuperación: 0, nutrición: 0, "días perfectos": 0, "misiones semanales": 0 };
    // Sesiones: 1 por día, máx. 6 por semana
    const byWeek = {};
    [...new Set(d.sessions.map((s) => s.date))].sort().forEach((k) => {
      const w = U.weekStart(k);
      byWeek[w] = (byWeek[w] || 0) + 1;
      if (byWeek[w] <= 6) breakdown.sesiones += XP.session;
    });
    breakdown["hábitos"] = U.sum(Object.values(d.habits), (v) => v.length) * XP.habit;
    const weighWeeks = new Set(d.weights.map((w) => U.weekStart(w.date)));
    const measureWeeks = new Set(d.measurements.map((m) => U.weekStart(m.date)));
    breakdown.cuerpo = weighWeeks.size * XP.weight + measureWeeks.size * XP.measure;
    breakdown["recuperación"] = d.recovery.length * XP.recovery;
    Object.entries(d.foods).forEach(([k, v]) => { if (v.length) breakdown["nutrición"] += XP.food + (Dm.proteinGoalMet(k) ? XP.protein : 0); });
    Object.keys(d.water).forEach((k) => { if (Dm.waterGoalMet(k)) breakdown["nutrición"] += XP.water; });

    const days = activeDays();
    let perfect = 0;
    days.forEach((k) => { if (k <= U.today() && dailyMissions(k).every((m) => m.done)) perfect++; });
    breakdown["días perfectos"] = perfect * XP.perfectDay;

    let weeklyDone = 0;
    const weeks = new Set([...days].map((k) => U.weekStart(k)));
    weeks.forEach((w) => weeklyMissions(w).forEach((m) => { if (m.done) { breakdown["misiones semanales"] += m.xp; weeklyDone++; } }));

    const totalXp = U.sum(Object.values(breakdown));
    const level = Math.floor(totalXp / LEVEL_XP) + 1;
    const levelXp = totalXp % LEVEL_XP;
    const rank = [...RANKS].reverse().find((r) => level >= r.min) || RANKS[0];
    const nextRank = RANKS.find((r) => r.min > level) || null;
    const st = streaks(days);
    return { totalXp, level, levelXp, levelSize: LEVEL_XP, rank, nextRank, streak: st.current, bestStreak: st.best, breakdown, perfectDays: perfect, weeklyDone, activeDays: days };
  }

  /* ---------- Logros ---------- */
  function achievements(g = compute()) {
    const d = D();
    const sessions = new Set(d.sessions.map((s) => s.date)).size;
    const maxVolume = Math.max(0, ...d.sessions.map(Dm.sessionVolume));
    const prCount = Dm.records().length;
    const recoveryLogs = d.recovery.length;
    const proteinDays = Object.keys(d.foods).filter((k) => Dm.proteinGoalMet(k)).length;
    const waterDays = Object.keys(d.water).filter((k) => Dm.waterGoalMet(k)).length;
    const customRoutines = d.routines.length;
    const profileDone = !!(d.profile.name && d.profile.age && d.profile.height);
    const freqWeeks = [...new Set(d.sessions.map((s) => U.weekStart(s.date)))].filter((w) => Dm.trainingDatesBetween(w, U.addDays(w, 6)).size >= Dm.weeklyTarget()).length;
    const A = (id, icon, name, desc, value, target) => ({ id, icon, name, desc, value: Math.min(value, target), target, unlocked: value >= target });
    return [
      A("first", "dumbbell", "Primer paso", "Completa tu primer entrenamiento", sessions, 1),
      A("s10", "dumbbell", "Constancia", "Completa 10 entrenamientos", sessions, 10),
      A("s25", "fire", "Hábito de acero", "Completa 25 entrenamientos", sessions, 25),
      A("s50", "fire", "Guerrero del gimnasio", "Completa 50 entrenamientos", sessions, 50),
      A("s100", "crown", "Centenario", "Completa 100 entrenamientos", sessions, 100),
      A("streak7", "bolt", "Semana sin fallar", "Racha de 7 días activos", g.bestStreak, 7),
      A("streak30", "bolt", "Mes de disciplina", "Racha de 30 días activos", g.bestStreak, 30),
      A("freq4", "calendar", "Planificación cumplida", "Cumple tu frecuencia semanal 4 semanas", freqWeeks, 4),
      A("ton", "trophy", "Tonelada", "Mueve 5.000 kg de volumen en una sesión", maxVolume, 5000),
      A("pr10", "trophy", "Coleccionista de récords", "Registra récords en 10 ejercicios", prCount, 10),
      A("weigh", "scale", "Punto de partida", "Registra tu peso corporal", d.weights.length, 1),
      A("measure", "ruler", "Bajo la cinta", "Registra medidas en 4 fechas distintas", d.measurements.length, 4),
      A("rec14", "moon", "Maestro del descanso", "Registra tu recuperación 14 días", recoveryLogs, 14),
      A("prot7", "food", "Combustible de hipertrofia", "Alcanza tu proteína 7 días", proteinDays, 7),
      A("water7", "drop", "Hidratación total", "Cumple tu meta de agua 7 días", waterDays, 7),
      A("perfect", "star", "Día perfecto", "Completa todas las misiones de un día", g.perfectDays, 1),
      A("routine2", "list", "Arquitecto", "Crea una segunda rutina personalizada", customRoutines, 2),
      A("profile", "user", "Identidad Prime", "Completa tu perfil (nombre, edad y estatura)", profileDone ? 1 : 0, 1),
      A("lvl5", "star", "Despertar", "Alcanza el nivel 5", g.level, 5),
      A("ssj", "aura", "Super Saiyan", "Alcanza el rango SSJ (nivel 13)", g.level, 13)
    ];
  }

  return { compute, dailyMissions, weeklyMissions, achievements, RANKS, LEVEL_XP, XP };
})();
