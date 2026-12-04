import { getTranslations } from "../i18n";

describe("i18n EN/TH completeness", () => {
  it("contains identical non-empty keys in both English and Thai dictionaries", () => {
    const en = getTranslations("en") as unknown as Record<string, string>;
    const th = getTranslations("th") as unknown as Record<string, string>;

    const enKeys = Object.keys(en).sort();
    const thKeys = Object.keys(th).sort();

    expect(enKeys).toEqual(thKeys);
    expect(enKeys.length).toBeGreaterThan(50);

    for (const key of enKeys) {
      expect(typeof en[key]).toBe("string");
      expect(en[key].trim().length).toBeGreaterThan(0);
      expect(typeof th[key]).toBe("string");
      expect(th[key].trim().length).toBeGreaterThan(0);
    }
  });
});
