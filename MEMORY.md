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

## Aprendizajes y errores a evitar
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

## Próximos pasos
- Raul decide la publicación en `posierp.netlify.app`; antes hay que volver a pedir respaldos.
- La Parte B no empieza hasta cerrar la A y acordar el orden con la persona.
