# Fase 3 — Diseño de la interfaz

## 3.1 Sistema visual

- **Framework**: Bootstrap 5.3 (servido localmente desde `assets/vendor/bootstrap/`).
- **Paleta**: azul primario (`#0d6efd`) para acciones y marca, verde (`#198754`) para ingresos,
  rojo (`#dc3545`) para gastos, ámbar (`#ffc107`) para alertas de presupuesto en advertencia y
  rojo para alertas de sobrepresupuesto. Fondo general gris muy claro (`#f4f6fb`) para que las
  tarjetas blancas con sombra suave resalten (aspecto "dashboard" profesional).
- **Tipografía**: fuente de sistema (`Segoe UI` / `Roboto` / sans-serif), sin fuentes externas
  (evita otra dependencia de red).
- **Componentes Bootstrap usados**: navbar, nav-pills (tabs internos), nav-tabs (login/registro),
  cards, tablas responsivas (`table-responsive`), modales, toasts, progress bar, badges, formularios
  con validación visual.

## 3.2 Login / Registro (`index.html`)

Tarjeta centrada sobre un fondo con degradado azul → azul oscuro (`auth-page`), para diferenciar
visualmente la pantalla pública de las pantallas internas de la aplicación. Dentro de la tarjeta:

- Pestañas **Iniciar sesión** / **Registrarse** (Bootstrap nav-tabs).
- Formulario de login con correo y contraseña, mensaje de éxito/error vía toast.
- Formulario de registro con nombre, correo, contraseña y confirmación (valida coincidencia antes
  de llamar al servicio).
- Caja de "Cuentas de demostración" con las credenciales sembradas (`admin@finanzas.com` /
  `usuario@finanzas.com`), para que el proyecto sea evaluable sin pasos previos.

## 3.3 Panel de Usuario (`dashboard.html`)

Barra de navegación superior fija con el nombre del usuario autenticado y botón de cierre de
sesión. Debajo, una barra de pestañas (`nav-pills`) organiza las cinco funciones principales:

1. **Resumen**: tres tarjetas (Balance, Ingresos, Gastos) con icono, color semántico y valor
   formateado en moneda.
2. **Movimientos**: filtros dinámicos (fecha desde/hasta, categoría, tipo) sobre una tabla con
   badges de tipo (ingreso/gasto en verde/rojo), botón "Nuevo movimiento" que abre un modal
   reutilizado tanto para crear como para editar (el modal cambia de título e id oculto según el
   caso).
3. **Categorías**: tabla con muestra de color, tipo y origen (predefinida/personalizada), CRUD vía
   modal.
4. **Presupuesto**: formulario para definir el monto del mes actual + panel de estado con barra de
   progreso que cambia de color (verde/ámbar/rojo) según el porcentaje consumido, y una alerta
   textual cuando se acerca o supera el límite.
5. **Estadísticas**: gráfica de dona (gasto por categoría del mes) y gráfica de barras
   (ingresos vs. gastos de los últimos 6 meses), ambas con Chart.js.

Todas las acciones destructivas (eliminar movimiento/categoría) pasan por un modal de confirmación
genérico (`#confirm-modal`) en lugar de un `window.confirm()` del navegador, para mantener una
apariencia consistente con el resto del sistema.

## 3.4 Panel de Administrador (`admin.html`)

Misma estructura de navbar, con tres pestañas de solo lectura:

1. **Resumen global**: tarjetas de usuarios registrados, ingresos/gastos/balance globales del mes
   actual, gráfica de barras comparando ingresos y gastos por usuario, y un contador destacado de
   usuarios que excedieron su presupuesto.
2. **Usuarios**: tabla con nombre, correo, ingresos, gastos, balance y número de movimientos de
   cada usuario — sin ningún botón de edición o eliminación, dejando explícito que el
   administrador no manipula datos ajenos.
3. **Alertas de presupuesto**: tabla filtrada solo con los usuarios que superaron su presupuesto
   mensual, mostrando el monto presupuestado, lo gastado y el porcentaje consumido en un badge rojo.

## 3.5 Responsive design

- Grid de Bootstrap (`col-12 col-md-4`, `col-6 col-lg-3`, etc.) para que las tarjetas de resumen
  pasen de 3-4 columnas en escritorio a 1-2 en móvil.
- Tablas envueltas en `.table-responsive` para permitir scroll horizontal en pantallas angostas
  sin romper el layout general.
- Formularios de filtros con columnas que colapsan de 6 a 12 en pantallas pequeñas.
- Navbar y pestañas se mantienen usables en móvil gracias a los componentes nativos de Bootstrap.

## 3.6 Mensajería al usuario

- **Éxito**: toast verde (`UI.showSuccess`) tras crear/editar/eliminar o iniciar sesión.
- **Error**: toast rojo (`UI.showError`) ante cualquier validación fallida o excepción de negocio
  (correo duplicado, categoría en uso, sesión inválida, etc.).
- **Confirmación**: modal dedicado antes de cualquier eliminación.
- **Alertas de presupuesto**: caja de alerta contextual (gris/ámbar/rojo) en la pestaña
  Presupuesto del usuario, y tabla dedicada en el panel de administrador.
