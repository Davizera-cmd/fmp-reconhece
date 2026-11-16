import fs from "fs";
import path from "path";

const dist = path.resolve(process.cwd(), "dist");
const docs = path.resolve(process.cwd(), "docs");
const indexHtml = path.join(dist, "index.html");
const notFoundHtml = path.join(dist, "404.html");
const noJekyll = path.join(dist, ".nojekyll");

if (fs.existsSync(indexHtml)) {
  fs.copyFileSync(indexHtml, notFoundHtml);
  fs.writeFileSync(noJekyll, "");

  // Copia o conteúdo de dist para docs/ garantindo deploy sem GitHub Actions
  fs.rmSync(docs, { recursive: true, force: true });
  fs.cpSync(dist, docs, { recursive: true });

  console.log("dist e pasta docs/ para GitHub Pages geradas com sucesso.");
} else {
  console.error("dist/index.html não foi encontrado.");
}

