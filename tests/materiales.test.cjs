"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

test("registra el precio unitario al agregar un material y calcula su subtotal", () => {
  const codigo = fs.readFileSync(
    path.join(__dirname, "..", "materiales.js"),
    "utf8"
  );
  const almacen = new Map();
  const campos = {
    materialNombre: { value: "Cable de cobre", focus() {} },
    materialDetalle: { value: "2,5 mm²" },
    materialCantidad: { value: "2" },
    materialUnidad: { value: "Metro" },
    materialPrecio: { value: "1250", focus() {} }
  };
  const document = {
    readyState: "loading",
    addEventListener() {},
    getElementById(id) {
      return campos[id] || null;
    }
  };
  const localStorage = {
    getItem(key) {
      return almacen.has(key) ? almacen.get(key) : null;
    },
    setItem(key, value) {
      almacen.set(key, String(value));
    }
  };
  const window = {
    crypto: { randomUUID: () => "id-prueba" }
  };
  const sandbox = {
    window,
    document,
    localStorage,
    console,
    alert(message) {
      throw new Error(message);
    },
    Intl,
    Date
  };

  vm.runInNewContext(codigo, sandbox, {
    filename: "materiales.js"
  });

  assert.equal(window.agregarMaterial(), true);

  const guardado = JSON.parse(almacen.get("electricpro_materiales"));
  const material = guardado.listas[0].materiales[0];

  assert.equal(material.nombre, "Cable de cobre");
  assert.equal(material.cantidad, 2);
  assert.equal(material.precio, 1250);
  assert.equal(
    window.MaterialesElectricPro.subtotal(material),
    2500
  );
  assert.equal(window.MaterialesElectricPro.total(), 2500);
  assert.equal(campos.materialPrecio.value, "0");
});

test("no elimina un material de memoria si falla la persistencia", () => {
  const codigo = fs.readFileSync(
    path.join(__dirname, "..", "materiales.js"),
    "utf8"
  );
  const lista = {
    id: "lista-1",
    nombre: "Lista de prueba",
    fechaCreacion: "2026-12-31T00:00:00.000Z",
    fechaActualizacion: "2026-12-31T00:00:00.000Z",
    materiales: [{
      id: "material-1",
      nombre: "Interruptor",
      detalle: "",
      marca: "",
      modelo: "",
      unidad: "unidad",
      cantidad: 1,
      precio: 2500
    }]
  };
  const almacen = new Map([
    ["electricpro_materiales", JSON.stringify({
      version: "5.1.0",
      listaActiva: "lista-1",
      listas: [lista]
    })]
  ]);
  let bloquearEscritura = false;
  const localStorage = {
    getItem(key) {
      return almacen.has(key) ? almacen.get(key) : null;
    },
    setItem(key, value) {
      if (bloquearEscritura) throw new Error("Almacenamiento lleno");
      almacen.set(key, String(value));
    }
  };
  const document = {
    readyState: "loading",
    addEventListener() {},
    getElementById() { return null; }
  };
  const window = {
    crypto: { randomUUID: () => "id-prueba" }
  };
  const sandbox = {
    window,
    document,
    localStorage,
    console,
    alert() {},
    Intl,
    Date
  };

  vm.runInNewContext(codigo, sandbox, {
    filename: "materiales.js"
  });

  bloquearEscritura = true;

  assert.equal(
    window.MaterialesElectricPro.eliminar("material-1"),
    false
  );
  assert.equal(
    window.MaterialesElectricPro.buscarLista("lista-1").materiales.length,
    1
  );
  assert.equal(
    window.MaterialesElectricPro.buscarLista("lista-1").materiales[0].id,
    "material-1"
  );
});
