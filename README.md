# Sistema de Finanzas Personales

Aplicación web de finanzas personales con control de ingresos, gastos, categorías y presupuesto
mensual, con dos roles (Usuario y Administrador). Construida únicamente con **HTML5, Bootstrap 5,
JavaScript Vanilla y `localStorage`** — sin backend, sin frameworks de frontend y sin paso de
compilación.

## Guía de instalación y ejecución

No requiere `npm install` ni ningún build step: todas las dependencias (Bootstrap y Chart.js) ya
están incluidas localmente en `assets/vendor/`, así que el proyecto funciona sin conexión a
internet.

**Opción A — Abrir directamente:**

1. Clona o descarga este repositorio.
2. Abre `index.html` con doble clic (o "Abrir con → tu navegador").

**Opción B — Servidor estático local (recomendado, evita restricciones de algunos navegadores):**

```bash
# Con Python 3 (ya viene instalado en la mayoría de sistemas)
python3 -m http.server 8080

# o con Node.js
npx serve .
```

Luego visita `http://localhost:8080/index.html`.

### Cuentas de demostración (creadas automáticamente en el primer arranque)

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@finanzas.com` | `Admin123` |
| Usuario | `usuario@finanzas.com` | `Usuario123` |

El usuario demo ya incluye categorías, un presupuesto mensual y movimientos de ejemplo para poder
evaluar el sistema de inmediato. También puedes registrar tu propia cuenta desde la pestaña
"Registrarse" del login.

## Estructura de carpetas

```
Proyecto_2/
├── index.html                  # Login / registro
├── dashboard.html               # Panel de usuario
├── admin.html                    # Panel de administrador
├── assets/
│   ├── css/styles.css            # Estilos propios (sobre Bootstrap)
│   └── vendor/                   # Bootstrap, Chart.js, SheetJS (xlsx) y jsPDF servidos localmente
├── js/
│   ├── config.js                  # Claves de storage, roles, constantes de negocio
│   ├── storage/storageService.js  # Única puerta de entrada a localStorage
│   ├── models/                    # Forma canónica + validación de forma de cada entidad
│   │   ├── userModel.js
│   │   ├── categoryModel.js
│   │   ├── transactionModel.js
│   │   └── budgetModel.js
│   ├── services/                  # Lógica de negocio y CRUD por entidad
│   │   ├── userService.js
│   │   ├── categoryService.js
│   │   ├── transactionService.js
│   │   ├── budgetService.js
│   │   ├── authService.js
│   │   ├── reportService.js
│   │   └── exportService.js       # Reporte general en Excel (.xlsx) y PDF
│   ├── utils/                     # Funciones puras reutilizables
│   │   ├── validators.js
│   │   ├── calculations.js
│   │   ├── formatters.js
│   │   └── ui.js
│   ├── seed/seedData.js           # Datos de ejemplo del primer arranque
│   ├── app.js                     # Bootstrap de la app + protección de rutas por rol
│   └── controllers/                # Wiring entre el DOM y los servicios
│       ├── loginController.js
│       ├── dashboardController.js
│       └── adminController.js
└── docs/                          # Documentación completa del proyecto
    ├── 01-ANALISIS.md
    ├── 02-ARQUITECTURA.md
    ├── 03-DISENO-INTERFAZ.md
    ├── 04-MODELO-DATOS.md
    ├── 05-PROMPTS.md
    └── 06-CHECKLIST.md
```

## Cómo interactúan los módulos

```
Vistas (HTML) → Controladores → Servicios → Modelos → StorageService → localStorage
                     ↑                          ↓
                     └── Utils (Validators, Calculations, Formatters, UI) ──┘
```

Cada archivo `.js` explica en su propio encabezado **qué hace, por qué existe y cómo interactúa**
con el resto del sistema. Un resumen por capa:

- **`config.js`**: única fuente de verdad para claves de `localStorage`, roles y categorías por
  defecto — nada más en el proyecto usa literales de estas constantes.
- **`storage/storageService.js`**: lee/escribe `localStorage` con manejo de errores (cuota
  excedida, JSON corrupto, almacenamiento deshabilitado). Ningún otro módulo toca `localStorage`
  directamente.
- **`models/*.js`**: definen la forma de cada entidad (`create()`) y sus reglas de validación de
  forma (`validate()`), consumidas por los servicios antes de persistir cualquier dato.
- **`services/*.js`**: contienen el CRUD y las reglas de negocio (por ejemplo, no permitir
  categorías duplicadas, o bloquear el borrado de una categoría con movimientos asociados).
  `reportService.js` es de solo lectura y agrega datos de todos los usuarios para el panel de
  administrador.
- **`utils/*.js`**: validaciones genéricas, fórmulas financieras (`calculations.js`), formato de
  moneda/fecha y helpers de interfaz (toasts, modal de confirmación).
- **`app.js`**: se ejecuta en cada página; siembra los datos de ejemplo la primera vez y protege
  cada vista según la sesión activa y el rol del usuario.
- **`controllers/*.js`**: uno por página. Traducen eventos del DOM en llamadas a servicios y
  vuelcan el resultado de vuelta en el DOM; no contienen reglas de negocio propias.

Ver `docs/02-ARQUITECTURA.md` para el detalle completo de las decisiones de arquitectura y
`docs/04-MODELO-DATOS.md` para el modelo de datos y la estructura exacta de cada objeto en
`localStorage`.

## Documentación del proyecto

| Documento | Contenido |
|---|---|
| [`docs/01-ANALISIS.md`](docs/01-ANALISIS.md) | Requisitos funcionales/técnicos, entregables, criterios de evaluación y ambigüedades resueltas. |
| [`docs/02-ARQUITECTURA.md`](docs/02-ARQUITECTURA.md) | Arquitectura en capas, flujo de navegación y de datos, manejo de sesión y roles. |
| [`docs/03-DISENO-INTERFAZ.md`](docs/03-DISENO-INTERFAZ.md) | Diseño de cada pantalla, paleta de colores, componentes Bootstrap y responsive design. |
| [`docs/04-MODELO-DATOS.md`](docs/04-MODELO-DATOS.md) | Claves y estructura JSON de cada entidad en `localStorage`, justificación del diseño. |
| [`docs/05-PROMPTS.md`](docs/05-PROMPTS.md) | 8 prompts documentados (modelado, arquitectura, optimización, refactorización, diseño, cálculo, validaciones, mejora de código) con análisis crítico. |
| [`docs/06-CHECKLIST.md`](docs/06-CHECKLIST.md) | Checklist final de cumplimiento de requisitos y resumen de pruebas realizadas. |

## Pruebas realizadas

El flujo completo se validó con pruebas automatizadas end-to-end en un navegador real (Chromium vía
Playwright) sobre un servidor estático local: login válido/inválido, registro con precarga
automática de categorías, CRUD completo de movimientos y categorías, definición de presupuesto y
actualización de la barra de progreso, renderizado de gráficas, eliminación con confirmación,
cierre de sesión, acceso como administrador y verificación de la protección de rutas por rol (un
administrador que intenta abrir `dashboard.html` es redirigido automáticamente a `admin.html`, y
viceversa). El detalle está en `docs/06-CHECKLIST.md`.
