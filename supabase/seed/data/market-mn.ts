// Invented demo listings (AC-M6-15, AC-M6-19): 20 items x 2 variants = 40 listings with
// prices in tugrik (price_mnt), no brands. Category slugs match the seeded categories.
type Item = { title: string; price: number; category: string; description: string };

const ITEMS: Item[] = [
  { title: "Гар утас 128GB", price: 650_000, category: "electronics", description: "Дэлгэц цэвэр, цэнэглэгчтэй." },
  { title: "Зөөврийн компьютер", price: 1_450_000, category: "electronics", description: "Оффисын ажилд тохиромжтой." },
  { title: "Чихэвч утасгүй", price: 85_000, category: "electronics", description: "Батерей 6 цаг барина." },
  { title: "Телевизор 43 инч", price: 890_000, category: "electronics", description: "Ханын бэхэлгээтэй." },
  { title: "Хүүхдийн тэрэг", price: 180_000, category: "kids", description: "Эвхэгддэг, хөнгөн." },
  { title: "Хүүхдийн ор", price: 220_000, category: "kids", description: "Модон, матрастай." },
  { title: "Тоглоомын багц", price: 35_000, category: "kids", description: "Барилгын шоо, 200 ширхэг." },
  { title: "Өвлийн дээл", price: 320_000, category: "clothing", description: "Хонины арьсан доторлогоотой." },
  { title: "Эсгий гутал", price: 75_000, category: "clothing", description: "Гар хийц, 42 размер." },
  { title: "Ноолууран цамц", price: 140_000, category: "clothing", description: "Цэвэр ноолуур, M размер." },
  { title: "Угаалгын машин", price: 760_000, category: "home", description: "7 кг, хэмнэлттэй горимтой." },
  { title: "Хөргөгч хоёр хаалгатай", price: 1_100_000, category: "home", description: "Чимээ багатай." },
  { title: "Буйдан гурван хүний", price: 540_000, category: "home", description: "Даавуун бүрээстэй." },
  { title: "Ширээ сандал иж бүрэн", price: 260_000, category: "home", description: "Дөрвөн сандалтай." },
  { title: "Унадаг дугуй", price: 390_000, category: "sports", description: "21 хурдтай, уулын." },
  { title: "Цанын иж бүрдэл", price: 450_000, category: "sports", description: "Гутал, саваатай." },
  { title: "Фитнесийн дамбель", price: 60_000, category: "sports", description: "2 x 5 кг." },
  { title: "Машины өвлийн дугуй", price: 980_000, category: "vehicles", description: "Дөрвөн ширхэг, R16." },
  { title: "Машины суудлын бүрээс", price: 95_000, category: "vehicles", description: "Арьсан, бүх загварт." },
  { title: "Гэрийн тавилга, хуучин", price: 150_000, category: "other", description: "Авдар, хоёр ширхэг." },
];

const VARIANTS = [
  { suffix: "", condition: "like_new", factor: 1 },
  { suffix: " (хэрэглэсэн)", condition: "used", factor: 0.7 },
] as const;

export const LISTINGS = VARIANTS.flatMap((v) => ITEMS.map((it) => ({
  title: `${it.title}${v.suffix}`,
  price: Math.round((it.price * v.factor) / 1000) * 1000,
  category: it.category,
  condition: v.condition,
  description: `${it.description} Демо зар.`,
})));

export const REVIEWS = [
  { stars: 5, body: "Хурдан хүргэж өгсөн, бараа тайлбартайгаа таарч байна." },
  { stars: 5, body: "Найдвартай худалдагч. Санал болгоно." },
  { stars: 4, body: "Сайн, гэхдээ бага зэрэг хоцорсон." },
  { stars: 4, body: "Бараа зүгээр, харилцаа эелдэг." },
  { stars: 3, body: "Дунд зэрэг. Зураг дээрхээс арай хуучин." },
  { stars: 5, body: "Маш сэтгэл хангалуун байна." },
] as const;

export const SCAM_REPORTS = [
  { username: "huurmag_zar_demo", type: "fake_listing", status: "upheld", text: "Урьдчилгаа авсны дараа холбоо барихаа больсон. Бараа огт байгаагүй." },
  { username: "hurdan_belen_demo", type: "fake_payment", status: "upheld", text: "Хуурамч гүйлгээний баримт явуулж бараа авахыг оролдсон." },
  { username: "uneguj_utas_demo", type: "non_delivery", status: "upheld", text: "Төлбөр төлсөн боловч хоёр долоо хоног хүргэлт ирээгүй." },
  { username: "busdyn_ner_demo", type: "impersonation", status: "open", text: "Өөр хүний нэр, зургийг ашиглан зар тавьж байна гэж сэжиглэж байна." },
  { username: "enduu_zar_demo", type: "other", status: "dismissed", text: "Үнийн талаар маргаан гарсан, гэхдээ бараа хүргэгдсэн байсан." },
] as const;

export const SCAM_DECISION = "Нотлох баримтыг шалгаад гомдлыг баталсан (демо).";
export const SCAM_DISMISSED = "Залилан биш, маргаан (демо).";
export const BUYER_REVIEW = "Шуурхай төлбөр хийсэн худалдан авагч.";
