import { useState } from "react";
import { CustomerCard } from "../components/shared/CustomerCard";
import { CustomerSelect } from "../components/shared/CustomerSelect";
import { ProductSearch } from "../components/shared/ProductSearch";
import {
  Button,
  Card,
  DataTable,
  Field,
  KeyValue,
  PageTitle,
  SelectField,
} from "../components/ui";
import { useErp } from "../context/ErpContext";
import { usePriceList } from "../context/usePriceList";
import { channels, UNASSIGNED_SUPPLIER } from "../data/constants";
import {
  cleanTaxId,
  completeCustomers,
  prefillFrom,
} from "../services/customers";
import {
  emptyQuote,
  hasPendingCost,
  linesCost,
  quoteError,
  quoteTotals,
  reviseError,
} from "../services/quotes";
import { hasPriceListUrl } from "../services/priceList";
import { canSeeCosts, seesOnlyOwnSales } from "../services/permissions";
import { assignableReps } from "../services/users";
import type { SaleLine } from "../types";
import { dateTimeLabel } from "../utils/dates";
import { money, sum, uid } from "../utils/format";

interface CellInputProps {
  label: string;
  value: number;
  min: number;
  step?: string;
  onCommit: (value: number) => void;
}

/** Número editable que se aplica al salir del campo o pulsar Enter; un valor inválido se revierte. */
function CellInput({ label, value, min, step, onCommit }: CellInputProps) {
  const [text, setText] = useState(String(value));
  const commit = () => {
    const next = Number(text);
    if (text.trim() === "" || !Number.isFinite(next) || next < min)
      setText(String(value));
    else {
      onCommit(next);
      setText(String(next));
    }
  };
  return (
    <input
      type="number"
      className="cell-input"
      aria-label={label}
      min={min}
      step={step}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
      }}
    />
  );
}

export function QuotePage() {
  const { db, user, run, quote, setQuote, notify, navigate, openOverlay } = useErp();
  const { taxId, customerId, channel, lines } = quote;
  // La ficha del cliente puede proponer a otro asesor: quien solo ve sus ventas cotiza a su nombre.
  const owner = seesOnlyOwnSales(user) ? user.name : quote.owner;
  const showCosts = canSeeCosts(user);
  const revised = db.sales.find((s) => s.id === quote.reviseId);
  const { list, loading, failed, refresh } = usePriceList();
  const priceItems = list?.items ?? [];
  const [productCode, setProductCode] = useState("");
  // Se busca en la lista vigente: si la hoja cambia el precio, se usa el nuevo.
  const product = priceItems.find((p) => p.code === productCode);
  const [qty, setQty] = useState("1");
  const [busy, setBusy] = useState(false);
  // El mismo identificador en cada intento: si falla la conexión, la cotización no se guarda dos veces.
  const [newId] = useState(() => uid("COT"));

  const customers = completeCustomers(db);
  const customer = customers.find((c) => c.id === customerId);
  const incomplete =
    !customer && taxId
      ? db.customers.find((c) => cleanTaxId(c.taxId) === cleanTaxId(taxId))
      : undefined;

  const changeTaxId = (value: string) => {
    const found = customers.find(
      (c) => cleanTaxId(c.taxId) === cleanTaxId(value),
    );
    setQuote({ taxId: value, customerId: found?.id ?? "" });
  };

  const registerCustomer = () =>
    openOverlay({
      type: "customer-form",
      id: incomplete?.id,
      prefill: customer ? undefined : prefillFrom(db, taxId),
      back: { to: "quote" },
    });

  const totals = quoteTotals(quote);
  const cost = linesCost(lines);
  const costPending = hasPendingCost(lines);

  const unpriced = priceItems.filter((p) => p.price === null).length;
  const listStatus = [
    !hasPriceListUrl &&
      "Falta configurar la dirección de la lista de precios (VITE_PRICE_LIST_URL)",
    failed &&
      hasPriceListUrl &&
      (list
        ? "No se pudo actualizar. Se usa la última lista guardada."
        : "No se pudo cargar la lista de precios. Revisa tu conexión e inténtalo de nuevo."),
    !list && !failed && "Cargando la lista de precios…",
    list &&
      `${list.items.length} productos · Actualizado: ${dateTimeLabel(list.at)}`,
    unpriced > 0 && `${unpriced} sin precio en la hoja`,
    !!list?.skipped &&
      `${list.skipped} filas omitidas por estar incompletas o repetir un código`,
  ]
    .filter(Boolean)
    .join(" · ");

  const updateLine = (index: number, patch: Partial<SaleLine>) =>
    setQuote({
      lines: lines.map((l, i) => (i === index ? { ...l, ...patch } : l)),
    });

  const addLine = () => {
    const units = Number(qty || 1);
    if (!product?.price || !Number.isInteger(units) || units < 1) {
      notify("Selecciona un producto y cantidad válida.");
      return;
    }
    setQuote({
      lines: [
        ...lines,
        {
          sku: product.code,
          name: product.name,
          supplier: UNASSIGNED_SUPPLIER,
          cost: 0,
          shipping: 0,
          price: product.price,
          qty: units,
          costPending: true,
        },
      ],
    });
    setProductCode("");
    setQty("1");
  };

  const saveQuote = async () => {
    const invalid =
      quoteError(customer, lines, totals) ||
      (revised ? reviseError(revised) : "");
    if (!customer || invalid) {
      notify(invalid);
      return;
    }
    const id = quote.reviseId || newId;
    setBusy(true);
    const problem = await run(
      {
        type: "sale-quote",
        id,
        rev: quote.reviseRev,
        values: {
          revise: quote.reviseId,
          customerId: customer.id,
          owner,
          channel,
          discount: quote.discount,
          shipping: quote.shipping,
          rate: quote.rate,
        },
        lines: lines.map(({ sku, name, price, qty }) => ({ sku, name, price, qty })),
      },
      "Cotización guardada.",
    );
    setBusy(false);
    if (problem) {
      notify(problem);
      return;
    }
    setQuote(emptyQuote());
    navigate("crm");
    openOverlay({ type: "sale-detail", id });
  };

  return (
    <>
      <PageTitle
        title="Cotizador"
        subtitle={
          revised
            ? `Nueva versión de ${revised.id} · ${revised.client}`
            : "Productos y precios de contado de la hoja de Google Sheets"
        }
      >
        <Button icon="x" onClick={() => setQuote(emptyQuote())}>
          Nuevo cálculo
        </Button>
      </PageTitle>

      <div className="grid g2">
        <div className="card">
          <h2>Datos del cliente</h2>
          <div className="formgrid gap">
            <Field
              label="Buscar por identificación"
              autoComplete="off"
              maxLength={20}
              value={taxId}
              placeholder="Cédula, RUC o pasaporte"
              onChange={(e) => changeTaxId(e.target.value)}
            />
            <div className="actions align-end">
              <Button
                icon={incomplete ? "edit" : "plus"}
                onClick={registerCustomer}
              >
                {incomplete ? "Completar ficha" : "Nuevo cliente"}
              </Button>
            </div>
            <CustomerSelect
              value={customer?.id ?? ""}
              onChange={(e) =>
                setQuote({
                  customerId: e.target.value,
                  taxId:
                    customers.find((c) => c.id === e.target.value)?.taxId ?? "",
                })
              }
            />

            <SelectField
              label="Asesor"
              options={assignableReps(db, user, owner)}
              value={owner}
              onChange={(e) => setQuote({ owner: e.target.value })}
            />
            <SelectField
              label="Canal de venta"
              options={channels}
              value={channel}
              onChange={(e) => setQuote({ channel: e.target.value })}
            />
          </div>
          <p className="smallnote" role="status">
            {customer
              ? `Cliente encontrado: ${customer.name}`
              : incomplete
                ? `La ficha de ${incomplete.name} está incompleta. Complétala para cotizar.`
                : taxId.trim()
                  ? "Identificación no registrada. Registra al cliente para cotizar."
                  : "Escribe la identificación o elige un cliente registrado."}
          </p>

          <div className="gap">
            <CustomerCard customer={customer} />
          </div>
        </div>
        <div className="card">
          <h2>Agregar producto</h2>
          <div className="formgrid gap">
            <ProductSearch
              items={priceItems}
              selected={product}
              onSelect={(item) => setProductCode(item?.code ?? "")}
            />
            <Field
              label="Cantidad"
              type="number"
              min="1"
              step="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
            <div className="actions align-end">
              <Button variant="primary" icon="plus" onClick={addLine}>
                Agregar
              </Button>
            </div>
          </div>
          {product && (
            <p className="smallnote">
              Código {product.code} · Precio contado{" "}
              {money(product.price ?? 0)}
            </p>
          )}
          <div className="price-status">
            <p className="smallnote" role="status">
              {listStatus}
            </p>
            <Button
              variant="small"
              disabled={loading}
              onClick={refresh}
            >
              {loading ? "Actualizando…" : "Actualizar ahora"}
            </Button>
          </div>
        </div>
      </div>

      <Card title="Detalle de cotización" className="gap">
        <DataTable
          heads={[
            "Producto",
            "Cant.",
            "Precio unitario",
            ...(showCosts ? ["Costo + envío"] : []),
            "Total",
            "",
          ]}
          rows={lines.map((l, i) => ({
            key: `${i}-${l.sku}-${l.supplier}`,
            cells: [
              <>
                {l.name}
                <div className="subcell">
                  Código {l.sku}
                  {!l.costPending && ` · ${l.supplier}`}
                </div>
              </>,
              <CellInput
                label={`Cantidad de ${l.name}`}
                value={l.qty}
                min={1}
                onCommit={(value) => updateLine(i, { qty: Math.round(value) })}
              />,
              <CellInput
                label={`Precio de ${l.name}`}
                value={l.price}
                min={0}
                step="0.01"
                onCommit={(price) => updateLine(i, { price })}
              />,
              ...(showCosts ? [l.costPending ? "Costo pendiente" : money(l.cost + l.shipping)] : []),
              money(l.qty * l.price),
              <Button
                variant="small"
                onClick={() =>
                  setQuote({ lines: lines.filter((_, index) => index !== i) })
                }
              >
                Quitar
              </Button>,
            ],
          }))}
        />
        <div className="formgrid gap">
          <Field
            label="Descuento USD"
            type="number"
            min="0"
            step="0.01"
            placeholder="0"
            value={quote.discount}
            onChange={(e) => setQuote({ discount: e.target.value })}
          />
          <Field
            label="Envío cobrado USD"
            type="number"
            min="0"
            step="0.01"
            placeholder="0"
            value={quote.shipping}
            onChange={(e) => setQuote({ shipping: e.target.value })}
          />
          <Field
            label="Impuesto aplicable % (demo)"
            type="number"
            min="0"
            max="100"
            step="0.01"
            placeholder="0"
            value={quote.rate}
            onChange={(e) => setQuote({ rate: e.target.value })}
          />
          <KeyValue label="Total de cotización" value={money(totals.amount)} />
        </div>
        <div className="detail-grid gap">
          <KeyValue label="Subtotal estimado" value={money(totals.subtotal)} />
          {showCosts && (
            <>
              <KeyValue label="Costo total estimado" value={costPending ? "Costo pendiente" : money(cost)} />
              <KeyValue
                label="Margen directo"
                value={
                  costPending
                    ? "Costo pendiente"
                    : money(totals.subtotal - cost)
                }
              />
            </>
          )}
          <KeyValue label="Productos" value={sum(lines, (l) => l.qty)} />
        </div>
        <p className="smallnote">
          Escribe el impuesto, el descuento y el envío cobrado que correspondan.{" "}
          {showCosts &&
            "El margen usa el costo interno de envío y no incluye esos valores. "}
          Son datos de prueba, no un cálculo tributario validado.
        </p>
        <div className="actions gap">
          <Button variant="primary" icon="file" disabled={busy} onClick={saveQuote}>
            {busy ? "Guardando…" : "Guardar cotización"}
          </Button>
        </div>
      </Card>
    </>
  );
}
