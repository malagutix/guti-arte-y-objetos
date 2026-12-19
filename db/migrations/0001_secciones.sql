-- La categoría pasa a ser la sección de la tienda: "piezas-unicas" o "utilitario-y-decoracion".
-- Las fuentes, los centros de mesa, los porta jazmines y los tutores van a Utilitario y decoración;
-- todo lo demás (incluidas categorías de texto libre anteriores) queda como Pieza única.
UPDATE `obras` SET `categoria` = CASE
	WHEN `slug` LIKE 'fuente%'
		OR `slug` LIKE 'centro-de-mesa%'
		OR `slug` LIKE 'porta-jazmines%'
		OR `slug` LIKE 'tutores%'
	THEN 'utilitario-y-decoracion'
	ELSE 'piezas-unicas'
END;
