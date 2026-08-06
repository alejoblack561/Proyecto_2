# Fase 8 — Documento de prompts de Ingeniería de Prompts

Este documento registra 8 prompts usados durante el diseño y desarrollo del Sistema de Finanzas
Personales, con su objetivo, el prompt exacto, un resumen de la respuesta obtenida, un análisis
crítico de esa respuesta y las mejoras que se aplicaron o quedan propuestas para el futuro.

---

## Prompt 1 — Modelado de datos

**Objetivo**: decidir cómo estructurar usuarios, movimientos, categorías y presupuestos dentro de
`localStorage` antes de escribir cualquier servicio.

**Prompt utilizado**:
> "Necesito modelar en localStorage cuatro entidades relacionadas (usuarios, movimientos,
> categorías, presupuestos) donde cada usuario tiene sus propios movimientos, categorías y
> presupuesto mensual. ¿Debería anidar los movimientos dentro de cada usuario, o mantener
> colecciones planas separadas con una referencia `userId`? Quiero poder generar reportes
> agregados de todos los usuarios para un panel de administrador."

**Respuesta obtenida**: se recomendó usar colecciones planas por entidad (`finanzas_users`,
`finanzas_transactions`, `finanzas_categories`, `finanzas_budgets`), cada registro con su propio
`id` y un `userId` como clave foránea, en lugar de anidar arreglos dentro del objeto usuario.

**Análisis crítico**: la recomendación es correcta para este caso porque el panel de
administrador necesita recorrer movimientos de *todos* los usuarios (`ReportService`), algo que
con datos anidados obligaría a aplanar la estructura en cada consulta agregada. La alternativa
anidada solo sería más simple si nunca hiciera falta una vista cruzada entre usuarios, que es
precisamente uno de los requisitos obligatorios del proyecto.

**Mejoras propuestas**: si el volumen de movimientos creciera mucho (miles por usuario), convendría
indexar por `userId` en un `Map` en memoria en lugar de recorrer el arreglo completo con
`.filter()` en cada consulta; para el alcance de un proyecto académico con datos de un semestre,
el costo de `.filter()` es despreciable.

---

## Prompt 2 — Arquitectura

**Objetivo**: definir cómo organizar el código JavaScript sin build step ni módulos ES, evitando
un único archivo gigante.

**Prompt utilizado**:
> "Voy a construir esta app solo con `<script>` planos (sin bundler, para que funcione abriendo
> los archivos directamente). ¿Cómo evito colisiones de nombres y mantengo capas separadas
> (modelos, servicios, controladores) sin `import`/`export`?"

**Respuesta obtenida**: usar un único espacio de nombres global (`window.Finanzas`) donde cada
archivo se auto-registra bajo una IIFE (`(function(global){ ... })(window)`), y cargar los
`<script>` en un orden de dependencias explícito en cada HTML (config → storage → utils →
modelos → servicios → seed → app → controlador de la página).

**Análisis crítico**: funciona bien y es fácil de razonar, pero es frágil ante errores humanos: si
alguien reordena los `<script>` de un HTML, un módulo puede ejecutarse antes de que su dependencia
exista y lanzar `TypeError: Cannot read properties of undefined`. Se mitigó probando los tres HTML
con Playwright end-to-end (login, CRUD, admin) para confirmar que el orden actual funciona sin
errores de consola.

**Mejoras propuestas**: documentar explícitamente el orden requerido (ya se hizo en
`docs/02-ARQUITECTURA.md` y en comentarios de cada HTML); a futuro, migrar a módulos ES nativos
(`type="module"`) serviría el proyecto desde un servidor estático simple, eliminando el riesgo de
orden manual — se decidió no hacerlo ahora para garantizar que el proyecto también funcione
abriendo `index.html` directamente con doble clic (`file://`), donde los módulos ES fallan por
CORS en algunos navegadores.

---

## Prompt 3 — Optimización (rendimiento y tiempo de carga)

**Objetivo**: reducir dependencias externas y tiempo de carga.

**Prompt utilizado**:
> "Estoy usando Bootstrap y Chart.js desde CDN. Para un proyecto que se evaluará posiblemente sin
> garantía de conexión a internet estable, ¿conviene vendorizar estas librerías localmente? ¿Qué
> impacto tiene en tamaño y tiempo de carga?"

**Respuesta obtenida**: se recomendó descargar los paquetes (`bootstrap`, `chart.js`) desde el
registro de npm y copiar únicamente los artefactos de distribución necesarios
(`bootstrap.min.css`, `bootstrap.bundle.min.js`, `chart.umd.js`) a `assets/vendor/`, referenciados
con rutas relativas en los tres HTML en lugar de URLs de CDN.

**Análisis crítico**: esto se validó de forma muy concreta durante el desarrollo: al probar la
aplicación con Playwright en este entorno, las peticiones al CDN (`cdn.jsdelivr.net`) fueron
rechazadas por la política de red del entorno de ejecución (`ERR_TUNNEL_CONNECTION_FAILED`), lo
que habría dejado la aplicación completamente rota (sin Bootstrap ni Chart.js) en cualquier
entorno con una política de red similar — un riesgo real para la evaluación del proyecto, no solo
teórico. Vendorizar localmente eliminó por completo esa dependencia externa y el proyecto pasó a
funcionar 100% offline.

**Mejoras propuestas**: automatizar la descarga de vendor con un script versionado (por ejemplo
`scripts/update-vendor.sh` que documente las versiones exactas), para facilitar actualizaciones de
seguridad de Bootstrap/Chart.js sin depender de memoria del proceso manual seguido aquí.

---

## Prompt 4 — Refactorización

**Objetivo**: evitar que la fórmula de balance/porcentaje de presupuesto se duplicara entre el
resumen del usuario y los reportes del administrador.

**Prompt utilizado**:
> "Tengo la tentación de calcular `ingresos - gastos` directamente dentro de
> `dashboardController.js` y otra vez dentro de `adminController.js` para el reporte global.
> ¿Cómo debería refactorizar esto para que exista una sola fuente de verdad de las fórmulas
> financieras?"

**Respuesta obtenida**: extraer todas las fórmulas (`totalIncome`, `totalExpense`, `balance`,
`budgetUsagePercentage`, `budgetRemaining`, `isOverBudget`, `groupByCategory`, `groupByMonth`) a un
único módulo `js/utils/calculations.js`, consumido tanto por `ReportService` (usado por el panel
de administrador) como directamente por `dashboardController.js` (resumen del usuario).

**Análisis crítico**: el resultado es que **ambos paneles usan literalmente las mismas funciones**
para calcular el mismo número (por ejemplo, si cambia la definición de "sobrepresupuesto", solo se
edita `Calculations.isOverBudget` una vez). Antes del refactor, cada controlador tenía su propia
mini-versión de estas cuentas, con riesgo real de que divergieran silenciosamente tras una edición
futura.

**Mejoras propuestas**: se podría añadir una suite de pruebas unitarias (por ejemplo con un runner
ligero sin dependencias) específicamente sobre `calculations.js`, ya que al ser funciones puras son
las más fáciles y valiosas de cubrir con tests automatizados.

---

## Prompt 5 — Diseño (interfaz)

**Objetivo**: definir una organización de pestañas y una paleta de colores que se sintiera
profesional y consistente entre el panel de usuario y el de administrador.

**Prompt utilizado**:
> "Diseña la distribución de pestañas del panel de usuario para cubrir resumen, movimientos,
> categorías, presupuesto y estadísticas sin que la pantalla se sienta sobrecargada, usando
> Bootstrap 5 y colores con significado semántico (verde=ingreso, rojo=gasto, ámbar=alerta)."

**Respuesta obtenida**: se propuso un `nav-pills` de cinco pestañas con una tarjeta de resumen
liviana (solo 3 KPIs) separada de las gráficas —que se movieron a su propia pestaña
"Estadísticas"—, evitando que la pestaña de aterrizaje cargue demasiada información a la vez.

**Análisis crítico**: la primera versión colocaba las gráficas dentro de la pestaña "Resumen" y
dejaba la pestaña "Estadísticas" como una referencia vacía a ellas, lo cual era redundante y
confuso. Se corrigió moviendo los `<canvas>` reales a "Estadísticas" y dejando "Resumen" enfocado
solo en las tres tarjetas de KPI, que es más coherente con la nomenclatura de cada pestaña.

**Mejoras propuestas**: agregar un selector de mes en la pestaña de Estadísticas para comparar
meses anteriores (actualmente el desglose por categoría se limita al mes en curso; la tendencia
mensual sí cubre los últimos 6 meses).

---

## Prompt 6 — Funciones de cálculo

**Objetivo**: definir con precisión las fórmulas de presupuesto (porcentaje consumido, disponible,
alerta de sobrepresupuesto) para que fueran exactas y sin errores de redondeo visibles al usuario.

**Prompt utilizado**:
> "Escribe las funciones `budgetUsagePercentage(spent, budgetAmount)`,
> `budgetRemaining(spent, budgetAmount)` e `isOverBudget(spent, budgetAmount)` con manejo correcto
> del caso de presupuesto en cero o negativo, y redondeo a 2 decimales sin arrastrar errores de
> punto flotante de JavaScript."

**Respuesta obtenida**: `budgetUsagePercentage` retorna `0` cuando `budgetAmount <= 0` (en vez de
`Infinity` o `NaN`); `budgetRemaining` es `budgetAmount - spent` (puede ser negativo, lo cual es
intencional para mostrar cuánto se excedió); `isOverBudget` es `budgetAmount > 0 && spent >
budgetAmount`; y se añadió un `round2()` compartido que usa `Number.EPSILON` para evitar artefactos
de punto flotante (`0.1 + 0.2 !== 0.3`).

**Análisis crítico**: cubrir el caso de presupuesto en `0` o sin definir era importante porque, sin
esa guarda, un usuario nuevo (sin presupuesto configurado aún) vería `Infinity%` o `NaN%` en la
barra de progreso — un bug visible desde el primer uso. La prueba funcional automatizada confirmó
que, con presupuesto de `1000` y un gasto acumulado, el porcentaje y el color de la barra se
calculan y actualizan correctamente al guardar un nuevo movimiento.

**Mejoras propuestas**: agregar una función `projectedMonthEndSpend()` que estime el gasto de fin
de mes en base al ritmo de gasto actual, para alertar *antes* de llegar al 100 % en vez de solo
al superarlo.

---

## Prompt 7 — Validaciones

**Objetivo**: centralizar las reglas de validación (campos vacíos, negativos, fechas, duplicados)
para que no se repitieran entre el formulario de movimientos, categorías, presupuesto y registro
de usuario.

**Prompt utilizado**:
> "Necesito validar: campos requeridos, montos positivos, fechas válidas en formato AAAA-MM-DD,
> meses en formato AAAA-MM, correos con formato válido, contraseñas de al menos 6 caracteres,
> categorías duplicadas (por nombre + tipo, por usuario) y correos duplicados. Diseña un módulo de
> validación reutilizable que retorne siempre la misma forma de resultado."

**Respuesta obtenida**: un módulo `validators.js` donde cada función retorna
`{ valid: boolean, message: string }`, de modo que todos los servicios (`UserService`,
`CategoryService`, `TransactionService`, `BudgetService`) comparten exactamente el mismo contrato
de validación y los controladores solo necesitan comprobar `if (!validation.valid)` una vez.

**Análisis crítico**: este contrato uniforme evitó que cada modelo inventara su propio formato de
error (algunos lanzando excepciones, otros retornando `null`, etc.), lo que habría complicado el
manejo de errores en los controladores. La prueba automatizada de login con un correo inexistente
confirmó que el mensaje de error llega correctamente hasta el toast visible al usuario.

**Mejoras propuestas**: añadir validación de longitud máxima configurable por campo (hoy solo se
aplica vía atributo `maxlength` en el HTML, no en `validators.js`), para que la regla de negocio
no dependa únicamente del atributo del formulario.

---

## Prompt 8 — Mejora del código (UX de confirmaciones y renderizado de gráficas)

**Objetivo**: reemplazar el uso de `window.confirm()` nativo del navegador por un componente
consistente con el resto de la interfaz, y corregir un problema de renderizado de Chart.js dentro
de pestañas ocultas.

**Prompt utilizado**:
> "¿Cómo reemplazo `window.confirm()` en las acciones de eliminar por un modal de Bootstrap
> reutilizable? Y por separado: mis gráficas de Chart.js se ven en blanco la primera vez que abro
> la pestaña Estadísticas, aunque los datos existen. ¿Por qué pasa esto y cómo lo soluciono?"

**Respuesta obtenida**: se implementó `UI.confirmAction(message, onConfirm)` sobre un único modal
`#confirm-modal` presente en cada página, reutilizado por todas las acciones de eliminar
(movimientos y categorías). Para las gráficas, se identificó que Chart.js mide el `<canvas>` en el
momento de crearlo; si el contenedor está oculto (`display: none` por ser una pestaña Bootstrap no
activa), el gráfico se crea con tamaño cero. La solución fue volver a construir los gráficos
(`renderCategoryChart()` / `renderTrendChart()`) en el evento `shown.bs.tab` de la pestaña
Estadísticas, momento en el que el contenedor ya es visible y Chart.js puede medirlo correctamente.

**Análisis crítico**: este es exactamente el tipo de defecto que no aparece revisando el código a
simple vista (no lanza ningún error en consola) y que solo se detecta probando la interfaz
real — se confirmó visualmente con una prueba automatizada en navegador que verificó que el
`<canvas>` es visible y el chart se recrea al cambiar de pestaña. Reemplazar `window.confirm()`
también eliminó una inconsistencia visual (un diálogo nativo del sistema operativo rompiendo la
estética de Bootstrap) que hubiera sido fácil de pasar por alto en una revisión solo de código.

**Mejoras propuestas**: generalizar el patrón "redibujar al mostrar pestaña" en un helper de
`UI` (`UI.onTabShown(selector, callback)`) para no repetir el `querySelector` +
`addEventListener('shown.bs.tab', ...)` si se agregan más gráficas en pestañas ocultas a futuro.
