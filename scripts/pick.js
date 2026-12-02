// Picks today's quote from quotes.json and writes today.json.
// Every quote is shown once before any repeats; the order reshuffles each cycle.
// "Today" is based on the TZ below so the quote flips at local midnight.

const fs = require("fs");
const path = require("path");

const TZ = process.env.QUOTE_TZ || "Asia/Kuala_Lumpur";
const MAX_LEN = 140; // longer quotes are skipped so they fit the 800x480 screen

const root = path.join(__dirname, "..");
const all = JSON.parse(fs.readFileSync(path.join(root, "quotes.json"), "utf8"));
const quotes = all.filter(q => q && typeof q.quote === "string" && q.quote.trim() && q.quote.length <= MAX_LEN);
if (!quotes.length) throw new Error("quotes.json has no usable quotes");

// Local date in the chosen timezone
const parts = Object.fromEntries(
  new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(new Date()).map(p => [p.type, p.value])
);
const dayNumber = Math.floor(Date.UTC(+parts.year, +parts.month - 1, +parts.day) / 86400000);

// Seeded shuffle per cycle, so no repeats until the whole list has been shown
const n = quotes.length;
const cycle = Math.floor(dayNumber / n);
let seed = (cycle * 2654435761) >>> 0;
const rand = () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const order = quotes.map((_, i) => i);
for (let i = n - 1; i > 0; i--) {
  const j = Math.floor(rand() * (i + 1));
  [order[i], order[j]] = [order[j], order[i]];
}
const q = quotes[order[dayNumber % n]];

const character = (q.character || "").trim();
const episode = (q.episode || "").trim();
const out = {
  quote: q.quote.trim(),
  character,
  episode,
  credit: ["— " + (character || "The IT Crowd"), episode].filter(Boolean).join(" · "),
  show: "The IT Crowd",
  date: `${parts.day}/${parts.month}/${parts.year}`,
  number: (dayNumber % n) + 1,
  total: n
};

fs.writeFileSync(path.join(root, "today.json"), JSON.stringify(out, null, 2) + "\n");
console.log(out);
