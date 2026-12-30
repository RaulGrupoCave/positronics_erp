# Plan de desarrollo — POSI ERP

Última actualización: 28 de diciembre de 2026.

Este documento permite que cualquier agente o persona continúe el desarrollo sin conocer las conversaciones anteriores.

**Prioridad actual: que este proyecto quede igual que la versión publicada (`posierp`), con las pantallas y las reglas financieras que faltan aquí.** No empieces la Parte B ni la C hasta terminar la Parte A.

## 1. Cómo usar este documento

1. Lee primero [AGENTS.md](AGENTS.md). Si algo de este plan choca con esas reglas, mandan las reglas.
2. Busca en «Estado de las fases» la primera fase sin terminar y trabaja solo en ella.
3. Comprueba que tiene las aprobaciones indicadas. Estar escrito aquí no equivale a estar aprobado.
4. Al terminar, verifica los criterios de la fase, actualiza su estado, añade una línea al registro del final y actualiza el [MEMORY.md](MEMORY.md)

### Estado de las fases

| Fase | Contenido | Estado | Aprobación previa |
|---|---|---|---|
| A0 | Preparación | En curso: faltan las aprobaciones de Raul | `.gitignore`: confirmado el 2026-12-28 |
| A1 | Datos y clientes | Terminada | Persona: aprobada el 2026-12-28 |
| A2 | Cotizador con versiones | Terminada | Persona: aprobada el 2026-12-28. Raul: enlace a WhatsApp permitido el 2026-12-28; falta el número |
| A3 | Crédito, convenios y condiciones financieras | Terminada | Persona: aprobada el 2026-12-28. Raul: aprobaciones simuladas, aprobadas el 2026-12-28 |
| A4 | Cobros, enlaces, facturación y conciliación | Terminada | Persona: aprobada el 2026-12-28. Raul: pagos simulados, aprobados el 2026-12-28 |
| A5 | Reglas de avance entre etapas | Terminada | Persona: aprobada el 2026-12-28 |
| A6 | Ajustes, comisiones, alertas y textos | Terminada | Persona: aprobada el 2026-12-28. Raul: reembolsos simulados, aprobados el 2026-12-28 |
| A7 | Comprobación de igualdad | Terminada | Persona: aprobada el 2026-12-28. Raul: falta decidir la publicación |
| B0 | Usuarios y roles de demostración | Hecha, falta que la persona la apruebe en pantalla | Raul: aprobada el 2026-12-28 en `AGENTS.md` |
| B1–B8 | Mejoras de la demostración | No iniciar | Terminar la Parte A |
| C1 | Base de datos y acceso real | Construida y probada en el equipo; falta publicarla y probarla en Netlify | Raul: aprobada el 2026-12-29 en `AGENTS.md` |
| C (resto) | Producción | No iniciar | Diseño de Raul |

Estados posibles: Pendiente, En curso, En revisión, Terminada, Bloqueada (indica el motivo).

## 2. Situación actual

| | Este proyecto | Versión publicada |
|---|---|---|
| Dónde está | Carpeta `v_2`, rama `dev` | <https://posierp.netlify.app> |
| Tecnología | React, TypeScript y Vite | Un solo archivo HTML |
| Opciones de menú | 38 | 43 |
| Datos | `localStorage`, clave `posi-erp-v1-2026` | La misma clave, en otra dirección |

- **Referencia fija:** <https://6b2d2a914d868a228682e579--posierp.netlify.app>. Es la copia del 24 de diciembre de 2026 y no debería cambiar aunque se publique otra versión. Compara siempre contra ella. Su código se puede leer con «Ver código fuente».
- **La referencia sirve para copiar comportamiento, no código.** Usa `innerHTML`, que está prohibido aquí. Todo se reescribe con componentes de React.
- **Los datos no están en Netlify.** Están en el navegador de cada persona y ligados a la dirección. Solo se rescatan con «Configuraciones → Exportar respaldo de demo».
- Ninguna versión tiene servidor, usuarios, pagos reales ni facturación electrónica real.

### Lo que solo existe aquí y no se debe perder

- Importación de catálogo desde Excel (`utils/excel.ts`, `overlays/ImportModal.tsx`).
- Búsqueda del cliente por cédula en el cotizador (`pages/QuotePage.tsx`).
- Tamaños de letra como variables en `rem` (`styles/base.css`).

### Pantallas que faltan

| Menú | Opción | Identificador en la referencia | Fase |
|---|---|---|---|
| Comercial | Enlaces de pago | `links` | A4 |
| Comercial | Metas y comisiones | `commissions` | A6 |
| Financiero | Conciliación de pagos | `conciliation` | A4 |
| Financiero | Anulaciones y notas de crédito | `adjustments` | A6 |
| Financiero | Devoluciones y reembolsos | `returns` | A6 |

Orden final de los dos menús:

- **Comercial:** CRM y prospección, Clientes, Clientes corporativos, Cotizador, Órdenes de compra, Enlaces de pago, Convenios empresariales, Posventa, Metas y comisiones.
- **Financiero:** Facturación electrónica, Créditos y cupos empresariales, Aprobaciones financieras, Cuentas por cobrar, Cuentas por pagar, Tesorería, Conciliación de pagos, Anulaciones y notas de crédito, Devoluciones y reembolsos, Rentabilidad.

No añadas al menú una opción cuya pantalla todavía no exista.

## 3. Criterios técnicos comunes

- **Dónde va cada cosa:** cálculos y validaciones en `services/`, pantallas en `pages/`, paneles en `overlays/`, estilos en `styles/`. Las reglas financieras no se escriben dentro de los componentes.
- **Pantalla nueva:** `ViewId` en `types/index.ts`, `data/navigation.ts` y `pages/PageRouter.tsx`.
- **Panel nuevo:** `Overlay` en `types/index.ts` y `overlays/OverlayHost.tsx`.
- **Guardar:** usa siempre `save()` de `ErpContext`, que trabaja sobre una copia de la última versión de los datos. Vuelve a validar dentro de esa copia si antes hubo una operación asíncrona, como leer un archivo.
- **Dinero:** redondea a dos decimales con una única función compartida: `Math.round((n + Number.EPSILON) * 100) / 100`.
- **Textos de prueba:** conserva las marcas «(demo)» y los avisos de que no se cobra, no se factura y no se aprueba de verdad.
- **Adjuntos:** máximo 750 KB por archivo, con `tooLarge` y `readAttachments`.
- **Etapas:** en el código se cuentan desde 0; en pantalla y en este documento, «etapa 8» es `stage === 7`. Usa las constantes de `SALE_STAGE` y añade las que falten.
- No hay pruebas automáticas ni paquetes para ellas. Cada fase se comprueba con `pnpm build`, `pnpm lint` y los casos manuales.

---

# Parte A — Igualar este proyecto con `posierp`

## A0. Preparación

- [x] Pedir a quienes usan `posierp.netlify.app` que exporten su respaldo. No hizo falta: el 2026-12-28 se confirmó que todavía nadie la usa. Si alguien empieza a usarla, pedir el respaldo y no subirlo al repositorio.
- [x] Decidir si se conserva el `.gitignore` de la raíz. Se conserva; ignora `.netlify`, `.env`, dependencias, compilación y archivos del editor.
- [x] Pedir a Raul las aprobaciones de la tabla de estado.
- [x] Confirmar que `dev` está actualizada y que `pnpm build` y `pnpm lint` pasan antes de cambiar nada.

## A1. Datos y clientes

### Modelo de datos

Los nombres de los campos deben coincidir con estos, porque son los que ya contienen los respaldos de la versión publicada.

| Entidad | Campos |
|---|---|
| `Database` (nuevos) | `customers`, `agreements` |
| `Customer` | `id`, `kind`, `idType`, `taxId`, `name`, `email`, `phone`, `contact`, `tradeName`, `owner`, `billing`, `sameAddress`, `shipping`, `created`, `updated`, `credit?` |
| `Address` | `country`, `province`, `city`, `street`, `reference`, `postal` |
| `Credit` | `status`, `limit`, `days`, `until`, `note`, `at`, `history` |
| `Agreement` | `id`, `name`, `company` (id del cliente), `type`, `status`, `until`, `owner`, `document`, `terms`, `rules` |
| `Sale` (nuevos) | `customerId?`, `customerSnapshot?`, `quoteTotals?`, `versions`, `finance`, `links`, `payments`, `invoice?`, `adjustments` |
| `QuoteTotals` | `subtotal`, `discount`, `shipping`, `rate`, `tax`, `amount` |
| `QuoteVersion` | `number`, `at`, `customer`, `lines`, `totals`, `decision?` (`status`, `evidence`, `at`) |
| `Finance` | `mode`, `status`, `billing`, `agreement`, `beneficiary`, `payer`, `advance`, `due`, `validUntil`, `note`, `supply`, `accepted`, `at` |
| `PaymentLink` | `id`, `purpose`, `amount`, `until`, `status`, `created`, `version`, `provider` |
| `Payment` | `id`, `method`, `reference`, `amount`, `date`, `status` |
| `Invoice` | `status`, `amount`, `reference`, `customer`, `at` |
| `Adjustment` | `id`, `type`, `amount`, `reason`, `status`, `at`, `evidence?`, `reviewed?` |
| `SaleDoc` (nuevos) | `version?`, `snapshot?` (`customerSnapshot`, `lines`, `client`, `amount`, `quoteTotals`) |

### Conversión de datos guardados

- [x] Crear una función única que complete los datos antiguos: listas vacías donde falten y, en cada venta, `finance` con `mode: 'Contado'`, `status: 'Pendiente'` y `billing: 'Solicitud a Financiero'`.
- [x] Aplicarla en los tres puntos de entrada: al abrir la aplicación, al recibir cambios de otra pestaña y al restaurar los datos de ejemplo.
- [x] Conservar todo lo existente, incluido el importe `paid` de ventas sin detalle de cobros. No inventar cobros para justificarlo.
- [x] Aplicarla dos veces debe dar el mismo resultado que una.
- [x] Mantener la clave `posi-erp-v1-2026`. Cambiarla haría desaparecer los datos de todos.
- [x] No crear fichas a partir de `clientId`: solo hay cédula y nombre, y la ficha exige más datos. Úsalo para prellenar el formulario.

### Ficha de cliente

- [x] Tipos de cliente: Persona natural, Empresa.
- [x] Tipos de identificación: `04` RUC, `05` Cédula, `06` Pasaporte, `08` Identificación del exterior.

| Dato | Validación |
|---|---|
| RUC | 13 dígitos |
| Cédula | 10 dígitos |
| Pasaporte o exterior | 2 a 20 letras, números, espacios, puntos o guiones |
| Nombre, tipo de cliente y asesor | Obligatorios |
| Correo | Formato válido |
| Teléfono | 7 a 25 caracteres y al menos 7 dígitos |
| Contacto | Obligatorio solo para empresas |
| Dirección de facturación | País, provincia, ciudad y calle obligatorios |
| Dirección de entrega | «Es la misma dirección de facturación»; al desmarcar, exige los mismos campos |
| Duplicados | No repetir tipo y número de identificación |

Nombre comercial, referencia y código postal son opcionales. La identificación se guarda sin espacios sobrantes y en mayúsculas.

### Pantallas

- [x] Clientes y Clientes corporativos (solo empresas): búsqueda, tabla, estado de la ficha y botón de alta.
- [x] Detalle del cliente: datos, editar, nueva cotización e historial de operaciones.
- [x] «Nuevo prospecto / venta»: elegir cliente registrado o crear uno sin perder lo escrito. Etapa de ingreso: Prospección, Visitas y reuniones, Cotización u Orden de compra confirmada.
- [x] Expediente de venta: sección «Ficha del cliente», con vincular o registrar.
- [x] Al vincular, guardar `customerId`, `client` y una copia en `customerSnapshot`. No se puede cambiar el cliente si hay un comprobante adjunto.
- [x] Cotizador: la búsqueda por cédula existente pasa a consultar `customers` y acepta también RUC y las demás identificaciones.
- [x] Añadir el canal `PosiEmpresa` y su barra en el dashboard.

**Se considera terminada cuando:** abre sin errores un respaldo de cada versión; un cliente incompleto o repetido no se guarda; editar una ficha no altera las copias de ventas anteriores.

## A2. Cotizador con versiones

### Cálculo

```text
subtotal  = suma de cantidad × precio
impuesto  = (subtotal − descuento + envío cobrado) × porcentaje / 100
total     = subtotal − descuento + envío cobrado + impuesto
```

- [x] Descuento, envío cobrado e impuesto no pueden ser negativos; el impuesto llega como máximo a 100 %.
- [x] No guardar sin ficha completa y productos, con total cero o con descuento mayor que el subtotal.
- [x] El impuesto lo escribe la persona. No fijar tarifas en el código.

### Versiones

- [x] Cada guardado añade una versión con copia de cliente, líneas y totales. Las anteriores no se modifican.
- [x] «Crear / revisar cotización» desde el expediente actualiza la **misma** operación. Solo hasta la etapa 5 (`stage <= 4`).
- [x] No permitir revisar si hay cobro neto registrado.
- [x] Al guardar una versión: la venta queda en la etapa 3 (Cotización), `status` vuelve a «Pendiente», `accepted` y `supply` a falso, y se revocan los enlaces pendientes.
- [x] Generar el documento «Cotización vN».
- [x] Vista del cliente sin costos ni márgenes, con respuesta «Aceptada» o «Solicitar cambios» y evidencia obligatoria.
- [x] Rechazar la respuesta si la cotización venció, la venta pasó de la etapa 5 o ya hay factura.
- [x] «Solicitar cambios» quita la aceptación, vuelve la aprobación a «Pendiente» y revoca los enlaces pendientes.

### Documentos y envíos

- [x] Los documentos automáticos guardan `snapshot`; al imprimir se usan esos datos y no los actuales.
- [x] Cotización impresa: identificación, direcciones, contacto y desglose de totales.
- [x] Despacho y nota de entrega: dirección y teléfono de entrega, sin precios. Orden de pedido: solo productos y costos de ese proveedor.
- [x] Borrador de correo con `mailto:`.
- [ ] Borrador de WhatsApp con `wa.me`. Permitido en `AGENTS.md` el 2026-12-28, pero aún no hay un número que conectar. Mientras tanto se ofrece «Copiar mensaje».

**Se considera terminada cuando:** cotizar un prospecto no crea otra operación; tras cambiar precios, la versión 1 se imprime igual que antes.

## A3. Crédito, convenios y condiciones financieras

### Cálculos compartidos

```text
cobro neto   = máx(0, pagado − reembolsos confirmados)
factura neta = máx(0, facturado − anulaciones y notas de crédito confirmadas)
saldo        = máx(0, (factura neta si hay factura; si no, valor de venta) − cobro neto)
exposición   = suma de saldos de las ventas del cliente que cumplen las condiciones de abajo
disponible   = máx(0, cupo − exposición)
```

La exposición solo cuenta ventas no canceladas, desde la etapa 4 (`stage >= 3`), con modalidad Crédito empresarial o Convenio empresarial y estado «Aprobado (demo)».

Aquí «hay factura» significa que existe `invoice`, incluso si solo es una solicitud de emisión.

### Crédito

- [x] Estados: En evaluación, Aprobado (demo), Rechazado, Suspendido.
- [x] Para aprobar: cupo y plazo mayores que cero y vigencia no vencida. El cupo no puede quedar por debajo de la exposición.
- [x] Guardar cada evaluación en `history`.
- [x] Pantalla «Créditos y cupos empresariales»: cupo, utilizado, disponible y vigencia por empresa.

### Convenios

- [x] Tipos: Compra institucional, Beneficio colaboradores, Descuento de nómina. Estados: Borrador, Activo, Suspendido.
- [x] Obligatorios: nombre, empresa, tipo, estado, vigencia, responsable, documento y condiciones de pago.
- [x] No activar un convenio con fecha vencida. Mostrar «Vencido» cuando pase la fecha.

### Condiciones de la venta

- [x] Modalidades: Contado, Crédito empresarial, Anticipo y saldo, Convenio empresarial.
- [x] Estados: Pendiente, En evaluación, Aprobado (demo), Rechazado.
- [x] Facturación: «Solicitud a Financiero» o «Automática si es elegible (pendiente de integración)».
- [x] Campos de `Finance`, con casillas de validación de Compras y aceptación del cliente. La evidencia es obligatoria.
- [x] Exigir ficha completa antes de guardar.

| Modalidad | Para aprobar |
|---|---|
| Crédito empresarial | Crédito aprobado, vigente y con cupo suficiente |
| Convenio empresarial | Convenio activo y vigente, y responsable de pago |
| Anticipo y saldo | Vencimiento y anticipo mayor que cero, sin superar la venta |

- [x] Al reeditar una venta que ya consume cupo, no contar su saldo dos veces.
- [x] En crédito sin vencimiento, proponer hoy más los días de plazo.
- [x] Pantalla «Aprobaciones financieras» con las ventas desde la etapa 3.

**Se considera terminada cuando:** dos ventas que juntas superan el cupo no pueden aprobarse ambas.

## A4. Cobros, enlaces, facturación y conciliación

> Pagos simulados aprobados el 2026-12-28. `AGENTS.md` prohíbe que parezcan reales: conserva las marcas «(demo)» y los avisos.

### Validación común (`gateFinance` en la referencia)

Impide continuar si ocurre cualquiera de estas situaciones:

1. La ficha del cliente está incompleta o el valor de venta es cero.
2. Falta la aceptación, la validación de Compras o la aprobación financiera.
3. La cotización venció y la venta aún no llega a la etapa 6 (`stage < 5`).
4. Crédito: no está aprobado o vigente, o supera el cupo. Antes de la etapa 4 se compara el saldo con el disponible; después, la exposición con el cupo.
5. Convenio: no está activo o vigente, o falta el responsable de pago.
6. Anticipo: faltan el vencimiento o un importe válido.
7. Solo para despacho: en Contado queda saldo, o en Anticipo el cobro neto no cubre el anticipo.

### Enlaces de pago

- [x] Solo se prepara una solicitud con estado «Pendiente de integración»; no se crea un enlace cobrable.
- [x] Debe superar la validación común.
- [x] «Total / saldo» debe ser el saldo exacto; «Anticipo», lo que falta del anticipo autorizado; también existe «Cuota».
- [x] La suma de enlaces pendientes y vigentes no supera el saldo.
- [x] Permitir revocar. Registrar un cobro revoca los enlaces pendientes.

### Cobros

- [x] Varios cobros por venta. Medios: Transferencia, Kushki, Otro autorizado.
- [x] Referencia obligatoria y única entre **todas** las ventas. Importe mayor que cero y no superior al saldo.
- [x] Guardar con estado «Conciliado (demo)» y sumar a `paid`.
- [x] Quitar el campo «Cobro total acumulado» de la etapa de liquidación.

### Facturación

- [x] «Solicitud de emisión» o «Comprobante adjunto (demo)». El segundo exige archivo XML o PDF y referencia.
- [x] Solo desde la etapa 8 (`stage >= 7`) y con la validación común superada.
- [x] Un solo comprobante por venta. Una solicitud sí puede completarse después.
- [x] El dashboard suma como facturado solo lo que tenga comprobante adjunto.

### Pantallas

- [x] Enlaces de pago, Conciliación de pagos, Facturación electrónica y Cuentas por cobrar.
- [x] Panel «Pagos, crédito y facturación» dentro del expediente.
- [x] Cuentas por pagar, Tesorería y Rentabilidad se quedan como están: en la referencia son iguales.

**Se considera terminada cuando:** no se puede cobrar de más ni repetir una referencia, y un enlace preparado no cuenta como cobro.

## A5. Reglas de avance entre etapas

Todas las etapas exigen una observación y una ficha de cliente completa.

| Para salir de | Requisito adicional |
|---|---|
| 3. Cotización | Versión guardada y aceptada. En crédito aprobado, cupo disponible |
| 5. Validación de compra | Validación común |
| 7. Facturación de compra | Factura adjunta o «crédito autorizado» |
| 8. Facturación de venta | Validación común con control de despacho y comprobante adjunto |
| 9. Orden de despacho | Validación común con control de despacho y guía adjunta |
| 13. Liquidación y pago | Sin ajustes pendientes y saldo en cero |

- [x] Reunir estas reglas en una sola función de `services/` que devuelva el motivo del bloqueo.
- [x] En la etapa 8, el adjunto del formulario de avance pasa a ser opcional: el comprobante se registra en Facturación.
- [x] Mantener los documentos automáticos que ya se generan.
- [x] Las ventas de ejemplo no tienen ficha. Deben poder vincularse y continuar.

**Se considera terminada cuando:** una venta de contado sin cobrar no llega a despacho y una venta con saldo no se cierra.

## A6. Ajustes, comisiones, alertas y textos

### Ajustes

Al solicitar se piden tipo, importe no negativo y motivo. La decisión es «Confirmado (demo)» o «Rechazado», con evidencia.

| Tipo | Condición para confirmar |
|---|---|
| Anulación de factura | Comprobante adjunto e importe igual a la factura neta |
| Nota de crédito total | Comprobante adjunto e importe igual a la factura neta |
| Nota de crédito parcial | Comprobante adjunto e importe entre cero y la factura neta |
| Reembolso | Importe mayor que cero, sin superar el cobro neto |
| Devolución de productos | Sin condición adicional en la referencia |
| Refacturación | Existe factura y su valor neto ya es cero |
| Cancelación comercial antes de facturar | Sin comprobante ni cobro neto. Marca `cancelled` y revoca enlaces |

- [x] «Anulaciones y notas de crédito» muestra todo salvo devoluciones y reembolsos, que van en su propia pantalla.
- [x] Un ajuste ya decidido no se vuelve a decidir. El comprobante y los cobros originales no se borran.

### Resto

- [x] Metas y comisiones: por asesor, cotizaciones, confirmado, facturas de prueba y cobro neto. La política de comisiones sigue pendiente; no inventarla.
- [x] Dashboard: tarjeta «Control financiero» con fichas completas, enlaces pendientes, ajustes pendientes y cartera vencida. «Ventas cobradas» usa el cobro neto.
- [x] Bandeja: «Alertas financieras» con ajustes pendientes y cartera vencida; ambas suman al contador de avisos.
- [x] Integraciones: sustituir «Facturación electrónica» por «Ecuafact / SRI» y añadir «Kushki», ambas pendientes de conexión.
- [x] Renombrar «Facturación» como «Facturación electrónica».

## A7. Comprobación de igualdad

Haz cada caso en la referencia y en este proyecto, con datos inventados:

- [x] Las 43 opciones de menú abren y están en el mismo orden.
- [x] Venta de contado completa, de prospecto a cierre.
- [x] Venta con anticipo: despacho tras el anticipo y cierre solo con saldo cero.
- [x] Venta a crédito: despacho con saldo pendiente, sin poder cerrarse.
- [x] Venta por convenio con responsable de pago.
- [x] Dos ventas que juntas superan el cupo.
- [x] Cambio de una cotización aceptada: nueva versión, enlaces revocados y nueva aprobación.
- [x] Referencia de cobro repetida y cobro mayor que el saldo.
- [x] Nota de crédito parcial, reembolso y cancelación comercial.
- [x] Venta con dos proveedores: dos órdenes de pedido, sin precios de venta.
- [x] Datos de un respaldo de cada versión, sin pérdidas.
- [x] Siguen funcionando el Excel, la búsqueda por identificación y los tamaños de letra.
- [x] Tema claro, tema oscuro y móvil.
- [x] `pnpm build` y `pnpm lint` sin errores.

**Publicación:** solo la decide Raul; un agente no publica. Debe hacerse en `posierp.netlify.app`, porque en otra dirección los usuarios no verían sus datos. Antes, volver a pedir respaldos. La carpeta que genera la compilación es `v_2/dist`.

### Diferencias encontradas con la referencia

Ninguna cambia el importe, el saldo ni las condiciones de avance de una venta. Se conservan salvo que Raul indique otra cosa:

- Descuento, envío o impuesto fuera de rango: la referencia los corrige sin avisar y guarda la cotización; aquí se bloquea con un aviso, como pide A2.
- Una venta cancelada no aparece en «Mis tareas» ni suma en «Cotizaciones activas».
- Las fechas financieras llevan el año. «Enlaces de pago» añade la columna «Vence» y «Aprobaciones financieras», la columna «Saldo».
- Los avisos explican el motivo concreto del bloqueo, y se ocultan los botones que no se pueden usar.
- Falta el borrador de WhatsApp: en su lugar está «Copiar mensaje» (ver A2).

### Comportamientos dudosos de la referencia

Para mantener la igualdad, **cópialos en la Parte A** y consulta después si se corrigen:

- El margen del cotizador no resta el descuento ni suma el envío cobrado.
- Un reembolso sin nota de crédito vuelve a abrir el saldo de la venta.
- Los convenios suman a la exposición de crédito, pero no se comprueba su cupo.
- El CRM muestra el cobro bruto y el dashboard el neto.
- «Bodega» y «Despachos» muestran las mismas operaciones.
- La cédula y el RUC solo se validan por cantidad de dígitos.
- Se puede ingresar una venta directamente como orden confirmada, sin cotización.
- Tras anular por completo una factura, el comprobante sigue contando como adjunto y el saldo queda en cero: la venta puede despacharse y cerrarse sin otra factura. «Refacturación» solo deja constancia; no permite registrar un comprobante nuevo.

---

# Parte B — Mejoras de la demostración

No existen en ninguna de las dos versiones. Acordar el orden con la persona.

| Bloque | Contenido |
|---|---|
| B0. Usuarios y roles | Fichas de usuario (demo), permisos por rol, selector «Ver como… (demo)», autor en los historiales y nadie aprueba lo que solicitó. Sin contraseñas: no protege los datos |
| B1. Ventas | Origen del lead, control de margen mínimo, reasignar asesor, devolver a una etapa anterior con motivo |
| B2. Compras | Confirmación del proveedor, faltantes, entregas parciales, obligaciones y vencimientos |
| B3. Logística | Recepciones y movimientos de bodega, rutas B2C y B2B, seguimiento, evidencia y entregas parciales |
| B4. Finanzas | Cuotas, mora, pagos a proveedores con aprobación, comisiones de pasarela separadas del depósito |
| B5. Catálogo | Marca, variantes, imágenes, tiempos de entrega y vigencia |
| B6. Requerimientos | Etapas propias de Tecnología (con pruebas e implementación), tiempo por etapa y SLA; rechazo en Cronopost |
| B7. Indicadores | Conversión, ventas por asesor y convenio, CPL, metas, filtros por fecha y acceso al detalle |
| B8. Comunicación | Menciones, comentarios por expediente y calendario mensual general |

# Parte C — Producción

**La diseña Raul. Un agente no debe empezarla por su cuenta.** Orden recomendado:

1. **Base:** servidor, base de datos central, archivos privados, ambientes separados y respaldos probados.
2. **Acceso:** usuarios, roles, permisos comprobados en el servidor, doble aprobación y auditoría.
3. **Traslado de reglas:** todas las validaciones de la Parte A pasan al servidor, con control de cambios simultáneos.
4. **Portal del cliente:** enlace seguro, con vencimiento y revocable.
5. **Pagos:** Kushki en pruebas; un aviso repetido no puede duplicar un cobro. Extractos bancarios y conciliación.
6. **Facturación:** Ecuafact en pruebas, con reglas aprobadas por Contabilidad. Ante una falla, consultar antes de reenviar.
7. **Otras conexiones:** WhatsApp, correo, ecommerce, transportistas y CAPTA AI.
8. **Salida:** pruebas de seguridad, de carga simultánea y de recuperación; capacitación y aceptación.

## C1. Base de datos y acceso real

Autorizada por la excepción «Parte C» de `AGENTS.md` (2026-12-29). Usa la base PostgreSQL de Netlify.

| Paso | Contenido | Estado |
|---|---|---|
| 1. Base | Paquetes, `v_2/netlify.toml` y conexión (`v_2/netlify/lib/db.ts`) | Hecho |
| 2. Tablas | `v_2/netlify/database/migrations`: usuarios, sesiones, historial y una tabla por tipo de dato | Hecho; probadas en la base local |
| 3. Acceso | Ingreso con cédula y contraseña, primera cuenta, contraseñas temporales y gestión de usuarios en el servidor | Hecho; falta probarlo publicado |
| 4. Permisos en el servidor | Las reglas de `services/permissions.ts` se comprueban en el servidor | Hecho; falta probarlo publicado |
| 5. Datos en el servidor | Los datos dejan el navegador y pasan a las tablas, con aviso de cambios simultáneos | Hecho para todos los datos; falta probarlo publicado |
| 6. Adjuntos | Archivos en un almacén privado | Hecho (tablas `sale_files` y `request_files`) |
| 7. Salida | Pruebas con los ocho roles, restaurar un respaldo y publicar (Raul) | Pendiente |

**Cómo funciona el acceso**

- El servidor son las funciones de `v_2/netlify/functions` (`/api/session`, `/api/setup`, `/api/login`, `/api/logout`, `/api/password`, `/api/users`, `/api/data`, `/api/file`, `/api/status`). Reutilizan las reglas de `src/services/users.ts` y `src/utils/credentials.ts`.
- **Primera cuenta:** mientras no haya usuarios, la aplicación muestra «Crear la primera cuenta». Exige el código que Raul guarda en Netlify como variable `SETUP_CODE` (16 caracteres o más). Nace con el rol Coordinación General y la pantalla no vuelve a aparecer.
- **Cuentas nuevas:** las crea Coordinación General con una contraseña temporal; la persona debe cambiarla al entrar. No hay registro libre ni recuperación por correo.
- **Protecciones:** contraseñas cifradas con scrypt, sesión de 12 horas en una cookie que el código no puede leer, bloqueo de 15 minutos tras cinco fallos y registro en `audit_log`.
- **Sin servidor** (`pnpm dev` en el equipo) la aplicación abre la demostración con «Ver como… (demo)» y los datos de ejemplo. Publicada, siempre exige cuenta. Los datos reales usan otra clave del navegador (`posi-erp-real-v1`) y empiezan vacíos.
- **En el navegador** solo quedan preferencias de pantalla: tema, menú abierto y vista del CRM.

**Cómo funcionan los datos compartidos**

- Los datos solo se cambian con las operaciones de `src/services/operations.ts` (ventas y clientes) y `areaOperations.ts` (requerimientos, Marketing, catálogo, proveedores y configuración). La demostración las aplica en el navegador; con cuentas reales, las aplica el servidor (`v_2/netlify/lib/shared.ts`) con los datos vigentes y de una en una.
- La facturación, los cobros y el despacho están dentro de la ficha de la venta, no en tablas propias. Los archivos van en `sale_files` y se descargan por `/api/file`.
- `src/services/sharedData.ts` decide qué recibe cada rol: sin costos para Comercial, sin importes para Bodega y sin ventas para Marketing y Tecnología. Los requerimientos los ven todas las áreas.
- Cada equipo consulta los cambios cada minuto, al volver a la ventana y después de guardar. Si dos personas editan lo mismo, la segunda recibe un aviso y no pisa el cambio.
- Si un equipo conserva datos de cuando se guardaban en el navegador, la barra permite descargar una copia y borrarlos. No se trasladan a la base.
- Una importación de catálogo se vuelve a calcular en el servidor; si el catálogo cambió desde el análisis, pide repetirlo.
- **Tamaño:** se envían todas las ventas visibles en una sola respuesta y Netlify admite hasta 6 MB. Una venta completa ocupa unos 11 KB, así que hay que dividir la lista antes de llegar a unas 400 ventas.

**Para publicar (Raul):** directorio base `v_2` en Netlify; variable `SETUP_CODE`; al publicar, Netlify crea la base y aplica las tablas. Una tabla aplicada no se modifica: se añade otro archivo.

**Pruebas en el equipo:** las tablas se aplican con `pnpm exec netlify database migrations apply`. El plugin de Netlify para `pnpm dev` no funciona en Windows sin el «Modo de desarrollador» (no puede crear enlaces entre carpetas), por eso no está en `vite.config.ts`.

Decisiones pendientes: contratos y accesos de Kushki, Ecuafact y bancos; servicios reales de CAPTA AI; políticas de crédito, anticipos, márgenes y comisiones; reglas tributarias; responsables y permisos definitivos.

La fuente de los requisitos es «POSI ERP - Documento maestro de arquitectura y desarrollo» (28 de diciembre de 2026). No está en el repositorio: pídelo a la persona antes de trabajar en las partes B o C.

---

# Registro de avance

| Fecha | Fase | Qué se hizo | Comprobado | Pendiente |
|---|---|---|---|---|
| 2026-12-28 | — | Comparación con `posierp` y creación de este plan | Lectura del código de ambas versiones, sin probarlas en pantalla | Empezar por A0 |
| 2026-12-28 | A0 | Se conserva el `.gitignore` de la raíz y se descarta pedir respaldos porque nadie usa `posierp` | `dev` igual que GitHub; `pnpm build` y `pnpm lint` sin errores | Aprobaciones de la tabla de estado |
| 2026-12-28 | A1 | Datos nuevos y conversión de los guardados, fichas de clientes, dos pantallas, vinculación con ventas y cotizador, canal `PosiEmpresa` | `pnpm build` y `pnpm lint`; en pantalla: datos de ambas versiones sin pérdidas, validaciones, duplicados, copias de ventas intactas, tema claro, oscuro y móvil | Nada; aprobada por la persona |
| 2026-12-28 | A2 | Descuento, envío e impuesto; versiones; vista y respuesta del cliente; documentos con copia de sus datos; borrador de correo y «Copiar mensaje» | `pnpm build` y `pnpm lint`; en pantalla: validaciones, misma operación al revisar, v1 impresa igual tras cambiar precios y ficha, bloqueos por cobro, etapa, vencimiento y factura; tema claro, oscuro y móvil | Aprobada por la persona. Enlace de WhatsApp: permitido, falta el número. «Copiar mensaje» confirmado por la persona |
| 2026-12-28 | A3 | Créditos y cupos, convenios, condiciones de la venta y aprobaciones financieras. Se adelantó de A5 una sola regla: al salir de Cotización con crédito aprobado se vuelve a comprobar el cupo | `pnpm build` y `pnpm lint`; en pantalla: validaciones de crédito, convenio y anticipo, dos ventas que superan el cupo, reedición sin contar el saldo dos veces, vencimiento propuesto; tema claro, oscuro y móvil | Nada; aprobada por la persona |
| 2026-12-28 | A4 | Validación común, solicitudes de enlace, cobros simulados, facturación de prueba, pantallas «Enlaces de pago» y «Conciliación de pagos», y panel del expediente. Se adelantó de A5: para salir de Liquidación el saldo debe ser cero, y el comprobante registrado sustituye al adjunto de la etapa 8 | `pnpm build` y `pnpm lint`; reglas comprobadas una a una; en pantalla: venta de contado de la etapa 8 al cierre, referencia repetida, cobro de más, revocación, archivo grande o no válido y doble clic; tema claro, oscuro y móvil | Nada; aprobada por la persona |
| 2026-12-28 | A5 | Reglas de avance reunidas en `services/stages.ts`, aviso en el expediente con lo que falta para avanzar y adjunto opcional en la etapa 8 | `pnpm build` y `pnpm lint`; reglas comprobadas una a una; en pantalla: venta de ejemplo de contado, de vincular la ficha en la etapa 6 al cierre, archivo grande y doble clic; tema claro en escritorio y oscuro en móvil | Nada; aprobada por la persona. Los recorridos completos con anticipo, crédito y convenio quedan para A7 |
| 2026-12-28 | A6 | Ajustes con solicitud y decisión, pantallas «Anulaciones y notas de crédito», «Devoluciones y reembolsos» y «Metas y comisiones», control financiero en el dashboard, alertas en la bandeja y textos. Las ventas canceladas quedan bloqueadas y los ajustes que cambian el saldo revocan los enlaces pendientes | `pnpm build` y `pnpm lint`; 36 comprobaciones de reglas; en pantalla: reembolso rechazado y confirmado, importe de más, cancelación comercial, doble clic, 43 opciones de menú; tema claro y oscuro, escritorio y móvil | Aprobada por la persona. Notas de crédito y anulaciones: reglas comprobadas, recorrido en pantalla pendiente para A7 |
| 2026-12-28 | A7 | Comparación con la referencia: los mismos pasos y datos inventados en ambas versiones. No hizo falta cambiar código | `pnpm build` y `pnpm lint`; 43 opciones de menú en el mismo orden; ventas de contado con dos proveedores, anticipo, crédito, convenio y cupo; cambio de cotización; ajustes; totales de 27 pantallas; documentos impresos; respaldo de cada versión sin pérdidas; Excel, búsqueda y tamaños de letra; tema claro, oscuro y móvil. Los pasos se ejecutaron con un guion que pulsa los botones y rellena los formularios | Aprobada por la persona. Publicación: la decide Raul; antes, volver a pedir respaldos |
| 2026-12-29 | C1 | Paquetes de Netlify, 15 tablas, servidor de acceso (primera cuenta, ingreso, cierre, cambio de contraseña y usuarios), pantallas de ingreso y ficha de usuario con cédula y contraseña temporal. La demostración queda solo para `pnpm dev` | `pnpm build` y `pnpm lint`; tablas aplicadas en la base local y 9 reglas probadas; 45 comprobaciones del servidor contra una base en memoria; en pantalla, con un servidor temporal: primera cuenta, código incorrecto, usuario nuevo, contraseña temporal, cambio obligatorio y cierre de sesión; tema claro, oscuro y móvil | Publicar y probar en Netlify (Raul): no se pudo ejecutar el servidor con la herramienta de Netlify en Windows. Pasos 4 a 7 |
| 2026-12-30 | C1 | Ventas, cobros, facturación, despachos, clientes, convenios y sus archivos se guardan en la base y se comparten entre equipos, con permisos por rol en el servidor y aviso de cambios simultáneos. Tabla nueva `sale_files` (`0003_shared_sales.sql`) | `pnpm build` y `pnpm lint`; 94 comprobaciones del servidor contra una base en memoria (siete usuarios, una venta hasta el cierre, cobro simultáneo, archivos y datos ocultos por rol); en pantalla, con un servidor temporal: cliente, venta, factura, cobro y guía con tres usuarios, y sin conexión; la demostración, con cotización y avance; expediente en móvil y tema oscuro | Publicar y probar en Netlify (Raul). Dividir la lista de ventas |
| 2026-12-30 | C1 | Requerimientos y sus archivos, catálogo, importaciones, alertas, proveedores, Cronopost, campañas y configuración pasan a la base. El navegador ya no guarda datos con cuentas reales (`0004_shared_areas.sql`) | `pnpm build` y `pnpm lint`; 85 comprobaciones nuevas del servidor (nueve usuarios, importación de 1001 productos, datos ocultos por rol) y las 94 anteriores; en pantalla, con un servidor temporal y cuatro usuarios, y la demostración con los mismos formularios | Publicar y probar en Netlify (Raul) |
| 2026-12-28 | B0 | Usuarios de demostración, ocho roles, selector «Ver como… (demo)», menú, botones y guardado según el rol, cada asesor ve solo sus ventas, costos ocultos, autor en los historiales y separación entre quien solicita y quien aprueba | `pnpm build` y `pnpm lint`; 39 comprobaciones de reglas; en pantalla, con un guion: todas las opciones de menú con ocho usuarios, una venta de contado hasta el cierre pasando por Comercial, Compras, Financiero y Bodega, un ajuste, una publicación y un requerimiento; tema claro, oscuro y móvil | Aprobación de la persona. Falta registrar el autor en catálogo, clientes, convenios, campañas y configuración |
