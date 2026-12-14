/* =========================================================
   MY PRIME SSJ · Utilidades generales
   Funciones puras reutilizadas por todos los módulos.
   ========================================================= */
window.PS = window.PS || {};

PS.utils = (() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /** Escapa texto para insertarlo de forma segura en HTML. */
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));

  const uid = (prefix = "id") => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

  /** Fecha local en formato AAAA-MM-DD (no UTC, evita desfases de zona horaria). */
  const dateKey = (d = new Date()) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  };
  const parseKey = (key) => {
    const [y, m, d] = String(key).split("-").map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  };
  const isDateKey = (key) => /^\d{4}-\d{2}-\d{2}$/.test(String(key)) && !Number.isNaN(parseKey(key).getTime());
  const today = () => dateKey();
  const addDays = (key, n) => { const d = parseKey(key); d.setDate(d.getDate() + n); return dateKey(d); };
  /** Índice del día de la semana empezando en lunes (0 = lunes … 6 = domingo). */
  const weekdayIndex = (key) => (parseKey(key).getDay() + 6) % 7;
  const weekStart = (key = today()) => addDays(key, -weekdayIndex(key));
  const daysBetween = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 86400000);
  const range = (n) => Array.from({ length: n }, (_, i) => i);

  const WEEKDAYS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
  const WEEKDAYS_SHORT = ["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"];

  const fmtDate = (key, opts = { day: "numeric", month: "short" }) => {
    if (!isDateKey(key)) return "—";
    return new Intl.DateTimeFormat("es", opts).format(parseKey(key));
  };
  const fmtLongDate = (key) => fmtDate(key, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const fmtNum = (n, dec = 0) => {
    if (n === null || n === undefined || Number.isNaN(Number(n))) return "—";
    return Number(n).toLocaleString("es", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  };
  /** Número con decimales solo si hacen falta (72 → "72", 72.5 → "72,5"). */
  const fmtSmart = (n, maxDec = 1) => {
    if (n === null || n === undefined || Number.isNaN(Number(n))) return "—";
    return Number(n).toLocaleString("es", { maximumFractionDigits: maxDec });
  };
  const fmtDuration = (sec) => {
    sec = Math.max(0, Math.round(sec || 0));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const sum = (arr, fn = (x) => x) => arr.reduce((t, x) => t + (Number(fn(x)) || 0), 0);
  const avg = (arr) => (arr.length ? sum(arr) / arr.length : null);
  const normName = (s) => String(s || "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");

  /** Convierte un valor de formulario en número validado o null. */
  const num = (value, { min = -Infinity, max = Infinity, integer = false } = {}) => {
    if (value === "" || value === null || value === undefined) return null;
    const n = Number(String(value).replace(",", "."));
    if (!Number.isFinite(n) || n < min || n > max) return NaN;
    if (integer && !Number.isInteger(n)) return NaN;
    return n;
  };

  const debounce = (fn, ms = 200) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

  /** Fuerza estimada a 1 repetición (fórmula de Epley). Solo orientativa. */
  const e1rm = (weight, reps) => (weight > 0 && reps > 0 ? (reps === 1 ? weight : weight * (1 + reps / 30)) : 0);

  return {
    $, $$, esc, uid, dateKey, parseKey, isDateKey, today, addDays, weekdayIndex, weekStart, daysBetween, range,
    WEEKDAYS, WEEKDAYS_SHORT, fmtDate, fmtLongDate, fmtNum, fmtSmart, fmtDuration, clamp, sum, avg, normName, num, debounce, e1rm
  };
})();
