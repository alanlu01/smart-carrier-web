import type { City } from "./tourism";

export const BADGES_STORAGE_KEY = "flowcharge-tourism-badges-v1";
export const quizzes = [
  {
    city: "臺北市" as City,
    attractionId: "Attraction_379000000A_000211",
    question: "臺北市立動物園的新園徽以哪種動物的形象設計？",
    options: ["臺灣黑熊", "梅花鹿", "企鵝"],
    answer: 1,
    evidence: "便以梅花鹿的形象作為新園徽",
    explanation:
      "官方介紹說明，1986 年搬遷至木柵新園時，以梅花鹿的形象作為新園徽，並介紹梅花鹿的保育與復育。",
  },
  {
    city: "新北市" as City,
    attractionId: "Attraction_382000000A_109735",
    question: "官方介紹中，哪個是野柳地質公園具代表性的地標？",
    options: ["女王頭", "玉山", "日月潭"],
    answer: 0,
    evidence: "「女王頭」更是野柳具代表性的地標",
    explanation:
      "官方介紹提到女王頭是野柳具代表性的地標，並說明海蝕、風化與地殼運動形成的奇岩景觀。",
  },
  {
    city: "臺中市" as City,
    attractionId: "Attraction_387000000A_000942",
    question: "依官方介紹，臺中國家歌劇院有幾座專業劇場？",
    options: ["一座", "二座", "三座"],
    answer: 2,
    evidence: "三座專業劇場",
    explanation:
      "官方介紹記載歌劇院有三座專業劇場，另有多功能空間「角落沙龍」、廣場、戶外劇場與空中花園。",
  },
];

export function awardBadge(current: City[], city: City, option: number): City[] {
  const quiz = quizzes.find((item) => item.city === city);
  return quiz?.answer === option && !current.includes(city) ? [...current, city] : current;
}

type BadgeStorage = Pick<Storage, "getItem" | "setItem">;
export function readBadges(storage: BadgeStorage): { badges: City[]; warning: boolean } {
  try {
    const raw = storage.getItem(BADGES_STORAGE_KEY);
    if (!raw) return { badges: [], warning: false };
    const parsed = JSON.parse(raw);
    if (parsed?.version !== 1 || !Array.isArray(parsed.badges))
      return { badges: [], warning: true };
    const badges = [
      ...new Set<City>(
        parsed.badges.filter((value: unknown): value is City =>
          quizzes.some((quiz) => quiz.city === value),
        ),
      ),
    ];
    return { badges, warning: badges.length !== parsed.badges.length };
  } catch {
    return { badges: [], warning: true };
  }
}

export function writeBadges(storage: BadgeStorage, badges: City[]): boolean {
  try {
    storage.setItem(BADGES_STORAGE_KEY, JSON.stringify({ version: 1, badges }));
    return true;
  } catch {
    return false;
  }
}
