// Arma index.html a partir de src/app.html. Uso: node src/build.js (desde la raíz del repositorio).
const fs = require("fs"), path = require("path");
const S = p => path.join(__dirname, p), ROOT = path.join(__dirname, "..");
const tpl = fs.readFileSync(S("app.html"), "utf8");
const av = fs.readFileSync(S("avatars.json"), "utf8");
const emb = fs.readFileSync(S("emblem.svg"), "utf8").replace(/\n/g, "");
const val = fs.readFileSync(S("validator.js"), "utf8").replace(/if \(typeof module[^\n]*\n?/, "");
const bank = fs.readFileSync(path.join(ROOT, "contenido/bancos/social-studies.json"), "utf8");
const out = tpl.replace("/*AVATARS*/null", av).replace('/*EMBLEM*/""', JSON.stringify(emb)).replace("/*BANKS*/[]", "[" + JSON.stringify(JSON.parse(bank)) + "]").replace("/*TARJETAS*/[]", () => { try { return JSON.stringify(JSON.parse(fs.readFileSync(path.join(ROOT, "contenido/tarjetas.json"), "utf8")).tarjetas || []); } catch (e) { return "[]"; } }).replace("/*VALIDATOR*/", val);
fs.writeFileSync(path.join(ROOT, "index.html"), out);
const js = out.split("<script>")[1].split("</script>")[0];
new Function(js);
console.log("index.html listo,", out.length, "bytes");
