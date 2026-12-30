# MEMORY.md — Posi ERP
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no
aporte.

## Estado actual
- 2026-12-28: fase A0 de [PLAN.md](PLAN.md) en curso. Solo faltan las aprobaciones de la tabla de estado.
- A1 (datos y clientes) terminada y aprobada el 2026-12-28.
- A2 (cotizador con versiones) terminada y aprobada el 2026-12-28, salvo el enlace a WhatsApp.
- A3 (crédito, convenios y condiciones financieras) terminada y aprobada el 2026-12-28.
- A4 (cobros, enlaces, facturación y conciliación) terminada y aprobada el 2026-12-28.
- A5 (reglas de avance entre etapas) terminada y aprobada el 2026-12-28.
- A6 (ajustes, comisiones, alertas y textos) terminada y aprobada el 2026-12-28.
- A7 (comprobación de igualdad) terminada y aprobada el 2026-12-28, sin cambios de código. Las diferencias aceptadas están en la sección A7 del plan.
- B0 (usuarios y roles de demostración) hecha el 2026-12-28; falta que la persona la apruebe en pantalla.

- C1 (base de datos y acceso real): pasos 1 a 3 hechos el 2026-12-29; el 2026-12-30 pasaron al servidor todos los datos y archivos (pasos 4 a 6). Falta publicarla y probarla en Netlify. Detalle en la sección C1 del plan.

## Aprendizajes y errores a evitar
- La herramienta de Netlify falla si la carpeta está vinculada al proyecto (`v_2/.netlify/state.json`): busca `v_2/v_2`. Sin vincular funciona. Además añade `.netlify` a `v_2/.gitignore` cada vez que se ejecuta: no subir ese cambio sin que Raul lo acepte.
- En Windows sin «Modo de desarrollador» el plugin de Netlify no puede preparar las funciones (enlaces entre carpetas) y `pnpm dev` se cierra. El servidor se prueba empaquetando las funciones con esbuild y una base en memoria (`@netlify/database-dev`), desde un guion temporal fuera del repositorio.
- `@netlify/neon` es el paquete antiguo; el vigente es `@netlify/database`, que debe estar instalado para que Netlify cree la base. La conexión lee `NETLIFY_DB_URL`.
- `main` muestra commits que no están en `dev`, pero son solo fusiones: no hay contenido que traer.
- Vite no deja abrir dos servidores del proyecto: usa el que ya esté abierto. `http://[::1]:5173` tiene datos separados de `http://localhost:5173`, útil para probar sin tocar los de la persona.

## Decisiones (y por qué)
- Se conserva el `.gitignore` de la raíz: ya cubre `.netlify`, `.env`, dependencias y compilación.
- No se piden respaldos de `posierp.netlify.app`: aún nadie la usa. Volver a preguntarlo antes de publicar (A7).
- Todo dato guardado pasa por `completeDatabase` (`services/migration.ts`); si una fase añade campos, se completan ahí.
- `clientId` solo queda en ventas antiguas, para prellenar fichas. Las ventas nuevas usan `customerId` y `customerSnapshot`.
- Las reglas de cotización están en `services/quotes.ts`; el cobro neto (`netPaid`), en `services/sales.ts`, igual que la factura neta y el saldo (`saleBalance`).
- Las reglas de crédito, convenios y condiciones de la venta están en `services/finance.ts` (A3). Los nombres de modalidades y estados son constantes en `data/constants.ts`.
- Una cotización aprobada a crédito no ocupa cupo hasta la etapa 4. Por eso dos cotizaciones pueden quedar aprobadas, pero `creditAdvanceError` impide que la segunda pase a orden si ya no hay cupo.
- Diferencia con la referencia: al reeditar una venta se calcula el cupo sin ella. La referencia suma su saldo al disponible y, si el cupo ya estaba excedido, permite aprobar de más.
- Enlaces, cobros y facturación están en `services/payments.ts` (A4). La validación común es `financeGateError` (`services/finance.ts`); con `dispatch` añade el control de cobro previo al despacho.
- Las reglas para salir de cada etapa están en `services/stages.ts` (A5): `stageBlock` mira la venta y `advanceError` añade lo del formulario. Un adjunto suelto en la etapa 8 no sustituye al comprobante de Facturación.
- Los ajustes están en `services/adjustments.ts` (A6). No modifican el comprobante ni los cobros: el efecto sale de `netInvoice` y `netPaid`.
- Diferencias con la referencia (A6): una venta cancelada no admite más operaciones ni cuenta como cotización activa o cartera vencida, y al confirmar un ajuste que cambia el saldo se revocan los enlaces pendientes.
- Las referencias de cobro se comparan sin distinguir mayúsculas ni espacios sobrantes; la referencia sí las distingue.
- El enlace a WhatsApp está permitido en `AGENTS.md` desde el 2026-12-28, pero sigue «Copiar mensaje» hasta que haya un número que conectar.
- Los documentos automáticos guardan una copia y no se rehacen: si se revisa una venta que ya tenía «Orden de compra», esta conserva los importes anteriores, igual que en la referencia. Consultar si se corrige.

- Los permisos (B0) están en `services/permissions.ts`: una misma regla (`Guard`) oculta el botón, bloquea el panel e impide guardar con `save(guard, …)`. Son una simulación, no seguridad.
- Los datos se cambian con `run` (`services/operations.ts` y `areaOperations.ts`): así la misma regla vale en la demostración y en el servidor. `save` queda solo para las fichas de usuario de la demostración.
- Para crear muchos registros a la vez se usa `bulkUid`: `uid` se repite si se llama cientos de veces en el mismo instante.
- Con cuentas reales, el navegador no tiene las ventas de otros: los cupos, avisos y bloqueos llegan calculados en `insights`.
- El servidor fija la zona horaria de Ecuador (`netlify/lib/shared.ts`); sin eso, desde las 19:00 las fechas serían las del día siguiente.
- El autor se registra en un único lugar, `signChanges` (`services/audit.ts`). Los registros anteriores muestran «Sin registrar».

- Acceso real (C1): el servidor decide quién es el usuario y la lista de usuarios; `SessionProvider` envuelve a `ErpProvider`. `useSession().demo` distingue la demostración local de las cuentas reales. La cédula solo se envía a Coordinación General.
- El agente no crea ni conoce contraseñas reales: la primera cuenta se crea en pantalla con el código `SETUP_CODE` que Raul guarda en Netlify.

## Próximos pasos
- Raul decide la publicación en `posierp.netlify.app`; antes hay que volver a pedir respaldos.
- De la Parte B solo está autorizado B0; el orden de B1–B8 se acuerda con la persona.
- C1: publicar y probar en Netlify. Antes de unas 400 ventas hay que dividir la lista: Netlify admite 6 MB por respuesta.
