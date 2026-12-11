// Фотографии Unsplash (бесплатная Unsplash License), подключаются ссылками
const u = (id: string, w = 1600) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=72`;

export const PHOTOS = {
  longRoom: { src: (w?: number) => u("1530608031805-8e170c1b793a", w), alt: "Длинный зал старой библиотеки Тринити-колледжа", credit: "Jonathan Singer", place: "Trinity College, Dublin" },
  radcliffe: { src: (w?: number) => u("1612563958093-2c3bcfbd8760", w), alt: "Рэдклифф-камера, Оксфорд", credit: "Ben Seymour", place: "Radcliffe Camera, Oxford" },
  arch: { src: (w?: number) => u("1687361326961-c86e28724b25", w), alt: "Вид на колледж Оксфорда через каменную арку", credit: "Laura", place: "Oxford" },
  shelfLight: { src: (w?: number) => u("1761834520785-ca17a0275f6d", w), alt: "Солнечный свет на книжной полке", credit: "Karwin Luo", place: "" },
  studentLibrary: { src: (w?: number) => u("1753613648242-6b6c5b88e4d1", w), alt: "Студент занимается в тихой библиотеке", credit: "Hasnain Ayaz", place: "" },
  readingRoom: { src: (w?: number) => u("1749671232817-1f224147f0c9", w), alt: "Читальный зал Британского музея", credit: "Thomas Bormans", place: "British Museum, London" },
  ivy: { src: (w?: number) => u("1719920927193-1e19d308b536", w), alt: "Meadow Building колледжа Christ Church, Оксфорд", credit: "Claire Smith", place: "Christ Church, Oxford" },
  longTable: { src: (w?: number) => u("1762512346988-045f4d5ad2b3", w), alt: "Студенты занимаются за длинным столом в библиотеке", credit: "Jaykumar Bherwani", place: "Stauffer Library, Kingston" },
  lawn: { src: (w?: number) => u("1602173979371-c3fda6f4f2d4", w), alt: "Студенты на лужайке кампуса после занятий", credit: "Jane Palash", place: "University of Toronto" },
} as const;
export type PhotoKey = keyof typeof PHOTOS;
