/* =========================================================
   MÓDULO · CONFIGURACIÓN
   Preferencias, copias de seguridad JSON (exportar / importar),
   estado del almacenamiento y borrado de datos.
   ========================================================= */
PS.pages = PS.pages || {};
PS.pages.configuracion = (() => {
  const U = PS.utils, UI = PS.ui, S = PS.store;
  const D = () => S.data;
  const AUTO_BACKUP_KEY = "myPrimeSSJ_autobackup";

  function counts(d) {
    return [
      ["Sesiones", d.sessions.length], ["Rutinas", d.routines.length], ["Ejercicios", d.exercises.length],
      ["Registros de peso", d.weights.length], ["Medidas", d.measurements.length], ["Récords manuales", d.lifts.length],
      ["Días con comidas", Object.keys(d.foods).length], ["Registros de recuperación", d.recovery.length], ["Días con hábitos", Object.keys(d.habits).length]
    ];
  }

  function render(view) {
    const s = D().settings;
    const hasAuto = !!localStorage.getItem(AUTO_BACKUP_KEY);
    view.innerHTML = `
      <div class="page-head"><div><span class="eyebrow red">DATOS Y PREFERENCIAS</span><h1>Configu<span>ración.</span></h1><p>Ajusta la plataforma y protege tu progreso con copias de seguridad.</p></div></div>
      <section class="grid g-2">
        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">PREFERENCIAS</span><h3>Entrenamiento y avisos</h3></div></div>
          <form id="prefForm" class="form-body" novalidate>
            <div class="form-grid g3">
              <label class="field"><span>Descanso por defecto (s)</span><input name="restDefault" type="number" min="15" max="600" step="15" value="${s.restDefault}"></label>
              <label class="field"><span>Meta de agua (vasos)</span><input name="waterGoal" type="number" min="1" max="30" step="1" value="${s.waterGoal}"></label>
              <label class="field"><span>Tamaño del vaso (ml)</span><input name="glassMl" type="number" min="100" max="1000" step="50" value="${s.glassMl}"></label>
            </div>
            <label class="switch"><input type="checkbox" name="sound" ${s.sound ? "checked" : ""}><span></span>Sonido al terminar el descanso</label>
            <label class="switch"><input type="checkbox" name="vibration" ${s.vibration ? "checked" : ""}><span></span>Vibración (en celulares compatibles)</label>
            <label class="switch"><input type="checkbox" name="reduceMotion" ${s.reduceMotion ? "checked" : ""}><span></span>Reducir animaciones</label>
            <div class="form-actions"><button type="button" class="btn ghost" id="testSound">${UI.icon("bolt")} Probar aviso</button><button class="btn primary">${UI.icon("check")} Guardar preferencias</button></div>
          </form>
        </article>

        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">COPIA DE SEGURIDAD</span><h3>Exportar e importar</h3></div></div>
          <p class="muted">Tus datos viven en este navegador y dispositivo. Exporta una copia con regularidad y úsala para pasar tus datos del computador al celular (o al revés).</p>
          <div class="btn-stack">
            <button class="btn primary" id="exportBtn">${UI.icon("download")} Exportar copia (JSON)</button>
            <label class="btn ghost file-btn">${UI.icon("upload")} Importar copia (JSON)<input type="file" id="importFile" accept="application/json,.json" hidden></label>
            ${hasAuto ? `<button class="btn ghost" id="restoreAuto">${UI.icon("history")} Deshacer última importación</button>` : ""}
            ${S.hasLegacyBackup() ? `<button class="btn ghost" id="legacyBtn">${UI.icon("download")} Descargar datos originales V5</button>` : ""}
          </div>
          <p class="small muted">Al importar se reemplazan los datos actuales. Antes se guarda automáticamente una copia para poder deshacerlo. Se aceptan copias de la V5 y de la V6.</p>
        </article>
      </section>

      <section class="grid g-2">
        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">ALMACENAMIENTO</span><h3>Estado de tus datos</h3></div><span class="tag gold">${UI.icon("check")} GUARDADO AUTOMÁTICO</span></div>
          <div class="kv">${counts(D()).map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("")}
            <div><span>Tamaño en LocalStorage</span><b>${U.fmtNum(S.sizeBytes() / 1024, 1)} KB</b></div>
            <div><span>Último guardado</span><b>${S.lastSavedAt ? S.lastSavedAt.toLocaleString("es") : "—"}</b></div>
          </div>
        </article>
        <article class="panel">
          <div class="panel-head"><div><span class="eyebrow">USAR EN EL CELULAR</span><h3>Instalar como app</h3></div></div>
          <ol class="steps">
            <li>Publica la carpeta del proyecto en un hosting gratuito con HTTPS (GitHub Pages o Netlify).</li>
            <li>Ábrela en el navegador del celular (Chrome en Android, Safari en iPhone).</li>
            <li>Android: menú ⋮ → <b>Instalar app</b>. iPhone: Compartir → <b>Añadir a pantalla de inicio</b>.</li>
            <li>Lleva tus datos con <b>Exportar</b> en el computador e <b>Importar</b> en el celular.</li>
          </ol>
        </article>
      </section>

      <section class="panel danger-zone">
        <div class="panel-head"><div><span class="eyebrow">ZONA DE PELIGRO</span><h3>Borrar todos los datos</h3></div></div>
        <p class="muted">Elimina definitivamente tu historial, rutinas, perfil y configuración de este navegador. Exporta una copia antes.</p>
        <button class="btn danger" id="resetBtn">${UI.icon("trash")} Borrar todos los datos</button>
      </section>`;

    U.$("#prefForm", view).addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.target;
      const rest = U.num(f.restDefault.value, { min: 15, max: 600, integer: true });
      const water = U.num(f.waterGoal.value, { min: 1, max: 30, integer: true });
      const glass = U.num(f.glassMl.value, { min: 100, max: 1000, integer: true });
      if (!rest || Number.isNaN(rest)) return UI.formError(f, "Descanso entre 15 y 600 segundos.");
      if (!water || Number.isNaN(water)) return UI.formError(f, "Meta de agua entre 1 y 30 vasos.");
      if (!glass || Number.isNaN(glass)) return UI.formError(f, "Tamaño del vaso entre 100 y 1000 ml.");
      S.update((d) => Object.assign(d.settings, { restDefault: rest, waterGoal: water, glassMl: glass, sound: f.sound.checked, vibration: f.vibration.checked, reduceMotion: f.reduceMotion.checked }));
      document.documentElement.classList.toggle("reduce-motion", !!D().settings.reduceMotion);
      UI.toast("Preferencias guardadas.");
    });
    U.$("#testSound", view).addEventListener("click", () => { UI.beep(3); UI.vibrate(); UI.toast("Así suena el aviso de fin de descanso."); });
    U.$("#exportBtn", view).addEventListener("click", exportData);
    U.$("#importFile", view).addEventListener("change", importData);
    U.$("#restoreAuto", view)?.addEventListener("click", restoreAuto);
    U.$("#legacyBtn", view)?.addEventListener("click", () => UI.download(`my-prime-ssj-v5-original.json`, localStorage.getItem(S.LEGACY_BACKUP_KEY)));
    U.$("#resetBtn", view).addEventListener("click", resetAll);
  }

  function exportData() {
    const payload = { app: "MY PRIME SSJ", exportedAt: new Date().toISOString(), ...D() };
    UI.download(`my-prime-ssj-respaldo-${U.today()}.json`, JSON.stringify(payload, null, 2));
    UI.toast("Copia de seguridad descargada.");
  }

  function importData(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return UI.toast("El archivo es demasiado grande (máx. 5 MB).", "error");
    const reader = new FileReader();
    reader.onload = () => {
      let next;
      try {
        const parsed = JSON.parse(reader.result);
        delete parsed.app; delete parsed.exportedAt;
        next = S.normalize(parsed);
      } catch (err) {
        console.error(err);
        return UI.toast("No se pudo leer el archivo: no es una copia válida de MY PRIME SSJ.", "error");
      }
      UI.openModal({
        eyebrow: "IMPORTAR COPIA", title: "¿Reemplazar tus datos actuales?", submitText: "Importar y reemplazar", danger: true,
        body: `<p class="muted">Contenido del archivo <b>${U.esc(file.name)}</b>:</p>
          <div class="kv">${counts(next).map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("")}</div>
          <p class="small muted">Tus datos actuales se guardarán en una copia temporal para poder deshacer la importación.</p>`,
        onSubmit: () => {
          try { localStorage.setItem(AUTO_BACKUP_KEY, JSON.stringify(D())); } catch { /* sin espacio */ }
          S.data = next;
          S.persist();
          S.emit();
          UI.toast("Copia importada correctamente.");
        }
      });
    };
    reader.onerror = () => UI.toast("No se pudo leer el archivo.", "error");
    reader.readAsText(file);
  }

  async function restoreAuto() {
    if (!(await UI.confirm("Se restaurarán los datos que tenías antes de la última importación.", { okText: "Restaurar" }))) return;
    try {
      S.data = S.normalize(JSON.parse(localStorage.getItem(AUTO_BACKUP_KEY)));
      S.persist();
      localStorage.removeItem(AUTO_BACKUP_KEY);
      S.emit();
      UI.toast("Datos restaurados.");
    } catch { UI.toast("No se pudo restaurar la copia.", "error"); }
  }

  function resetAll() {
    UI.openModal({
      eyebrow: "ACCIÓN IRREVERSIBLE", title: "Borrar todos los datos", submitText: "Borrar definitivamente", danger: true,
      body: `<p class="muted">Escribe <b>BORRAR</b> para confirmar. Se perderán sesiones, rutinas, perfil y registros de este navegador.</p><label class="field"><span>Confirmación</span><input name="confirm" autocomplete="off" placeholder="BORRAR"></label>`,
      onSubmit: (f) => {
        if (f.confirm.value.trim().toUpperCase() !== "BORRAR") return UI.formError(f, "Escribe BORRAR para confirmar.");
        PS.timer.stop();
        localStorage.removeItem(S.STORE_KEY);
        S.load();
        S.emit();
        PS.go("inicio");
        UI.toast("Datos borrados. Empiezas desde cero.");
      }
    });
  }

  return { render };
})();
