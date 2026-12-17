import type { CategoryDTO } from "../types/category";
import type { TransactionType } from "../types/transaction";

const EN_TH_SYNONYMS: Record<string, string[]> = {
  food: [
    "food",
    "dining",
    "meal",
    "restaurant",
    "cafe",
    "coffee",
    "อาหาร",
    "เครื่องดื่ม",
    "กาแฟ",
  ],
  transport: [
    "transport",
    "transportation",
    "travel",
    "grab",
    "taxi",
    "fuel",
    "gas",
    "เดินทาง",
    "ขนส่ง",
    "น้ำมัน",
  ],
  shopping: ["shopping", "shop", "retail", "store", "ช้อปปิ้ง", "ซื้อของ"],
  bills: [
    "bill",
    "bills",
    "utility",
    "utilities",
    "electric",
    "water",
    "internet",
    "phone",
    "บิล",
    "ค่าน้ำ",
    "ค่าไฟ",
    "ค่าโทรศัพท์",
  ],
  transfer: ["transfer", "โอน", "โอนเงิน"],
  salary: ["salary", "payroll", "wage", "income", "เงินเดือน", "รายได้"],
  health: [
    "health",
    "medical",
    "pharmacy",
    "hospital",
    "สุขภาพ",
    "รักษาพยาบาล",
    "ยา",
  ],
  entertainment: ["entertainment", "movie", "game", "บันเทิง", "ดูหนัง"],
  groceries: [
    "groceries",
    "grocery",
    "supermarket",
    "ของใช้",
    "ซูเปอร์มาร์เก็ต",
  ],
  housing: ["rent", "housing", "home", "ค่าเช่า", "ที่อยู่อาศัย"],
};

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Fuzzy matches an AI English category suggestion against the user's EN/TH categories. */
export function matchCategorySuggestion(
  suggestion: string,
  categories: CategoryDTO[],
  txType?: TransactionType,
): CategoryDTO | null {
  const query = normalizeText(suggestion);
  if (!query || categories.length === 0) return null;

  const typeScoped = txType
    ? categories.filter((c) => !c.type || c.type === txType)
    : categories;
  const pool = typeScoped.length > 0 ? typeScoped : categories;

  // 1. Exact case-insensitive match
  const exact = pool.find((c) => normalizeText(c.name) === query);
  if (exact) return exact;

  // 2. Direct substring match
  const partial = pool.find((c) => {
    const n = normalizeText(c.name);
    return n.includes(query) || query.includes(n);
  });
  if (partial) return partial;

  // 3. EN/TH synonym bucket match
  for (const terms of Object.values(EN_TH_SYNONYMS)) {
    const queryMatchesBucket = terms.some(
      (term) => query === term || query.includes(term) || term.includes(query),
    );
    if (!queryMatchesBucket) continue;
    const catMatch = pool.find((c) => {
      const n = normalizeText(c.name);
      return terms.some((term) => n === term || n.includes(term));
    });
    if (catMatch) return catMatch;
  }

  return null;
}
