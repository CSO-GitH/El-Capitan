# El Capitán (repositorio de la app de Tommy)

Lo mantiene el chat "Desarrollo de la app" del proyecto SuperTommy. Reglas:

- La fuente está en src/. index.html se genera con `node src/build.js`; no se edita a mano.
- El contenido (bancos, tarjetas, paquete de la semana) vive en contenido/ y se actualiza con `node src/sync.js CARPETA`, donde CARPETA tiene los archivos "Banco - *.json", "Tarjetas Mentor 7.json" y "Paquete - *.json" bajados del proyecto. sync.js valida con src/validator.js y no publica lo que no pasa.
- Al cambiar index.html, sube VERSION en sw.js para que los equipos tomen la versión nueva.
- El repositorio es público: nada de nombres completos, datos del colegio, notas ni información familiar, clínica o disciplinaria.
- Diseño: manual de marca "Brand Super Tommy" del proyecto. Textos para Tommy en el idioma de la materia; todo lo de papá en español.
