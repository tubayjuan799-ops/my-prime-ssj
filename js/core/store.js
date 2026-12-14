/* =========================================================
   MY PRIME SSJ · Almacenamiento (LocalStorage)
   - Clave compatible con versiones anteriores: myPrimeSSJ_v1
   - Migración automática del formato V5 (schemaVersion 1) al V6 (2)
   - Copia de seguridad del formato antiguo antes de migrar
   - Validación al importar copias JSON
   ========================================================= */
PS.store = (() => {
  const U = PS.utils;
  const STORE_KEY = "myPrimeSSJ_v1";
  const LEGACY_BACKUP_KEY = "myPrimeSSJ_backup_v5";
  const SCHEMA_VERSION = 2;

  const MUSCLES = ["Pecho", "Espalda", "Hombros", "Bíceps", "Tríceps", "Antebrazos", "Cuádriceps", "Femorales", "Glúteos", "Pantorrillas", "Abdomen", "Movilidad", "Otro"];
  const EQUIPMENT = ["Mancuernas", "Barra", "Polea", "Máquina", "Peso corporal", "Banda", "Kettlebell", "Otro"];
  const GOALS = { hipertrofia: "Hipertrofia (ganar músculo)", recomposicion: "Recomposición corporal", definicion: "Definición", fuerza: "Fuerza" };
  const LEVELS = { principiante: "Principiante", intermedio: "Intermedio", avanzado: "Avanzado" };
  const FOCUS_AREAS = ["Espalda ancha", "Hombros redondos", "Pecho desarrollado", "Brazos desarrollados", "Piernas fuertes", "Abdomen definido"];
  const HABITS = ["Entrenar según mi planificación", "Cumplir mi alimentación del día", "Beber suficiente agua", "Dormir a una hora adecuada"];
  const NUTRITION_HABITS = ["Desayuno completo", "Almuerzo completo", "Cena completa", "Incluí fuentes de proteína", "Incluí frutas o verduras"];
  const MEALS = ["Desayuno", "Almuerzo", "Cena", "Snack", "Pre/Post entreno"];
  const SORENESS_GROUPS = ["Pecho", "Espalda", "Hombros", "Brazos", "Piernas", "Abdomen"];
  const MEASURES = [
    ["chest", "Pecho"], ["shoulders", "Hombros"], ["waist", "Cintura"], ["hips", "Cadera"],
    ["arm", "Brazo"], ["forearm", "Antebrazo"], ["thigh", "Muslo"], ["calf", "Pantorrilla"], ["neck", "Cuello"]
  ];

  /** Biblioteca inicial de ejercicios (referencia, no son resultados del usuario). */
  const SEED_EXERCISES = [
    ["Press de banca con barra", "Pecho", "Barra"], ["Press inclinado con mancuernas", "Pecho", "Mancuernas"], ["Press plano con mancuernas", "Pecho", "Mancuernas"],
    ["Aperturas con mancuernas", "Pecho", "Mancuernas"], ["Cruce de poleas", "Pecho", "Polea"], ["Fondos en paralelas", "Pecho", "Peso corporal"], ["Flexiones", "Pecho", "Peso corporal"],
    ["Dominadas", "Espalda", "Peso corporal"], ["Jalón al pecho", "Espalda", "Polea"], ["Remo con barra", "Espalda", "Barra"], ["Remo con mancuerna", "Espalda", "Mancuernas"],
    ["Remo en polea baja", "Espalda", "Polea"], ["Pullover con mancuerna", "Espalda", "Mancuernas"], ["Peso muerto", "Espalda", "Barra"],
    ["Press militar", "Hombros", "Barra"], ["Press de hombros con mancuernas", "Hombros", "Mancuernas"], ["Elevaciones laterales", "Hombros", "Mancuernas"],
    ["Pájaros con mancuernas", "Hombros", "Mancuernas"], ["Face pull", "Hombros", "Polea"],
    ["Curl de bíceps", "Bíceps", "Mancuernas"], ["Curl con barra", "Bíceps", "Barra"], ["Curl martillo", "Bíceps", "Mancuernas"], ["Curl inclinado", "Bíceps", "Mancuernas"],
    ["Extensión de tríceps", "Tríceps", "Mancuernas"], ["Press francés", "Tríceps", "Barra"], ["Extensión en polea", "Tríceps", "Polea"],
    ["Sentadilla con barra", "Cuádriceps", "Barra"], ["Sentadilla con mancuernas", "Cuádriceps", "Mancuernas"], ["Sentadilla búlgara", "Cuádriceps", "Mancuernas"],
    ["Sentadilla goblet", "Cuádriceps", "Mancuernas"], ["Prensa de piernas", "Cuádriceps", "Máquina"], ["Zancadas", "Cuádriceps", "Mancuernas"], ["Extensión de cuádriceps", "Cuádriceps", "Máquina"],
    ["Peso muerto rumano", "Femorales", "Mancuernas"], ["Curl femoral", "Femorales", "Máquina"], ["Curl femoral deslizante", "Femorales", "Peso corporal"],
    ["Hip thrust", "Glúteos", "Barra"], ["Elevación de pantorrillas", "Pantorrillas", "Mancuernas"],
    ["Plancha", "Abdomen", "Peso corporal"], ["Crunch en polea", "Abdomen", "Polea"], ["Elevación de piernas colgado", "Abdomen", "Peso corporal"], ["Rueda abdominal", "Abdomen", "Otro"],
    ["Caminata suave o movilidad", "Movilidad", "Peso corporal"], ["Movilidad de cadera y hombros", "Movilidad", "Peso corporal"]
  ];

  /** Plantillas de divisiones de entrenamiento: [nombre, enfoque, día semana, [[ejercicio, series, reps, descanso]]] */
  const TEMPLATES = {
    ppl_ul: {
      name: "Push / Pull / Legs + Torso / Pierna", split: "PPL + Torso/Pierna", days: [
        ["Empuje", "Pecho · Hombros · Tríceps", 0, [["Press inclinado con mancuernas", 4, "6–10", 120], ["Press plano con mancuernas", 3, "6–10", 120], ["Elevaciones laterales", 4, "12–15", 60], ["Press militar", 2, "6–10", 120], ["Extensión de tríceps", 3, "10–15", 75]]],
        ["Tirón", "Espalda · Bíceps · Deltoide posterior", 1, [["Dominadas", 4, "6–10", 120], ["Remo con barra", 3, "8–12", 120], ["Jalón al pecho", 3, "10–12", 90], ["Pájaros con mancuernas", 3, "12–15", 60], ["Curl de bíceps", 3, "8–12", 75]]],
        ["Piernas", "Cuádriceps · Femoral · Glúteos", 2, [["Sentadilla con barra", 4, "6–10", 150], ["Peso muerto rumano", 3, "8–12", 120], ["Prensa de piernas", 3, "10–12", 90], ["Curl femoral", 3, "10–15", 75], ["Elevación de pantorrillas", 4, "12–20", 60]]],
        ["Torso", "Tren superior completo", 4, [["Press inclinado con mancuernas", 3, "8–12", 120], ["Remo con mancuerna", 3, "8–12", 90], ["Elevaciones laterales", 3, "12–15", 60], ["Curl martillo", 2, "10–15", 60], ["Extensión en polea", 2, "10–15", 60]]],
        ["Pierna", "Tren inferior + abdomen", 5, [["Sentadilla búlgara", 3, "8–12", 90], ["Hip thrust", 3, "8–12", 90], ["Curl femoral", 3, "10–15", 75], ["Elevación de pantorrillas", 4, "12–20", 60], ["Elevación de piernas colgado", 3, "10–15", 60]]]
      ]
    },
    ppl: {
      name: "Push / Pull / Legs", split: "PPL", days: [
        ["Empuje", "Pecho · Hombros · Tríceps", 0, [["Press de banca con barra", 4, "6–10", 150], ["Press inclinado con mancuernas", 3, "8–12", 120], ["Press de hombros con mancuernas", 3, "8–12", 90], ["Elevaciones laterales", 4, "12–15", 60], ["Extensión en polea", 3, "10–15", 60]]],
        ["Tirón", "Espalda · Bíceps", 2, [["Dominadas", 4, "6–10", 120], ["Remo con barra", 3, "8–12", 120], ["Remo en polea baja", 3, "10–12", 90], ["Face pull", 3, "12–15", 60], ["Curl con barra", 3, "8–12", 75]]],
        ["Piernas", "Cuádriceps · Femoral · Glúteos · Pantorrillas", 4, [["Sentadilla con barra", 4, "6–10", 150], ["Peso muerto rumano", 3, "8–12", 120], ["Prensa de piernas", 3, "10–12", 90], ["Elevación de pantorrillas", 4, "12–20", 60], ["Plancha", 3, "30–60 s", 60]]]
      ]
    },
    upper_lower: {
      name: "Torso / Pierna", split: "Torso / Pierna", days: [
        ["Torso A", "Pecho · Espalda · Hombros", 0, [["Press de banca con barra", 4, "6–10", 150], ["Remo con barra", 4, "6–10", 120], ["Press militar", 3, "8–10", 120], ["Jalón al pecho", 3, "10–12", 90], ["Curl de bíceps", 2, "10–12", 60], ["Extensión de tríceps", 2, "10–12", 60]]],
        ["Pierna A", "Cuádriceps · Femoral", 1, [["Sentadilla con barra", 4, "6–10", 150], ["Peso muerto rumano", 3, "8–10", 120], ["Extensión de cuádriceps", 3, "12–15", 60], ["Elevación de pantorrillas", 4, "12–20", 60]]],
        ["Torso B", "Espalda · Hombros · Brazos", 3, [["Dominadas", 4, "6–10", 120], ["Press inclinado con mancuernas", 3, "8–12", 120], ["Elevaciones laterales", 4, "12–15", 60], ["Remo con mancuerna", 3, "10–12", 90], ["Curl martillo", 3, "10–12", 60], ["Press francés", 3, "10–12", 60]]],
        ["Pierna B", "Glúteos · Femoral · Abdomen", 4, [["Hip thrust", 4, "8–12", 90], ["Sentadilla búlgara", 3, "8–12", 90], ["Curl femoral", 3, "10–15", 75], ["Rueda abdominal", 3, "8–12", 60]]]
      ]
    },
    full_body: {
      name: "Cuerpo completo 3 días", split: "Full Body", days: [
        ["Full Body A", "Cuerpo completo", 0, [["Sentadilla con barra", 3, "6–10", 150], ["Press de banca con barra", 3, "6–10", 150], ["Remo con barra", 3, "8–12", 120], ["Elevaciones laterales", 3, "12–15", 60], ["Plancha", 3, "30–60 s", 60]]],
        ["Full Body B", "Cuerpo completo", 2, [["Peso muerto rumano", 3, "8–10", 120], ["Press militar", 3, "6–10", 120], ["Dominadas", 3, "6–10", 120], ["Curl de bíceps", 2, "10–12", 60], ["Extensión de tríceps", 2, "10–12", 60]]],
        ["Full Body C", "Cuerpo completo", 4, [["Sentadilla búlgara", 3, "8–12", 90], ["Press inclinado con mancuernas", 3, "8–12", 120], ["Remo con mancuerna", 3, "8–12", 90], ["Hip thrust", 3, "8–12", 90], ["Elevación de pantorrillas", 3, "12–20", 60]]]
      ]
    },
    custom: { name: "Mi rutina personalizada", split: "Personalizada", days: [["Día 1", "Define el enfoque", 0, []]] }
  };

  /** Rutina de la V5 (usada solo para migrar datos antiguos). */
  const LEGACY_DAYS = [
    ["Empuje", "Pecho · Hombros · Tríceps"], ["Tirón", "Espalda · Bíceps · Deltoide posterior"], ["Piernas", "Cuádriceps · Femoral · Glúteos · Pantorrillas"],
    ["Recuperación", "Descanso y recuperación"], ["Tren superior", "Tren superior completo"], ["Tren inferior", "Piernas completas"], ["Descanso", "Descanso y evaluación semanal"]
  ];
  const LEGACY_ITEMS = [
    [["Press inclinado con mancuernas", "4 × 6–10"], ["Press plano con mancuernas", "3 × 6–10"], ["Aperturas con mancuernas", "2 × 10–15"], ["Press militar", "2 × 6–10"], ["Elevaciones laterales", "4 × 12–15"], ["Extensión de tríceps", "3 × 10–15"]],
    [["Remo con barra", "4 × 6–10"], ["Remo con mancuerna", "3 × 8–12"], ["Pullover con mancuerna", "3 × 10–15"], ["Pájaros con mancuernas", "3 × 12–15"], ["Curl de bíceps", "3 × 8–12"], ["Curl martillo", "2 × 10–15"]],
    [["Sentadilla con mancuernas", "4 × 8–12"], ["Peso muerto rumano", "3 × 8–12"], ["Zancadas", "3 × 10–12"], ["Hip thrust", "3 × 8–12"], ["Elevación de pantorrillas", "4 × 12–20"]],
    [["Caminata suave o movilidad", "Opcional"], ["Movilidad de cadera y hombros", "5–10 min"]],
    [["Press inclinado", "3 × 8–12"], ["Remo con barra", "3 × 8–12"], ["Press militar", "2 × 8–12"], ["Elevaciones laterales", "3 × 12–15"], ["Curl de bíceps", "2 × 10–15"], ["Extensión de tríceps", "2 × 10–15"]],
    [["Sentadilla búlgara", "3 × 8–12"], ["Peso muerto rumano", "3 × 8–12"], ["Sentadilla goblet", "3 × 10–15"], ["Curl femoral deslizante", "3 × 10–15"], ["Elevación de pantorrillas", "4 × 12–20"]],
    [["Recuperación y revisión semanal", "—"]]
  ];

  /** Deduce el grupo muscular a partir del nombre (para ejercicios migrados o importados). */
  function guessMuscle(name) {
    const n = U.normName(name);
    const rules = [
      [/femoral|rumano/, "Femorales"], [/pantorrill|gemelo/, "Pantorrillas"], [/hip thrust|glute|patada/, "Glúteos"],
      [/sentadilla|zancada|prensa|cuadricep|estocada/, "Cuádriceps"], [/tricep|frances|fondos en banco/, "Tríceps"],
      [/curl|bicep/, "Bíceps"], [/lateral|militar|hombro|pajaro|face pull|posterior|arnold/, "Hombros"],
      [/remo|jalon|dominada|pullover|peso muerto|espalda/, "Espalda"], [/press|apertura|cruce|pecho|flexion|fondos/, "Pecho"],
      [/plancha|crunch|abdom|rueda|piernas colgado/, "Abdomen"], [/movilidad|caminata|estiramiento|recuperacion/, "Movilidad"]
    ];
    const hit = rules.find(([re]) => re.test(n));
    return hit ? hit[1] : "Otro";
  }

  function emptyData() {
    return {
      schemaVersion: SCHEMA_VERSION,
      createdAt: new Date().toISOString(),
      updatedAt: null,
      profile: {
        name: "", age: null, height: null, weight: null, sex: "", goal: "hipertrofia", experience: "principiante",
        weeklyTarget: 5, focusAreas: [...FOCUS_AREAS], goalText: "Físico estético y musculoso: espalda ancha, hombros redondos, pecho y brazos desarrollados, piernas fuertes y abdomen definido."
      },
      settings: { restDefault: 90, sound: true, vibration: true, waterGoal: 8, glassMl: 250, kcalGoal: null, proteinGoal: null, carbsGoal: null, fatGoal: null, reduceMotion: false },
      exercises: [], routines: [], activeRoutineId: null,
      sessions: [], activeWorkout: null,
      weights: [], measurements: [], lifts: [],
      habits: {}, water: {}, nutrition: {}, foods: {}, favoriteFoods: [],
      recovery: []
    };
  }

  /* ---------- Biblioteca de ejercicios ---------- */
  function findExerciseByName(d, name) { const k = U.normName(name); return d.exercises.find((e) => U.normName(e.name) === k); }
  function ensureExercise(d, name, muscle, equipment = "Otro") {
    const existing = findExerciseByName(d, name);
    if (existing) return existing;
    const ex = { id: U.uid("ex"), name: String(name).trim(), muscle: muscle || guessMuscle(name), equipment, notes: "" };
    d.exercises.push(ex);
    return ex;
  }
  function seedLibrary(d) { SEED_EXERCISES.forEach(([n, m, e]) => ensureExercise(d, n, m, e)); }

  function routineFromTemplate(d, key) {
    const t = TEMPLATES[key] || TEMPLATES.custom;
    return {
      id: U.uid("rt"), name: t.name, split: t.split, createdAt: new Date().toISOString(),
      days: t.days.map(([name, focus, weekday, items]) => ({
        id: U.uid("day"), name, focus, weekday, type: "train",
        exercises: items.map(([exName, sets, reps, rest]) => ({ id: U.uid("it"), exerciseId: ensureExercise(d, exName).id, sets, reps, rest }))
      }))
    };
  }

  /* ---------- Migración V5 → V6 ---------- */
  function migrateV1(old) {
    const d = emptyData();
    seedLibrary(d);
    const plan = Array.isArray(old.routinePlan) && old.routinePlan.length === 7 ? old.routinePlan : null;
    const routine = { id: U.uid("rt"), name: "Mi rutina (importada de V5)", split: "PPL + Tren superior / inferior", createdAt: new Date().toISOString(), days: [] };
    const itemMap = {}; // id antiguo → id de biblioteca
    LEGACY_DAYS.forEach(([name, focus], i) => {
      const oldExercises = plan ? (plan[i]?.exercises || []) : LEGACY_ITEMS[i].map((it, j) => ({
        id: `default-${i}-${j}`, name: it[0], sets: Number((it[1].match(/^\d+/) || [3])[0]), reps: it[1].includes("×") ? it[1].split("×")[1].trim() : "—", rest: 90
      }));
      const isRest = i === 3 || i === 6;
      const day = { id: U.uid("day"), name, focus, weekday: i, type: isRest ? "rest" : "train", exercises: [] };
      oldExercises.forEach((ex) => {
        if (!ex || !ex.name) return;
        const lib = ensureExercise(d, ex.name);
        itemMap[ex.id] = lib.id;
        day.exercises.push({ id: U.uid("it"), exerciseId: lib.id, sets: U.clamp(Number(ex.sets) || 3, 1, 10), reps: String(ex.reps || "8–12"), rest: U.clamp(Number(ex.rest) || 90, 0, 600) });
      });
      routine.days.push(day);
    });
    d.routines.push(routine);
    d.activeRoutineId = routine.id;

    // Sesiones guardadas
    const seen = new Set();
    (Array.isArray(old.sessionLogs) ? old.sessionLogs : []).forEach((s) => {
      if (!s || !U.isDateKey(s.date)) return;
      const key = `${s.date}:${s.day}`;
      if (seen.has(key)) return;
      seen.add(key);
      const day = routine.days[s.day];
      d.sessions.push({
        id: U.uid("ses"), date: s.date, routineId: routine.id, dayId: day?.id || null, dayName: LEGACY_DAYS[s.day]?.[0] || "Entrenamiento",
        startedAt: null, endedAt: null, duration: null, notes: "", migrated: true,
        exercises: (s.exercises || []).map((ex) => {
          const lib = ensureExercise(d, ex.name || "Ejercicio");
          return {
            exerciseId: itemMap[ex.exerciseId] || lib.id, name: ex.name || lib.name, muscle: lib.muscle, targetReps: ex.targetReps || "", rest: Number(ex.rest) || 90,
            sets: (ex.sets || []).map((st) => ({ weight: Number(st.weight) || 0, reps: Number(st.reps) || 0, done: (Number(st.weight) || 0) > 0 || (Number(st.reps) || 0) > 0 }))
          };
        })
      });
    });
    // Entrenamientos marcados sin detalle de series
    (Array.isArray(old.workouts) ? old.workouts : []).forEach((k) => {
      const [date, idx] = String(k).split(":");
      if (!U.isDateKey(date) || seen.has(`${date}:${idx}`)) return;
      seen.add(`${date}:${idx}`);
      d.sessions.push({ id: U.uid("ses"), date, routineId: routine.id, dayId: routine.days[idx]?.id || null, dayName: LEGACY_DAYS[idx]?.[0] || "Entrenamiento", startedAt: null, endedAt: null, duration: null, notes: "Sesión registrada en V5 sin detalle de series.", migrated: true, exercises: [] });
    });

    d.weights = Array.isArray(old.weights) ? old.weights : [];
    d.lifts = Array.isArray(old.lifts) ? old.lifts : [];
    d.measurements = Array.isArray(old.measurements) ? old.measurements : [];
    d.habits = old.habits && typeof old.habits === "object" ? old.habits : {};
    d.water = old.water && typeof old.water === "object" ? old.water : {};
    d.nutrition = old.nutrition && typeof old.nutrition === "object" ? old.nutrition : {};
    // Sueño → Recuperación (el más reciente de cada fecha)
    (Array.isArray(old.sleep) ? old.sleep : []).forEach((s) => {
      if (!s || !U.isDateKey(s.date) || d.recovery.some((r) => r.date === s.date)) return;
      d.recovery.push({ date: s.date, sleep: Number(s.hours) || 0, sleepQuality: null, energy: null, stress: null, soreness: {}, notes: "" });
    });
    return d;
  }

  /* ---------- Saneamiento (carga e importación) ---------- */
  const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
  const arr = (v) => (Array.isArray(v) ? v : []);
  const posOrNull = (v, max = 1e6) => { const n = Number(v); return Number.isFinite(n) && n > 0 && n <= max ? n : null; };
  const dedupeByDate = (list, keepFirst) => {
    const map = new Map();
    list.forEach((x) => { if (!map.has(x.date) || !keepFirst) map.set(x.date, x); });
    return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
  };
  const cleanDayMap = (m, fn) => Object.fromEntries(Object.entries(obj(m)).filter(([k]) => U.isDateKey(k)).map(([k, v]) => [k, fn(v)]));

  function sanitize(raw) {
    const base = emptyData();
    const d = { ...base, ...obj(raw) };
    d.schemaVersion = SCHEMA_VERSION;
    d.profile = { ...base.profile, ...obj(raw.profile) };
    d.profile.focusAreas = arr(d.profile.focusAreas).filter((x) => typeof x === "string");
    d.settings = { ...base.settings, ...obj(raw.settings) };
    d.exercises = arr(d.exercises).filter((e) => e && e.id && e.name).map((e) => ({ id: String(e.id), name: String(e.name).slice(0, 80), muscle: MUSCLES.includes(e.muscle) ? e.muscle : guessMuscle(e.name), equipment: e.equipment || "Otro", notes: String(e.notes || "").slice(0, 300) }));
    d.routines = arr(d.routines).filter((r) => r && r.id).map((r) => ({
      id: String(r.id), name: String(r.name || "Rutina").slice(0, 60), split: String(r.split || "Personalizada"), createdAt: r.createdAt || null,
      days: arr(r.days).filter((day) => day && day.id).map((day) => ({
        id: String(day.id), name: String(day.name || "Día").slice(0, 40), focus: String(day.focus || "").slice(0, 80),
        weekday: Number.isInteger(day.weekday) && day.weekday >= 0 && day.weekday <= 6 ? day.weekday : null,
        type: day.type === "rest" ? "rest" : "train",
        exercises: arr(day.exercises).filter((it) => it && it.exerciseId).map((it) => ({ id: String(it.id || U.uid("it")), exerciseId: String(it.exerciseId), sets: U.clamp(Number(it.sets) || 3, 1, 10), reps: String(it.reps || "8–12").slice(0, 20), rest: U.clamp(Number(it.rest) || 0, 0, 600) }))
      }))
    }));
    if (!d.routines.some((r) => r.id === d.activeRoutineId)) d.activeRoutineId = d.routines[0]?.id || null;
    d.sessions = arr(d.sessions).filter((s) => s && U.isDateKey(s.date)).map((s) => ({
      ...s, id: String(s.id || U.uid("ses")),
      exercises: arr(s.exercises).map((ex) => ({ ...ex, name: String(ex.name || "Ejercicio"), sets: arr(ex.sets).map((st) => ({ weight: Number(st.weight) || 0, reps: Number(st.reps) || 0, done: !!st.done })) }))
    })).sort((a, b) => b.date.localeCompare(a.date) || String(b.endedAt || "").localeCompare(String(a.endedAt || "")));
    d.activeWorkout = raw.activeWorkout && U.isDateKey(raw.activeWorkout.date) ? raw.activeWorkout : null;
    d.weights = dedupeByDate(arr(d.weights).filter((w) => w && U.isDateKey(w.date) && posOrNull(w.value, 500)).map((w) => ({ date: w.date, value: Number(w.value) })), false);
    d.measurements = dedupeByDate(arr(d.measurements).filter((m) => m && U.isDateKey(m.date)).map((m) => {
      const out = { date: m.date };
      MEASURES.forEach(([k]) => { out[k] = posOrNull(m[k], 300); });
      return out;
    }).filter((m) => MEASURES.some(([k]) => m[k] !== null)), true);
    d.lifts = arr(d.lifts).filter((l) => l && l.name && U.isDateKey(l.date)).map((l) => ({ id: l.id || U.uid("pr"), name: String(l.name).slice(0, 80), weight: Number(l.weight) || 0, reps: Number(l.reps) || 0, date: l.date }));
    d.habits = cleanDayMap(d.habits, (v) => [...new Set(arr(v).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n < HABITS.length))]);
    d.nutrition = cleanDayMap(d.nutrition, (v) => [...new Set(arr(v).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n < NUTRITION_HABITS.length))]);
    d.water = cleanDayMap(d.water, (v) => U.clamp(Number(v) || 0, 0, 30));
    d.foods = cleanDayMap(d.foods, (v) => arr(v).filter((f) => f && f.name).map((f) => ({ id: f.id || U.uid("food"), name: String(f.name).slice(0, 60), meal: MEALS.includes(f.meal) ? f.meal : "Snack", kcal: Number(f.kcal) || 0, protein: Number(f.protein) || 0, carbs: Number(f.carbs) || 0, fat: Number(f.fat) || 0 })));
    d.favoriteFoods = arr(d.favoriteFoods).filter((f) => f && f.name);
    d.recovery = dedupeByDate(arr(d.recovery).filter((r) => r && U.isDateKey(r.date)).map((r) => ({
      date: r.date, sleep: r.sleep === null || r.sleep === undefined || r.sleep === "" ? null : U.clamp(Number(r.sleep) || 0, 0, 24),
      sleepQuality: posOrNull(r.sleepQuality, 5), energy: posOrNull(r.energy, 5), stress: posOrNull(r.stress, 5),
      soreness: Object.fromEntries(Object.entries(obj(r.soreness)).map(([k, v]) => [k, U.clamp(Number(v) || 0, 0, 3)])), notes: String(r.notes || "").slice(0, 300)
    })), false);
    if (!d.exercises.length) seedLibrary(d);
    return d;
  }

  /** Acepta datos V5 (sin schemaVersion) o V6. Devuelve datos normalizados. */
  function normalize(raw) {
    if (!raw || typeof raw !== "object") throw new Error("El archivo no contiene datos válidos.");
    const looksLegacy = !raw.schemaVersion && ("routinePlan" in raw || "workouts" in raw || "sessionLogs" in raw || "sleep" in raw);
    return sanitize(looksLegacy ? migrateV1(raw) : raw);
  }

  /* ---------- Persistencia ---------- */
  let data;
  let lastSavedAt = null;
  const listeners = new Set();
  let firstRun = false;
  let migrated = false;

  function load() {
    let raw = null;
    try { raw = localStorage.getItem(STORE_KEY); } catch (e) { console.warn("LocalStorage no disponible", e); }
    if (!raw) {
      firstRun = true;
      data = emptyData();
      seedLibrary(data);
      data.routines.push(routineFromTemplate(data, "ppl_ul"));
      data.activeRoutineId = data.routines[0].id;
      persist();
      return data;
    }
    try {
      const parsed = JSON.parse(raw);
      if (!parsed.schemaVersion) {
        // Guarda una copia exacta del formato V5 antes de transformarlo.
        if (!localStorage.getItem(LEGACY_BACKUP_KEY)) localStorage.setItem(LEGACY_BACKUP_KEY, raw);
        migrated = true;
      }
      data = normalize(parsed);
      persist();
    } catch (e) {
      console.error("No se pudieron leer los datos guardados", e);
      try { localStorage.setItem(`${STORE_KEY}_corrupt_${Date.now()}`, raw); } catch { /* sin espacio */ }
      data = emptyData();
      seedLibrary(data);
    }
    return data;
  }

  function persist() {
    try {
      data.updatedAt = new Date().toISOString();
      localStorage.setItem(STORE_KEY, JSON.stringify(data));
      lastSavedAt = new Date();
      return true;
    } catch (e) {
      console.error(e);
      PS.ui?.toast?.("No se pudo guardar: el almacenamiento del navegador está lleno o bloqueado.", "error");
      return false;
    }
  }

  /** Aplica un cambio, guarda y notifica a la interfaz. */
  function update(mutator, { silent = false } = {}) {
    mutator(data);
    const ok = persist();
    if (!silent) listeners.forEach((fn) => fn(data));
    return ok;
  }

  return {
    STORE_KEY, LEGACY_BACKUP_KEY, MUSCLES, EQUIPMENT, GOALS, LEVELS, FOCUS_AREAS, HABITS, NUTRITION_HABITS, MEALS, SORENESS_GROUPS, MEASURES, TEMPLATES,
    load, update, normalize, emptyData, guessMuscle, ensureExercise, routineFromTemplate, seedLibrary,
    get data() { return data; },
    set data(v) { data = v; },
    persist,
    on: (fn) => listeners.add(fn),
    emit: () => listeners.forEach((fn) => fn(data)),
    get lastSavedAt() { return lastSavedAt; },
    get firstRun() { return firstRun; },
    get migrated() { return migrated; },
    hasLegacyBackup: () => { try { return !!localStorage.getItem(LEGACY_BACKUP_KEY); } catch { return false; } },
    sizeBytes: () => { try { return new Blob([localStorage.getItem(STORE_KEY) || ""]).size; } catch { return 0; } }
  };
})();
