-- Requerimientos, catálogo, proveedores, Marketing y configuración compartidos entre todos los equipos.
-- Las tablas existen desde 0002; aquí se añade el orden de registro y los archivos de los requerimientos.

alter table products add column seq bigint generated always as identity;
alter table suppliers add column seq bigint generated always as identity;
alter table requests add column seq bigint generated always as identity;
alter table posts add column seq bigint generated always as identity;
alter table campaigns add column seq bigint generated always as identity;
alter table alerts add column seq bigint generated always as identity;
alter table batches add column seq bigint generated always as identity;
alter table provider_requests add column seq bigint generated always as identity;

-- Referencias y entregables. Van aparte para no descargarlos con cada lista de requerimientos.
create table request_files (
  id text primary key,
  request_id text not null references requests (id) on delete cascade,
  name text not null check (btrim(name) <> ''),
  content bytea not null,
  created_at timestamptz not null default now(),
  created_by text references users (id) on delete set null
);

create index request_files_request_id_idx on request_files (request_id);
