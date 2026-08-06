# Fase 2 — Arquitectura propuesta

## 2.1 Principio general

La aplicación sigue una arquitectura en capas inspirada en MVC, adaptada a JavaScript vanilla sin
build step (todo se sirve como `<script>` planos, en orden de dependencia):

```
Vistas (HTML)  →  Controladores  →  Servicios  →  Modelos  →  StorageService  →  localStorage
                        ↑                              ↓
                        └──────────── Utils (Validators, Calculations, Formatters, UI) ──────┘
```

- **Vistas (`*.html`)**: estructura y presentación. No contienen lógica de negocio, solo `id`/`data-*`
  que los controladores usan como puntos de enganche.
- **Controladores (`js/controllers/*.js`)**: traducen eventos del DOM en llamadas a servicios y
  vuelcan el resultado en el DOM. No acceden a `localStorage` directamente.
- **Servicios (`js/services/*.js`)**: contienen la lógica de negocio y el CRUD de cada entidad.
  Son la única capa que decide *qué* se guarda y *cómo* se valida antes de persistir.
- **Modelos (`js/models/*.js`)**: la forma canónica de cada entidad (fábrica `create()`) y sus
  reglas de validación de forma (`validate()`), reutilizadas por los servicios.
- **StorageService (`js/storage/storageService.js`)**: única puerta de entrada a `localStorage`.
- **Utils**: funciones puras y reutilizables (validaciones genéricas, cálculos financieros,
  formato de moneda/fecha, helpers de UI como toasts y modal de confirmación).

Cada módulo se registra bajo el espacio de nombres global `window.Finanzas` (patrón *namespace*),
evitando colisiones sin necesidad de un bundler ni módulos ES (que fallarían al abrir el proyecto
directamente con `file://` en algunos navegadores).

## 2.2 Por qué esta arquitectura

- **Separación de responsabilidades (SRP/SOLID)**: un cambio en cómo se calcula el balance
  (`Calculations`) no obliga a tocar el controlador ni el HTML. Un cambio de framework CSS solo
  afecta las vistas.
- **Testabilidad**: los servicios y utils son funciones puras o casi puras, fáciles de probar de
  forma aislada (se validaron con pruebas funcionales end-to-end en navegador real).
- **Escalabilidad**: agregar una nueva entidad (por ejemplo, "metas de ahorro") implica añadir un
  modelo + un servicio + wiring en un controlador, sin tocar el resto del sistema.
- **Sin dependencias externas descargadas en caliente**: Bootstrap y Chart.js se sirven de forma
  local (`assets/vendor/`) en lugar de CDN, para que la aplicación funcione sin conexión a
  internet y cargue más rápido (menos peticiones externas, sin riesgo de que un CDN caído rompa
  la evaluación del proyecto).

## 2.3 Flujo de navegación

```
index.html (login / registro)
   │  AuthService.login() / AuthService.register()
   ▼
¿role === 'admin'?
   │                       │
   ▼ no                    ▼ sí
dashboard.html          admin.html
(rol user)              (rol admin)
```

`js/app.js` actúa como *guard* en cada página:

- En `index.html`: si ya existe una sesión activa, redirige de inmediato a `dashboard.html` o
  `admin.html` según el rol (evita que un usuario logueado vea el formulario de login).
- En `dashboard.html`: si no hay sesión, redirige a `index.html`; si la sesión es de un
  administrador, redirige a `admin.html` (un admin no tiene panel de usuario).
- En `admin.html`: si no hay sesión, redirige a `index.html`; si la sesión es de un usuario
  normal, redirige a `dashboard.html`.

Esto garantiza **protección real de vistas por rol**, no solo ocultamiento visual: cualquier
intento de abrir `admin.html` o `dashboard.html` directamente por URL sin los permisos correctos
es redirigido antes de pintar ningún dato.

## 2.4 Flujo de datos (ejemplo: registrar un gasto)

1. El usuario llena el formulario del modal `#transaction-modal` en `dashboard.html`.
2. `dashboardController.handleTransactionFormSubmit` intercepta el `submit`, evita el reload de
   página y arma un objeto plano con los valores del formulario.
3. Llama a `TransactionService.create(userId, payload)`.
4. `TransactionService` valida los datos con `TransactionModel.validate()` (monto positivo,
   categoría requerida, fecha válida, tipo válido).
5. Si la validación falla, se lanza un `Error` con un mensaje claro; el controlador lo captura y
   muestra un *toast* rojo (`UI.showError`).
6. Si la validación pasa, `TransactionModel.create()` genera el objeto final (con `id` e
   `createdAt`), se agrega al arreglo y `StorageService.setItem()` lo persiste en `localStorage`.
7. El controlador vuelve a pedir los datos actualizados a los servicios (`refreshAll()`) y
   repinta tablas, tarjetas de resumen, presupuesto y gráficas — así la UI nunca queda
   desincronizada del estado persistido.

## 2.5 Manejo de sesión

- La sesión activa se guarda en `localStorage` bajo la clave `finanzas_session` (no en
  `sessionStorage`), porque el proyecto exige **persistencia completa**: si el usuario cierra el
  navegador y lo vuelve a abrir, sigue autenticado hasta que pulse "Cerrar sesión".
- El objeto de sesión es deliberadamente pequeño y no sensible: `{ userId, name, email, role,
  loginAt }`. Nunca contiene la contraseña ni su hash.
- `AuthService.requireSession()` / `requireRole()` existen para que cualquier flujo futuro
  (por ejemplo, una API de reportes) pueda exigir sesión válida de forma declarativa.

## 2.6 Control de roles

Roles soportados: `admin` y `user` (`Finanzas.CONFIG.ROLES`). El registro público
(`AuthService.register`) siempre crea usuarios con rol `user`; el único administrador del sistema
se crea por *seed* al primer arranque (`admin@finanzas.com`). Esto refleja un supuesto razonable:
en un sistema real, los administradores no se autoasignan el rol por un formulario público.

## 2.7 Limitaciones conocidas (documentadas, no defectos ocultos)

- No hay backend: la "seguridad" de contraseñas es un hash simple no criptográfico, suficiente
  para no guardar texto plano, pero **no** apto para un entorno de producción con datos reales.
- Los datos viven en el navegador del usuario: cambiar de navegador o de dispositivo no migra la
  información (comportamiento esperado de `localStorage`).
- El límite de almacenamiento depende del navegador (~5–10 MB); `StorageService` captura y
  reporta el error si se alcanza la cuota, en lugar de fallar en silencio.
