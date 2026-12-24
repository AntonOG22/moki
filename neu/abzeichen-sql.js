// Erzeugt die Regeln der Abzeichen und die Spieleliste mit Kategorien fuer die Datenbank: node neu/abzeichen-sql.js  (nach neuen Spielen oder Abzeichen neu ausfuehren)
const fs = require("fs"), path = require("path"), r = f => fs.readFileSync(path.join(__dirname, f), "utf8");
const B = new Function(r("abzeichen-liste.js") + ";return BADGES")(), w = {}; new Function("window", r("../games.js") + ";" + r("../xmasgames.js"))(w);
const K = { "Fahren": "fa", "Geschicklichkeit": "ge", "Kampf & Schießen": "ka", "Simulation": "si", "Strategie": "st", "Sport": "sp", "Abenteuer": "ab", "Denken": "de" };
const g = [...w.MOKI_GAMES, ...w.MOKI_XMAS_GAMES, ...w.MOKI_PRIVATE_GAMES].map(x => { if (!K[x.category]) throw x; return `('${x.id}','${K[x.category]}')`; });
if (new Set(B.map(b => b[0])).size !== B.length || new Set(B.map(b => b[9])).size !== B.length || new Set(B.map(b => b[7] + b[8])).size !== B.length) throw new Error("doppelt");
console.log(`insert into public.moki_game_cat(id, cat) values ${g.join(",")} on conflict (id) do update set cat = excluded.cat;\ninsert into public.moki_badge_def(id, m, goal) values ${B.map(b => `('${b[0]}','${b[3]}',${b[4]})`).join(",")} on conflict (id) do update set m = excluded.m, goal = excluded.goal;`);
process.stderr.write(B.length + " Abzeichen, " + g.length + " Spiele\n");
