import { describe, expect, it } from "vitest";
import { formatarCpf, formatarTelefone, formatarMoeda, formatarNumero } from "./numero";

describe("formatarCpf", () => {
  it("formata CPF completo com dígitos verificadores", () => {
    expect(formatarCpf("12345678900")).toBe("123.456.789-00");
  });

  it("formata parcialmente enquanto o usuário digita", () => {
    expect(formatarCpf("123")).toBe("123");
    expect(formatarCpf("12345")).toBe("123.45");
    expect(formatarCpf("123456789")).toBe("123.456.789");
  });

  it("ignora caracteres não numéricos e limita a 11 dígitos", () => {
    expect(formatarCpf("123.456.789-00abc")).toBe("123.456.789-00");
    expect(formatarCpf("123456789001234")).toBe("123.456.789-00");
  });
});

describe("formatarTelefone", () => {
  it("formata telefone fixo (10 dígitos)", () => {
    expect(formatarTelefone("1123456789")).toBe("(11) 2345-6789");
  });

  it("formata celular (11 dígitos)", () => {
    expect(formatarTelefone("11987654321")).toBe("(11) 98765-4321");
  });

  it("formata parcialmente enquanto o usuário digita", () => {
    expect(formatarTelefone("")).toBe("");
    expect(formatarTelefone("1")).toBe("(1");
    expect(formatarTelefone("119")).toBe("(11) 9");
  });
});

describe("formatarMoeda", () => {
  it("formata valor em reais", () => {
    expect(formatarMoeda(12.5)).toContain("12,50");
    expect(formatarMoeda(0)).toContain("0,00");
  });
});

describe("formatarNumero", () => {
  it("mantém só dígitos", () => {
    expect(formatarNumero("abc123def456")).toBe("123456");
    expect(formatarNumero("")).toBe("");
  });
});
