import { copyFile, writeFile, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { build } from "vite";

const githubPagesBase = "/RNGdle-Infinite/";
const outputDirectory = path.resolve("docs");
// Only player-facing notes are published with the legacy site. Operational and
// QA notes remain in the repository and are not copied into the web root.
const publishedNotes = new Set([
  "cloud-game-security.md",
  "legacy-shutdown.md",
]);
const notes = await Promise.all(
  (await readdir(outputDirectory).catch(() => []))
    .filter((name) => publishedNotes.has(name))
    .map(async (name) => [
      name,
      await readFile(path.join(outputDirectory, name)),
    ]),
);

await build({
  mode: "production",
  base: githubPagesBase,
  build: {
    outDir: outputDirectory,
    emptyOutDir: true,
  },
});

for (const [name, content] of notes)
  await writeFile(path.join(outputDirectory, name), content);
// `emptyOutDir` clears docs/, which also holds the published Cloud security
// notes. They are not part of the Vite output, so they are carried over.
const sourceDocumentation = path.resolve("docs-source");
for (const name of await readdir(sourceDocumentation).catch(() => []))
  if (publishedNotes.has(name))
    await copyFile(
      path.join(sourceDocumentation, name),
      path.join(outputDirectory, name),
    );

await copyFile(
  path.join(outputDirectory, "index.html"),
  path.join(outputDirectory, "404.html"),
);

await writeFile(path.join(outputDirectory, ".nojekyll"), "");

console.log(
  `Built GitHub Pages artifact for ${githubPagesBase} in ${path.relative(process.cwd(), outputDirectory)}/.`,
);
