-- ============================================================================
-- DIVINA SELVA JÁSHNAN · Esquema de la base de datos (PostgreSQL)
-- Basado en el diagrama entidad-relación del proyecto, con los ajustes del plan:
-- contraseñas cifradas y roles, combinaciones (rituales), pedidos con estados
-- y bitácora de cambios. Se puede ejecutar varias veces sin borrar datos.
-- ============================================================================

CREATE TABLE IF NOT EXISTS usuario (
  id_usuario        SERIAL PRIMARY KEY,
  nombre_completo   VARCHAR(100) NOT NULL,
  correo            VARCHAR(100) NOT NULL UNIQUE,
  contrasena_hash   VARCHAR(255) NOT NULL,
  rol               VARCHAR(20)  NOT NULL CHECK (rol IN ('ADMIN', 'DESARROLLADOR')),
  activo            BOOLEAN      NOT NULL DEFAULT TRUE,
  intentos_fallidos INTEGER      NOT NULL DEFAULT 0,
  bloqueado_hasta   TIMESTAMPTZ,
  ultimo_acceso     TIMESTAMPTZ,
  fecha_creacion    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categoria (
  id_categoria SERIAL PRIMARY KEY,
  slug         VARCHAR(60)  NOT NULL UNIQUE,
  nombre       VARCHAR(100) NOT NULL,
  descripcion  VARCHAR(255),
  activa       BOOLEAN      NOT NULL DEFAULT TRUE,
  orden        INTEGER      NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS producto (
  id_producto          SERIAL PRIMARY KEY,
  slug                 VARCHAR(80)  NOT NULL UNIQUE,
  id_categoria         INTEGER      NOT NULL REFERENCES categoria (id_categoria),
  nombre               VARCHAR(150) NOT NULL,
  nombre_corto         VARCHAR(60)  NOT NULL,
  resumen              TEXT         NOT NULL DEFAULT '',
  gramaje              VARCHAR(30)  NOT NULL DEFAULT '',
  momento              VARCHAR(80)  NOT NULL DEFAULT '',
  precio               INTEGER      CHECK (precio IS NULL OR precio >= 0),  -- pesos colombianos; NULL = a consultar
  stock                INTEGER      CHECK (stock IS NULL OR stock >= 0),    -- NULL = no se controla inventario
  destacado            BOOLEAN      NOT NULL DEFAULT FALSE,
  visible              BOOLEAN      NOT NULL DEFAULT TRUE,
  uso_en_pasos         BOOLEAN      NOT NULL DEFAULT FALSE,
  advertencia          TEXT         NOT NULL DEFAULT '',
  registro_invima      VARCHAR(50),
  orden                INTEGER      NOT NULL DEFAULT 0,
  id_usuario_actualiza INTEGER      REFERENCES usuario (id_usuario) ON DELETE SET NULL,
  fecha_actualizacion  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Beneficios y modo de uso: listas ordenadas de cada producto
CREATE TABLE IF NOT EXISTS producto_beneficio (
  id_beneficio SERIAL PRIMARY KEY,
  id_producto  INTEGER NOT NULL REFERENCES producto (id_producto) ON DELETE CASCADE,
  titulo       VARCHAR(100) NOT NULL DEFAULT '',
  texto        TEXT NOT NULL DEFAULT '',
  orden        INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS producto_uso (
  id_uso      SERIAL PRIMARY KEY,
  id_producto INTEGER NOT NULL REFERENCES producto (id_producto) ON DELETE CASCADE,
  titulo      VARCHAR(100) NOT NULL DEFAULT '',
  texto       TEXT NOT NULL DEFAULT '',
  orden       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS ingrediente (
  id_ingrediente SERIAL PRIMARY KEY,
  nombre         VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS producto_ingrediente (
  id_producto    INTEGER NOT NULL REFERENCES producto (id_producto) ON DELETE CASCADE,
  id_ingrediente INTEGER NOT NULL REFERENCES ingrediente (id_ingrediente) ON DELETE CASCADE,
  es_principal   BOOLEAN NOT NULL DEFAULT FALSE,
  orden          INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (id_producto, id_ingrediente)
);

-- Las fotos se guardan en la misma base de datos (sin servicios externos)
CREATE TABLE IF NOT EXISTS imagen_producto (
  id_imagen   SERIAL PRIMARY KEY,
  id_producto INTEGER NOT NULL REFERENCES producto (id_producto) ON DELETE CASCADE,
  datos       BYTEA NOT NULL,
  tipo_mime   VARCHAR(30) NOT NULL,
  orden       INTEGER NOT NULL DEFAULT 0,
  fecha_carga TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Combinaciones (rituales): textos editables y pasos que apuntan a productos
CREATE TABLE IF NOT EXISTS combinacion (
  id_combinacion SERIAL PRIMARY KEY,
  slug           VARCHAR(80)  NOT NULL UNIQUE,
  nombre         VARCHAR(100) NOT NULL,
  lema           VARCHAR(150) NOT NULL DEFAULT '',
  resumen        TEXT NOT NULL DEFAULT '',
  visible        BOOLEAN NOT NULL DEFAULT TRUE,
  orden          INTEGER NOT NULL DEFAULT 0,
  extras         JSONB NOT NULL DEFAULT '{}'::jsonb  -- especificaciones y temporizador
);

CREATE TABLE IF NOT EXISTS combinacion_paso (
  id_paso        SERIAL PRIMARY KEY,
  id_combinacion INTEGER NOT NULL REFERENCES combinacion (id_combinacion) ON DELETE CASCADE,
  id_producto    INTEGER NOT NULL REFERENCES producto (id_producto),
  orden          INTEGER NOT NULL DEFAULT 0,
  fase           VARCHAR(60)  NOT NULL DEFAULT '',
  icono          VARCHAR(60)  NOT NULL DEFAULT 'fa-solid fa-leaf',
  titulo         VARCHAR(120) NOT NULL DEFAULT '',
  corto          VARCHAR(200) NOT NULL DEFAULT '',
  texto          TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS pedido (
  id_pedido           SERIAL PRIMARY KEY,
  codigo              VARCHAR(20)  NOT NULL UNIQUE,
  nombre_cliente      VARCHAR(100) NOT NULL,
  telefono_cliente    VARCHAR(20)  NOT NULL DEFAULT '',
  ciudad              VARCHAR(60)  NOT NULL DEFAULT '',
  direccion           VARCHAR(120) NOT NULL DEFAULT '',
  notas               VARCHAR(300) NOT NULL DEFAULT '',
  total               INTEGER      NOT NULL,
  estado              VARCHAR(20)  NOT NULL DEFAULT 'PENDIENTE'
                      CHECK (estado IN ('PENDIENTE', 'CONFIRMADO', 'ENVIADO', 'ENTREGADO', 'CANCELADO')),
  stock_descontado    BOOLEAN      NOT NULL DEFAULT FALSE,
  -- WEB = carrito de la página; PUNTO_FISICO y DIRECTA = ventas que registra la administradora
  origen              VARCHAR(20)  NOT NULL DEFAULT 'WEB' CHECK (origen IN ('WEB', 'PUNTO_FISICO', 'DIRECTA')),
  metodo_pago         VARCHAR(30)  NOT NULL DEFAULT '',
  id_usuario_registra INTEGER      REFERENCES usuario (id_usuario) ON DELETE SET NULL,
  fecha_pedido        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  fecha_actualizacion TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS detalle_pedido (
  id_detalle      SERIAL PRIMARY KEY,
  id_pedido       INTEGER NOT NULL REFERENCES pedido (id_pedido) ON DELETE CASCADE,
  id_producto     INTEGER REFERENCES producto (id_producto) ON DELETE SET NULL,
  nombre_item     VARCHAR(150) NOT NULL,   -- copia del nombre al momento de la compra
  cantidad        INTEGER NOT NULL CHECK (cantidad > 0),
  precio_unitario INTEGER NOT NULL,
  subtotal        INTEGER NOT NULL
);

-- Egresos del negocio: pago de personal, materias primas, empaques, transporte...
CREATE TABLE IF NOT EXISTS gasto (
  id_gasto       SERIAL PRIMARY KEY,
  fecha          DATE         NOT NULL DEFAULT CURRENT_DATE,
  categoria      VARCHAR(30)  NOT NULL CHECK (categoria IN
                   ('PERSONAL', 'MATERIA_PRIMA', 'EMPAQUES', 'TRANSPORTE', 'SERVICIOS', 'PUBLICIDAD', 'OTRO')),
  descripcion    VARCHAR(200) NOT NULL,          -- qué se compró o pagó
  proveedor      VARCHAR(120) NOT NULL DEFAULT '', -- dónde o a quién
  total          INTEGER      NOT NULL CHECK (total > 0),
  notas          VARCHAR(300) NOT NULL DEFAULT '',
  id_usuario     INTEGER      REFERENCES usuario (id_usuario) ON DELETE SET NULL,
  fecha_registro TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Datos del negocio editables desde el panel (WhatsApp, horario, redes...)
CREATE TABLE IF NOT EXISTS info_negocio (
  clave              VARCHAR(50) PRIMARY KEY,
  valor              TEXT NOT NULL DEFAULT '',
  id_usuario         INTEGER REFERENCES usuario (id_usuario) ON DELETE SET NULL,
  fecha_modificacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Textos e imágenes de la página que edita la administradora (encabezados,
-- "Quiénes somos", preguntas frecuentes...). Cada clave guarda un JSON; si una
-- clave no existe, la página usa sus textos originales.
CREATE TABLE IF NOT EXISTS contenido_sitio (
  clave              VARCHAR(50) PRIMARY KEY,
  valor              JSONB NOT NULL,
  id_usuario         INTEGER REFERENCES usuario (id_usuario) ON DELETE SET NULL,
  fecha_modificacion TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Fotos de esas secciones (las de los productos van en imagen_producto)
CREATE TABLE IF NOT EXISTS imagen_contenido (
  id_imagen   SERIAL PRIMARY KEY,
  datos       BYTEA NOT NULL,
  tipo_mime   VARCHAR(30) NOT NULL,
  fecha_carga TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ingredientes: descripción y cuáles se muestran en "Nuestros ingredientes" (Nosotros).
-- ADD COLUMN IF NOT EXISTS: se agregan solas a la base que ya está en uso.
ALTER TABLE ingrediente ADD COLUMN IF NOT EXISTS descripcion VARCHAR(300) NOT NULL DEFAULT '';
ALTER TABLE ingrediente ADD COLUMN IF NOT EXISTS en_nosotros BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE ingrediente ADD COLUMN IF NOT EXISTS orden INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS bitacora (
  id_bitacora SERIAL PRIMARY KEY,
  id_usuario  INTEGER REFERENCES usuario (id_usuario) ON DELETE SET NULL,
  accion      VARCHAR(40) NOT NULL,
  entidad     VARCHAR(40) NOT NULL,
  id_entidad  VARCHAR(40),
  detalle     TEXT NOT NULL DEFAULT '',
  ip          VARCHAR(60),
  fecha       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_producto_categoria ON producto (id_categoria);
CREATE INDEX IF NOT EXISTS idx_imagen_producto ON imagen_producto (id_producto, orden);
CREATE INDEX IF NOT EXISTS idx_pedido_estado_fecha ON pedido (estado, fecha_pedido DESC);
CREATE INDEX IF NOT EXISTS idx_detalle_pedido ON detalle_pedido (id_pedido);
CREATE INDEX IF NOT EXISTS idx_bitacora_fecha ON bitacora (fecha DESC);
CREATE INDEX IF NOT EXISTS idx_gasto_fecha ON gasto (fecha DESC);
