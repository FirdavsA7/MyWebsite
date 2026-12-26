/* Parallaks taklifnomalar ro'yxati (admin panel va parallaks sahifasi uchun umumiy).
   c: [sahna ustidagi yozuv, varaq foni, varaqdagi matn, ikkilamchi matn, tugma foni, tugma matni] */
window.TK_PLX = (() => {
  const L = [
    {id: "p-tog", name: "Tog' tongi", desc: "Tumanli cho'qqilar, archalar va ko'tarilayotgan quyosh", font: "Forum", shape: "sheet", c: ["#3b2447", "#fff6f0", "#3b2447", "#7a5d78", "#a8476a", "#ffffff"]},
    {id: "p-samarqand", name: "Samarqand oqshomi", desc: "Naqshli peshtoqlar ichidan moviy gumbazlarga", font: "El Messiri", shape: "arch", c: ["#ffe9b8", "#0d2f4f", "#fdf3dc", "#a9c6d8", "#e9b44c", "#10253c"]},
    {id: "p-atlas", name: "Xonatlas", desc: "Atlas pardalar ikki yonga ochiladi", font: "Yeseva One", shape: "frame", c: ["#5b0f3a", "#fffdf5", "#43102f", "#7d5169", "#c2185b", "#ffffff"]},
    {id: "p-orik", name: "O'rik guli", desc: "Gullagan shoxlar ochilib, bahor tog'lari ko'rinadi", font: "Marck Script", shape: "leaf", c: ["#274a5c", "#ffffff", "#274a5c", "#64808d", "#c2557a", "#ffffff"]},
    {id: "p-karvon", name: "Sahro karvoni", desc: "Yulduzli sahroda karvon yo'lda", font: "Philosopher", shape: "sheet", c: ["#ffe3b3", "#3a1c3f", "#ffeccb", "#cba7b8", "#f2a65a", "#331634"]},
    {id: "p-shar", name: "Havo sharlari", desc: "Osmondan vodiyga, sharlar orasidan tushasiz", font: "Lobster", shape: "leaf", c: ["#7a2f1f", "#fff9ee", "#5e2a20", "#8d6558", "#d1492e", "#ffffff"]},
    {id: "p-dengiz", name: "Oydin dengiz", desc: "Oy nuri, to'lqinlar va oq yelkan", font: "Poiret One", shape: "wave", c: ["#eaf6ff", "#eef7fb", "#12304a", "#4f6f86", "#17567c", "#ffffff"]},
    {id: "p-qogoz", name: "Oq qog'oz gullar", desc: "Qog'ozdan qirqilgan gulchambarlar ichiga kirasiz", font: "Playfair Display", shape: "sheet", c: ["#8a6a2f", "#ffffff", "#4c4335", "#7b705d", "#8a6a2f", "#ffffff"]},
    {id: "p-anor", name: "Anorzor", desc: "Pishgan anorlar va to'q yashil barglar", font: "Prata", shape: "arch", c: ["#ffe2c4", "#4d0d1c", "#ffeedd", "#e0aaa0", "#f0b35b", "#430b18"]},
    {id: "p-lola", name: "Lolazor", desc: "Osmondan qizil lolalar orasiga tushasiz", font: "Kurale", shape: "leaf", c: ["#174a63", "#fffef8", "#1f3d2c", "#5c7566", "#cf2438", "#ffffff"]},
    {id: "p-qish", name: "Qorli kecha", desc: "Qor bosgan archalar ortida chiroqli qishloq", font: "Bad Script", shape: "sheet", c: ["#eef6ff", "#f5f9ff", "#1a2c52", "#586b91", "#2a4c94", "#ffffff"]},
    {id: "p-kuz", name: "Oltin kuz", desc: "Sarg'aygan daraxtlar, ko'l va uchgan barglar", font: "Gabriela", shape: "frame", c: ["#5a2408", "#fff7e3", "#4a210c", "#85603f", "#a8480f", "#ffffff"]},
    {id: "p-shahar", name: "Tungi shahar", desc: "Shahar chiroqlaridan mushaklar tomon ko'tarilasiz", font: "Tenor Sans", shape: "sheet", c: ["#fff1fb", "#1d1440", "#f8efff", "#b9a9dc", "#ff7eb6", "#260f33"]},
    {id: "p-ormon", name: "Sehrli o'rmon", desc: "Katta daraxtlar orasida yaltiragan tillaqo'ng'izlar", font: "Cormorant Infant", shape: "arch", c: ["#0b3b33", "#0f3530", "#f3f8df", "#a5c4b0", "#e6cf6a", "#0d2b27"]}
  ];
  /* Albom uslublari: xatjild ochiladi, ichida juftlikning rasmlari bilan varaq.
     c: [yozuv, varaq foni, matn, ikkilamchi matn, tugma foni, tugma matni], e: [xatjild, ichi, muhr] */
  const A = [
    {id: "a-xat", name: "Qizil xat", desc: "Polaroid rasm, yirtilgan xat qog'ozi va yurakli kalendar", font: "Great Vibes", c: ["#fff6ee", "#f8ece0", "#3f1414", "#85605a", "#b3131b", "#ffffff"], e: ["#a50f18", "#7d0a12", "#e8c68a"]},
    {id: "a-olmos", name: "Olmos", desc: "Romb shaklidagi rasmlar va moviy gulbarglar", font: "Cormorant Infant", c: ["#1d3a5f", "#ffffff", "#1d3a5f", "#5f7894", "#2c62a3", "#ffffff"], e: ["#c9dcf0", "#a9c5e3", "#2c62a3"]},
    {id: "a-marvarid", name: "Marvarid", desc: "Oq ipak, ravoq va marvarid bilan belgilangan kun", font: "Great Vibes", c: ["#4a4038", "#fffdfa", "#4a4038", "#85786c", "#7d6a55", "#ffffff"], e: ["#efe8df", "#d9cfc3", "#b79f86"]},
    {id: "a-gortenziya", name: "Gortenziya", desc: "To'q ko'k oqshom, lojuvard va oq gortenziyalar", font: "Marck Script", c: ["#f3f5ff", "#10143a", "#eef0ff", "#aab1e2", "#8f9bff", "#10143a"], e: ["#1b2158", "#0f1338", "#c9d0ff"]},
    {id: "a-chiziq", name: "Bir chiziq", desc: "Pastga surganingizda atirgul bitta chiziqda chiziladi", font: "Prata", c: ["#1c1c1c", "#f3f2ef", "#1c1c1c", "#6a6865", "#1c1c1c", "#ffffff"], e: ["#e6e4df", "#d2cfc8", "#1c1c1c"]},
    {id: "a-jurnal", name: "Jurnal", desc: "Katta rasm va yirik harflar, jurnal muqovasidek", font: "Playfair Display", c: ["#fffdf8", "#f1e6da", "#2d2119", "#7a6657", "#2d2119", "#fff7ee"], e: ["#cdb49a", "#b0957a", "#2d2119"]},
    {id: "a-qirra", name: "Oltin qirra", desc: "Oltin ko'pburchak halqa va siyohrang gullar", font: "Gabriela", c: ["#54306e", "#fcfaff", "#472a5c", "#806c90", "#6d3f8c", "#ffffff"], e: ["#d9c8ea", "#bfa6d8", "#c9a24a"]},
    {id: "a-akvarel", name: "Akvarel", desc: "Suv bo'yoq dog'lari va mayin shaftoli gullar", font: "Bad Script", c: ["#35524a", "#fdfdf9", "#35524a", "#6d857d", "#3f7566", "#ffffff"], e: ["#cfe0d6", "#b0cabb", "#e08f7a"]},
    {id: "a-qora", name: "Qora oltin", desc: "Sana oltin qoplama ostida, mehmon barmog'i bilan ochadi", font: "Forum", c: ["#f3dfad", "#131110", "#f6ead0", "#b9a67e", "#d8b25c", "#1a1408"], e: ["#1d1a18", "#0d0b0a", "#d8b25c"]},
    {id: "a-chipta", name: "Kino chipta", desc: "Taklifnoma kino afishasi va chipta ko'rinishida", font: "Oranienbaum", c: ["#fff3d6", "#fff3d6", "#2a1a3a", "#6f5a78", "#d6452b", "#ffffff"], e: ["#2a1a3a", "#1b1027", "#f2b632"]},
    {id: "a-gazeta", name: "To'y gazetasi", desc: "Birinchi sahifada shov-shuvli xabar: ikki yosh turmush quryapti", font: "Playfair Display", c: ["#1b1916", "#f2eee3", "#1b1916", "#615b50", "#1b1916", "#f8f5ec"], e: ["#d9d2c0", "#bdb49f", "#8f1d1d"]},
    {id: "a-plastinka", name: "Plastinka", desc: "Rasmingiz aylanayotgan plastinka markazida", font: "Lobster", c: ["#4a1710", "#f6b84a", "#4a1710", "#7c3a20", "#8f2316", "#fff3dc"], e: ["#8f2316", "#64150d", "#f6b84a"]},
    {id: "a-sozana", name: "So'zana", desc: "Qo'lda tikilgandek so'zana gullari", font: "Kurale", c: ["#7d1220", "#fbf3e2", "#3a1218", "#7a5a50", "#a3172a", "#ffffff"], e: ["#a3172a", "#781020", "#f0d9a8"]},
    {id: "a-parvoz", name: "Parvoz", desc: "Mehmon ismi yozilgan samolyot chiptasi", font: "Tenor Sans", c: ["#12355b", "#f4f9ff", "#12355b", "#56728f", "#e2542f", "#ffffff"], e: ["#3f8fd2", "#2a70ad", "#ffffff"]},
    {id: "a-suhbat", name: "Suhbat", desc: "Kelin-kuyov mehmonga yozishmada xabar beradi", font: "Comfortaa", c: ["#2b2350", "#efeafc", "#2b2350", "#6a6190", "#6b45d8", "#ffffff"], e: ["#b9a6f2", "#957de0", "#ff7a90"]},
    {id: "a-nikoh", name: "Nikoh", desc: "Zumrad rang, oltin girih naqshi va ravoq", font: "El Messiri", c: ["#f4dfa8", "#0b3a2d", "#f6eed6", "#a9c7b5", "#d9b25f", "#0b2a20"], e: ["#0f4a39", "#082a20", "#d9b25f"]},
    {id: "a-neon", name: "Neon", desc: "G'isht devorda yonib turgan neon ismlar", font: "Pacifico", c: ["#ffe9f7", "#17111f", "#fbeefa", "#b8a3c4", "#ff4fa0", "#24061a"], e: ["#2a1c36", "#120c19", "#ff4fa0"]},
    {id: "a-ertak", name: "Ertak kitobi", desc: "Bir bor ekan, bir yo'q ekan: sevgi tarixi ertakdek boshlanadi", font: "Marck Script", c: ["#3b2a5a", "#fdf6e4", "#3b2a4a", "#7d6a80", "#7a4b9c", "#ffffff"], e: ["#5a3f86", "#412c66", "#f2c65a"]}
  ];
  A.forEach(x => { x.album = true; x.shape = x.id; });
  return {list: L, album: A, all: [...A, ...L], get: id => L.find(x => x.id === id) || A.find(x => x.id === id) || null};
})();
