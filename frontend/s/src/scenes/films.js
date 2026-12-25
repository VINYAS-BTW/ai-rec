import { inBall, seeded } from "./random";

const GENRES = [
  [
    "Science fiction",
    [-2.6, 1.3, 0.4],
    ["The Matrix", "Blade Runner", "Interstellar", "Inception", "Arrival", "Alien", "Dune", "Ex Machina"],
  ],
  [
    "Animation",
    [2.5, 1.5, -0.6],
    ["Toy Story", "Spirited Away", "Up", "Coco", "Ratatouille", "Shrek", "WALL-E", "Moana"],
  ],
  [
    "Crime",
    [-2.2, -1.5, -0.8],
    ["The Godfather", "Heat", "Goodfellas", "Se7en", "Casino", "Fargo", "Zodiac", "The Departed"],
  ],
  [
    "Romance",
    [2.4, -1.4, 0.7],
    [
      "Amélie",
      "Notting Hill",
      "Before Sunrise",
      "Titanic",
      "La La Land",
      "Pride & Prejudice",
      "Casablanca",
      "About Time",
    ],
  ],
  [
    "Horror",
    [0.1, -0.3, -2.7],
    ["The Shining", "Psycho", "Halloween", "Hereditary", "Get Out", "The Exorcist", "It Follows", "The Ring"],
  ],
  [
    "Adventure",
    [0.2, 0.2, 2.5],
    ["Jurassic Park", "The Goonies", "Jumanji", "Life of Pi", "King Kong", "The Mummy", "Hook", "Cast Away"],
  ],
];

const random = seeded(41);

/** An example catalog: each film sits near others of its genre. */
export const FILMS = GENRES.flatMap(([genre, center, titles], cluster) =>
  titles.map((title) => {
    const offset = inBall(random, 1.25);
    return { title, genre, cluster, position: center.map((c, i) => c + offset[i]) };
  }),
);

const distance = (a, b) => Math.hypot(...a.position.map((v, i) => v - b.position[i]));

/** Indexes of the films closest to film `index`, nearest first. */
export function closest(index, count = 5) {
  return FILMS.map((film, i) => [i, distance(FILMS[index], film)])
    .filter(([i]) => i !== index)
    .sort((a, b) => a[1] - b[1])
    .slice(0, count)
    .map(([i]) => i);
}
