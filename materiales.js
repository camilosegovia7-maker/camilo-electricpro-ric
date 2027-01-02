
"use strict";

/* =========================================================
   CAMILO ELECTRICPRO RIC
   GESTION DE MATERIALES Y PRESUPUESTOS
   VERSION 5.1.0
   ========================================================= */

(function () {

  const VERSION = "5.1.0";
  const STORAGE_KEY = "electricpro_materiales";

  let listas = [];
  let listaActiva = null;
  let iniciado = false;

  function generarId() {
    return window.crypto && window.crypto.randomUUID
      ? window.crypto.randomUUID()
      : "mat-" + Date.now() + "-" +
        Math.random().toString(16).slice(2);
  }

  function escapar(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, function (c) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[c];
    });
  }

  function guardar() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: VERSION,
        listaActiva,
        listas
      }));
      return true;
    } catch (error) {
      console.error("Error guardando materiales:", error);
      alert("No se pudo guardar. Revisa el almacenamiento disponible.");
      return false;
    }
  }

  function cargar() {
    try {
      const datos = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "null"
      );

      if (Array.isArray(datos)) {
        listas = datos;
      } else if (datos && Array.isArray(datos.listas)) {
        listas = datos.listas;
        listaActiva = datos.listaActiva || null;
      }

    } catch (error) {
      console.error("Error cargando materiales:", error);
      listas = [];
    }

    listas = listas.filter(lista =>
      lista &&
      typeof lista === "object" &&
      Array.isArray(lista.materiales)
    );

    listas.forEach(lista => {
      lista.materiales = lista.materiales.map(material => ({
        id: material.id || generarId(),
        nombre: material.nombre || "Material",
        detalle: material.detalle || "",
        marca: material.marca || "",
        modelo: material.modelo || "",
        unidad: material.unidad || "unidad",
        cantidad: Number(material.cantidad) || 1,
        precio: Number(material.precio) || 0
      }));
    });

    if (!listas.length) {
      crearLista("Materiales del proyecto");
      return;
    }

    if (!buscarLista(listaActiva)) {
      listaActiva = listas[0].id;
    }

    guardar();
  }

  function buscarLista(id) {
    return listas.find(lista => lista.id === id) || null;
  }

  function listaActual() {
    return buscarLista(listaActiva);
  }

  function crearLista(nombre) {
    const lista = {
      id: generarId(),
      nombre: nombre || "Nueva lista",
      materiales: [],
      fechaCreacion: new Date().toISOString(),
      fechaActualizacion: new Date().toISOString()
    };

    listas.push(lista);
    listaActiva = lista.id;

    guardar();
    renderizar();

    return lista;
  }

  function seleccionarLista(id) {
    if (!buscarLista(id)) return false;

    listaActiva = id;

    guardar();
    renderizar();

    return true;
  }

  function duplicarLista(id) {
    const original = buscarLista(id || listaActiva);
    if (!original) return false;

    const copia = JSON.parse(JSON.stringify(original));

    copia.id = generarId();
    copia.nombre = original.nombre + " - Copia";
    copia.fechaCreacion = new Date().toISOString();
    copia.fechaActualizacion = new Date().toISOString();

    copia.materiales = copia.materiales.map(material => ({
      ...material,
      id: generarId()
    }));

    listas.push(copia);
    listaActiva = copia.id;

    guardar();
    renderizar();

    return copia;
  }

  function eliminarLista(id) {
    if (listas.length <= 1) {
      alert("Debe existir al menos una lista de materiales.");
      return false;
    }

    const anterior = listas.length;

    listas = listas.filter(lista => lista.id !== id);

    if (listas.length === anterior) return false;

    if (!buscarLista(listaActiva)) {
      listaActiva = listas[0].id;
    }

    guardar();
    renderizar();

    return true;
  }

  function agregar(material) {
    const lista = listaActual();
    if (!lista) return false;

    if (!material || !String(material.nombre || "").trim()) {
      alert("Ingresa el nombre del material.");
      return false;
    }

    const cantidad = Number(material.cantidad);
    const precio = Number(material.precio || 0);

    if (!Number.isFinite(cantidad) || cantidad <= 0) {
      alert("Ingresa una cantidad válida.");
      return false;
    }

    if (!Number.isFinite(precio) || precio < 0) {
      alert("Ingresa un precio válido.");
      return false;
    }

    const nuevo = {
      id: generarId(),
      nombre: String(material.nombre).trim(),
      detalle: String(material.detalle || "").trim(),
      marca: String(material.marca || "").trim(),
      modelo: String(material.modelo || "").trim(),
      unidad: String(material.unidad || "unidad").trim(),
      cantidad,
      precio
    };

    lista.materiales.push(nuevo);
    lista.fechaActualizacion = new Date().toISOString();

    if (!guardar()) {
      lista.materiales.pop();
      return false;
    }

    renderizar();
    return nuevo;
  }

  function eliminar(materialId) {
    const lista = listaActual();
    if (!lista) return false;

    const materialesAnteriores = lista.materiales;
    const fechaAnterior = lista.fechaActualizacion;

    lista.materiales = lista.materiales.filter(
      material => material.id !== materialId
    );

    if (materialesAnteriores.length === lista.materiales.length) {
      return false;
    }

    lista.fechaActualizacion = new Date().toISOString();

    // Si el almacenamiento falla, conservar en memoria el mismo estado
    // que permanece persistido: no confirmar una eliminación incompleta.
    if (!guardar()) {
      lista.materiales = materialesAnteriores;
      lista.fechaActualizacion = fechaAnterior;
      return false;
    }

    renderizar();
    return true;
  }

  function actualizar(materialId, cambios = {}) {
    const lista = listaActual();
    if (!lista) return false;

    const material = lista.materiales.find(
      m => m.id === materialId
    );

    if (!material) return false;

    const anterior = { ...material };

    if (cambios.cantidad !== undefined) {
      const cantidad = Number(cambios.cantidad);

      if (!Number.isFinite(cantidad) || cantidad <= 0) {
        return false;
      }

      material.cantidad = cantidad;
    }

    if (cambios.precio !== undefined) {
      const precio = Number(cambios.precio);

      if (!Number.isFinite(precio) || precio < 0) {
        return false;
      }

      material.precio = precio;
    }

    [
      "nombre",
      "detalle",
      "marca",
      "modelo",
      "unidad"
    ].forEach(campo => {
      if (cambios[campo] !== undefined) {
        material[campo] = String(cambios[campo]).trim();
      }
    });

    if (!material.nombre) {
      Object.assign(material, anterior);
      alert("El nombre del material no puede quedar vacío.");
      return false;
    }

    lista.fechaActualizacion = new Date().toISOString();

    if (!guardar()) {
      Object.assign(material, anterior);
      return false;
    }

    renderizar();
    return true;
  }

  function subtotal(material) {
    return Number(material.cantidad || 0) *
      Number(material.precio || 0);
  }

  function total() {
    const lista = listaActual();
    if (!lista) return 0;

    return lista.materiales.reduce(
      (suma, material) => suma + subtotal(material),
      0
    );
  }

  function formatoCLP(valor) {
    return new Intl.NumberFormat("es-CL", {
      style: "currency",
      currency: "CLP",
      maximumFractionDigits: 0
    }).format(valor);
  }

  function agregarMaterial() {
    const nombre = document.getElementById("materialNombre");
    const detalle = document.getElementById("materialDetalle");
    const cantidad = document.getElementById("materialCantidad");
    const unidad = document.getElementById("materialUnidad");
    const precio = document.getElementById("materialPrecio");

    if (!nombre || !cantidad || !precio) {
      alert("No se encontraron los campos de materiales.");
      return false;
    }

    const agregado = agregar({
      nombre: nombre.value,
      detalle: detalle ? detalle.value : "",
      cantidad: cantidad.value,
      unidad: unidad ? unidad.value : "unidad",
      precio: precio.value
    });

    if (agregado) {
      nombre.value = "";
      if (detalle) detalle.value = "";
      cantidad.value = "";
      precio.value = "0";
      nombre.focus();
    }

    return !!agregado;
  }

  function guardarEdicion(materialId) {
    const fila = document.getElementById(
      "material-row-" + materialId
    );

    if (!fila) return false;

    const obtener = campo =>
      fila.querySelector('[data-campo="' + campo + '"]');

    const cambios = {};

    [
      "nombre",
      "detalle",
      "marca",
      "modelo",
      "cantidad",
      "unidad",
      "precio"
    ].forEach(campo => {
      const control = obtener(campo);

      if (control) {
        cambios[campo] = control.value;
      }
    });

    const resultado = actualizar(materialId, cambios);

    if (resultado) {
      alert("Material actualizado correctamente.");
    } else {
      alert("No se pudieron guardar los cambios. Revisa los valores.");
    }

    return resultado;
  }

  /* =========================================================
     CONEXION CON TABLEROS
     ========================================================= */

  function incorporarATablero(materialId, tableroId, cantidad) {
    const lista = listaActual();

    if (!lista) return false;

    const material = lista.materiales.find(
      m => m.id === materialId
    );

    const tableros = window.TablerosElectricPro;

    if (!material) {
      alert("No se encontró el material seleccionado.");
      return false;
    }

    if (
      !tableros ||
      typeof tableros.agregarComponente !== "function"
    ) {
      alert("El módulo de tableros no está disponible.");
      return false;
    }

    const tablero = tableros.buscar(tableroId);

    if (!tablero) {
      alert("No se encontró el tablero seleccionado.");
      return false;
    }

    const cantidadFinal = Number(
      cantidad === undefined ? material.cantidad : cantidad
    );

    if (
      !Number.isInteger(cantidadFinal) ||
      cantidadFinal < 1
    ) {
      alert("La cantidad debe ser un número entero positivo.");
      return false;
    }

    return tableros.agregarComponente(tableroId, {
      nombre: material.nombre,
      categoria: "Material eléctrico",
      marca: material.marca,
      modelo: material.modelo,
      cantidad: cantidadFinal,
      polos: 0,
      corriente: 0,
      observaciones:
        material.detalle +
        " | Unidad: " + material.unidad +
        " | Precio unitario referencial: " +
        formatoCLP(material.precio)
    });
  }

  function renombrarLista(nombre) {
    const lista = listaActual();

    if (!lista || !String(nombre).trim()) return false;

    lista.nombre = String(nombre).trim();
    lista.fechaActualizacion = new Date().toISOString();

    guardar();
    renderizar();

    return true;
  }

  function exportarJSON() {
    const lista = listaActual();
    if (!lista) return;

    descargarArchivo(
      JSON.stringify(lista, null, 2),
      "materiales-electricpro.json",
      "application/json"
    );
  }

  function exportarCSV() {
    const lista = listaActual();
    if (!lista) return;

    const encabezado = [
      "Material",
      "Detalle",
      "Marca",
      "Modelo",
      "Cantidad",
      "Unidad",
      "Precio unitario",
      "Subtotal"
    ];

    const filas = lista.materiales.map(m => [
      m.nombre,
      m.detalle,
      m.marca,
      m.modelo,
      m.cantidad,
      m.unidad,
      m.precio,
      subtotal(m)
    ]);

    const contenido = [encabezado, ...filas]
      .map(fila => fila.map(valor =>
        '"' + String(valor ?? "").replace(/"/g, '""') + '"'
      ).join(";"))
      .join("\n");

    descargarArchivo(
      "\uFEFF" + contenido,
      "materiales-electricpro.csv",
      "text/csv;charset=utf-8"
    );
  }

  function descargarArchivo(contenido, nombre, tipo) {
    const archivo = new Blob([contenido], { type: tipo });
    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement("a");

    enlace.href = url;
    enlace.download = nombre;
    enlace.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function listar() {
    return listas;
  }

  function obtenerListaActual() {
    return listaActual();
  }

  /* =========================================================
     RENDERIZAR
     ========================================================= */

  function renderizar() {
    const lista = listaActual();

    const contenedor = document.getElementById("tablaMateriales");
    const resumen = document.getElementById("contenidoMateriales");

    if (!lista) return;

    const filas = lista.materiales.map(material => `
      <tr id="material-row-${escapar(material.id)}">

        <td>
          <input data-campo="nombre"
            value="${escapar(material.nombre)}">
        </td>

        <td>
          <input data-campo="detalle"
            value="${escapar(material.detalle)}">
        </td>

        <td>
          <input data-campo="marca"
            value="${escapar(material.marca)}">
        </td>

        <td>
          <input data-campo="modelo"
            value="${escapar(material.modelo)}">
        </td>

        <td>
          <input data-campo="cantidad"
            type="number" min="0.01" step="any"
            value="${escapar(material.cantidad)}">
        </td>

        <td>
          <input data-campo="unidad"
            value="${escapar(material.unidad)}">
        </td>

        <td>
          <input data-campo="precio"
            type="number" min="0" step="1"
            value="${escapar(material.precio)}">
        </td>

        <td>
          ${formatoCLP(subtotal(material))}
        </td>

        <td>
          <button type="button"
            onclick="MaterialesElectricPro.guardarEdicion('${escapar(material.id)}')">
            Guardar
          </button>

          <button type="button"
            class="secondary"
            onclick="MaterialesElectricPro.eliminar('${escapar(material.id)}')">
            Eliminar
          </button>
        </td>

      </tr>
    `).join("");

    if (contenedor) {
      contenedor.innerHTML = `

        <table>
          <thead>
            <tr>
              <th>Material</th>
              <th>Detalle</th>
              <th>Marca</th>
              <th>Modelo</th>
              <th>Cantidad</th>
              <th>Unidad</th>
              <th>Precio unitario</th>
              <th>Subtotal</th>
              <th>Acciones</th>
            </tr>
          </thead>

          <tbody>
            ${filas || `
              <tr>
                <td colspan="9">
                  Todavía no hay materiales registrados.
                </td>
              </tr>
            `}
          </tbody>
        </table>
      `;
    }

    if (resumen) {
      resumen.innerHTML = `
        <h3>Gestión de materiales</h3>

        <p>
          <strong>Lista:</strong>
          ${escapar(lista.nombre)}
        </p>

        <p>
          <strong>Materiales registrados:</strong>
          ${lista.materiales.length}
        </p>

        <p>
          <strong>Total presupuestado:</strong>
          ${formatoCLP(total())}
        </p>

        <p>
          Los precios se pueden editar directamente
          en la tabla y guardar cada registro.
        </p>

        <p>
          <strong>Fecha de actualización:</strong>
          ${escapar(lista.fechaActualizacion || "Sin registro")}
        </p>
      `;
    }
  }

  /* =========================================================
     INICIALIZACION
     ========================================================= */

  function iniciar() {
    if (iniciado) {
      renderizar();
      return true;
    }

    iniciado = true;
    renderizar();

    console.log(
      "Camilo ElectricPro RIC: módulo de materiales iniciado. Versión " +
      VERSION
    );

    return true;
  }

  cargar();

  window.MaterialesElectricPro = {
    version: VERSION,
    crearLista,
    seleccionarLista,
    duplicarLista,
    eliminarLista,
    agregar,
    eliminar,
    actualizar,
    guardarEdicion,
    buscarLista,
    subtotal,
    total,
    listar,
    obtenerListaActual,
    renombrarLista,
    exportarJSON,
    exportarCSV,
    incorporarATablero,
    renderizar,
    iniciar
  };

  // Compatibilidad con el nombre anterior.
  window.MaterialesElectroPro = window.MaterialesElectricPro;

  window.agregarMaterial = agregarMaterial;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar, { once: true });
  } else {
    iniciar();
  }

})();
