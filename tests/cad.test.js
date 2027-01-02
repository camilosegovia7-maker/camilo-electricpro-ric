"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const cad = fs.readFileSync(path.join(root, "cad.js"), "utf8");
const sw = fs.readFileSync(path.join(root, "service-worker.js"), "utf8");

test("el espacio de planos carga el módulo CAD", () => {
  assert.match(html, /id="planos"/);
  assert.match(html, /archivo:"cad\.js"/);
  assert.match(sw, /"\.\/cad\.js"/);
});

test("el editor incluye herramientas vectoriales y controles de vista", () => {
  for (const tool of ["select", "line", "polyline", "rect", "circle", "text", "pan"]) {
    assert.match(cad, new RegExp('data-tool="' + tool + '"'));
  }
  for (const action of ["cadZoomIn", "cadZoomOut", "cadFit", "cadUndo", "cadDelete"]) {
    assert.match(cad, new RegExp(action));
  }
});

test("el editor conserva geometría y permite exportar", () => {
  assert.match(cad, /localStorage\.setItem\(KEY/);
  assert.match(cad, /localStorage\.getItem\(KEY/);
  assert.match(cad, /plano-electrico\.cad\.json/);
  assert.match(cad, /toDataURL\("image\/png"\)/);
  assert.match(cad, /function finishPolyline/);
});
