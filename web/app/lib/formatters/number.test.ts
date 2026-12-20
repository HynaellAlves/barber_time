import { describe, expect, it } from "vitest";
import { formatCpf, formatPhone, formatCurrency, formatNumber } from "./number";

describe("formatCpf", () => {
  it("formata CPF completo com dígitos verificadores", () => {
    expect(formatCpf("12345678900")).toBe("123.456.789-00");
  });

  it("formata parcialmente enquanto o usuário digita", () => {
    expect(formatCpf("123")).toBe("123");
    expect(formatCpf("12345")).toBe("123.45");
    expect(formatCpf("123456789")).toBe("123.456.789");
  });

  it("ignora caracteres não numéricos e limita a 11 dígitos", () => {
    expect(formatCpf("123.456.789-00abc")).toBe("123.456.789-00");
    expect(formatCpf("123456789001234")).toBe("123.456.789-00");
  });
});

describe("formatPhone", () => {
  it("formata telefone fixo (10 dígitos)", () => {
    expect(formatPhone("1123456789")).toBe("(11) 2345-6789");
  });

  it("formata celular (11 dígitos)", () => {
    expect(formatPhone("11987654321")).toBe("(11) 98765-4321");
  });

  it("formata parcialmente enquanto o usuário digita", () => {
    expect(formatPhone("")).toBe("");
    expect(formatPhone("1")).toBe("(1");
    expect(formatPhone("119")).toBe("(11) 9");
  });
});

describe("formatCurrency", () => {
  it("formata value em reais", () => {
    expect(formatCurrency(12.5)).toContain("12,50");
    expect(formatCurrency(0)).toContain("0,00");
  });
});

describe("formatNumber", () => {
  it("mantém só dígitos", () => {
    expect(formatNumber("abc123def456")).toBe("123456");
    expect(formatNumber("")).toBe("");
  });
});
