import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const outputArgument = process.argv[2];
if (!outputArgument || process.argv.length !== 3) {
  console.error("Usage: node tools/sirhap/build-zh-cn.mjs <new-output-directory>");
  process.exit(1);
}

const repository = fileURLToPath(new URL("../../", import.meta.url));
const output = resolve(outputArgument);
const dictionary = JSON.parse(readFileSync(new URL("./zh-CN.json", import.meta.url), "utf8"));
const unchangedFiles = [
  "LICENSE",
  "README.md",
  "README.vi.md",
  "assets",
  "docs/sirhap/README.zh-CN.md",
  "ua_spoof.js",
  "url_helper.js"
];

// Match entire quoted literals against the original source. Stop if upstream
// changes a mapped string or its usage count so a release cannot skip it silently.
const translatedFiles = Object.entries(dictionary).map(([file, translations]) => {
  const source = readFileSync(resolve(repository, file), "utf8");
  const translatedLiterals = new Map();

  for (const [original, localized, expectedCount = 1] of translations) {
    const literal = JSON.stringify(original);
    const actualCount = source.split(literal).length - 1;
    if (actualCount !== expectedCount) {
      throw new Error(
        file + ": expected " + expectedCount + " occurrence(s) of " + literal +
        ", found " + actualCount + ". Update tools/sirhap/zh-CN.json."
      );
    }
    translatedLiterals.set(literal, JSON.stringify(localized));
  }

  const alternatives = [...translatedLiterals.keys()].map(literal =>
    literal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  );
  const translated = source.replace(
    new RegExp(alternatives.join("|"), "g"),
    literal => translatedLiterals.get(literal)
  );
  return [file, translated];
});

mkdirSync(output);
for (const [file, content] of translatedFiles) {
  writeFileSync(resolve(output, file), content);
}
for (const file of unchangedFiles) {
  const destination = resolve(output, file);
  mkdirSync(dirname(destination), { recursive: true });
  cpSync(resolve(repository, file), destination, { recursive: true });
}
console.log("Built the Simplified Chinese extension in " + output);
