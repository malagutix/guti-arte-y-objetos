import { describe, expect, it } from "vitest";
import { formatPrecio, slugify } from "@shared/formato";
import { telefonoParaWhatsapp } from "@shared/whatsapp";
import { mensajePedido, urlWhatsapp } from "../lib/whatsapp";

describe("mensaje de WhatsApp", () => {
  it("arma el mensaje del pedido con precios y total", () => {
    const texto = mensajePedido({
      id: 7,
      nombre: "Ana",
      items: [
        { titulo: "Lámpara", precio: 45000 },
        { titulo: "Pez", precio: 28000 },
      ],
      total: 73000,
      mensaje: "Lo retiro el sábado",
    });
    expect(texto).toBe(
      [
        "Hola Guti! Soy Ana. Hice el pedido #7 desde la web:",
        "• Lámpara — $ 45.000",
        "• Pez — $ 28.000",
        "Total: $ 73.000",
        "",
        "Lo retiro el sábado",
      ].join("\n"),
    );
  });

  it("aclara cuando hay obras con precio a consultar", () => {
    const texto = mensajePedido({
      id: 1,
      nombre: "Ana",
      items: [
        { titulo: "Lámpara", precio: 45000 },
        { titulo: "Reloj", precio: null },
      ],
      total: 45000,
    });
    expect(texto).toContain("• Reloj — Consultar precio");
    expect(texto).toContain("Total: $ 45.000 + obras a consultar");
  });

  it("codifica el texto en la URL de wa.me", () => {
    expect(urlWhatsapp("549 223 603-1432", "Hola #1 & chau")).toBe(
      "https://wa.me/5492236031432?text=Hola%20%231%20%26%20chau",
    );
  });

  it("normaliza teléfonos argentinos", () => {
    expect(telefonoParaWhatsapp("0223 15 555-1234")).toBe("5492235551234");
    expect(telefonoParaWhatsapp("223 555 1234")).toBe("5492235551234");
    expect(telefonoParaWhatsapp("+54 9 223 555 1234")).toBe("5492235551234");
    expect(telefonoParaWhatsapp("555-1234")).toBe("5492235551234");
    expect(telefonoParaWhatsapp("12")).toBeNull();
  });
});

describe("formato", () => {
  it("formatea precios en pesos", () => {
    expect(formatPrecio(25000)).toBe("$ 25.000");
    expect(formatPrecio(null)).toBe("Consultar precio");
  });

  it("arma slugs sin acentos", () => {
    expect(slugify("Lámpara Faro N°2")).toBe("lampara-faro-n-2");
  });
});
