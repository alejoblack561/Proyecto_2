# Fase 1 — Análisis del proyecto

## 1.1 Requisitos funcionales identificados

**Usuarios (autenticación y sesión)**
- Inicio de sesión con correo y contraseña.
- Registro de nuevas cuentas (rol `user`).
- Persistencia de la sesión entre recargas del navegador.
- Control de acceso por rol (`user` / `admin`) en cada vista.
- Cierre de sesión explícito.

**Rol Usuario**
- Registrar ingresos y gastos.
- Editar y eliminar movimientos existentes.
- Crear, modificar y eliminar categorías propias.
- Definir un presupuesto mensual.
- Visualizar balance (ingresos − gastos).
- Consultar historial de movimientos.
- Filtrar el historial por rango de fechas y por categoría.
- Consultar estadísticas (gráficas de gasto por categoría y tendencia mensual).

**Rol Administrador**
- Visualizar información de todos los usuarios (ingresos, gastos, balance, número de movimientos).
- Consultar reportes generales (totales globales).
- Identificar usuarios que excedieron su presupuesto mensual.
- Visualizar estadísticas globales (gráfica comparativa por usuario).
- **No** puede crear, editar ni eliminar movimientos, categorías o presupuestos de otros usuarios: el panel de administrador es de solo lectura sobre datos ajenos.

**Sistema**
- CRUD completo de movimientos y categorías.
- Persistencia total en `localStorage` (sin backend).
- Balance y cálculos automáticos (ingresos, gastos, % de presupuesto consumido, disponible).
- Filtros dinámicos.
- Protección de vistas según sesión y rol.
- Validaciones de formularios y mensajes de error/éxito.

## 1.2 Requisitos técnicos identificados

- Solo HTML5, CSS (Bootstrap), JavaScript Vanilla (sin frameworks como React/Vue/Angular) y `localStorage` (sin backend ni base de datos real).
- Arquitectura modular: separación en configuración, almacenamiento, modelos, servicios, controladores y vistas.
- Código limpio: nombres descriptivos, funciones pequeñas, sin duplicidad, comentarios solo cuando aportan contexto no evidente.
- Interfaz responsive y profesional.

## 1.3 Entregables identificados

1. Aplicación funcional completa (HTML/CSS/JS) — carpeta raíz del repositorio.
2. Documentación de arquitectura, modelo de datos y diseño de interfaz (`docs/`).
3. Documento con 8 prompts de IA documentados y analizados (`docs/05-PROMPTS.md`).
4. Guía de instalación y ejecución (`README.md`).
5. Checklist final de cumplimiento (`docs/06-CHECKLIST.md`).

## 1.4 Criterios de evaluación identificados

- Cumplimiento del 100 % de los requisitos funcionales de usuario, administrador y sistema.
- CRUD de movimientos completo y correcto.
- Cálculos financieros exactos y verificables.
- Persistencia correcta y consistente en `localStorage`.
- Separación clara entre rol Usuario y Administrador (control de acceso real, no solo visual).
- Validaciones completas (campos vacíos, negativos, fechas, duplicados, sesiones inválidas).
- Arquitectura modular y escalable, código limpio.
- Documentación de los 8 prompts con análisis crítico.
- Producto ejecutable sin pasos adicionales de compilación.

## 1.5 Ambigüedades detectadas y su resolución

| # | Ambigüedad | Resolución adoptada |
|---|---|---|
| 1 | El documento no especifica si las categorías son globales o por usuario. | Se decidió que cada categoría pertenece a un usuario (`userId`). Así un usuario puede modificar o eliminar "sus" categorías sin afectar a otros, y se cumple literalmente el requisito "el usuario puede modificar/eliminar categorías" sin riesgo de romper los datos de terceros. Cada usuario nuevo recibe automáticamente 11 categorías predefinidas (4 de ingreso, 7 de gasto) que puede editar o eliminar como cualquier otra. |
| 2 | No se especifica si el presupuesto es único o mensual. | Se define como **mensual** (`userId + month`), porque el documento pide explícitamente "presupuesto mensual" y las alertas de sobrepresupuesto se piden "por mes" implícitamente al hablar de reportes periódicos. |
| 3 | No se define si el administrador puede editar los movimientos de otros usuarios. | Se interpreta literalmente la restricción "no debe poder modificar información personal de otros usuarios": el panel de administrador **no** ofrece ningún formulario de creación/edición/eliminación sobre datos de usuarios; solo tablas y gráficas de solo lectura. |
| 4 | No se especifica el mecanismo de contraseñas sin backend. | Se implementa un hash simple no reversible (no criptográfico) solo para no guardar contraseñas en texto plano en `localStorage`. Se documenta explícitamente que **no es apto para producción real** — es una limitación aceptada de un proyecto 100% cliente sin servidor. |
| 5 | No se especifica si debe existir un usuario administrador por defecto. | Se siembra (`seed`) un administrador y un usuario demo con datos de ejemplo en el primer arranque, para que el proyecto sea evaluable de inmediato sin registro manual. |
| 6 | No se especifica bajo qué unidad monetaria se presentan los montos. | Se usa formato `Intl.NumberFormat` en USD como valor por defecto, aislado en `Formatters.formatCurrency`, fácil de cambiar a otra moneda en un solo lugar. |
| 7 | No se especifica qué pasa al eliminar una categoría con movimientos asociados. | Se bloquea la eliminación (mensaje de error) mientras existan movimientos en esa categoría, evitando datos huérfanos o inconsistentes — una validación de integridad no pedida explícitamente pero necesaria para "persistencia completa". |
| 8 | Bootstrap vs. Tailwind. | Se eligió **Bootstrap 5** por su sistema de componentes (modales, navs, tabs, toasts) ya resueltos en JavaScript vanilla, lo que reduce código propio y acelera el cumplimiento de todos los requisitos de UI dentro del alcance del proyecto. |
