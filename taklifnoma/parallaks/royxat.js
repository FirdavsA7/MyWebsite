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
  return {list: L, get: id => L.find(x => x.id === id) || null};
})();
