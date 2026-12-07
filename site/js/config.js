/* Store settings. Change contacts here — every page reads them. */
(function (root) {
  "use strict";
  root.OM = root.OM || {};
  root.OM.config = Object.freeze({
    // Number from the last page of the SALE 26/27 catalog. Confirm it is the WhatsApp manager line.
    whatsapp: "77778999949",
    phoneDisplay: "+7 777 899 99 49",
    instagram: "https://www.instagram.com/onemillion_kz/",
    instagramHandle: "@onemillion_kz",
    city: "Астана",
    address: "пр. Кабанбай батыра, 5/3",
    hours: "Ежедневно 10:00–21:00",
    openHour: 10, // fitting slots are offered from openHour to the last hour before closeHour
    closeHour: 21,
    mapUrl: "https://2gis.kz/astana/search/%D0%9A%D0%B0%D0%B1%D0%B0%D0%BD%D0%B1%D0%B0%D0%B9%20%D0%B1%D0%B0%D1%82%D1%8B%D1%80%D0%B0%205%2F3",
    /* Demo mode for showing the concept: WhatsApp messages are shown instead of sent, so test orders
       never reach the real store. `banner` adds the author line on top (store mockups turn it on).
       Set demo to null before launch. */
    demo: Object.freeze({
      banner: false,
      author: "Akezhan Shyngys",
      contactLabel: "Telegram +7 706 702 16 65",
      contactUrl: "https://t.me/+77067021665",
    }),
    deliveryOptions: ["Самовывоз из шоурума", "Доставка по Астане", "Доставка по Казахстану"],
  });

  /* Groups shown in navigation and filters; `cats` are category slugs from products.json. */
  root.OM.groups = Object.freeze([
    { slug: "outerwear", title: "Верхняя одежда", cats: ["outerwear", "coats", "vests"], cover: "p189" },
    { slug: "tailoring", title: "Пиджаки и костюмы", cats: ["jackets", "suits"], cover: "p206" },
    { slug: "knit", title: "Трикотаж", cats: ["cardigans", "turtlenecks", "jersey", "pullovers"], cover: "p004" },
    { slug: "polo", title: "Поло и футболки", cats: ["polo", "tshirts", "longsleeves"], cover: "p151" },
    { slug: "shirts", title: "Рубашки", cats: ["shirts"], cover: "p087" },
    { slug: "trousers", title: "Брюки и джинсы", cats: ["trousers"], cover: "p057" },
    { slug: "shoes", title: "Обувь", cats: ["shoes"], cover: "p229" },
  ]);

  root.OM.categoryTitles = Object.freeze({
    outerwear: "Куртки и пуховики", coats: "Пальто и тренчи", vests: "Жилеты",
    jackets: "Пиджаки", suits: "Костюмы", cardigans: "Кардиганы", turtlenecks: "Водолазки",
    jersey: "Джерси", pullovers: "Пуловеры", polo: "Поло", tshirts: "Футболки",
    longsleeves: "Лонгсливы", shirts: "Рубашки", trousers: "Брюки и джинсы", shoes: "Обувь",
  });
})(this);
