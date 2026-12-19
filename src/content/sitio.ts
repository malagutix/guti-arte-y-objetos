// Textos del sitio que no se cargan desde /admin.
// ⚠️ PENDIENTE: son textos provisorios. Reemplazarlos por la bio y las palabras reales del artista.

export const sitio = {
  nombre: "Guti",
  marca: "Guti · Arte y Objetos",
  ciudad: "Mar del Plata",
  instagramUsuario: "@guti.arteyobjetos",

  inicio: {
    bajada: "Mar del Plata · Arte con materiales reciclados",
    titulo: ["Lo que alguien tiró,", "convertido en", "obra."],
    texto:
      "Lámparas, esculturas y objetos hechos a mano con latas, maderas, vidrios y piezas que encontraron una segunda vida en el taller. Cada obra es única.",
  },

  sobre: {
    titulo: "Arte que empieza en la basura",
    parrafos: [
      "Guti trabaja con lo que otros descartan: latas, tapitas, maderas de cajón, vidrios, piezas de bicicleta y todo lo que el mar y la ciudad dejan por el camino.",
      "Cada obra empieza con un material y una pregunta: ¿qué puede llegar a ser esto? A partir de ahí, el proceso es lento y artesanal. Se limpia, se corta, se dobla y se ensambla a mano, respetando las marcas y el desgaste de cada pieza, que son parte de su historia.",
      "Por eso no hay dos obras iguales. Cuando una se vende, no se repite.",
    ],
    filosofia: [
      {
        titulo: "Recuperar",
        texto: "Los materiales se rescatan de la calle, de amigos, de talleres y de la costa.",
      },
      {
        titulo: "Transformar",
        texto: "Se trabajan a mano, sin esconder su origen: el óxido y las marcas también cuentan.",
      },
      {
        titulo: "Darles otra vida",
        texto: "Lo que iba a la basura vuelve a una casa, esta vez para quedarse.",
      },
    ],
  },

  // Textos de cada sección de la tienda (las rutas y los nombres están en shared/constantes).
  secciones: {
    "piezas-unicas": {
      texto:
        "Esculturas y obras de vidrio hechas una sola vez: peces, ballenas y paisajes del mar que no se repiten.",
    },
    "utilitario-y-decoracion": {
      texto:
        "Fuentes, centros de mesa, porta jazmines y tutores para el jardín: objetos de vidrio para usar y disfrutar todos los días.",
    },
  },

  comoPedir: [
    { titulo: "Elegí", texto: "Recorré las obras y sumá las que te gusten a tu pedido." },
    {
      titulo: "Enviá el pedido",
      texto: "Completá tus datos y se abre WhatsApp con el mensaje listo para mandar.",
    },
    {
      titulo: "Coordinamos",
      texto: "Por WhatsApp acordamos el pago y la entrega o el retiro en Mar del Plata.",
    },
  ],
} as const;
