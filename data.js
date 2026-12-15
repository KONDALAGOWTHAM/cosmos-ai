export const planets = [
  [
    "Mercury",
    4879,
    57.9,
    88,
    167,
    "The closest planet to the Sun has ice in permanently shadowed polar craters.",
    "#b8b5ae",
  ],
  [
    "Venus",
    12104,
    108.2,
    224.7,
    464,
    "A thick blanket of carbon dioxide traps heat, making Venus the hottest planet.",
    "#ffba65",
  ],
  [
    "Earth",
    12742,
    149.6,
    365.25,
    15,
    "Oceans cover about 71% of our home planet. Its single Moon helps stabilize the tilt of its axis.",
    "#419bff",
  ],
  [
    "Mars",
    6779,
    227.9,
    687,
    -65,
    "Iron oxides give the Red Planet its color. Ancient river valleys preserve signs of flowing water.",
    "#ff7850",
  ],
  [
    "Jupiter",
    139820,
    778.5,
    4333,
    -110,
    "The largest planet hosts the Great Red Spot, a vast storm observed for centuries.",
    "#edbf97",
  ],
  [
    "Saturn",
    116460,
    1434,
    10759,
    -140,
    "Countless fragments of water ice orbit this gas giant in thin, brilliant rings.",
    "#fbdca0",
  ],
  [
    "Uranus",
    50724,
    2871,
    30687,
    -195,
    "A tilt of roughly 98 degrees makes this ice giant appear to roll around the Sun.",
    "#9cfaff",
  ],
  [
    "Neptune",
    49244,
    4495,
    60190,
    -200,
    "The outermost planet completes one orbit in about 165 Earth years. Its winds can exceed 2,000 km/h.",
    "#5284ff",
  ],
].map(([name, diameter, distance, year, temp, info, color], i) => ({
  name,
  diameter,
  distance,
  year,
  temp,
  info,
  color,
  slug: name.toLowerCase(),
  type: i < 4 ? "Rocky planet" : i < 6 ? "Gas giant" : "Ice giant",
}));
export const universe = [
  [
    "The Sun",
    "sun",
    "Our star converts hydrogen into helium through nuclear fusion. Sunlight takes about eight minutes to reach Earth.",
  ],
  [
    "The Moon",
    "moon",
    "Tidal locking keeps nearly the same lunar hemisphere facing Earth. The phases reflect our changing view of its sunlit side.",
  ],
  [
    "Milky Way",
    "stars_milky_way",
    "Our barred spiral galaxy holds the solar system in the Orion Spur. We see its disk edge-on as a pale band across the sky.",
  ],
  [
    "Black holes",
    "stars_milky_way",
    "Inside the event horizon even light cannot escape. Astronomers study black holes through the motion of nearby stars and radiation from hot gas outside the horizon.",
  ],
].map(([name, img, info]) => ({
  name,
  img,
  info,
  slug: name.toLowerCase().replaceAll(" ", "-"),
}));
export const missions = [
  [
    "Apollo 11",
    "moon",
    "1969 · NASA",
    "Neil Armstrong and Buzz Aldrin landed in the Sea of Tranquility while Michael Collins orbited the Moon.",
  ],
  [
    "Voyager 2",
    "neptune",
    "1977 · NASA",
    "A rare planetary alignment made it possible to visit all four giant planets with gravity assists.",
  ],
  [
    "Cassini",
    "saturn",
    "1997 · NASA / ESA / ASI",
    "Cassini orbited Saturn for 13 years and detected jets of water ice at Enceladus.",
  ],
  [
    "Mangalyaan",
    "mars",
    "2013 · ISRO",
    "India’s Mars Orbiter Mission reached Mars in September 2014 on its first attempt.",
  ],
  [
    "Perseverance",
    "mars",
    "2020 · NASA",
    "This rover landed in Jezero crater to investigate ancient environments and collect rock samples.",
  ],
  [
    "Chandrayaan-3",
    "moon",
    "2023 · ISRO",
    "Vikram touched down in the southern high latitudes of the Moon and deployed the Pragyan rover.",
  ],
].map(([name, img, type, info]) => ({
  name,
  img,
  type,
  info,
  slug: name.toLowerCase().replaceAll(" ", "-"),
}));
export const gallery = [...planets, ...universe.slice(0, 3)];
export function answer(q, history = []) {
  let all = [...planets, ...universe, ...missions];
  function find(s) {
    return all.filter(
      (x) =>
        s.toLowerCase().includes(x.name.toLowerCase().replace("the ", "")) ||
        s.toLowerCase().includes(x.slug.replace(/s$/, "")),
    );
  }
  let items = find(q);
  if (!items.length && /it|that|its|there|temperature|diameter|year/i.test(q))
    items = find(history.slice(-1)[0]?.q || "");
  if (!items.length && /hottest|largest|smallest|coldest|red planet/i.test(q))
    items = [
      planets[
        /hottest/i.test(q)
          ? 1
          : /largest/i.test(q)
            ? 4
            : /coldest/i.test(q)
              ? 7
              : /red planet/i.test(q)
                ? 3
                : 0
      ],
    ];
  return (
    items
      .map(
        (x) =>
          x.name +
          " — " +
          x.info +
          (x.year
            ? " Diameter " +
              x.diameter.toLocaleString("en-US") +
              " km. Mean solar distance " +
              x.distance +
              " million km. Year " +
              x.year +
              " Earth days. Approximate temperature " +
              x.temp +
              " °C."
            : ""),
      )
      .join("\n\n") ||
    "My offline guide covers the eight planets, the Moon, Sun, Milky Way, black holes and selected missions. Try “Compare Mars and Earth” or “What did Chandrayaan-3 do?”"
  );
}
