// Generate inst/COPYRIGHTS from the modules included in the webpack bundles.
// Usage: npm run copyrights
const fs = require("fs");
const path = require("path");
const webpack = require("webpack");
const configs = require("../webpack.prod.js");

const outFile = path.join(__dirname, "../inst/COPYRIGHTS");

// ExcelJS is a bundle: licenses of the libraries it includes (version 4.4.0 of ExcelJS,
// to update with ExcelJS from the sources listed in its source map)
const EXCELJS = require("./exceljs-licenses.json");

// Packages and files of node_modules in the bundles
function collect(stats) {
  const packages = new Set();
  const files = new Set();
  const walk = (modules) => (modules || []).forEach((m) => {
    if (m.modules) return walk(m.modules);
    const name = (m.name || "").split("!").pop().replace(/^\.\//, "").split(" ")[0];
    const match = name.match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//);
    if (!match) return;
    packages.add(match[1]);
    files.add(name);
  });
  stats.children.forEach((child) => walk(child.modules));
  return { packages, files };
}

// build tools injected in the bundle are not distributed as libraries
const ignore = new Set(["style-loader", "css-loader"]);

function licenseText(dir) {
  const files = fs.readdirSync(dir).filter((f) => /^(license|licence|copying)/i.test(f));
  return files.length > 0 ? fs.readFileSync(path.join(dir, files[0]), "utf8").trim() : null;
}

function describe(dir) {
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
  const author = pkg.author && typeof pkg.author === "object" ? pkg.author.name : pkg.author;
  return {
    name: pkg.name,
    version: pkg.version,
    license: typeof pkg.license === "string" ? pkg.license : JSON.stringify(pkg.license),
    author: (author || "").replace(/\s*[<(].*$/, ""),
    url: (pkg.homepage || (pkg.repository && (pkg.repository.url || pkg.repository)) || "").toString()
      .replace(/^git\+/, "").replace(/\.git$/, ""),
    text: licenseText(dir)
  };
}

// Notices of code adapted from other projects: comments of the original sources, in source maps
function adaptedNotices(files) {
  const notices = new Map();
  files.forEach((file) => {
    if (!file.includes("@visactor/") || !fs.existsSync(file + ".map")) return;
    (JSON.parse(fs.readFileSync(file + ".map", "utf8")).sourcesContent || []).forEach((source) => {
      for (const [comment] of (source || "").matchAll(/\/\*[\s\S]*?\*\//g)) {
        if (!/adapted from|copyright/i.test(comment)) continue;
        const text = comment.replace(/^\/\*+!?|\*+\/$/g, "").split("\n")
          .map((line) => line.replace(/^\s*\*? ?/, "").trimEnd()).join("\n")
          .replace(/^@license.*$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
        const key = text.replace(/\s+/g, " ");
        if (!notices.has(key)) notices.set(key, text);
      }
    });
  });
  return Array.from(notices.values()).sort();
}

const mitText = (copyright) => `MIT License

${copyright}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`;

// Standard license texts, for packages without a license file
const TEMPLATES = {
  "MIT": (holder) => mitText(`Copyright (c) ${holder}`),
  "ISC": (holder) => `ISC License

Copyright (c) ${holder}

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
PERFORMANCE OF THIS SOFTWARE.`
};

function fullText(lib) {
  if (lib.text) return lib.text;
  if (lib.name.startsWith("@visactor/")) return mitText("Copyright (c) 2023 Bytedance, Inc. and its affiliates.");
  if (TEMPLATES[lib.license] && lib.author) return TEMPLATES[lib.license](lib.author);
  throw new Error(`No license text for ${lib.name} (${lib.license}): add a template`);
}

const byName = (a, b) => (a.name < b.name ? -1 : 1);
const line = "-".repeat(78);
const summary = (libs) => libs.map((lib) =>
  `${lib.name}${lib.version ? " " + lib.version : ""} (${lib.license})${lib.author ? ", " + lib.author : ""}` +
    (lib.url ? `\n  ${lib.url}` : "")
).join("\n");
const title = (text) => `\n\n${text}\n${"=".repeat(text.length)}\n\n`;

webpack(configs).run((err, stats) => {
  if (err || stats.hasErrors()) throw err || new Error(stats.toString("errors-only"));
  const { packages, files } = collect(stats.toJson({
    all: false, modules: true, nestedModules: true, modulesSpace: Infinity, nestedModulesSpace: Infinity
  }));
  const libs = Array.from(packages, describe).filter((lib) => !ignore.has(lib.name)).sort(byName);
  const inExceljs = Object.keys(EXCELJS).map((name) => Object.assign({ name: name }, EXCELJS[name])).sort(byName);

  const out = `vtabler bundles the following JavaScript libraries in
inst/htmlwidgets/vtable.js, and ExcelJS in
inst/htmlwidgets/lib/vtabler-excel/vtabler-excel.js. Their copyright and
license notices are reproduced below.

DOMPurify is used under the terms of the Apache License 2.0, and JSZip under
the terms of the MIT license.

Sources of the bundles are available at https://github.com/dreamRs/vtabler, in
the directory srcjs and the file package-lock.json.

This file is generated with 'npm run copyrights', do not edit by hand.` +
    title("Libraries") + summary(libs) +
    title("Libraries included in ExcelJS") + summary(inExceljs) +
    title("Licenses") +
    libs.concat(inExceljs).map((lib) =>
      `${line}\n${lib.name}${lib.version ? " " + lib.version : ""}\n${line}\n\n${fullText(lib)}\n`
    ).join("\n") +
    title("Code adapted from other projects by the VisActor libraries") +
    `cheetah-grid (parts of VTable)\n\n${mitText("Copyright (c) 2017 - 2020 Future Corporation. Japan.")}\n\n` +
    adaptedNotices(files).map((text) => `${line}\n${text}\n`).join("\n");

  fs.writeFileSync(outFile, out.replace(/\r\n/g, "\n").trimEnd() + "\n");
  console.log(`${outFile}: ${libs.length} libraries, and ${inExceljs.length} included in ExcelJS`);
});
