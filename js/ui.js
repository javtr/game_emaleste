window.Bastion = window.Bastion || {};

window.Bastion.UI = (() => {
    "use strict";

    const { CATALOGO_ARMAS, CATALOGO_ARMADURAS, formatearNumero } = window.Bastion.Config;
    const {
        GameState,
        calcularCostoMejoraArma,
        calcularCostoMejoraArmadura,
        calcularCostoMejoraBotas,
        calcularCostoMejoraAmuleto,
        calcularCostoMejoraRayo,
        calcularCostoUsoRayo,
        recalcularEstadisticasHeroe
    } = window.Bastion.State;
    const { guardarPartida, borrarPartida } = window.Bastion.Storage;
    const Combat = window.Bastion.Combat;

    const DOM = {
        vistaCombate: document.getElementById("vista-combate"),
        vistaPreparacion: document.getElementById("vista-preparacion"),
        overlayPreparacion: document.getElementById("overlay-preparacion"),
        resumenOleada: document.getElementById("ui-resumen-oleada"),
        btnIrPreparacion: document.getElementById("btn-ir-preparacion"),
        btnIniciarOleada: document.getElementById("btn-iniciar-oleada"),

        btnToggleIzq: document.getElementById("btn-toggle-izq"),
        btnToggleDer: document.getElementById("btn-toggle-der"),
        panelMejorasIzq: document.getElementById("panel-mejoras-izq"),
        panelMejorasDer: document.getElementById("panel-mejoras-der"),
        btnCerrarIzq: document.getElementById("btn-cerrar-izq"),
        btnCerrarDer: document.getElementById("btn-cerrar-der"),

        btnUsarRayo: document.getElementById("btn-usar-rayo"),
        rayoProgreso: document.getElementById("ui-rayo-progreso"),
        rayoCostoTag: document.getElementById("ui-rayo-costo-tag"),
        rayoEstado: document.getElementById("ui-rayo-estado"),

        monedas: document.getElementById("ui-monedas"),
        oleada: document.getElementById("ui-oleada"),
        estadoOleada: document.getElementById("ui-estado-oleada"),
        statsAtk: document.getElementById("ui-stats-atk"),
        statsDef: document.getElementById("ui-stats-def"),
        statsExtra: document.getElementById("ui-stats-extra"),
        chkAutoAvanzar: document.getElementById("chk-auto-avanzar"),
        btnReiniciar: document.getElementById("btn-reiniciar"),

        armaTier: document.getElementById("ui-arma-tier"),
        armaNombre: document.getElementById("ui-arma-nombre"),
        armaSwatch: document.getElementById("ui-arma-swatch"),
        armaDetalle: document.getElementById("ui-arma-detalle"),
        btnMejorarArma: document.getElementById("btn-mejorar-arma"),
        costoMejoraArma: document.getElementById("ui-costo-mejora-arma"),
        btnCraftearArma: document.getElementById("btn-craftear-arma"),
        tituloCraftArma: document.getElementById("ui-titulo-craft-arma"),
        costoCraftArma: document.getElementById("ui-costo-craft-arma"),

        armaduraTier: document.getElementById("ui-armadura-tier"),
        armaduraNombre: document.getElementById("ui-armadura-nombre"),
        armaduraSwatch: document.getElementById("ui-armadura-swatch"),
        armaduraDetalle: document.getElementById("ui-armadura-detalle"),
        btnMejorarArmadura: document.getElementById("btn-mejorar-armadura"),
        costoMejoraArmadura: document.getElementById("ui-costo-mejora-armadura"),
        btnCraftearArmadura: document.getElementById("btn-craftear-armadura"),
        tituloCraftArmadura: document.getElementById("ui-titulo-craft-armadura"),
        costoCraftArmadura: document.getElementById("ui-costo-craft-armadura"),

        botasNombre: document.getElementById("ui-botas-nombre"),
        botasDetalle: document.getElementById("ui-botas-detalle"),
        btnMejorarBotas: document.getElementById("btn-mejorar-botas"),
        costoMejoraBotas: document.getElementById("ui-costo-mejora-botas"),

        amuletoNombre: document.getElementById("ui-amuleto-nombre"),
        amuletoDetalle: document.getElementById("ui-amuleto-detalle"),
        btnMejorarAmuleto: document.getElementById("btn-mejorar-amuleto"),
        costoMejoraAmuleto: document.getElementById("ui-costo-mejora-amuleto"),

        rayoNombre: document.getElementById("ui-rayo-nombre"),
        rayoDetalle: document.getElementById("ui-rayo-detalle"),
        btnMejorarRayo: document.getElementById("btn-mejorar-rayo"),
        costoMejoraRayo: document.getElementById("ui-costo-mejora-rayo")
    };

    function actualizarVisibilidadPanelesPreparacion() {
        const abierto = GameState.panelPreparacionAbierto;
        DOM.panelMejorasIzq.classList.toggle("hidden", abierto !== "IZQUIERDA");
        DOM.panelMejorasDer.classList.toggle("hidden", abierto !== "DERECHA");
        DOM.btnToggleIzq.classList.toggle("active", abierto === "IZQUIERDA");
        DOM.btnToggleDer.classList.toggle("active", abierto === "DERECHA");

        // En pantallas móviles, desplaza suavemente hacia el cajón abierto
        if (window.innerWidth <= 820 && abierto) {
            const panelActivo = abierto === "IZQUIERDA" ? DOM.panelMejorasIzq : DOM.panelMejorasDer;
            panelActivo.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
    }

    function alternarPanelPreparacion(lado) {
        GameState.panelPreparacionAbierto = (GameState.panelPreparacionAbierto === lado) ? null : lado;
        actualizarVisibilidadPanelesPreparacion();
    }

    function cambiarVista(nuevaVista) {
        GameState.vistaActual = nuevaVista;

        if (nuevaVista === "COMBATE") {
            DOM.vistaCombate.classList.remove("hidden");
            DOM.vistaPreparacion.classList.add("hidden");
        } else {
            GameState.panelPreparacionAbierto = null;
            actualizarVisibilidadPanelesPreparacion();
            DOM.vistaCombate.classList.add("hidden");
            DOM.vistaPreparacion.classList.remove("hidden");
        }

        sincronizarUI();
    }

    function actualizarBotonRayoUI() {
        const h = GameState.heroe;
        const enCombate = GameState.estadoOleada === "COMBATE";
        const hayEnemigos = GameState.enemigosActivos.length > 0;
        const listo = h.rayoCooldownActual <= 0;
        const costoUso = calcularCostoUsoRayo();
        const tieneMonedas = GameState.monedas >= costoUso;

        DOM.rayoCostoTag.textContent = `${formatearNumero(costoUso)} Mon.`;

        if (!enCombate) {
            DOM.btnUsarRayo.disabled = true;
            DOM.rayoProgreso.style.width = "0%";
            DOM.rayoEstado.textContent = "Fuera de combate";
            return;
        }

        if (listo) {
            DOM.rayoProgreso.style.width = "100%";
            if (!hayEnemigos) {
                DOM.btnUsarRayo.disabled = true;
                DOM.rayoEstado.textContent = "Esperando enemigos...";
            } else if (!tieneMonedas) {
                DOM.btnUsarRayo.disabled = true;
                DOM.rayoEstado.textContent = `Faltan monedas (${formatearNumero(costoUso)})`;
            } else {
                DOM.btnUsarRayo.disabled = false;
                DOM.rayoEstado.textContent = `LISTO (${formatearNumero(h.rayoDano)} DMG)`;
            }
        } else {
            DOM.btnUsarRayo.disabled = true;
            const pct = ((h.rayoCooldownMax - h.rayoCooldownActual) / h.rayoCooldownMax) * 100;
            DOM.rayoProgreso.style.width = `${Math.max(0, Math.min(100, pct))}%`;
            DOM.rayoEstado.textContent = `Recargando: ${h.rayoCooldownActual.toFixed(1)}s`;
        }
    }

    function sincronizarUI() {
        const h = GameState.heroe;
        const armaActual = CATALOGO_ARMAS[h.armaTier];
        const armaduraActual = CATALOGO_ARMADURAS[h.armaduraTier];

        DOM.monedas.textContent = formatearNumero(GameState.monedas);
        DOM.oleada.textContent = GameState.oleadaActual;
        DOM.chkAutoAvanzar.checked = GameState.autoAvanzar;

        if (GameState.estadoOleada === "COMBATE") {
            DOM.estadoOleada.textContent = "En combate";
            DOM.estadoOleada.className = "badge badge-combat";
            DOM.overlayPreparacion.classList.add("hidden");
        } else if (GameState.estadoOleada === "PREPARACION") {
            DOM.estadoOleada.textContent = "Preparación";
            DOM.estadoOleada.className = "badge badge-prep";
            DOM.resumenOleada.textContent = GameState.ultimoMensajeOleada;
            DOM.overlayPreparacion.classList.remove("hidden");
        } else {
            DOM.estadoOleada.textContent = "Recuperando...";
            DOM.estadoOleada.className = "badge badge-recovery";
            DOM.overlayPreparacion.classList.add("hidden");
        }

        const reduccionPct = Math.round((1 - (100 / (100 + h.defensa))) * 100);
        const critPct = Math.round(h.probCritico * 100);
        const bonusMonedasPct = Math.round((h.bonusMonedas - 1) * 100);

        DOM.statsAtk.textContent = `${formatearNumero(h.dano)} DMG · ${h.velAtaque.toFixed(2)}/s`;
        DOM.statsDef.textContent = `${formatearNumero(h.hpMax)} HP · ${reduccionPct}% Red.`;
        DOM.statsExtra.textContent = `${critPct}% Crit · +${bonusMonedasPct}% Mon.`;

        DOM.btnIniciarOleada.textContent = `▶ Iniciar Oleada ${GameState.oleadaActual}`;

        // Panel Izquierdo: Arma
        DOM.armaTier.textContent = `TIER ${h.armaTier + 1}`;
        DOM.armaNombre.textContent = `${armaActual.nombre} +${h.armaNivel}`;
        DOM.armaSwatch.style.backgroundColor = armaActual.color;
        DOM.armaDetalle.textContent = `Daño total: ${formatearNumero(h.dano)} | Base Vel: ${armaActual.velAtaque.toFixed(2)}/s`;

        const costoMejoraArma = calcularCostoMejoraArma();
        const puedeMejorarArma = GameState.monedas >= costoMejoraArma;
        DOM.costoMejoraArma.textContent = `${formatearNumero(costoMejoraArma)} Monedas`;
        DOM.btnMejorarArma.disabled = !puedeMejorarArma;

        const siguienteArma = CATALOGO_ARMAS[h.armaTier + 1];
        let puedeCraftearArma = false;
        if (siguienteArma) {
            puedeCraftearArma = GameState.monedas >= siguienteArma.costoCrafteo;
            DOM.tituloCraftArma.textContent = `Forjar ${siguienteArma.nombre}`;
            DOM.costoCraftArma.textContent = `${formatearNumero(siguienteArma.costoCrafteo)} Monedas`;
            DOM.btnCraftearArma.disabled = !puedeCraftearArma;
        } else {
            DOM.tituloCraftArma.textContent = "Tier Máximo Alcanzado";
            DOM.costoCraftArma.textContent = "MAX";
            DOM.btnCraftearArma.disabled = true;
        }

        // Panel Izquierdo: Botas
        const bonusVelPct = (h.botasNivel - 1) * 4;
        const bonusMovPct = (h.botasNivel - 1) * 8;
        DOM.botasNombre.textContent = `Botas de Explorador Nv. ${h.botasNivel}`;
        DOM.botasDetalle.textContent = `Vel. Ataque: +${bonusVelPct}% | Agilidad: +${bonusMovPct}%`;
        const costoBotas = calcularCostoMejoraBotas();
        const puedeMejorarBotas = GameState.monedas >= costoBotas;
        DOM.costoMejoraBotas.textContent = `${formatearNumero(costoBotas)} Monedas`;
        DOM.btnMejorarBotas.disabled = !puedeMejorarBotas;

        DOM.btnToggleIzq.classList.toggle("can-afford", puedeMejorarArma || puedeCraftearArma || puedeMejorarBotas);

        // Panel Derecho: Armadura
        DOM.armaduraTier.textContent = `TIER ${h.armaduraTier + 1}`;
        DOM.armaduraNombre.textContent = `${armaduraActual.nombre} +${h.armaduraNivel}`;
        DOM.armaduraSwatch.style.backgroundColor = armaduraActual.color;
        DOM.armaduraDetalle.textContent = `Vida Máx: ${formatearNumero(h.hpMax)} | Defensa: ${formatearNumero(h.defensa)}`;

        const costoMejoraArmadura = calcularCostoMejoraArmadura();
        const puedeMejorarArmadura = GameState.monedas >= costoMejoraArmadura;
        DOM.costoMejoraArmadura.textContent = `${formatearNumero(costoMejoraArmadura)} Monedas`;
        DOM.btnMejorarArmadura.disabled = !puedeMejorarArmadura;

        const siguienteArmadura = CATALOGO_ARMADURAS[h.armaduraTier + 1];
        let puedeCraftearArmadura = false;
        if (siguienteArmadura) {
            puedeCraftearArmadura = GameState.monedas >= siguienteArmadura.costoCrafteo;
            DOM.tituloCraftArmadura.textContent = `Forjar ${siguienteArmadura.nombre}`;
            DOM.costoCraftArmadura.textContent = `${formatearNumero(siguienteArmadura.costoCrafteo)} Monedas`;
            DOM.btnCraftearArmadura.disabled = !puedeCraftearArmadura;
        } else {
            DOM.tituloCraftArmadura.textContent = "Tier Máximo Alcanzado";
            DOM.costoCraftArmadura.textContent = "MAX";
            DOM.btnCraftearArmadura.disabled = true;
        }

        // Panel Derecho: Amuleto
        DOM.amuletoNombre.textContent = `Amuleto Antiguo Nv. ${h.amuletoNivel}`;
        DOM.amuletoDetalle.textContent = `Crítico (x2): ${critPct}% | Monedas: +${bonusMonedasPct}%`;
        const costoAmuleto = calcularCostoMejoraAmuleto();
        const puedeMejorarAmuleto = GameState.monedas >= costoAmuleto;
        DOM.costoMejoraAmuleto.textContent = `${formatearNumero(costoAmuleto)} Monedas`;
        DOM.btnMejorarAmuleto.disabled = !puedeMejorarAmuleto;

        DOM.btnToggleDer.classList.toggle("can-afford", puedeMejorarArmadura || puedeCraftearArmadura || puedeMejorarAmuleto);

        // Panel Central: Rayo Celestial
        const costoUsoRayo = calcularCostoUsoRayo();
        DOM.rayoNombre.textContent = `Rayo Celestial Nv. ${h.rayoNivel}`;
        DOM.rayoDetalle.textContent = `Impacto: ${formatearNumero(h.rayoDano)} DMG · Área: ${formatearNumero(h.rayoDano * 0.5)} DMG · Uso: ${formatearNumero(costoUsoRayo)} Mon.`;
        const costoRayo = calcularCostoMejoraRayo();
        DOM.costoMejoraRayo.textContent = `${formatearNumero(costoRayo)} Monedas`;
        DOM.btnMejorarRayo.disabled = GameState.monedas < costoRayo;

        actualizarBotonRayoUI();
    }

    function vincularEventos() {
        DOM.btnIrPreparacion.addEventListener("click", () => {
            cambiarVista("PREPARACION");
        });

        DOM.btnIniciarOleada.addEventListener("click", () => {
            Combat.iniciarSiguienteOleada();
        });

        DOM.btnToggleIzq.addEventListener("click", () => {
            alternarPanelPreparacion("IZQUIERDA");
        });

        DOM.btnToggleDer.addEventListener("click", () => {
            alternarPanelPreparacion("DERECHA");
        });

        DOM.btnCerrarIzq.addEventListener("click", () => {
            GameState.panelPreparacionAbierto = null;
            actualizarVisibilidadPanelesPreparacion();
        });

        DOM.btnCerrarDer.addEventListener("click", () => {
            GameState.panelPreparacionAbierto = null;
            actualizarVisibilidadPanelesPreparacion();
        });

        DOM.btnUsarRayo.addEventListener("click", () => {
            Combat.invocarPoderRayo();
        });

        window.addEventListener("keydown", (e) => {
            if (e.code === "Space" && GameState.vistaActual === "COMBATE" && GameState.estadoOleada === "COMBATE") {
                e.preventDefault();
                Combat.invocarPoderRayo();
            }
        });

        DOM.btnMejorarArma.addEventListener("click", () => {
            const costo = calcularCostoMejoraArma();
            if (GameState.monedas >= costo) {
                GameState.monedas -= costo;
                GameState.heroe.armaNivel += 1;
                recalcularEstadisticasHeroe(false);
                Combat.crearParticulasPreview("#38bdf8", 16);
                guardarPartida();
                sincronizarUI();
            }
        });

        DOM.btnCraftearArma.addEventListener("click", () => {
            const siguienteTier = GameState.heroe.armaTier + 1;
            const arma = CATALOGO_ARMAS[siguienteTier];
            if (arma && GameState.monedas >= arma.costoCrafteo) {
                GameState.monedas -= arma.costoCrafteo;
                GameState.heroe.armaTier = siguienteTier;
                GameState.heroe.armaNivel = 1;
                recalcularEstadisticasHeroe(false);
                Combat.crearParticulasPreview(arma.color, 28);
                guardarPartida();
                sincronizarUI();
            }
        });

        DOM.btnMejorarArmadura.addEventListener("click", () => {
            const costo = calcularCostoMejoraArmadura();
            if (GameState.monedas >= costo) {
                GameState.monedas -= costo;
                GameState.heroe.armaduraNivel += 1;
                recalcularEstadisticasHeroe(true);
                Combat.crearParticulasPreview("#10b981", 16);
                guardarPartida();
                sincronizarUI();
            }
        });

        DOM.btnCraftearArmadura.addEventListener("click", () => {
            const siguienteTier = GameState.heroe.armaduraTier + 1;
            const armadura = CATALOGO_ARMADURAS[siguienteTier];
            if (armadura && GameState.monedas >= armadura.costoCrafteo) {
                GameState.monedas -= armadura.costoCrafteo;
                GameState.heroe.armaduraTier = siguienteTier;
                GameState.heroe.armaduraNivel = 1;
                recalcularEstadisticasHeroe(true);
                Combat.crearParticulasPreview(armadura.color, 28);
                guardarPartida();
                sincronizarUI();
            }
        });

        DOM.btnMejorarBotas.addEventListener("click", () => {
            const costo = calcularCostoMejoraBotas();
            if (GameState.monedas >= costo) {
                GameState.monedas -= costo;
                GameState.heroe.botasNivel += 1;
                recalcularEstadisticasHeroe(false);
                Combat.crearParticulasPreview("#22d3ee", 16);
                guardarPartida();
                sincronizarUI();
            }
        });

        DOM.btnMejorarAmuleto.addEventListener("click", () => {
            const costo = calcularCostoMejoraAmuleto();
            if (GameState.monedas >= costo) {
                GameState.monedas -= costo;
                GameState.heroe.amuletoNivel += 1;
                recalcularEstadisticasHeroe(false);
                Combat.crearParticulasPreview("#fbbf24", 16);
                guardarPartida();
                sincronizarUI();
            }
        });

        DOM.btnMejorarRayo.addEventListener("click", () => {
            const costo = calcularCostoMejoraRayo();
            if (GameState.monedas >= costo) {
                GameState.monedas -= costo;
                GameState.heroe.rayoNivel += 1;
                recalcularEstadisticasHeroe(false);
                Combat.crearParticulasPreview("#fde047", 20);
                guardarPartida();
                sincronizarUI();
            }
        });

        DOM.chkAutoAvanzar.addEventListener("change", (e) => {
            GameState.autoAvanzar = e.target.checked;
            guardarPartida();
        });

        DOM.btnReiniciar.addEventListener("click", () => {
            if (confirm("¿Seguro que quieres borrar todo tu progreso y empezar desde la Oleada 1?")) {
                borrarPartida();
                location.reload();
            }
        });
    }

    return {
        cambiarVista,
        actualizarBotonRayoUI,
        sincronizarUI,
        vincularEventos
    };
})();