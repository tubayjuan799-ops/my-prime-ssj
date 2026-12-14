# MY PRIME SSJ — V6.0 · Centro de control físico

Plataforma personal de entrenamiento, hipertrofia, nutrición y recuperación.
HTML5 + CSS3 + JavaScript puro, datos en `localStorage`, gráficas en Canvas. Sin frameworks.

Identidad visual: fondo negro y rojo, con **dorado SSJ** como color de contraste.

## Cómo abrirlo en Visual Studio Code
1. Abre la carpeta `MY_PRIME_SSJ` en VS Code.
2. Instala la extensión **Live Server** y haz clic derecho en `index.html` → *Open with Live Server*.
   (También funciona con doble clic sobre `index.html`.)
3. Para ver errores: en el navegador pulsa `F12` → pestaña *Console*.
4. Para probar la vista de celular: `F12` → icono de dispositivo (Ctrl+Shift+M).

## Usarla en el celular
1. Sube la carpeta a un hosting gratuito con HTTPS (GitHub Pages o Netlify Drop).
2. Ábrela en el celular: Android → menú ⋮ → *Instalar app*; iPhone (Safari) → Compartir → *Añadir a pantalla de inicio*.
3. Funciona sin conexión una vez instalada (`sw.js`).
4. Los datos se guardan **por dispositivo**: usa *Configuración → Exportar* en el PC e *Importar* en el celular.

## Estructura
```
index.html               Estructura, iconos SVG y carga de scripts
manifest.webmanifest     Instalación como app (PWA)
sw.js                    Funcionamiento sin conexión (solo por http/https)
css/style.css            Identidad visual, componentes y responsive
assets/                  Iconos de la app
js/core/utils.js         Fechas locales, formatos, validación numérica
js/core/store.js         LocalStorage, migración V5 → V6, saneamiento e importación
js/core/ui.js            Toast, modales, confirmaciones, anillos, sonido y vibración
js/core/charts.js        Gráficas de líneas y barras en Canvas (con tooltip)
js/core/domain.js        Cálculos: rutina activa, volumen, récords, recuperación…
js/core/game.js          XP, niveles, rangos, misiones, rachas y logros
js/core/timer.js         Cronómetro de descanso global (sobrevive a recargas)
js/modules/*.js          Un archivo por sección (9 secciones)
js/app.js                Arranque y navegación por hash (#/seccion)
```

## Secciones
| Sección | Funciones |
|---|---|
| Inicio | Saludo, nivel y rango, entrenos de la semana, racha, XP, peso, próximo entrenamiento, volumen semanal, misiones de hoy, recuperación, últimas sesiones |
| Entrenamiento | Iniciar sesión desde la rutina o libre · **modo en vivo** (peso, reps, marcar series, “anterior”, copiar serie, añadir/quitar series y ejercicios, notas) · cronómetro de descanso automático · biblioteca de ejercicios (crear/editar/eliminar) · historial con detalle |
| Rutinas | Varias rutinas, plantillas de división (PPL, Torso/Pierna, Full Body, PPL+TP, personalizada), días de la semana, series/reps/descanso editables, ordenar y agrupar por músculo, duplicar, volumen semanal planificado por grupo |
| Progreso físico | Peso (gráfica por rango, cambios, peso objetivo) · 9 medidas con comparación antes/ahora · récords y 1RM estimado · estadísticas: volumen y frecuencia de 8 semanas, series por grupo muscular |
| Nutrición | Comidas con kcal y macros, favoritos, metas (con estimación orientativa), agua, checklist, gráficas de 7 días |
| Recuperación | Sueño, calidad, energía, estrés, fatiga por zonas, puntuación orientativa, mapa de fatiga, aviso de días seguidos entrenando |
| Logros | Rango SSJ, nivel, XP, racha, hábitos, misiones diarias y semanales, 20 insignias, ruta de rangos, desglose de XP |
| Mi perfil | Nombre, edad, estatura, sexo (para estimaciones), peso actual y objetivo, objetivo físico, experiencia, frecuencia, zonas prioritarias |
| Configuración | Preferencias, exportar/importar JSON, deshacer importación, descargar datos V5 originales, estado del almacenamiento, borrar datos |

## Gamificación (sin incentivar el sobreentrenamiento)
- La XP se **calcula desde el historial**: marcar/desmarcar no da puntos extra.
- Sesión: +50 XP, máximo 1 al día y 6 por semana.
- Respetar al menos 1 día de descanso es una misión semanal.
- 250 XP por nivel. Rangos: Iniciado, Disciplinado, Guerrero, Élite, SSJ, SSJ2, SSJ God, SSJ Blue, Ultra Instinto.

## Compatibilidad con la V5
- Se mantiene la clave `myPrimeSSJ_v1`. Al abrir la V6 los datos V5 se migran automáticamente:
  rutina, sesiones, peso, medidas, récords, hábitos, agua, checklist de nutrición y sueño.
- Antes de migrar se guarda una copia exacta en `myPrimeSSJ_backup_v5` (descargable desde Configuración).
- Las copias JSON exportadas con la V5 se pueden importar en la V6.

## Datos de ejemplo
La app **no incluye resultados ficticios**. La biblioteca de ejercicios y las plantillas de rutina son
material de referencia, no registros tuyos. Las estimaciones (calorías, 1RM, IMC, recuperación) son orientativas.
