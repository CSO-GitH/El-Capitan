// Sincroniza el contenido que los chats dejan en el proyecto con la carpeta contenido/.
// Uso: node src/sync.js CARPETA_CON_LOS_ARCHIVOS_DEL_PROYECTO
// Lee "Banco - *.json", "Tarjetas Mentor 7.json" y "Paquete - *.json". Valida todo; lo que no pasa no se publica.
const fs = require("fs"), path = require("path");
const { validateBank, validateTarjetas, validatePaquete } = require("./validator.js");
const IN = process.argv[2], ROOT = path.join(__dirname, ".."), OUT = path.join(ROOT, "contenido");
if (!IN) { console.error("Falta la carpeta de entrada."); process.exit(1); }
fs.mkdirSync(path.join(OUT, "bancos"), { recursive: true });
const rep = { publicados: [], sin_cambios: [], rechazados: [] };
const read = f => JSON.parse(fs.readFileSync(path.join(IN, f), "utf8"));
const writeIfChanged = (rel, obj, label) => {
  const p = path.join(OUT, rel), txt = JSON.stringify(obj);
  const old = fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null;
  if (old === txt) { rep.sin_cambios.push(label); return false; }
  fs.writeFileSync(p, txt); rep.publicados.push(label); return true;
};
const files = fs.readdirSync(IN);
const idx = fs.existsSync(path.join(OUT, "indice.json")) ? JSON.parse(fs.readFileSync(path.join(OUT, "indice.json"), "utf8")) : { bancos: [] };
const bancos = new Set(idx.bancos || []);
let changed = false;
for (const f of files.filter(f => /^Banco - .+\.json$/i.test(f))) {
  let b; try { b = read(f); } catch (e) { rep.rechazados.push(`${f}: no es JSON válido`); continue; }
  const v = validateBank(b);
  if (!v.ok) { rep.rechazados.push(`${f}: ${v.errors.slice(0, 3).join(" | ")}`); continue; }
  const rel = `bancos/${b.materia.id}.json`; bancos.add(rel);
  if (writeIfChanged(rel, b, `${f} (${Object.values(v.counts).join("; ")})`)) changed = true;
}
const tf = files.find(f => /^Tarjetas Mentor 7\.json$/i.test(f));
if (tf) { try { const t = read(tf), v = validateTarjetas(t); if (v.ok) { if (writeIfChanged("tarjetas.json", t, `${tf} (${t.tarjetas.length} tarjetas)`)) changed = true; idx.tarjetas = "tarjetas.json"; } else rep.rechazados.push(`${tf}: ${v.errors.slice(0, 3).join(" | ")}`); } catch (e) { rep.rechazados.push(`${tf}: no es JSON válido`); } }
const hoy = new Date(); const limite = new Date(hoy - 14 * 864e5).toISOString().slice(0, 10);
const paq = { formato: "el-capitan-paquete", version: 1, semana: "", misiones: [], notas: [] };
for (const f of files.filter(f => /^Paquete - .+\.json$/i.test(f))) {
  let p; try { p = read(f); } catch (e) { rep.rechazados.push(`${f}: no es JSON válido`); continue; }
  const v = validatePaquete(p);
  if (!v.ok) { rep.rechazados.push(`${f}: ${v.errors.slice(0, 3).join(" | ")}`); continue; }
  if (p.semana < limite) { rep.sin_cambios.push(`${f} (semana ${p.semana}, vencida: no se publica)`); continue; }
  if (p.semana > paq.semana) paq.semana = p.semana;
  paq.misiones.push(...(p.misiones || [])); paq.notas.push(...(p.notas || []));
}
if (paq.semana) { const v = validatePaquete(paq); if (v.ok) { if (writeIfChanged("paquete.json", paq, `paquete combinado (${paq.misiones.length} misiones, ${paq.notas.length} notas)`)) changed = true; idx.paquete = "paquete.json"; } else rep.rechazados.push("Paquete combinado: " + v.errors.slice(0, 3).join(" | ")); }
idx.formato = "el-capitan-contenido"; idx.version = 1; idx.bancos = [...bancos].sort();
if (changed || !idx.actualizado) idx.actualizado = new Date().toISOString();
fs.writeFileSync(path.join(OUT, "indice.json"), JSON.stringify(idx, null, 1));
console.log(JSON.stringify(Object.assign({ hubo_cambios: changed }, rep), null, 1));
