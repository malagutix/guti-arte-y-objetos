// Textos del sitio que no se cargan desde /admin.
// Escritos con el lenguaje de las publicaciones de Guti en Instagram: conviene que los revise.

export const sitio = {
  nombre: "Guti",
  marca: "Guti · Arte y Objetos",
  ciudad: "Mar del Plata",
  instagramUsuario: "@guti.arteyobjetos",

  inicio: {
    bajada: "Mar del Plata · Vitrofusión y arte marino",
    titulo: ["Vidrio, madera", "y un poco de", "mar."],
    texto:
      "Peces, medusas, veleros y objetos para la casa y el jardín, hechos a mano en el taller con vidrio fundido, madera y hierro. Cada pieza es única.",
  },

  sobre: {
    titulo: "Hecho a mano, cerca del mar",
    parrafos: [
      "Soy Guti y trabajo en mi taller de Mar del Plata, entre vidrios de colores, maderas y herramientas. Casi todo lo que hago tiene algo de mar: peces, medusas, cachalotes, veleros y las lanchitas amarillas del puerto.",
      "Mis piezas nacen de la vitrofusión: corto el vidrio, lo combino con colores y agregados, y lo fundo en el horno hasta que toma forma. Después lo acompaño con madera, hierro y alambre de cobre o de fardo, buscando colores y texturas que recuerden a lo que el mar deja en la orilla.",
      "También hago objetos para usar todos los días: fuentes, centros de mesa, porta jazmines y tutores que llenan el jardín de visitas.",
      "Cada pieza es única y está hecha a mano de principio a fin. Si te gusta alguna, o la querés en otro color o medida, escribime y lo charlamos.",
    ],
    filosofia: [
      {
        titulo: "Imaginar",
        texto:
          "Todo empieza con una idea, un color o un recuerdo del mar: una medusa, un cardumen, las lanchitas del puerto…",
      },
      {
        titulo: "Fundir",
        texto:
          "Corto y armo el vidrio, y en el horno se funde hasta tomar forma. Ahí aparecen los colores, las burbujas y las texturas.",
      },
      {
        titulo: "Terminar a mano",
        texto:
          "Le sumo madera, hierro o alambre, y la pieza queda lista para seguir viaje hacia una nueva casa.",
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
