
"use strict";

/* =========================================================
   CAMILO ELECTRICPRO RIC
   APLICACION PRINCIPAL E INTEGRACION
   VERSION 5.2.4
   ========================================================= */

(function () {

  const VERSION = "5.2.4";
  const NOMBRE = "Camilo ElectricPro RIC";
  const STORAGE_KEY = "electricpro_seccion_activa";

  let inicializada = false;
  let navegacionInstalada = false;

  const SECCIONES = [
    "inicio",
    "proyectos",
    "instalaciones",
    "tableros",
    "calculos",
    "planos",
    "foto",
    "materiales",
    "ric",
    "motores"
  ];

  function obtenerElemento(id) {
    return document.getElementById(id);
  }

  /* =========================================
     NAVEGACION
  ========================================= */

  function mostrarSeccion(id) {

    id = String(id || "").trim();

    if (!SECCIONES.includes(id)) {
      console.warn("Sección no reconocida:", id);
      return false;
    }

    const destino = obtenerElemento(id);

    if (!destino) {
      console.error("No existe la sección:", id);
      return false;
    }


    SECCIONES.forEach(seccion => {

      const elemento = obtenerElemento(seccion);
      if (!elemento) return;

      const activa = seccion === id;

      elemento.hidden = !activa;
      elemento.classList.toggle("active", activa);
      elemento.style.display = activa ? "block" : "none";

      elemento.setAttribute(
        "aria-hidden",
        activa ? "false" : "true"
      );

    });

    document.querySelectorAll("[data-seccion]").forEach(boton => {

      const activo = boton.dataset.seccion === id;

      boton.classList.toggle("activo", activo);
      boton.classList.toggle("active", activo);

      boton.setAttribute(
        "aria-current",
        activo ? "page" : "false"
      );

    });

    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch (error) {
      console.warn("No se pudo guardar la sección activa:", error);
    }

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

    return true;
  }

  function instalarBotonesRegreso() {

    SECCIONES.filter(seccion => seccion !== "inicio").forEach(id => {
      const contenedor = obtenerElemento(id);

      if (
        !contenedor ||
        contenedor.querySelector("[data-volver-menu-principal]")
      ) {
        return;
      }

      const boton = document.createElement("button");

      boton.type = "button";
      boton.className = "volver-menu-principal";
      boton.dataset.volverMenuPrincipal = "true";
      boton.setAttribute("aria-label", "Volver al menú principal");
      boton.textContent = "← Menú principal";
      boton.style.cssText =
        "display:inline-flex;align-items:center;gap:8px;" +
        "margin:0 0 16px;padding:10px 14px;" +
        "border:1px solid #64748b;border-radius:8px;" +
        "background:#1e293b;color:#ffffff;" +
        "font-weight:600;cursor:pointer;";

      // Acción directa: el regreso no depende del manejador
      // general de navegación ni de los eventos de otros módulos.
      boton.addEventListener("click", function (evento) {
        evento.preventDefault();
        mostrarSeccion("inicio");
      });

      const encabezado = contenedor.querySelector("h2");

      if (encabezado && encabezado.parentNode === contenedor) {
        encabezado.insertAdjacentElement("afterend", boton);
      } else {
        contenedor.insertBefore(boton, contenedor.firstChild);
      }
    });
  }

  function instalarNavegacion() {

    if (navegacionInstalada) return;

    navegacionInstalada = true;

    instalarBotonesRegreso();

    // La navegación del menú principal conserva su comportamiento.
    document.addEventListener("click", function (evento) {

      const objetivo = evento.target;

      if (!objetivo || typeof objetivo.closest !== "function") {
        return;
      }

      const boton = objetivo.closest("[data-seccion]");

      if (!boton) return;

      const seccion = boton.dataset.seccion;

      if (mostrarSeccion(seccion)) {
        evento.preventDefault();
      }

    });

  }

  function restaurarSeccion() {

    let seccion = "inicio";

    try {
      seccion = localStorage.getItem(STORAGE_KEY) || "inicio";
    } catch (_) {}

    if (!mostrarSeccion(seccion)) {
      mostrarSeccion("inicio");
    }
  }

  /* =========================================
     INICIO DE MODULOS
  ========================================= */

  /* =========================================
     VERIFICACION DE MODULOS
  ========================================= */

  function iniciarModulos() {

    // Los módulos se inicializan al cargarse sus propios archivos.
    // La aplicación principal solo verifica su disponibilidad para
    // evitar ejecutar dos veces sus inicializadores y renderizadores.
    const modulos = {
      proyectos: window.ProyectosElectricPro,
      tableros: window.TablerosElectricPro,
      materiales: window.MaterialesElectricPro,
      automatismos: window.AutomatismosElectricPro,
      instalaciones: window.ModulosElectricPro,
      motores: window.MotoresPortones,
      calculos: window.CalculosElectricos,
      circuitos: window.CircuitosElectricPro,
      exportacion: window.ExportarElectricPro
    };

    const faltantes = Object.entries(modulos)
      .filter(([, modulo]) => !modulo)
      .map(([nombre]) => nombre);

    if (faltantes.length) {
      console.warn(
        "Módulos no disponibles:",
        faltantes.join(", ")
      );
      return false;
    }

    console.info("Todos los módulos están disponibles.");
    return true;
  }

  /* =========================================
     INFORMACION DE APLICACION
  ========================================= */

  function mostrarEstadoAplicacion() {

    const version = obtenerElemento("versionAplicacion");

    if (version) {
      version.textContent = VERSION;
    }

    const nombre = obtenerElemento("nombreAplicacion");

    if (nombre) {
      nombre.textContent = NOMBRE;
    }

  }

  /* =========================================
     CONTROL DE ERRORES
  ========================================= */

  function controlarErrores() {

    window.addEventListener("error", function (evento) {

      console.error(
        "Error en Camilo ElectricPro RIC:",
        evento.message,
        evento.filename,
        evento.lineno
      );

    });

    window.addEventListener(
      "unhandledrejection",
      function (evento) {

        console.error(
          "Error de operación:",
          evento.reason
        );

      }
    );

  }

  /* =========================================
     ALMACENAMIENTO
  ========================================= */

  function comprobarAlmacenamiento() {

    try {

      const prueba = "__electricpro_test__";

      localStorage.setItem(prueba, "ok");
      localStorage.removeItem(prueba);

      return true;

    } catch (error) {

      console.error(
        "Almacenamiento no disponible:",
        error
      );

      return false;
    }
  }

  /* =========================================
     ESTADO DE MODULOS
  ========================================= */

  function obtenerEstado() {

    return {

      nombre: NOMBRE,
      version: VERSION,
      inicializada,

      almacenamientoDisponible:
        comprobarAlmacenamiento(),

      navegacionInstalada,

      modulos: {

        calculos: !!window.CalculosElectricos,

        modulos: !!window.ModulosElectricPro,

        circuitos: !!window.CircuitosElectricPro,

        tableros: !!window.TablerosElectricPro,

        materiales: !!window.MaterialesElectricPro,

        proyectos: !!window.ProyectosElectricPro,

        automatismos: !!window.AutomatismosElectricPro,

        motores: !!window.MotoresPortones,

        exportacion: !!window.ExportarElectricPro

      }

    };
  }

  /* =========================================
     INICIALIZACION PRINCIPAL
  ========================================= */

  function inicializar() {

    if (inicializada) return;

    controlarErrores();

    instalarNavegacion();

    mostrarEstadoAplicacion();

    iniciarModulos();

    restaurarSeccion();

    const almacenamiento = comprobarAlmacenamiento();

    if (!almacenamiento) {
      console.warn(
        "El almacenamiento local no está disponible."
      );
    }

    inicializada = true;

    console.info(
      NOMBRE + " versión " + VERSION +
      " inicializada correctamente."
    );

    console.info(
      "Estado de módulos:",
      obtenerEstado().modulos
    );

  }

  /* =========================================
     API PUBLICA
  ========================================= */

  window.show = mostrarSeccion;

  window.CamiloElectricProRIC = {

    nombre: NOMBRE,

    version: VERSION,

    inicializar,

    mostrarSeccion,

    obtenerEstado

  };

  /* =========================================
     ARRANQUE
  ========================================= */

  if (document.readyState === "loading") {

    document.addEventListener(
      "DOMContentLoaded",
      inicializar,
      { once: true }
    );

  } else {

    inicializar();

  }

})();
