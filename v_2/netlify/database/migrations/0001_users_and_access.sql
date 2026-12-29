-- Usuarios, sesiones e historial de cambios.
-- Netlify aplica cada archivo una sola vez y dentro de una transacción: no uses COMMIT ni ROLLBACK,
-- y no cambies un archivo ya aplicado; añade otro con el número siguiente.

create table users (
  id text primary key,
  -- Número de cédula: es el usuario con el que la persona entra a la plataforma.
  national_id text not null unique check (national_id ~ '^[0-9]{10}$'),
  -- Único: identifica al responsable en ventas, clientes, requerimientos y publicaciones.
  name text not null check (btrim(name) <> ''),
  email text not null,
  department text not null,
  role text not null check (
    role in (
      'Coordinación General',
      'Gerente',
      'Comercial',
      'Marketing',
      'Compras',
      'Bodega',
      'Financiero',
      'Tecnología'
    )
  ),
  position text not null default '',
  active boolean not null default true,
  -- Contraseña cifrada; nunca el texto original. Vacía hasta que la persona activa su cuenta.
  password_hash text,
  must_change_password boolean not null default false,
  -- Código de un solo uso (cifrado) para crear o restablecer la contraseña.
  activation_hash text,
  activation_expires_at timestamptz,
  failed_logins integer not null default 0 check (failed_logins >= 0),
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index users_name_key on users (lower(btrim(name)));
create unique index users_email_key on users (lower(email));

create table sessions (
  -- Huella del identificador de sesión: el valor real solo lo tiene el navegador de la persona.
  token_hash text primary key,
  user_id text not null references users (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index sessions_user_id_idx on sessions (user_id);
create index sessions_expires_at_idx on sessions (expires_at);

-- Quién hizo qué y cuándo. Solo se añaden filas; no se guardan contraseñas ni códigos.
create table audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id text references users (id) on delete set null,
  action text not null,
  entity text not null default '',
  entity_id text not null default '',
  detail jsonb not null default '{}'::jsonb
);

create index audit_log_at_idx on audit_log (at desc);
create index audit_log_entity_idx on audit_log (entity, entity_id);
create index audit_log_user_id_idx on audit_log (user_id);
