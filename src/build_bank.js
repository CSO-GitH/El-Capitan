// Convierte el banco del History Study Coach al formato v1 y rebalancea la posición de la correcta.
const fs = require("fs");
const { MC, TF, SA } = require("./history_raw.js");
const { validateBank } = require("./validator.js");

const TEMAS = [
  ["ir1", "First Industrial Revolution", "Industry I"], ["ir2", "Second Industrial Revolution", "Industry II"],
  ["nat", "Nationalism in Europe", "Nationalism"], ["imp", "Imperialism & Nationalism", "Imperialism"],
  ["ww1", "World War I", "WWI"], ["rus", "Russian Revolution", "Russia"],
  ["inter", "Between the Wars", "1919–1939"], ["ww2", "World War II", "WWII"],
].map(([id, nombre, corto], i) => ({ id, nombre, corto, orden: i + 1, periodo: 1 }));

// Nombres legibles de las ideas de cada respuesta corta (mismo orden que los grupos de palabras).
const IDEAS = {
  "s-ir1-1": ["More food", "Population growth", "More demand and new machines"],
  "s-ir1-2": ["Who owns the businesses", "Marx, class struggle and revolution"],
  "s-ir1-3": ["It powered factories and mines", "Trains and steamships"],
  "s-ir1-4": ["Bigger, richer farms", "Peasants moved to cities"],
  "s-ir2-1": ["Businesses joined together", "Prices", "Small rivals pushed out"],
  "s-ir2-2": ["Cheap consumer goods", "Medicine, school or laws"],
  "s-ir2-3": ["Bessemer and cheap steel", "Railroads"],
  "s-ir2-4": ["Unions", "Strikes and negotiation"],
  "s-nat-1": ["Shared language, culture or religion", "A state that governs them"],
  "s-nat-2": ["Kings restored", "People wanted reform and freedom"],
  "s-nat-3": ["War with Denmark", "War with Austria", "Franco-Prussian War"],
  "s-nat-4": ["They promised to stop revolts", "The Ottoman Turks"],
  "s-imp-1": ["Raw materials and markets", "National pride and competition", "Racism and religion"],
  "s-imp-2": ["Control of trade in an area", "The example of China"],
  "s-imp-3": ["Japan modernized (Meiji)", "China resisted and lost"],
  "s-imp-4": ["No shared identity", "Distance, leaders and disagreement"],
  "s-ww1-1": ["Serbia", "Russia", "Germany, France and Britain"],
  "s-ww1-2": ["Trenches", "Machine guns and gas", "Stalemate after the Marne"],
  "s-ww1-3": ["Wilson", "A fair peace and the League", "Clemenceau", "Weaken Germany and reparations"],
  "s-ww1-4": ["Millions dead", "Empires fell, new map", "Russia, flu or the road to WWII"],
  "s-rus-1": ["Bloody Sunday", "Defeat and war losses", "Rasputin, Duma or taxes"],
  "s-rus-2": ["Provisional Government", "Petrograd Soviet"],
  "s-rus-3": ["He promised peace", "The army and the revolution", "Russia lost territory"],
  "s-rus-4": ["Lenin", "Leader of the Bolsheviks", "Trotsky", "Red Army and the takeover"],
  "s-int-1": ["The Treaty of Versailles", "Guilt, reparations and anger", "Hitler blamed it"],
  "s-int-2": ["Control of every part of life", "An example"],
  "s-int-3": ["Avoid another war", "Memory of WWI, not ready"],
  "s-int-4": ["Unemployment and desperation", "People turned to extremists"],
  "s-ww2-1": ["A turning point", "Why it mattered"],
  "s-ww2-2": ["Deaths and the Holocaust", "UN and Nuremberg", "Cold War and decolonization"],
  "s-ww2-3": ["The Eastern Front", "The Western Front", "Troops and supplies split"],
  "s-ww2-4": ["The Jewish people", "Six million murdered", "The Final Solution plan"],
};

// Posiciones objetivo: bloques de 4 con permutación pseudoaleatoria fija (semilla), así A17 B17 C16 D16.
let seed = 20261130;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const perm = () => { const a = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const targets = []; while (targets.length < MC.length) targets.push(...perm());
targets.length = MC.length;

const items = [];
const idn = (old) => "ss-" + old.replace(/^[mts]-/, "").replace("int-", "inter-").replace(/-(\d+)$/, (_, n) => "-" + ({ m: "o", t: "v", s: "c" }[old[0]]) + String(n).padStart(2, "0"));

MC.forEach((q, i) => {
  const o = q.o.slice(), to = targets[i];
  [o[q.a], o[to]] = [o[to], o[q.a]];
  items.push({ id: idn(q.id), tipo: "opcion", tema: q.t, fuente: "clase", pregunta: q.q, opciones: o, correcta: to, por_que: q.why, confusion: q.miss, truco: q.tip, pista: q.hint, origen: q.id });
});
TF.forEach(q => items.push({ id: idn(q.id), tipo: "vf", tema: q.t, fuente: "clase", afirmacion: q.q, correcta: q.a, por_que: q.why, confusion: q.miss, truco: q.tip, pista: q.hint, origen: q.id }));
SA.forEach(q => {
  const names = IDEAS[q.id];
  if (!names || names.length !== q.k.length) throw new Error("Faltan ideas para " + q.id);
  items.push({ id: idn(q.id), tipo: "corta", tema: q.t, fuente: "clase", pregunta: q.q, respuesta_modelo: q.m, elementos: q.k.map((p, j) => ({ idea: names[j], palabras: p })), truco: "", pista: "Mention: " + q.k.map(g => g[0]).slice(0, 2).join(", ") + "…", origen: q.id });
});

const bank = {
  formato: "el-capitan-banco", version: 1,
  materia: { id: "social-studies", nombre: "Social Studies", idioma: "en", familia: "narrativo" },
  actualizado: "2026-11-30",
  entregado_por: "Chat Desarrollo de la app (migración del History Study Coach; el dueño del banco es el chat Social Studies)",
  temas: TEMAS,
  rubricas: [{ id: "parrafo-historia", nombre: "Long answer", total: 10, criterios: [
    { id: "escritura", nombre: "Spelling and grammar", puntos: 2, logrado: "Clear sentences, correct spelling and paragraph form." },
    { id: "elementos", nombre: "Terms, actors and time period", puntos: 3, logrado: "Names the key terms, people, countries and dates." },
    { id: "comprension", nombre: "Understanding of the topic", puntos: 4, logrado: "Explains accurately what happened and why." },
    { id: "conexiones", nombre: "Themes and cause and effect", puntos: 1, logrado: "Links causes and consequences across themes." }] }],
  items,
};
const v = validateBank(bank);
console.log(JSON.stringify({ ok: v.ok, errors: v.errors, warnings: v.warnings.length, counts: v.counts }, null, 1));
fs.writeFileSync(__dirname + "/../build/Banco - Social Studies.json", JSON.stringify(bank, null, 1));
