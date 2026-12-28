# MEMORY.md — Posi ERP
Memoria del proyecto entre sesiones. Máximo ~50 líneas: resume o elimina lo que ya no
aporte.

## Estado actual
- 2026-12-28: fase A0 de [PLAN.md](PLAN.md) en curso. Solo faltan las aprobaciones de la tabla de estado.
- A1 (datos y clientes) terminada y aprobada el 2026-12-28.

## Aprendizajes y errores a evitar
- `main` muestra commits que no están en `dev`, pero son solo fusiones: no hay contenido que traer.
- Vite no deja abrir dos servidores del proyecto: usa el que ya esté abierto. `http://[::1]:5173` tiene datos separados de `http://localhost:5173`, útil para probar sin tocar los de la persona.

## Decisiones (y por qué)
- Se conserva el `.gitignore` de la raíz: ya cubre `.netlify`, `.env`, dependencias y compilación.
- No se piden respaldos de `posierp.netlify.app`: aún nadie la usa. Volver a preguntarlo antes de publicar (A7).
- Todo dato guardado pasa por `completeDatabase` (`services/migration.ts`); si una fase añade campos, se completan ahí.
- `clientId` solo queda en ventas antiguas, para prellenar fichas. Las ventas nuevas usan `customerId` y `customerSnapshot`.

## Próximos pasos
- Sigue A2 (cotizador con versiones), que necesita la aprobación de la persona.
- Antes de A2, A3, A4 y A6, obtener las aprobaciones de Raul que indica el plan.
