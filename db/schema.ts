import { sql } from "drizzle-orm";
import { check, index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { CATEGORIAS_OBRA, ESTADOS_OBRA, ESTADOS_PEDIDO, TIPOS_MEDIO } from "../shared/constantes";

const ahora = sql`(datetime('now'))`;

// Obras: cada obra es única (no hay stock, solo estado).
export const obras = sqliteTable(
  "obras",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull().unique(),
    titulo: text("titulo").notNull(),
    descripcion: text("descripcion"),
    materiales: text("materiales"), // materiales reciclados usados
    medidas: text("medidas"), // ej. "40 x 30 x 10 cm"
    anio: integer("anio"),
    categoria: text("categoria", { enum: CATEGORIAS_OBRA }), // sección de la tienda
    precio: integer("precio"), // ARS sin decimales; null = "consultar precio"
    estado: text("estado", { enum: ESTADOS_OBRA }).notNull().default("disponible"),
    destacada: integer("destacada", { mode: "boolean" }).notNull().default(false),
    orden: integer("orden").notNull().default(0),
    creadoEn: text("creado_en").notNull().default(ahora),
    actualizadoEn: text("actualizado_en").notNull().default(ahora),
  },
  (t) => [
    index("idx_obras_estado").on(t.estado),
    index("idx_obras_destacada").on(t.destacada),
    check("obras_estado_check", sql`${t.estado} IN ('disponible','reservada','vendida','oculta')`),
  ],
);

// Fotos y videos de cada obra. Los archivos viven en R2.
export const obraMedios = sqliteTable(
  "obra_medios",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    obraId: integer("obra_id")
      .notNull()
      .references(() => obras.id, { onDelete: "cascade" }),
    r2Key: text("r2_key").notNull(),
    // Versión chica para grillas. En videos es la portada del primer frame.
    r2KeyMini: text("r2_key_mini"),
    tipo: text("tipo", { enum: TIPOS_MEDIO }).notNull(),
    alt: text("alt"),
    ancho: integer("ancho"),
    alto: integer("alto"),
    orden: integer("orden").notNull().default(0),
  },
  (t) => [
    index("idx_medios_obra").on(t.obraId),
    check("obra_medios_tipo_check", sql`${t.tipo} IN ('imagen','video')`),
  ],
);

// Pedidos: registro de intención de compra. La venta se cierra por WhatsApp.
export const pedidos = sqliteTable(
  "pedidos",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    nombre: text("nombre").notNull(),
    telefono: text("telefono").notNull(),
    email: text("email"),
    mensaje: text("mensaje"),
    total: integer("total"), // suma de los precios conocidos al momento del pedido
    estado: text("estado", { enum: ESTADOS_PEDIDO }).notNull().default("nuevo"),
    creadoEn: text("creado_en").notNull().default(ahora),
  },
  (t) => [
    index("idx_pedidos_estado").on(t.estado),
    index("idx_pedidos_creado").on(t.creadoEn),
    check(
      "pedidos_estado_check",
      sql`${t.estado} IN ('nuevo','contactado','concretado','cancelado')`,
    ),
  ],
);

export const pedidoItems = sqliteTable(
  "pedido_items",
  {
    pedidoId: integer("pedido_id")
      .notNull()
      .references(() => pedidos.id, { onDelete: "cascade" }),
    obraId: integer("obra_id")
      .notNull()
      .references(() => obras.id),
    titulo: text("titulo").notNull(), // snapshot del título
    precio: integer("precio"), // snapshot del precio
  },
  (t) => [
    primaryKey({ columns: [t.pedidoId, t.obraId] }),
    index("idx_pedido_items_obra").on(t.obraId),
  ],
);

// Mensajes del formulario de contacto.
export const consultas = sqliteTable(
  "consultas",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    nombre: text("nombre").notNull(),
    contacto: text("contacto").notNull(), // teléfono o email
    mensaje: text("mensaje").notNull(),
    leida: integer("leida", { mode: "boolean" }).notNull().default(false),
    creadoEn: text("creado_en").notNull().default(ahora),
  },
  (t) => [index("idx_consultas_creado").on(t.creadoEn)],
);

// Registro de intentos para el límite por IP (anti-spam y login).
export const intentos = sqliteTable(
  "intentos",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    accion: text("accion").notNull(),
    ip: text("ip").notNull(),
    creadoEn: text("creado_en").notNull().default(ahora),
  },
  (t) => [
    index("idx_intentos_buscar").on(t.accion, t.ip, t.creadoEn),
    index("idx_intentos_creado").on(t.creadoEn),
  ],
);
