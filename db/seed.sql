-- Datos de ejemplo para desarrollo local. Se cargan con `npm run db:seed`.
-- ¡Borra todas las obras, pedidos y consultas antes de cargar los ejemplos!
-- Textos e imágenes son de relleno: las obras reales se cargan desde /admin.

DELETE FROM pedido_items;
DELETE FROM pedidos;
DELETE FROM consultas;
DELETE FROM obra_medios;
DELETE FROM obras;
DELETE FROM intentos;
DELETE FROM sqlite_sequence WHERE name IN ('obras', 'obra_medios', 'pedidos', 'consultas', 'intentos');

INSERT INTO obras (id, slug, titulo, descripcion, materiales, medidas, anio, categoria, precio, estado, destacada, orden) VALUES
  (1, 'lampara-faro', 'Lámpara Faro',
   'Una lámpara de mesa que toma la forma de los faros de la costa. La luz se filtra por un frasco de vidrio recuperado y proyecta sombras suaves sobre la pared.',
   'Latas de aluminio, frasco de vidrio, cable textil y portalámparas recuperados',
   '22 x 22 x 45 cm', 2026, 'utilitario-y-decoracion', 45000, 'disponible', 1, 1),
  (2, 'pez-de-chapa', 'Pez de chapa',
   'Escultura de pared hecha con tapitas de lata aplastadas a mano, una por una, como si fueran escamas.',
   'Tapas de lata, alambre galvanizado y madera de cajón',
   '60 x 30 x 5 cm', 2026, 'piezas-unicas', 28000, 'disponible', 1, 2),
  (3, 'ciudad-de-carton', 'Ciudad de cartón',
   'Cuadro en relieve con edificios de cartón corrugado y ventanas de tapitas plásticas de colores.',
   'Cartón corrugado, tapitas plásticas y pintura al agua',
   '50 x 70 cm', 2025, 'piezas-unicas', 35000, 'vendida', 0, 3),
  (4, 'reloj-engranaje', 'Reloj Engranaje',
   'Reloj de pared armado con piezas de una bicicleta en desuso. Funciona con una pila AA.',
   'Platos y piñones de bicicleta, cadena y máquina de reloj',
   '40 cm de diámetro', 2026, 'utilitario-y-decoracion', NULL, 'disponible', 1, 4),
  (5, 'gaviota', 'Gaviota',
   'Una gaviota posada sobre un pilote, con alas de cucharas de alpaca y cuerpo de madera de palet.',
   'Madera de palet, cucharas de alpaca y clavos',
   '35 x 15 x 40 cm', 2025, 'piezas-unicas', 52000, 'reservada', 0, 5),
  (6, 'botellero-marea', 'Botellero Marea',
   'Botellero de pared para cuatro botellas, con soga náutica recuperada del puerto.',
   'Botellas de vidrio, soga náutica y madera de cajón',
   '80 x 20 x 15 cm', 2026, 'utilitario-y-decoracion', 19500, 'disponible', 0, 6);

INSERT INTO obra_medios (obra_id, r2_key, r2_key_mini, tipo, alt, ancho, alto, orden) VALUES
  (1, 'seed/lampara-faro-1.svg', NULL, 'imagen', 'Lámpara Faro encendida, con el frasco de vidrio iluminado', 1200, 1500, 0),
  (1, 'seed/lampara-faro-2.svg', NULL, 'imagen', 'Detalle de la base de latas de la Lámpara Faro', 1200, 1500, 1),
  (2, 'seed/pez-de-chapa-1.svg', NULL, 'imagen', 'Pez de chapa con escamas de tapitas de lata', 1200, 1500, 0),
  (2, 'seed/pez-de-chapa-2.svg', NULL, 'imagen', 'Detalle de las escamas del Pez de chapa', 1200, 1500, 1),
  (3, 'seed/ciudad-de-carton-1.svg', NULL, 'imagen', 'Cuadro Ciudad de cartón con edificios en relieve', 1200, 1500, 0),
  (3, 'seed/ciudad-de-carton-2.svg', NULL, 'imagen', 'Detalle de las ventanas de tapitas de Ciudad de cartón', 1200, 1500, 1),
  (4, 'seed/reloj-engranaje-1.svg', NULL, 'imagen', 'Reloj Engranaje hecho con platos de bicicleta', 1200, 1500, 0),
  (4, 'seed/reloj-engranaje-2.svg', NULL, 'imagen', 'Detalle de las agujas del Reloj Engranaje', 1200, 1500, 1),
  (5, 'seed/gaviota-1.svg', NULL, 'imagen', 'Escultura Gaviota posada sobre un pilote de madera', 1200, 1500, 0),
  (5, 'seed/gaviota-2.svg', NULL, 'imagen', 'Detalle de las alas de cucharas de la Gaviota', 1200, 1500, 1),
  (6, 'seed/botellero-marea-1.svg', NULL, 'imagen', 'Botellero Marea con cuatro botellas de vidrio', 1200, 1500, 0),
  (6, 'seed/botellero-marea-2.svg', NULL, 'imagen', 'Detalle de la soga náutica del Botellero Marea', 1200, 1500, 1);
