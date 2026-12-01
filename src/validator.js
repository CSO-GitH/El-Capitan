// Validador de bancos de El Capitán (Formato del banco v1). Se usa en el build y dentro de la app.
function validateBank(b) {
  const err = [], warn = [];
  const L = "ABCDE";
  if (!b || typeof b !== "object") return { ok: false, errors: ["El archivo no es un banco."], warnings: [], counts: {} };
  if (b.formato !== "el-capitan-banco") err.push('Falta "formato": "el-capitan-banco".');
  if (b.version !== 1) err.push("La versión del formato debe ser 1.");
  const m = b.materia || {};
  if (!m.id || !m.nombre) err.push("Falta materia.id o materia.nombre.");
  if (!["es", "en", "fr"].includes(m.idioma)) err.push("materia.idioma debe ser es, en o fr.");
  if (!["narrativo", "linguistica", "lengua-extranjera", "problemas", "formacion"].includes(m.familia)) err.push("materia.familia no es válida.");
  const temas = new Set((b.temas || []).map(t => t.id));
  (b.temas || []).forEach(t => { if (!t.id) err.push("Hay un tema sin id."); if (!Number.isInteger(t.periodo) || t.periodo < 1 || t.periodo > 4) err.push(`Tema ${t.id || "?"}: falta "periodo" (1 a 4).`); });
  if (temas.size !== (b.temas || []).length) err.push("Hay temas con id repetido.");
  if (!temas.size) err.push("El banco no tiene temas.");
  const rubs = new Set((b.rubricas || []).map(r => r.id));
  (b.rubricas || []).forEach(r => { const s = (r.criterios || []).reduce((a, c) => a + (+c.puntos || 0), 0); if (s !== r.total) err.push(`Rúbrica ${r.id}: los criterios suman ${s}, no ${r.total}.`); });
  const ids = new Set();
  const items = Array.isArray(b.items) ? b.items : [];
  if (!items.length) err.push("El banco no tiene ítems.");
  const byK = {}; let run = 0, last = -1, tfTrue = 0, tfN = 0;
  items.forEach((it, i) => {
    const w = `Ítem ${it && it.id ? it.id : "#" + (i + 1)}`;
    if (!it || !it.id) { err.push(`${w}: falta id.`); return; }
    if (ids.has(it.id)) err.push(`${w}: id repetido.`); ids.add(it.id);
    if (!temas.has(it.tema)) err.push(`${w}: el tema "${it.tema}" no existe.`);
    if (!["clase", "externa"].includes(it.fuente)) err.push(`${w}: fuente debe ser clase o externa.`);
    if (it.fuente === "externa" && !it.ref) err.push(`${w}: es externa y no tiene ref APA.`);
    if (it.tipo === "opcion") {
      const k = (it.opciones || []).length;
      if (k < 3 || k > 5) err.push(`${w}: debe tener de 3 a 5 opciones.`);
      if (!Number.isInteger(it.correcta) || it.correcta < 0 || it.correcta >= k) { err.push(`${w}: "correcta" fuera de rango.`); return; }
      if (!it.pregunta) err.push(`${w}: falta la pregunta.`);
      (byK[k] = byK[k] || []).push(it.correcta);
      if (it.correcta === last) run++; else { run = 1; last = it.correcta; }
      if (run > 3) err.push(`${w}: la correcta está en la ${L[it.correcta]} más de tres veces seguidas.`);
      const lens = it.opciones.map(o => String(o).length), mx = Math.max(...lens);
      if (lens[it.correcta] === mx && lens.filter(x => x === mx).length === 1 && mx > 1.8 * (lens.reduce((a, x) => a + x, 0) - mx) / (k - 1)) warn.push(`${w}: la correcta es mucho más larga que las demás.`);
    } else if (it.tipo === "vf") {
      if (typeof it.correcta !== "boolean") err.push(`${w}: "correcta" debe ser true o false.`);
      tfN++; if (it.correcta === true) tfTrue++;
    } else if (it.tipo === "corta") {
      if (!it.pregunta || !it.respuesta_modelo) err.push(`${w}: falta pregunta o respuesta_modelo.`);
      if (!Array.isArray(it.elementos) || !it.elementos.length) err.push(`${w}: faltan elementos.`);
    } else if (it.tipo === "larga") {
      if (!rubs.has(it.rubrica)) err.push(`${w}: la rúbrica "${it.rubrica}" no existe.`);
    } else if (it.tipo === "ficha") {
      if (!it.frente || !it.reverso) err.push(`${w}: falta frente o reverso.`);
    } else if (it.tipo === "mision") {
      const e = it.expectativa || {};
      if (!it.titulo || !e.produce || !e.minutos) err.push(`${w}: la misión necesita título, expectativa.produce y expectativa.minutos.`);
      if (e.rubrica && !rubs.has(e.rubrica)) err.push(`${w}: la rúbrica "${e.rubrica}" no existe.`);
    } else err.push(`${w}: tipo "${it.tipo}" no reconocido.`);
  });
  const counts = {};
  for (const k in byK) {
    const arr = byK[k], N = arr.length, c = Array(+k).fill(0);
    arr.forEach(x => c[x]++);
    counts["opcion_" + k] = c.map((n, i) => L[i] + " " + n).join(", ");
    c.forEach((n, i) => {
      if (N >= 8 && (n > N / k + 2 || n < N / k - 2)) err.push(`Reparto: con ${N} preguntas de ${k} opciones, la ${L[i]} es correcta ${n} veces; debe estar entre ${Math.ceil(N / k - 2)} y ${Math.floor(N / k + 2)}.`);
      if (N < 8 && n > 2) err.push(`Reparto: la ${L[i]} es correcta ${n} veces en solo ${N} preguntas (máximo 2).`);
    });
  }
  if (tfN) {
    counts.vf = `verdaderos ${tfTrue} de ${tfN}`;
    const p = tfTrue / tfN;
    if (tfN >= 5 && (p < 0.4 || p > 0.6)) err.push(`Verdadero o falso: ${Math.round(p * 100)} % son verdaderos; debe estar entre 40 % y 60 %.`);
  }
  return { ok: !err.length, errors: err, warnings: warn, counts };
}
const MOMENTOS = ["sin-mision", "autoevaluacion-baja", "antes-examen", "despues-mala-nota", "cualquiera"];
function validateTarjetas(t) {
  const err = [];
  if (!t || t.formato !== "el-capitan-tarjetas") return { ok: false, errors: ['Falta "formato": "el-capitan-tarjetas".'] };
  const ids = new Set();
  (t.tarjetas || []).forEach((c, i) => {
    const w = "Tarjeta " + (c && c.id || "#" + (i + 1));
    if (!c || !c.id) { err.push(w + ": falta id."); return; }
    if (ids.has(c.id)) err.push(w + ": id repetido."); ids.add(c.id);
    if (!["cristiano", "referente", "sabias"].includes(c.clase)) err.push(w + ": clase no válida.");
    if (!Array.isArray(c.momentos) || !c.momentos.length || c.momentos.some(m => !MOMENTOS.includes(m))) err.push(w + ": momentos no válidos.");
    if (!c.dato || !c.pregunta) err.push(w + ": falta dato o pregunta.");
    if (!c.ref) err.push(w + ": falta la referencia APA.");
    if (c.clase !== "sabias" && !c.persona) err.push(w + ": falta persona.");
  });
  if (!(t.tarjetas || []).length) err.push("No hay tarjetas.");
  return { ok: !err.length, errors: err };
}
function validatePaquete(p) {
  const err = [];
  if (!p || p.formato !== "el-capitan-paquete") return { ok: false, errors: ['Falta "formato": "el-capitan-paquete".'] };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.semana || "")) err.push("semana debe ser AAAA-MM-DD (el lunes de la semana).");
  const ids = new Set();
  (p.misiones || []).forEach((m, i) => {
    const w = "Misión " + (m && m.id || "#" + (i + 1));
    if (!m || !m.id || !m.materia) { err.push(w + ": falta id o materia."); return; }
    if (ids.has(m.id)) err.push(w + ": id repetido."); ids.add(m.id);
    const e = m.expectativa || {};
    if (!m.titulo || !e.produce || !e.minutos) err.push(w + ": necesita título, expectativa.produce y expectativa.minutos.");
    if (!["papel-foto", "video60", "en-app", "explicar-papa"].includes(m.evidencia)) err.push(w + ": evidencia no válida.");
    if (m.periodo != null && (!Number.isInteger(m.periodo) || m.periodo < 1 || m.periodo > 4)) err.push(w + ": periodo debe ser 1 a 4.");
    const c = (m.rubrica && m.rubrica.criterios) || [];
    if (c.length && c.reduce((a, x) => a + (+x.puntos || 0), 0) !== m.rubrica.total) err.push(w + ": la rúbrica no suma su total.");
  });
  (p.notas || []).forEach((n, i) => { if (!n || !n.id || !n.materia || !n.lo_bueno) err.push("Nota #" + (i + 1) + ": necesita id, materia y lo_bueno."); });
  return { ok: !err.length, errors: err };
}
if (typeof module !== "undefined") module.exports = { validateBank, validateTarjetas, validatePaquete };
