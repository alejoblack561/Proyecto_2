# Fase 4 — Modelo de datos y persistencia en localStorage

## 4.1 Claves de almacenamiento

Todas las claves están centralizadas en `js/config.js` (`Finanzas.CONFIG.STORAGE_KEYS`) para que
ningún módulo use literales sueltos:

| Clave | Contenido |
|---|---|
| `finanzas_users` | Arreglo de usuarios (administradores y usuarios). |
| `finanzas_session` | Objeto con la sesión activa (o ausente si no hay nadie autenticado). |
| `finanzas_transactions` | Arreglo de movimientos (ingresos y gastos) de todos los usuarios. |
| `finanzas_categories` | Arreglo de categorías de todos los usuarios. |
| `finanzas_budgets` | Arreglo de presupuestos mensuales de todos los usuarios. |
| `finanzas_seed_version` | Número de versión de los datos de ejemplo ya sembrados. |

## 4.2 Por qué esta estructura (una colección plana por entidad)

Se optó por **un arreglo plano por tipo de entidad**, cada registro con su propio `id` y un
`userId` que indica el dueño, en lugar de anidar los datos dentro de cada usuario
(`user.transactions = [...]`). Razones:

1. **Consultas simples y uniformes**: filtrar "todas las transacciones de todos los usuarios de
   agosto" (necesario para los reportes del administrador) es trivial sobre un arreglo plano
   (`transactions.filter(...)`), mientras que anidar por usuario obligaría a aplanar la estructura
   en cada reporte agregado.
2. **Un único punto de verdad por entidad**: actualizar un movimiento no requiere encontrar primero
   al usuario y luego el movimiento dentro de un array anidado; se busca directamente por `id`.
3. **Coherente con cómo lo haría un backend real**: esta forma es equivalente a tener una tabla
   `transactions` con clave foránea `user_id` en una base de datos relacional, lo que facilita una
   futura migración a un backend real sin rediseñar el modelo.
4. **Evita duplicar el objeto usuario** dentro de cada movimiento o categoría (solo se guarda el
   `userId`, no el nombre/correo), evitando inconsistencias si el usuario cambia sus datos.

## 4.3 Modelo de Usuario

```jsonc
{
  "id": "user_m0x1abc_de4f21",
  "name": "Usuario Demo",
  "email": "usuario@finanzas.com",
  "passwordHash": "h123456789012",
  "role": "user",           // "user" | "admin"
  "createdAt": "2026-08-01T00:00:00.000Z"
}
```

- `passwordHash` se genera con un hash simple no reversible (`UserModel.simpleHash`), documentado
  como limitación en `docs/02-ARQUITECTURA.md` §2.7 (no hay backend que permita un hash
  criptográfico con sal de forma segura en el cliente).
- `role` determina qué panel puede abrir el usuario (`dashboard.html` vs. `admin.html`) y qué
  puede ver el administrador.

## 4.4 Modelo de Categoría

```jsonc
{
  "id": "cat_m0x1abc_de4f22",
  "userId": "user_m0x1abc_de4f21",
  "name": "Alimentación",
  "type": "expense",         // "income" | "expense"
  "color": "#dc3545",
  "isDefault": true,
  "createdAt": "2026-08-01T00:00:00.000Z"
}
```

- Acotada por `userId`: cada usuario tiene su propio conjunto de categorías, editable y
  eliminable sin afectar a otros usuarios (ver ambigüedad #1 en `docs/01-ANALISIS.md`).
- `isDefault` distingue las 11 categorías sembradas automáticamente al registrarse de las que el
  usuario crea manualmente (solo afecta el badge visual "Predefinida"/"Personalizada"; ambas se
  pueden editar y eliminar igual).
- Restricción de integridad: no se puede eliminar una categoría con movimientos asociados
  (`TransactionService.countByCategory` se consulta antes de borrar).

## 4.5 Modelo de Movimiento (Transaction)

```jsonc
{
  "id": "txn_m0x1abc_de4f23",
  "userId": "user_m0x1abc_de4f21",
  "type": "expense",          // "income" | "expense"
  "amount": 320,
  "categoryId": "cat_m0x1abc_de4f22",
  "description": "Mercado del mes",
  "date": "2026-08-03",        // formato ISO AAAA-MM-DD
  "createdAt": "2026-08-01T00:00:00.000Z",
  "updatedAt": "2026-08-01T00:00:00.000Z"
}
```

- `date` en formato `AAAA-MM-DD` permite ordenar y filtrar por rango con comparación de strings
  (`transaction.date >= startDate`), sin parsear fechas en cada filtro.
- `amount` se guarda siempre positivo; el signo (ingreso/gasto) lo determina el campo `type`, no
  el signo del número — así los cálculos de suma no dependen de convenciones de signo.

## 4.6 Modelo de Presupuesto (Budget)

```jsonc
{
  "id": "budget_m0x1abc_de4f24",
  "userId": "user_m0x1abc_de4f21",
  "month": "2026-08",          // formato AAAA-MM
  "amount": 1200,
  "createdAt": "2026-08-01T00:00:00.000Z",
  "updatedAt": "2026-08-01T00:00:00.000Z"
}
```

- Único por `userId + month`: `BudgetService.setBudget` busca primero si ya existe presupuesto
  para ese mes y lo actualiza en lugar de duplicarlo.

## 4.7 Modelo de Sesión

```jsonc
{
  "userId": "user_m0x1abc_de4f21",
  "name": "Usuario Demo",
  "email": "usuario@finanzas.com",
  "role": "user",
  "loginAt": "2026-08-06T14:00:00.000Z"
}
```

Objeto deliberadamente mínimo: nunca contiene `passwordHash`.

## 4.8 Persistencia, actualización y recuperación

- **Persistencia**: `StorageService.setItem(key, value)` serializa con `JSON.stringify` y escribe
  de forma síncrona; cada operación de un servicio (crear/editar/eliminar) reescribe el arreglo
  completo de esa entidad, garantizando que `localStorage` siempre refleje el estado más reciente.
- **Actualización**: los controladores nunca mutan el DOM "a mano" tras un cambio; siempre vuelven
  a pedir los datos actuales a los servicios y repintan (`refreshAll()`), evitando que la vista se
  desincronice del estado persistido.
- **Recuperación**: `StorageService.getItem(key, fallback)` deserializa con `JSON.parse` dentro de
  un `try/catch`; si el contenido está corrupto o no existe, retorna el `fallback` (normalmente un
  arreglo vacío) en lugar de romper la aplicación.
- **Sincronización**: al ser una aplicación de una sola pestaña por sesión de uso típico, no se
  requiere sincronización entre pestañas; de necesitarse, `StorageService` es el único lugar donde
  se agregaría un listener del evento `storage` del navegador.
- **Manejo de errores de almacenamiento**: `StorageService.isAvailable()` detecta si
  `localStorage` está deshabilitado (modo privado estricto, cuota agotada) y todas las escrituras
  están envueltas en `try/catch`, lanzando mensajes de error entendibles que los controladores
  muestran como toast en lugar de fallar en silencio o con un error de consola críptico.
