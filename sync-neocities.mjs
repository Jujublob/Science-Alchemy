const key = process.env.NEOCITIES_API_KEY;
if (!key) {
  console.error("Définis la variable d'environnement NEOCITIES_API_KEY (neocities.org/settings, onglet API).");
  process.exit(1);
}
const filePath = process.argv[2] || "shared-combos.js";
const { readFileSync } = await import("node:fs");
const { basename } = await import("node:path");
const name = basename(filePath);
const form = new FormData();
form.append(name, new Blob([readFileSync(filePath)]), name);
const res = await fetch("https://neocities.org/api/upload", {
  method: "POST",
  headers: { Authorization: "Bearer " + key },
  body: form
});
console.log("HTTP", res.status, await res.text());
