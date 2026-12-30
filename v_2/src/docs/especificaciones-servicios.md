# 📘 Especificaciones de los servicios — POSI ERP

Los **servicios** son las reglas del negocio: qué se puede hacer, quién puede hacerlo y qué debe cumplirse antes. Las pantallas solo muestran datos y piden cambios; los servicios deciden si se aceptan.

Este documento resume los 22 archivos de `v_2/src/services/`, tal como estaban el 30 de diciembre de 2026.

> [!IMPORTANT]
> Los cobros, las facturas y las aprobaciones marcadas «(demo)» son **simulados**. El sistema no cobra dinero ni emite comprobantes ante el SRI.

## Contenido

1. [Cómo se guarda un cambio](#1-cómo-se-guarda-un-cambio)
2. [Roles y permisos](#2-roles-y-permisos)
3. [Clientes](#3-clientes)
4. [Cotizaciones](#4-cotizaciones)
5. [Las 14 etapas de una venta](#5-las-14-etapas-de-una-venta)
6. [Crédito, convenios y condiciones de pago](#6-crédito-convenios-y-condiciones-de-pago)
7. [Cobros y facturación](#7-cobros-y-facturación)
8. [Ajustes y devoluciones](#8-ajustes-y-devoluciones)
9. [Catálogo y proveedores](#9-catálogo-y-proveedores)
10. [Requerimientos](#10-requerimientos)
11. [Marketing](#11-marketing)
12. [Avisos](#12-avisos)
13. [Usuarios](#13-usuarios)
14. [Datos y conexión](#14-datos-y-conexión)
15. [Referencia: archivos y operaciones](#15-referencia-archivos-y-operaciones)

---

## 1. Cómo se guarda un cambio

Ventas, clientes, catálogo, requerimientos y Marketing cambian siempre por el mismo camino. Los usuarios se guardan aparte, con sus propias reglas ([sección 13](#13-usuarios)).

1. La pantalla envía una **operación**, por ejemplo «registrar cobro».
2. Se comprueba que el **rol** de la persona lo permite.
3. Se comprueban las **reglas** de negocio.
4. Si algo falla, no se guarda nada y se muestra el motivo.
5. Si todo está bien, se guarda y queda **registrado quién lo hizo**.

Con cuentas reales, estas comprobaciones las hace el servidor. En la demostración las hace el navegador, así que allí no protegen los datos.

Si dos personas editan el mismo registro a la vez, el servidor rechaza el segundo cambio y pide revisar los datos actuales.

📄 [operations.ts](../services/operations.ts) · [areaOperations.ts](../services/areaOperations.ts) · [operationContext.ts](../services/operationContext.ts) · [audit.ts](../services/audit.ts)

---

## 2. Roles y permisos

| Rol | Qué ventas ve | ¿Ve costos y márgenes? | De qué se encarga |
|---|---|:---:|---|
| **Coordinación General** | Todas | ✅ | Todo, incluidos usuarios y configuración |
| **Gerente** | Todas, si dirige Comercial, Operaciones o Financiero | Según el área ¹ | Lo mismo que los roles de su área, y sus aprobaciones |
| **Comercial** | Solo las suyas | ❌ | Clientes, cotizaciones y ventas |
| **Compras** | Todas | ✅ | Productos, proveedores y etapas de compra |
| **Bodega** | Desde la etapa 9 (despacho) | ❌ | Despachos, guías y entregas |
| **Financiero** | Todas | ✅ | Cobros, facturas, créditos, convenios y ajustes |
| **Marketing** | Ninguna | ❌ | Publicaciones y campañas |
| **Tecnología** | Ninguna | ❌ | Requerimientos de su área |

¹ Los ven los gerentes de Comercial, Operaciones y Financiero.

Bodega tampoco ve **precios**: solo productos, cantidades y direcciones de entrega.

### Nadie aprueba lo suyo

- Quien **solicita** un ajuste, un requerimiento o una publicación no puede aprobarlo.
- Quien **guardó** la última versión de una cotización no puede aprobar sus condiciones financieras.
- Las **dos aprobaciones** de una publicación deben darlas personas distintas.
- Quien **ejecutó** un requerimiento no puede revisarlo.

Estas reglas también se aplican a Coordinación General.

📄 [permissions.ts](../services/permissions.ts)

---

## 3. Clientes

Una venta solo avanza si su cliente tiene la **ficha completa**:

| Dato | Regla |
|---|---|
| Identificación | RUC: 13 dígitos · Cédula: 10 dígitos · Pasaporte o del exterior: 2 a 20 caracteres |
| Contacto | Nombre, correo válido y teléfono de al menos 7 dígitos |
| Clasificación | Tipo de cliente y asesor |
| Direcciones | Facturación y entrega, con país, provincia, ciudad y calle. Puede ser la misma |
| Empresas | Además, un contacto responsable |

- No puede haber dos clientes con el mismo tipo y número de identificación.
- La venta guarda una **copia** de la ficha: si el cliente cambia después, esa copia no se altera.
- Una vez registrado el comprobante, ya no se puede cambiar el comprador de la venta.

📄 [customers.ts](../services/customers.ts)

---

## 4. Cotizaciones

**Cálculo del total**

```text
Subtotal  = suma de cantidad × precio
Impuesto  = (subtotal − descuento + envío) × porcentaje
Total     = subtotal − descuento + envío + impuesto
```

**Para guardarla**

- Un cliente con ficha completa y al menos un producto.
- Descuento, envío e impuesto no negativos. El descuento no supera el subtotal y el impuesto no supera el 100 %.
- Un total mayor que cero.

**Versiones**

- Cada vez que se guarda se crea una **versión nueva**; las anteriores se conservan.
- La versión nueva devuelve la venta a la etapa 3 y borra la aceptación, la validación de Compras y la aprobación financiera.
- Da al menos **14 días** de vigencia desde ese momento.
- Solo se puede modificar hasta la etapa 5 y si no hay cobros. Después hay que pedir una corrección financiera.

**Respuesta del cliente**: «Aceptada» o «Solicitar cambios», siempre con evidencia. No se admite si la cotización venció.

📄 [quotes.ts](../services/quotes.ts)

---

## 5. Las 14 etapas de una venta

Una venta puede empezar en cualquiera de las etapas 1 a 4. Para avanzar siempre se necesita un cliente con ficha completa y, si se avanza a mano, una nota.

| # | Etapa | Responsable | Qué hace falta para completarla | Automática |
|:---:|---|---|---|:---:|
| 1 | Prospección | Comercial | Solo la nota. Avanza sola al registrar una visita o reunión | ⚡ |
| 2 | Visitas y reuniones | Comercial | Solo la nota | |
| 3 | Cotización | Comercial | Cotización guardada y aceptada; si es a crédito y ya está aprobada, cupo disponible | ⚡ |
| 4 | Orden de compra | Comercial | Solo la nota | |
| 5 | Validación de compra | Compras | Control financiero ² | ⚡ |
| 6 | Órdenes de pedido | Compras | Solo la nota | |
| 7 | Facturación de compra | Compras | Factura de compra adjunta, o crédito del proveedor autorizado | |
| 8 | Facturación de venta | Financiero | Control financiero ², cobro exigido ³ y comprobante | ⚡ |
| 9 | Orden de despacho | Bodega | Control financiero ², cobro exigido ³ y guía de envío adjunta | |
| 10 | Seguimiento logístico | Bodega | Solo la nota | |
| 11 | Confirmación de entrega | Bodega | Solo la nota | |
| 12 | Posventa | Comercial | Solo la nota | |
| 13 | Liquidación y pago | Financiero | Saldo en cero y ningún ajuste pendiente | |
| 14 | Cierre de operación | Financiero | Fin del proceso | |

² **Control financiero:** aceptación del cliente, validación de Compras, aprobación financiera y condiciones de pago vigentes. Hasta la etapa 5, la cotización tampoco puede estar vencida.

³ **Cobro exigido:** depende de la forma de pago; ver la [sección 6](#6-crédito-convenios-y-condiciones-de-pago).

⚡ La etapa se completa sola cuando se cumple todo. Si la venta tiene un ajuste solicitado o confirmado, no avanza sola: decide una persona.

### Documentos que se generan solos

| Momento | Documento |
|---|---|
| Al guardar una cotización | Cotización con su número de versión |
| Al entrar en la etapa 4 | Orden de compra |
| Al entrar en la etapa 6 | Una orden de pedido por proveedor |
| Al entrar en la etapa 9 | Orden de despacho y nota de entrega sin precios |
| Al entrar en la etapa 14 | Liquidación final |

📄 [stages.ts](../services/stages.ts) · [sales.ts](../services/sales.ts)

---

## 6. Crédito, convenios y condiciones de pago

| Forma de pago | Para aprobarla | Cobro exigido en las etapas 8 y 9 |
|---|---|---|
| **Contado** | Sin requisitos propios | El total |
| **Crédito empresarial** | Crédito aprobado, vigente y con cupo suficiente | Ninguno |
| **Anticipo y saldo** | Fecha de vencimiento y anticipo mayor que cero, sin superar la venta | El anticipo |
| **Convenio empresarial** | Convenio activo y vigente, y responsable de pago | Ninguno |

**Quién cambia cada cosa**

- **Condiciones de pago:** Comercial o Financiero. Si las cambia alguien ajeno a Financiero, vuelven a «Pendiente».
- **Disponibilidad de productos:** Compras.
- **Aceptación del cliente:** Comercial.
- **Aprobación:** Financiero.

**Cupo de crédito**

```text
Cupo disponible = cupo aprobado − saldos que ya lo ocupan
```

- Ocupan cupo las ventas a crédito o por convenio aprobadas, desde la etapa 4 y sin cancelar.
- Aprobar un crédito exige cupo, plazo, vigencia y una nota. El cupo no puede quedar por debajo de lo ya ocupado.
- Si no se indica vencimiento en una venta a crédito, se usa la fecha de hoy más el plazo del cliente.
- Cada evaluación queda en el historial del cliente.

📄 [finance.ts](../services/finance.ts)

---

## 7. Cobros y facturación

```text
Saldo = factura neta − cobro neto
```

Si todavía no hay factura, se usa el valor de la venta. Los montos netos ya descuentan los ajustes confirmados. Una venta está **vencida** si pasó su fecha de vencimiento y aún tiene saldo.

**Cobros** (Financiero)

- Necesitan fecha, importe mayor que cero y una referencia que no se haya usado en otro cobro.
- No pueden superar el saldo.

**Solicitudes de enlace de pago** (Comercial o Financiero)

- Son solo una preparación: **no crean un enlace que se pueda cobrar**.
- Necesitan el control financiero completo y una fecha que no haya pasado.
- «Total / saldo» debe ser por el saldo exacto; «Anticipo», por lo que falta del anticipo autorizado.
- Las solicitudes pendientes, sumadas, no pueden superar el saldo.
- Se anulan solas al registrar un cobro, guardar otra versión de la cotización o confirmar un ajuste que cambie el saldo.

**Factura de venta** (Financiero)

- Desde la etapa 8, con el control financiero completo.
- Admite una solicitud de emisión o un comprobante de prueba, con referencia y archivo XML o PDF.
- Solo se registra un comprobante por venta.

📄 [payments.ts](../services/payments.ts) · [sales.ts](../services/sales.ts)

---

## 8. Ajustes y devoluciones

Comercial o Financiero **solicita**, y Financiero **decide** con evidencia. Hasta que se confirma, no cambia ningún importe. Los cobros y comprobantes originales nunca se borran.

| Ajuste | Para confirmarlo | Efecto |
|---|---|---|
| Anulación de factura | Comprobante registrado; importe igual a la factura neta | Reduce lo facturado |
| Nota de crédito total | Igual que la anulación | Reduce lo facturado |
| Nota de crédito parcial | Comprobante registrado; importe hasta la factura neta | Reduce lo facturado |
| Reembolso | Importe hasta el cobro neto | Reduce lo cobrado |
| Devolución de productos | Solo la evidencia | Deja constancia; no cambia importes |
| Refacturación | Factura original ya corregida por completo | Deja constancia ⁴ |
| Cancelación antes de facturar | Sin comprobante ni cobros | Cancela la venta |

⁴ Hoy, confirmar una refacturación **no permite registrar un comprobante nuevo**, porque la venta conserva el original.

📄 [adjustments.ts](../services/adjustments.ts)

---

## 9. Catálogo y proveedores

Lo gestiona **Compras**.

```text
Margen = (precio − costo − envío) ÷ precio
```

**Productos**

- Necesitan SKU, nombre y un proveedor registrado.
- No se repite el mismo SKU para un mismo proveedor.
- Los cambios de costo, envío, precio o stock quedan en el historial. Si cambia el costo o el envío, además se crea una **alerta**.

**Importar una lista (CSV)**

1. Se analiza la lista sin modificar nada. Son obligatorias las columnas **SKU** y **costo**.
2. Se señalan los errores por fila y los cambios: costos, variación relevante, margen bajo y precio sugerido.
3. Se eligen las filas y se aplican. Si el catálogo cambió mientras tanto, hay que analizar de nuevo.

Un producto nuevo necesita también nombre y precio. El proveedor debe existir antes de importar.

**Proveedores**

- No se repiten nombres. Al renombrar uno, se actualizan sus productos.
- Una solicitud de actualización de precios se marca como enviada **a mano**: el sistema no envía mensajes.
- La lista para el proveedor no incluye precios de venta ni márgenes.

**Lista de precios (Google Sheets)**

- Es de solo lectura y usa tres columnas: Código, Producto y Precio Contado.
- Se omiten las filas repetidas o incompletas. Un producto sin precio válido aparece sin precio.
- No trae costos: esos productos se cotizan con el costo pendiente.

**Parámetros** (los cambia Coordinación General)

| Parámetro | Valor inicial |
|---|:---:|
| Días para considerar un costo desactualizado | 7 |
| Variación de costo que se considera relevante | 5 % |
| Margen mínimo | 12 % |

📄 [catalog.ts](../services/catalog.ts) · [priceList.ts](../services/priceList.ts) · [areaOperations.ts](../services/areaOperations.ts)

---

## 10. Requerimientos

Son pedidos de trabajo entre áreas. Cualquier persona puede crearlos y consultarlos.

| # | Paso | Quién lo completa |
|:---:|---|---|
| 1 | Solicitud | Las áreas solicitante y destinataria, el responsable o el solicitante |
| 2 | Aprobación | Gerencia del área destinataria, si no lo solicitó |
| 3 | Asignación | Gerencia del área destinataria; debe asignar un responsable |
| 4 | Ejecución | El área destinataria o el responsable |
| 5 | Revisión | El área solicitante, el solicitante o la gerencia destinataria, nunca el responsable |
| 6 | Aprobación final | Gerencia del área destinataria, si no lo solicitó |
| 7 | Entrega y cierre | Fin del proceso |

- Coordinación General puede actuar como gerencia de cualquier área.
- En la revisión se puede pedir una **corrección**: vuelve a ejecución y queda contada.
- Cambiar la fecha comprometida exige una justificación.
- Se miden las entregas a tiempo y la duración promedio.

📄 [requirements.ts](../services/requirements.ts) · [areaOperations.ts](../services/areaOperations.ts)

---

## 11. Marketing

**Publicaciones**

1. **Planificación:** Marketing la crea con título, formato, red, fecha y responsable.
2. **Primera aprobación:** la gerencia de Marketing.
3. **Segunda aprobación:** Coordinación General. Al darla se crea solo un requerimiento de producción.
4. **Publicada:** se marca cuando ese requerimiento está entregado. El sistema no publica en redes.

**Campañas:** nombre, plataforma, gasto, contactos conseguidos y ventas. Ningún valor puede ser negativo.

📄 [areaOperations.ts](../services/areaOperations.ts)

---

## 12. Avisos

| Aviso | Cuándo aparece | Quién lo ve |
|---|---|---|
| **Vigencia de cotización** | Vence en 3 días o menos, ya venció o no tiene fecha. Solo hasta la etapa 5 | Comercial |
| **Venta detenida** | 7 días o más sin movimientos | Comercial y el área responsable de la etapa |
| **Posible duplicado** | El mismo cliente tiene otra venta parecida en curso | Comercial |

- Son **urgentes** los duplicados y las cotizaciones vencidas o que vencen hoy.
- Si el duplicado es de otro asesor, se avisa sin mostrar sus datos.
- La bandeja también cuenta requerimientos atrasados o por aprobar, alertas de costos, ajustes pendientes y cartera vencida, según el rol.

📄 [saleAlerts.ts](../services/saleAlerts.ts) · [workload.ts](../services/workload.ts)

---

## 13. Usuarios

Los administra **Coordinación General**.

- Cada persona necesita cédula válida, nombre y correo, sin repetir ninguno de los tres.
- El rol debe corresponder a su área. Un gerente dirige un área concreta.
- Siempre debe quedar alguien activo en Coordinación General, Comercial y Marketing.
- Al cambiar un nombre, se actualiza donde figura como responsable. El historial conserva el anterior.

📄 [users.ts](../services/users.ts)

---

## 14. Datos y conexión

| | Con cuentas reales | En la demostración |
|---|---|---|
| **Dónde están los datos** | En el servidor | En el navegador |
| **Quién comprueba los permisos** | El servidor | El navegador, solo para ordenar la pantalla |
| **Cómo se entra** | Cédula y contraseña | Selector «Ver como… (demo)» |

- El servidor envía a cada persona **solo lo que su rol puede ver**.
- El navegador guarda además preferencias: tema, menú y vista del CRM.
- Los datos de versiones anteriores se completan al abrirlos, sin perder lo existente.

**Límites de archivos**

- Hasta 750 KB por archivo.
- En las etapas de una venta: PDF, JPG, PNG o XML. Los requerimientos admiten también documentos de Office, diseños y otros formatos de trabajo.

📄 [api.ts](../services/api.ts) · [sharedData.ts](../services/sharedData.ts) · [storage.ts](../services/storage.ts) · [migration.ts](../services/migration.ts)

---

## 15. Referencia: archivos y operaciones

<details>
<summary><strong>Los 22 archivos</strong></summary>

| Archivo | Para qué sirve |
|---|---|
| [adjustments.ts](../services/adjustments.ts) | Solicitar y decidir ajustes |
| [api.ts](../services/api.ts) | Comunicación con el servidor |
| [areaOperations.ts](../services/areaOperations.ts) | Operaciones de requerimientos, Marketing, catálogo, proveedores y configuración |
| [audit.ts](../services/audit.ts) | Registrar quién hizo cada cambio |
| [catalog.ts](../services/catalog.ts) | Productos, márgenes, importación y exportación |
| [customers.ts](../services/customers.ts) | Validar y construir fichas de cliente |
| [finance.ts](../services/finance.ts) | Crédito, convenios y control financiero |
| [migration.ts](../services/migration.ts) | Completar datos de versiones anteriores |
| [operationContext.ts](../services/operationContext.ts) | Piezas comunes de las operaciones |
| [operations.ts](../services/operations.ts) | Punto de entrada de todas las operaciones; ventas, clientes y convenios |
| [payments.ts](../services/payments.ts) | Enlaces de pago, cobros y facturas |
| [permissions.ts](../services/permissions.ts) | Qué ve y qué hace cada rol |
| [priceList.ts](../services/priceList.ts) | Leer y buscar en la lista de precios |
| [quotes.ts](../services/quotes.ts) | Totales, versiones y respuesta del cliente |
| [requirements.ts](../services/requirements.ts) | Plazos y estadísticas de requerimientos |
| [saleAlerts.ts](../services/saleAlerts.ts) | Avisos sobre las ventas |
| [sales.ts](../services/sales.ts) | Saldos, documentos e historial de la venta |
| [sharedData.ts](../services/sharedData.ts) | Filtrar los datos que recibe cada persona |
| [stages.ts](../services/stages.ts) | Avance de las 14 etapas |
| [storage.ts](../services/storage.ts) | Guardado en el navegador |
| [users.ts](../services/users.ts) | Validar y guardar usuarios |
| [workload.ts](../services/workload.ts) | Trabajo pendiente y contador de avisos |

</details>

<details>
<summary><strong>Las 33 operaciones y quién puede usarlas</strong></summary>

Coordinación General tiene los permisos de todos los roles, y cada gerente los de su área. En las ventas, además, la persona debe poder ver esa venta.

| Operación | Qué hace | Rol |
|---|---|---|
| `sale-new` | Crear una venta | Comercial |
| `sale-quote` | Guardar una cotización o una versión nueva | Comercial |
| `sale-decision` | Registrar la respuesta del cliente | Comercial |
| `sale-customer` | Vincular un cliente a la venta | Comercial |
| `sale-finance` | Guardar las condiciones financieras | Comercial, Compras o Financiero |
| `sale-link` | Preparar una solicitud de enlace de pago | Comercial o Financiero |
| `sale-link-revoke` | Revocar esa solicitud | Comercial o Financiero |
| `sale-payment` | Registrar un cobro simulado | Financiero |
| `sale-invoice` | Registrar la facturación | Financiero |
| `sale-adjustment` | Solicitar un ajuste | Comercial o Financiero |
| `sale-adjustment-review` | Decidir un ajuste | Financiero |
| `sale-plan` | Cambiar la fecha objetivo | Comercial |
| `sale-activity` | Registrar una actividad | Quien pueda ver la venta |
| `sale-advance` | Avanzar de etapa | El responsable de la etapa |
| `customer-save` | Guardar un cliente | Comercial |
| `customer-credit` | Evaluar el crédito de un cliente | Financiero |
| `agreement-save` | Guardar un convenio | Financiero |
| `request-new` | Crear un requerimiento | Todos |
| `request-advance` | Avanzar un requerimiento | Según el paso |
| `request-correct` | Pedir una corrección | Quien puede revisarlo |
| `request-comment` | Comentar o adjuntar archivos | Quienes participan |
| `post-new` | Crear una publicación | Marketing |
| `post-approve` | Aprobar una publicación | Gerencia de Marketing y luego Coordinación General |
| `post-publish` | Marcarla como publicada | Marketing |
| `campaign-save` | Guardar una campaña | Marketing |
| `product-save` | Guardar un producto | Compras |
| `product-import` | Aplicar una lista importada | Compras |
| `supplier-save` | Guardar un proveedor | Compras |
| `supplier-request` | Preparar una solicitud a un proveedor | Compras |
| `supplier-request-sent` | Marcarla como enviada a mano | Compras |
| `alert-read` | Marcar una alerta de costo como leída | Compras |
| `alert-read-all` | Marcar como leídas las alertas en pantalla | Compras |
| `settings-save` | Cambiar los parámetros | Coordinación General |

</details>
