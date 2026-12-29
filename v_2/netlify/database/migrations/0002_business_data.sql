-- Datos del negocio. Empiezan vacíos: no se cargan ventas, clientes ni requerimientos de ejemplo.
--
-- Cada registro (una venta, un cliente, un producto…) es una fila propia. `data` guarda la ficha
-- completa con la misma forma que usa la aplicación (v_2/src/types/index.ts) y `version` sube en
-- cada guardado, para avisar cuando dos personas editan lo mismo a la vez.

create table products (
  id text primary key,
  data jsonb not null,
  version integer not null default 1 check (version > 0),
  updated_at timestamptz not null default now(),
  updated_by text references users (id) on delete set null
);

create table suppliers (
  id text primary key,
  data jsonb not null,
  version integer not null default 1 check (version > 0),
  updated_at timestamptz not null default now(),
  updated_by text references users (id) on delete set null
);

create table customers (
  id text primary key,
  data jsonb not null,
  -- Identificación del cliente (cédula o RUC): sirve para buscarlo y evitar duplicados.
  tax_id text generated always as (data ->> 'taxId') stored,
  owner text generated always as (data ->> 'owner') stored,
  version integer not null default 1 check (version > 0),
  updated_at timestamptz not null default now(),
  updated_by text references users (id) on delete set null
);

create index customers_tax_id_idx on customers (tax_id);
create index customers_owner_idx on customers (owner);

create table agreements (
  id text primary key,
  data jsonb not null,
  version integer not null default 1 check (version > 0),
  updated_at timestamptz not null default now(),
  updated_by text references users (id) on delete set null
);

create table sales (
  id text primary key,
  data jsonb not null,
  -- Asesor responsable y etapa: el servidor filtra con ellos lo que cada rol puede ver.
  owner text generated always as (data ->> 'owner') stored,
  stage integer generated always as ((data ->> 'stage')::integer) stored,
  customer_id text generated always as (data ->> 'customerId') stored,
  version integer not null default 1 check (version > 0),
  updated_at timestamptz not null default now(),
  updated_by text references users (id) on delete set null
);

create index sales_owner_idx on sales (owner);
create index sales_stage_idx on sales (stage);
create index sales_customer_id_idx on sales (customer_id);

create table requests (
  id text primary key,
  data jsonb not null,
  owner text generated always as (data ->> 'owner') stored,
  version integer not null default 1 check (version > 0),
  updated_at timestamptz not null default now(),
  updated_by text references users (id) on delete set null
);

create index requests_owner_idx on requests (owner);

create table posts (
  id text primary key,
  data jsonb not null,
  version integer not null default 1 check (version > 0),
  updated_at timestamptz not null default now(),
  updated_by text references users (id) on delete set null
);

create table campaigns (
  id text primary key,
  data jsonb not null,
  version integer not null default 1 check (version > 0),
  updated_at timestamptz not null default now(),
  updated_by text references users (id) on delete set null
);

create table alerts (
  id text primary key,
  data jsonb not null,
  version integer not null default 1 check (version > 0),
  updated_at timestamptz not null default now(),
  updated_by text references users (id) on delete set null
);

create table batches (
  id text primary key,
  data jsonb not null,
  version integer not null default 1 check (version > 0),
  updated_at timestamptz not null default now(),
  updated_by text references users (id) on delete set null
);

create table provider_requests (
  id text primary key,
  data jsonb not null,
  version integer not null default 1 check (version > 0),
  updated_at timestamptz not null default now(),
  updated_by text references users (id) on delete set null
);

-- Configuración general: una sola fila.
create table settings (
  id boolean primary key default true check (id),
  data jsonb not null,
  version integer not null default 1 check (version > 0),
  updated_at timestamptz not null default now(),
  updated_by text references users (id) on delete set null
);

-- Valores iniciales, los mismos con los que arranca la aplicación.
insert into settings (data) values ('{"days": 7, "threshold": 5, "margin": 12}'::jsonb);
