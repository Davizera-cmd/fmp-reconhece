import fs from "fs";
import path from "path";

const dist = path.resolve(process.cwd(), "dist");
const indexHtml = path.join(dist, "index.html");
const notFoundHtml = path.join(dist, "404.html");
const noJekyll = path.join(dist, ".nojekyll");

if (fs.existsSync(indexHtml)) {
  fs.copyFileSync(indexHtml, notFoundHtml);
  fs.writeFileSync(noJekyll, "");
  console.log("dist/404.html e dist/.nojekyll gerados com sucesso.");
} else {
  console.error("dist/index.html não foi encontrado.");
}
