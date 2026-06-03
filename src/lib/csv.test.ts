import { describe, expect, it } from "vitest";

import { normalizeDateValue, parseMetricValue, slugify, toMetricName } from "@/lib/csv";

describe("csv helpers", () => {
  it("normaliza datas ISO e brasileiras", () => {
    expect(normalizeDateValue("2026-06-03")).toBe("2026-06-03");
    expect(normalizeDateValue("03/06/2026")).toBe("2026-06-03");
  });

  it("rejeita datas invalidas", () => {
    expect(normalizeDateValue("31/02/2026")).toBeNull();
    expect(normalizeDateValue("")).toBeNull();
  });

  it("interpreta valores numericos comuns em CSVs brasileiros", () => {
    expect(parseMetricValue("R$ 1.234,56")).toBe(1234.56);
    expect(parseMetricValue("1,234.56")).toBe(1234.56);
    expect(parseMetricValue("42")).toBe(42);
  });

  it("gera nomes e slugs legiveis", () => {
    expect(toMetricName("receita_mensal")).toBe("Receita Mensal");
    expect(slugify("Receita Mensal R$")).toBe("receita-mensal-r");
  });
});
