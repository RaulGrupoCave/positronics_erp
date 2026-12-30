-- Ventas, clientes y convenios compartidos entre todos los equipos.
--
-- La facturación, los cobros y el despacho forman parte de la ficha de cada venta (`sales.data`):
-- así una venta nunca queda con una factura o una guía que no le corresponde. Aquí se añaden la
-- fecha de registro, para ordenar las listas, y los archivos adjuntos.

alter table sales add column created_at timestamptz not null default now();
alter table customers add column created_at timestamptz not null default now();
alter table agreements add column created_at timestamptz not null default now();

-- Facturas, guías de envío y demás archivos. Van aparte para no descargarlos con cada lista de
-- ventas; la ficha de la venta guarda solo el identificador.
create table sale_files (
  id text primary key,
  sale_id text not null references sales (id) on delete cascade,
  name text not null check (btrim(name) <> ''),
  content bytea not null,
  created_at timestamptz not null default now(),
  created_by text references users (id) on delete set null
);

create index sale_files_sale_id_idx on sale_files (sale_id);
