import fs from "node:fs";

const fflateUmd = fs.readFileSync(
  new URL("../../node_modules/fflate/umd/index.js", import.meta.url),
  "utf8",
);
const codecSource = fs
  .readFileSync(new URL("../../src/save-codec.js", import.meta.url), "utf8")
  .replace(
    /import\s*\{([\s\S]*?)\}\s*from\s*"fflate";/,
    "const {$1} = window.fflate;",
  )
  .replace(/\bexport\s+(?=const |function |class )/g, "");

const browserCodecScript = `(() => {\n${codecSource}\nwindow.decodePackedSave = (value) => (typeof value === "string" ? unpackVaultSave(value) : value);\n})();`;

export async function installPackedSaveDecoder(page) {
  await page.addInitScript({ content: fflateUmd });
  await page.addInitScript({ content: browserCodecScript });
}
