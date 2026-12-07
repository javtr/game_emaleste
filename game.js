(() => {
    "use strict";

    // =========================================================================
    // 1. CATÁLOGOS DE EQUIPAMIENTO (CRAFTEO POR TIERS)
    // =========================================================================
    const CATALOGO_ARMAS = [
        { id: 0, nombre: "Espada de Madera",      danoBase: 12,   velAtaque: 1.10, costoCrafteo: 0,     color: "#b08968", largo: 34, brillo: false },
        { id: 1, nombre: "Espada de Hierro",      danoBase: 45,   velAtaque: 1.25, costoCrafteo: 150,   color: "#94a3b8", largo: 40, brillo: false },
        { id: 2, nombre: "Hacha de Acero Rúnico", danoBase: 165,  velAtaque: 1.40, costoCrafteo: 950,   color: "#38bdf8", largo: 45, brillo: true },
        { id: 3, nombre: "Sable de Plasma",       danoBase: 580,  velAtaque: 1.65, costoCrafteo: 4800,  color: "#22d3ee", largo: 50, brillo: true },
        { id: 4, nombre: "Hoja del Vacío",        danoBase: 2100, velAtaque: 1.95, costoCrafteo: 22000, color: "#c084fc", largo: 56, brillo: true }
    ];

    const CATALOGO_ARMADURAS = [
        { id: 0, nombre: "Túnica de Cuero",       hpBase: 120,   defensaBase: 5,   costoCrafteo: 0,     color: "#8d6e63", escudo: false },
        { id: 1, nombre: "Cota de Malla",         hpBase: 360,   defensaBase: 18,  costoCrafteo: 120,   color: "#cbd5e1", escudo: false },
        { id: 2, nombre: "Armadura de Placas",    hpBase: 1100,  defensaBase: 52,  costoCrafteo: 800,   color: "#60a5fa", escudo: true },
        { id: 3, nombre: "Exoesqueleto Titán",    hpBase: 3500,  defensaBase: 140, costoCrafteo: 4200,  color: "#fbbf24", escudo: true },
        { id: 4, nombre: "Égida Estelar",         hpBase: 11500, defensaBase: 340, costoCrafteo: 19500, color: "#f472b6", escudo: true }
    ];

    const STORAGE_KEY = "bastion_incremental_save_v4";
    const LEGACY_STORAGE_KEYS = ["bastion_incremental_save_v3", "bastion_incremental_save_v2"];

    const RAYO_COOLDOWN_SEGUNDOS = 5.0;
    const RAYO_RADIO_IMPACTO = 95;

    // =========================================================================
    // 2. ESTADO GLOBAL DEL JUEGO
    // =========================================================================
    const GameState = {
        vistaActual: "COMBATE",       // "COMBATE" | "PREPARACION"
        panelPreparacionAbierto: null, // null | "IZQUIERDA" | "DERECHA"
        monedas: 0,
        oleadaActual: 1,
        autoAvanzar: true,
        estadoOleada: "COMBATE",      // "COMBATE" | "PREPARACION" | "RECUPERACION"
        ultimoMensajeOleada: "¡Oleada completada!",
        temporizadorEstado: 0,
        tiempoGlobal: 0,
        ultimoGuardado: 0,
        flashPantallaRayo: 0,

        heroe: {
            x: 480,
            y: 435,
            hpActual: 120,
            hpMax: 120,
            dano: 12,
            defensa: 5,
            velAtaque: 1.1,
            velMovimiento: 8,
            probCritico: 0.05,
            bonusMonedas: 1.0,
            cooldownAtaque: 0,
            animacionGolpe: 0,
            flashDano: 0,

            armaTier: 0,
            armaNivel: 1,
            armaduraTier: 0,
            armaduraNivel: 1,
            botasNivel: 1,
            amuletoNivel: 1,

            rayoNivel: 1,
            rayoDano: 45,
            rayoCooldownMax: RAYO_COOLDOWN_SEGUNDOS,
            rayoCooldownActual: 0
        },

        colaSpawnEnemigos: [],
        temporizadorSpawn: 0,
        totalEnemigosOleada: 0,
        enemigosDerrotadosOleada: 0,
        enemigosActivos: [],
        particulas: [],
        particulasPreview: [],
        textosFlotantes: [],
        cortesVisuales: [],
        rayosVisuales: []
    };

    // Referencias Canvas
    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");

    const previewCanvas = document.getElementById("heroPreviewCanvas");
    const previewCtx = previewCanvas.getContext("2d");

    // Referencias DOM
    const UI = {
        vistaCombate: document.getElementById("vista-combate"),
        vistaPreparacion: document.getElementById("vista-preparacion"),
        overlayPreparacion: document.getElementById("overlay-preparacion"),
        resumenOleada: document.getElementById("ui-resumen-oleada"),
        btnIrPreparacion: document.getElementById("btn-ir-preparacion"),
        btnIniciarOleada: document.getElementById("btn-iniciar-oleada"),

        // Botones y paneles laterales de Preparación
        btnToggleIzq: document.getElementById("btn-toggle-izq"),
        btnToggleDer: document.getElementById("btn-toggle-der"),
        panelMejorasIzq: document.getElementById("panel-mejoras-izq"),
        panelMejorasDer: document.getElementById("panel-mejoras-der"),
        btnCerrarIzq: document.getElementById("btn-cerrar-izq"),
        btnCerrarDer: document.getElementById("btn-cerrar-der"),

        // Poder activo en combate
        btnUsarRayo: document.getElementById("btn-usar-rayo"),
        rayoProgreso: document.getElementById("ui-rayo-progreso"),
        rayoEstado: document.getElementById("ui-rayo-estado"),

        // HUD superior
        monedas: document.getElementById("ui-monedas"),
        oleada: document.getElementById("ui-oleada"),
        estadoOleada: document.getElementById("ui-estado-oleada"),
        statsAtk: document.getElementById("ui-stats-atk"),
        statsDef: document.getElementById("ui-stats-def"),
        statsExtra: document.getElementById("ui-stats-extra"),
        chkAutoAvanzar: document.getElementById("chk-auto-avanzar"),
        btnReiniciar: document.getElementById("btn-reiniciar"),

        // Arma
        armaTier: document.getElementById("ui-arma-tier"),
        armaNombre: document.getElementById("ui-arma-nombre"),
        armaSwatch: document.getElementById("ui-arma-swatch"),
        armaDetalle: document.getElementById("ui-arma-detalle"),
        btnMejorarArma: document.getElementById("btn-mejorar-arma"),
        costoMejoraArma: document.getElementById("ui-costo-mejora-arma"),
        btnCraftearArma: document.getElementById("btn-craftear-arma"),
        tituloCraftArma: document.getElementById("ui-titulo-craft-arma"),
        costoCraftArma: document.getElementById("ui-costo-craft-arma"),

        // Armadura
        armaduraTier: document.getElementById("ui-armadura-tier"),
        armaduraNombre: document.getElementById("ui-armadura-nombre"),
        armaduraSwatch: document.getElementById("ui-armadura-swatch"),
        armaduraDetalle: document.getElementById("ui-armadura-detalle"),
        btnMejorarArmadura: document.getElementById("btn-mejorar-armadura"),
        costoMejoraArmadura: document.getElementById("ui-costo-mejora-armadura"),
        btnCraftearArmadura: document.getElementById("btn-craftear-armadura"),
        tituloCraftArmadura: document.getElementById("ui-titulo-craft-armadura"),
        costoCraftArmadura: document.getElementById("ui-costo-craft-armadura"),

        // Botas
        botasNombre: document.getElementById("ui-botas-nombre"),
        botasDetalle: document.getElementById("ui-botas-detalle"),
        btnMejorarBotas: document.getElementById("btn-mejorar-botas"),
        costoMejoraBotas: document.getElementById("ui-costo-mejora-botas"),

        // Amuleto
        amuletoNombre: document.getElementById("ui-amuleto-nombre"),
        amuletoDetalle: document.getElementById("ui-amuleto-detalle"),
        btnMejorarAmuleto: document.getElementById("btn-mejorar-amuleto"),
        costoMejoraAmuleto: document.getElementById("ui-costo-mejora-amuleto"),

        // Mejora de Poder Rayo
        rayoNombre: document.getElementById("ui-rayo-nombre"),
        rayoDetalle: document.getElementById("ui-rayo-detalle"),
        btnMejorarRayo: document.getElementById("btn-mejorar-rayo"),
        costoMejoraRayo: document.getElementById("ui-costo-mejora-rayo")
    };

    // =========================================================================
    // 3. GESTIÓN DE VISTAS Y PANELES LATERALES DE PREPARACIÓN
    // =========================================================================
    function alternarPanelPreparacion(lado) {
        if (GameState.panelPreparacionAbierto === lado) {
            GameState.panelPreparacionAbierto = null;
        } else {
            GameState.panelPreparacionAbierto = lado;
        }
        actualizarVisibilidadPanelesPreparacion();
    }

    function actualizarVisibilidadPanelesPreparacion() {
        const abierto = GameState.panelPreparacionAbierto;

        UI.panelMejorasIzq.classList.toggle("hidden", abierto !== "IZQUIERDA");
        UI.panelMejorasDer.classList.toggle("hidden", abierto !== "DERECHA");

        UI.btnToggleIzq.classList.toggle("active", abierto === "IZQUIERDA");
        UI.btnToggleDer.classList.toggle("active", abierto === "DERECHA");
    }

    function cambiarVista(nuevaVista) {
        GameState.vistaActual = nuevaVista;

        if (nuevaVista === "COMBATE") {
            UI.vistaCombate.classList.remove("hidden");
            UI.vistaPreparacion.classList.add("hidden");
        } else {
            GameState.panelPreparacionAbierto = null;
            actualizarVisibilidadPanelesPreparacion();
            UI.vistaCombate.classList.add("hidden");
            UI.vistaPreparacion.classList.remove("hidden");
        }

        sincronizarUI();
    }

    // =========================================================================
    // 4. FORMATEO Y CÁLCULOS ECONÓMICOS / ESTADÍSTICAS
    // =========================================================================
    function formatearNumero(num) {
        if (num < 1000) return Math.floor(num).toString();
        const sufijos = ["", "K", "M", "B", "T"];
        const tier = Math.floor(Math.log10(num) / 3);
        if (tier >= sufijos.length) return num.toExponential(2);
        const escala = Math.pow(10, tier * 3);
        const escalado = num / escala;
        return escalado.toFixed(escalado < 10 ? 2 : 1) + sufijos[tier];
    }

    function calcularCostoMejoraArma() {
        const h = GameState.heroe;
        return Math.floor(15 * Math.pow(1.35, h.armaNivel - 1) * Math.pow(2.6, h.armaTier));
    }

    function calcularCostoMejoraArmadura() {
        const h = GameState.heroe;
        return Math.floor(15 * Math.pow(1.35, h.armaduraNivel - 1) * Math.pow(2.6, h.armaduraTier));
    }

    function calcularCostoMejoraBotas() {
        return Math.floor(20 * Math.pow(1.42, GameState.heroe.botasNivel - 1));
    }

    function calcularCostoMejoraAmuleto() {
        return Math.floor(25 * Math.pow(1.45, GameState.heroe.amuletoNivel - 1));
    }

    function calcularCostoMejoraRayo() {
        return Math.floor(25 * Math.pow(1.44, GameState.heroe.rayoNivel - 1));
    }

    function recalcularEstadisticasHeroe(curarCompleto = false) {
        const h = GameState.heroe;
        const arma = CATALOGO_ARMAS[h.armaTier];
        const armadura = CATALOGO_ARMADURAS[h.armaduraTier];

        h.dano = arma.danoBase * (1 + 0.25 * (h.armaNivel - 1));

        const bonusVelBotas = 1 + 0.04 * (h.botasNivel - 1);
        h.velAtaque = arma.velAtaque * bonusVelBotas;
        h.velMovimiento = 8 + (h.botasNivel - 1) * 0.6;

        h.probCritico = Math.min(0.65, 0.05 + 0.03 * (h.amuletoNivel - 1));
        h.bonusMonedas = 1 + 0.08 * (h.amuletoNivel - 1);

        h.rayoDano = 45 * Math.pow(1.38, h.rayoNivel - 1);

        const proporcionHp = h.hpMax > 0 ? (h.hpActual / h.hpMax) : 1;
        h.hpMax = armadura.hpBase * (1 + 0.25 * (h.armaduraNivel - 1));
        h.defensa = armadura.defensaBase * (1 + 0.20 * (h.armaduraNivel - 1));

        if (curarCompleto) {
            h.hpActual = h.hpMax;
        } else {
            h.hpActual = Math.min(h.hpMax, Math.max(1, h.hpMax * proporcionHp));
        }
    }

    // =========================================================================
    // 5. GENERACIÓN DE OLEADAS Y LÓGICA DE COMBATE
    // =========================================================================
    function prepararOleada(numeroOleada) {
        const cantidad = 3 + Math.floor(numeroOleada * 1.25);
        GameState.colaSpawnEnemigos = [];
        GameState.enemigosActivos = [];
        GameState.totalEnemigosOleada = cantidad;
        GameState.enemigosDerrotadosOleada = 0;
        GameState.temporizadorSpawn = 0.2;

        const carrilesX = [310, 395, 480, 565, 650];

        for (let i = 1; i <= cantidad; i++) {
            const esJefe = (numeroOleada % 5 === 0) && (i === cantidad);
            const esTanque = !esJefe && (numeroOleada >= 3) && (i % 3 === 0);

            let multHp = 1.0;
            let multDano = 1.0;
            let multMonedas = 1.0;
            let velocidad = 80;
            let radio = 18;
            let color = "#f97316";
            let tipo = "normal";

            if (esJefe) {
                multHp = 3.6;
                multDano = 1.55;
                multMonedas = 4.0;
                velocidad = 48;
                radio = 32;
                color = "#ef4444";
                tipo = "jefe";
            } else if (esTanque) {
                multHp = 1.85;
                multDano = 1.2;
                multMonedas = 1.75;
                velocidad = 62;
                radio = 24;
                color = "#a855f7";
                tipo = "tanque";
            }

            const hpMax = 30 * Math.pow(1.18, numeroOleada - 1) * multHp;
            const dano = 6 * Math.pow(1.12, numeroOleada - 1) * multDano;
            const recompensaMonedas = Math.max(5, Math.floor(12 * Math.pow(1.15, numeroOleada - 1) * multMonedas));

            const carrilAleatorio = carrilesX[Math.floor(Math.random() * carrilesX.length)];

            GameState.colaSpawnEnemigos.push({
                x: esJefe ? canvas.width / 2 : carrilAleatorio,
                y: -35,
                radio,
                hpMax,
                hpActual: hpMax,
                dano,
                velocidad,
                recompensaMonedas,
                cooldownAtaque: 0.35,
                flashImpacto: 0,
                color,
                tipo,
                faseAnim: Math.random() * Math.PI * 2
            });
        }
    }

    function iniciarSiguienteOleadaDesdePreparacion() {
        recalcularEstadisticasHeroe(true);
        prepararOleada(GameState.oleadaActual);
        GameState.estadoOleada = "COMBATE";
        cambiarVista("COMBATE");
    }

    function actualizarLogica(dt) {
        GameState.tiempoGlobal += dt;
        const h = GameState.heroe;

        if (h.animacionGolpe > 0) h.animacionGolpe = Math.max(0, h.animacionGolpe - dt);
        if (h.flashDano > 0) h.flashDano = Math.max(0, h.flashDano - dt);
        if (GameState.flashPantallaRayo > 0) GameState.flashPantallaRayo = Math.max(0, GameState.flashPantallaRayo - dt);

        if (h.rayoCooldownActual > 0) {
            h.rayoCooldownActual = Math.max(0, h.rayoCooldownActual - dt);
        }
        actualizarBotonRayoUI();

        if (GameState.tiempoGlobal - GameState.ultimoGuardado >= 10) {
            guardarPartida();
            GameState.ultimoGuardado = GameState.tiempoGlobal;
        }

        actualizarParticulasPreview(dt);

        if (GameState.estadoOleada === "PREPARACION") {
            const centroX = canvas.width / 2;
            h.x += (centroX - h.x) * Math.min(1, dt * 6);
            actualizarEfectosVisuales(dt);
            return;
        }

        if (GameState.estadoOleada === "RECUPERACION") {
            GameState.temporizadorEstado -= dt;
            if (GameState.temporizadorEstado <= 0) {
                GameState.oleadaActual = Math.max(1, GameState.oleadaActual - 1);
                GameState.ultimoMensajeOleada = `Retirada táctica · Regresas a Oleada ${GameState.oleadaActual}`;
                recalcularEstadisticasHeroe(true);
                GameState.estadoOleada = "PREPARACION";
                guardarPartida();
                sincronizarUI();
            }
            actualizarEfectosVisuales(dt);
            return;
        }

        if (GameState.colaSpawnEnemigos.length > 0) {
            GameState.temporizadorSpawn -= dt;
            if (GameState.temporizadorSpawn <= 0) {
                const siguiente = GameState.colaSpawnEnemigos.shift();
                GameState.enemigosActivos.push(siguiente);
                GameState.temporizadorSpawn = 0.72;
            }
        }

        const lineaInferiorY = 375;

        for (let i = 0; i < GameState.enemigosActivos.length; i++) {
            const enemigo = GameState.enemigosActivos[i];
            enemigo.faseAnim += dt * 7;
            if (enemigo.flashImpacto > 0) enemigo.flashImpacto = Math.max(0, enemigo.flashImpacto - dt);

            const dx = h.x - enemigo.x;
            const dy = h.y - enemigo.y;
            const distAlHeroe = Math.hypot(dx, dy);
            const rangoContactoMelee = 26 + enemigo.radio;

            if (enemigo.y < lineaInferiorY) {
                enemigo.y += enemigo.velocidad * dt;
            } else if (distAlHeroe > rangoContactoMelee) {
                const dirX = dx / distAlHeroe;
                const dirY = dy / distAlHeroe;
                const velocidadPresion = enemigo.velocidad * 1.1;

                enemigo.x += dirX * velocidadPresion * dt;
                enemigo.y += dirY * velocidadPresion * dt;
            } else {
                enemigo.cooldownAtaque -= dt;
                if (enemigo.cooldownAtaque <= 0) {
                    aplicarDanoAHeroe(enemigo.dano);
                    enemigo.cooldownAtaque = 1.25;
                    if (GameState.estadoOleada === "RECUPERACION") return;
                }
            }

            for (let j = i + 1; j < GameState.enemigosActivos.length; j++) {
                const otro = GameState.enemigosActivos[j];
                const sepX = enemigo.x - otro.x;
                const sepY = enemigo.y - otro.y;
                const distSep = Math.hypot(sepX, sepY);
                const minDist = (enemigo.radio + otro.radio) * 0.85;

                if (distSep > 0 && distSep < minDist) {
                    const empuje = ((minDist - distSep) / distSep) * 45 * dt;
                    enemigo.x += sepX * empuje;
                    enemigo.y += sepY * empuje;
                    otro.x -= sepX * empuje;
                    otro.y -= sepY * empuje;
                }
            }
        }

        if (GameState.enemigosActivos.length > 0) {
            GameState.enemigosActivos.sort((a, b) => {
                const distA = Math.hypot(h.x - a.x, h.y - a.y);
                const distB = Math.hypot(h.x - b.x, h.y - b.y);
                return distA - distB;
            });

            const objetivo = GameState.enemigosActivos[0];
            const targetX = Math.max(230, Math.min(canvas.width - 230, objetivo.x));
            h.x += (targetX - h.x) * Math.min(1, dt * h.velMovimiento);

            const distAlObjetivo = Math.hypot(h.x - objetivo.x, h.y - objetivo.y);
            const alcanceArma = 68 + objetivo.radio;

            if (distAlObjetivo <= alcanceArma) {
                h.cooldownAtaque -= dt;
                if (h.cooldownAtaque <= 0) {
                    ejecutarAtaqueHeroe(objetivo);
                    h.cooldownAtaque = 1.0 / h.velAtaque;
                    h.animacionGolpe = 0.16;
                }
            }
        }

        if (GameState.enemigosActivos.length === 0 && GameState.colaSpawnEnemigos.length === 0) {
            const oleadaSuperada = GameState.oleadaActual;
            GameState.ultimoMensajeOleada = GameState.autoAvanzar
                ? `¡Oleada ${oleadaSuperada} superada!`
                : `¡Oleada ${oleadaSuperada} completada!`;

            if (GameState.autoAvanzar) {
                GameState.oleadaActual += 1;
            }

            recalcularEstadisticasHeroe(true);
            GameState.estadoOleada = "PREPARACION";
            guardarPartida();
            sincronizarUI();
        }

        actualizarEfectosVisuales(dt);
    }

    function aplicarDanoAEnemigo(enemigo, cantidadDano, colorTexto = "#f8fafc", tamanoTexto = 14, etiquetaPrefijo = "") {
        if (enemigo.hpActual <= 0) return;

        enemigo.hpActual -= cantidadDano;
        enemigo.flashImpacto = 0.12;

        const texto = `${etiquetaPrefijo}-${formatearNumero(cantidadDano)}`;
        crearTextoFlotante(enemigo.x, enemigo.y - enemigo.radio - 14, texto, colorTexto, tamanoTexto);

        if (enemigo.hpActual <= 0) {
            const h = GameState.heroe;
            const monedasGanadas = Math.floor(enemigo.recompensaMonedas * h.bonusMonedas);
            GameState.monedas += monedasGanadas;
            GameState.enemigosDerrotadosOleada += 1;

            crearParticulas(enemigo.x, enemigo.y, enemigo.color, enemigo.tipo === "jefe" ? 24 : 11);
            crearTextoFlotante(
                enemigo.x,
                enemigo.y - enemigo.radio - 32,
                `+${formatearNumero(monedasGanadas)} Monedas`,
                "#fbbf24",
                15
            );

            const idx = GameState.enemigosActivos.indexOf(enemigo);
            if (idx !== -1) GameState.enemigosActivos.splice(idx, 1);

            sincronizarUI();
        }
    }

    function ejecutarAtaqueHeroe(enemigo) {
        const h = GameState.heroe;
        const arma = CATALOGO_ARMAS[h.armaTier];
        const esCritico = Math.random() < h.probCritico;
        const danoInfligido = esCritico ? h.dano * 2.0 : h.dano;

        GameState.cortesVisuales.push({
            x: enemigo.x,
            y: enemigo.y + enemigo.radio * 0.3,
            color: esCritico ? "#fbbf24" : arma.color,
            vida: 0.18,
            vidaMax: 0.18
        });

        crearParticulas(enemigo.x, enemigo.y, esCritico ? "#fbbf24" : arma.color, esCritico ? 9 : 5);

        aplicarDanoAEnemigo(
            enemigo,
            danoInfligido,
            esCritico ? "#fbbf24" : "#f8fafc",
            esCritico ? 16 : 14,
            esCritico ? "¡CRIT! " : ""
        );
    }

    // =========================================================================
    // 6. PODER ACTIVO: RAYO CELESTIAL (5 SEGUNDOS DE RECARGA)
    // =========================================================================
    function invocarPoderRayo() {
        const h = GameState.heroe;
        if (GameState.estadoOleada !== "COMBATE") return;
        if (h.rayoCooldownActual > 0) return;
        if (GameState.enemigosActivos.length === 0) return;

        const ordenados = [...GameState.enemigosActivos].sort((a, b) => {
            const distA = Math.hypot(h.x - a.x, h.y - a.y);
            const distB = Math.hypot(h.x - b.x, h.y - b.y);
            return distA - distB;
        });

        const objetivoPrincipal = ordenados[0];
        const impactoX = objetivoPrincipal.x;
        const impactoY = objetivoPrincipal.y;

        h.rayoCooldownActual = h.rayoCooldownMax;
        GameState.flashPantallaRayo = 0.16;

        const segmentos = [];
        const pasos = 9;
        let curX = impactoX + (Math.random() * 50 - 25);
        let curY = 0;
        segmentos.push({ x: curX, y: curY });

        for (let s = 1; s < pasos; s++) {
            const t = s / pasos;
            curX = impactoX + (Math.random() * 44 - 22) * (1 - t * 0.5);
            curY = impactoY * t;
            segmentos.push({ x: curX, y: curY });
        }
        segmentos.push({ x: impactoX, y: impactoY });

        GameState.rayosVisuales.push({
            x: impactoX,
            y: impactoY,
            segmentos,
            radioOnda: RAYO_RADIO_IMPACTO,
            vida: 0.35,
            vidaMax: 0.35
        });

        crearParticulas(impactoX, impactoY, "#fde047", 18);
        crearParticulas(impactoX, impactoY, "#38bdf8", 16);

        const objetivosEnZona = [...GameState.enemigosActivos];
        for (const enemigo of objetivosEnZona) {
            if (enemigo === objetivoPrincipal) {
                aplicarDanoAEnemigo(enemigo, h.rayoDano, "#fde047", 18, "⚡ ");
            } else {
                const dist = Math.hypot(enemigo.x - impactoX, enemigo.y - impactoY);
                if (dist <= RAYO_RADIO_IMPACTO + enemigo.radio) {
                    aplicarDanoAEnemigo(enemigo, h.rayoDano * 0.5, "#38bdf8", 14, "⚡ ");
                }
            }
        }

        actualizarBotonRayoUI();
    }

    function actualizarBotonRayoUI() {
        const h = GameState.heroe;
        const enCombate = GameState.estadoOleada === "COMBATE";
        const hayEnemigos = GameState.enemigosActivos.length > 0;
        const listo = h.rayoCooldownActual <= 0;

        if (!enCombate) {
            UI.btnUsarRayo.disabled = true;
            UI.rayoProgreso.style.width = "0%";
            UI.rayoEstado.textContent = "Fuera de combate";
            return;
        }

        if (listo) {
            UI.rayoProgreso.style.width = "100%";
            if (hayEnemigos) {
                UI.btnUsarRayo.disabled = false;
                UI.rayoEstado.textContent = `LISTO (${formatearNumero(h.rayoDano)} DMG)`;
            } else {
                UI.btnUsarRayo.disabled = true;
                UI.rayoEstado.textContent = "Esperando enemigos...";
            }
        } else {
            UI.btnUsarRayo.disabled = true;
            const pct = ((h.rayoCooldownMax - h.rayoCooldownActual) / h.rayoCooldownMax) * 100;
            UI.rayoProgreso.style.width = `${Math.max(0, Math.min(100, pct))}%`;
            UI.rayoEstado.textContent = `Recargando: ${h.rayoCooldownActual.toFixed(1)}s`;
        }
    }

    function aplicarDanoAHeroe(danoBruto) {
        const h = GameState.heroe;
        const mitigacion = 100 / (100 + h.defensa);
        const danoFinal = Math.max(1, danoBruto * mitigacion);

        h.hpActual -= danoFinal;
        h.flashDano = 0.14;

        crearTextoFlotante(h.x, h.y - 54, `-${formatearNumero(danoFinal)}`, "#ef4444", 14);

        if (h.hpActual <= 0) {
            h.hpActual = 0;
            GameState.enemigosActivos = [];
            GameState.colaSpawnEnemigos = [];
            GameState.estadoOleada = "RECUPERACION";
            GameState.temporizadorEstado = 1.4;
            crearTextoFlotante(h.x, h.y - 80, "RETIRADA TÁCTICA...", "#ef4444", 16);
            sincronizarUI();
        }
    }

    // =========================================================================
    // 7. EFECTOS VISUALES (PARTÍCULAS, RAYOS Y TEXTOS FLOTANTES)
    // =========================================================================
    function crearParticulas(x, y, color, cantidad) {
        for (let i = 0; i < cantidad; i++) {
            const angulo = Math.random() * Math.PI * 2;
            const velocidad = 45 + Math.random() * 140;
            GameState.particulas.push({
                x,
                y,
                vx: Math.cos(angulo) * velocidad,
                vy: Math.sin(angulo) * velocidad,
                radio: 2 + Math.random() * 3,
                color,
                vida: 0.35 + Math.random() * 0.25,
                vidaMax: 0.6
            });
        }
    }

    function crearParticulasPreview(color, cantidad = 18) {
        const cx = previewCanvas.width / 2;
        const cy = previewCanvas.height / 2 + 8;
        for (let i = 0; i < cantidad; i++) {
            const angulo = Math.random() * Math.PI * 2;
            const velocidad = 40 + Math.random() * 110;
            GameState.particulasPreview.push({
                x: cx,
                y: cy,
                vx: Math.cos(angulo) * velocidad,
                vy: Math.sin(angulo) * velocidad - 20,
                radio: 2.5 + Math.random() * 3,
                color,
                vida: 0.45 + Math.random() * 0.3,
                vidaMax: 0.75
            });
        }
    }

    function crearTextoFlotante(x, y, texto, color, tamano = 14) {
        GameState.textosFlotantes.push({
            x: x + (Math.random() * 18 - 9),
            y,
            texto,
            color,
            tamano,
            vida: 0.9,
            vidaMax: 0.9
        });
    }

    function actualizarEfectosVisuales(dt) {
        for (let i = GameState.particulas.length - 1; i >= 0; i--) {
            const p = GameState.particulas[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 0.96;
            p.vy *= 0.96;
            p.vida -= dt;
            if (p.vida <= 0) GameState.particulas.splice(i, 1);
        }

        for (let i = GameState.textosFlotantes.length - 1; i >= 0; i--) {
            const t = GameState.textosFlotantes[i];
            t.y -= 34 * dt;
            t.vida -= dt;
            if (t.vida <= 0) GameState.textosFlotantes.splice(i, 1);
        }

        for (let i = GameState.cortesVisuales.length - 1; i >= 0; i--) {
            const c = GameState.cortesVisuales[i];
            c.vida -= dt;
            if (c.vida <= 0) GameState.cortesVisuales.splice(i, 1);
        }

        for (let i = GameState.rayosVisuales.length - 1; i >= 0; i--) {
            const r = GameState.rayosVisuales[i];
            r.vida -= dt;
            if (r.vida <= 0) GameState.rayosVisuales.splice(i, 1);
        }
    }

    function actualizarParticulasPreview(dt) {
        for (let i = GameState.particulasPreview.length - 1; i >= 0; i--) {
            const p = GameState.particulasPreview[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 0.95;
            p.vy *= 0.95;
            p.vida -= dt;
            if (p.vida <= 0) GameState.particulasPreview.splice(i, 1);
        }
    }

    // =========================================================================
    // 8. RENDERIZADO DE MODELO DEL HÉROE (REUTILIZABLE EN ARENA Y PREPARACIÓN)
    // =========================================================================
    function dibujarModeloHeroe(targetCtx, hx, hy, escala = 1, mostrarBarraVida = true) {
        const h = GameState.heroe;
        const arma = CATALOGO_ARMAS[h.armaTier];
        const armadura = CATALOGO_ARMADURAS[h.armaduraTier];

        targetCtx.save();
        targetCtx.translate(hx, hy);
        targetCtx.scale(escala, escala);

        targetCtx.fillStyle = "rgba(0, 0, 0, 0.5)";
        targetCtx.beginPath();
        targetCtx.ellipse(0, 26, 25, 7, 0, 0, Math.PI * 2);
        targetCtx.fill();

        if (armadura.escudo) {
            targetCtx.strokeStyle = armadura.color;
            targetCtx.globalAlpha = 0.28 + Math.sin(GameState.tiempoGlobal * 3) * 0.1;
            targetCtx.lineWidth = 2;
            targetCtx.beginPath();
            targetCtx.arc(0, 0, 40, 0, Math.PI * 2);
            targetCtx.stroke();
            targetCtx.globalAlpha = 1;
        }

        const colorBotas = h.botasNivel >= 5 ? "#22d3ee" : (h.botasNivel >= 2 ? "#38bdf8" : "#475569");
        targetCtx.fillStyle = colorBotas;
        targetCtx.fillRect(-15, 16, 11, 8);
        targetCtx.fillRect(4, 16, 11, 8);

        targetCtx.fillStyle = h.flashDano > 0 ? "#ef4444" : armadura.color;
        targetCtx.beginPath();
        targetCtx.roundRect(-20, -14, 40, 32, 8);
        targetCtx.fill();
        targetCtx.strokeStyle = "#0f172a";
        targetCtx.lineWidth = 2;
        targetCtx.stroke();

        if (h.amuletoNivel >= 1) {
            targetCtx.fillStyle = h.amuletoNivel >= 4 ? "#fbbf24" : "#f59e0b";
            targetCtx.beginPath();
            targetCtx.arc(0, 2, 4 + Math.min(3, h.amuletoNivel * 0.4), 0, Math.PI * 2);
            targetCtx.fill();
        }

        if (h.armaduraTier >= 1) {
            targetCtx.fillStyle = "#1e293b";
            targetCtx.fillRect(-23, -12, 9, 14);
            targetCtx.fillRect(14, -12, 9, 14);
        }

        targetCtx.fillStyle = h.flashDano > 0 ? "#fca5a5" : "#e2e8f0";
        targetCtx.beginPath();
        targetCtx.arc(0, -16, 13, 0, Math.PI * 2);
        targetCtx.fill();
        targetCtx.stroke();

        targetCtx.fillStyle = "#0ea5e9";
        targetCtx.fillRect(-6, -24, 12, 4);

        targetCtx.save();
        targetCtx.translate(18, -6);
        const anguloArma = h.animacionGolpe > 0 ? -0.55 : 0.15;
        targetCtx.rotate(anguloArma);

        if (arma.brillo) {
            targetCtx.shadowColor = arma.color;
            targetCtx.shadowBlur = 12;
        }

        targetCtx.fillStyle = arma.color;
        targetCtx.fillRect(-3, -arma.largo, 6, arma.largo);

        targetCtx.shadowBlur = 0;
        targetCtx.fillStyle = "#475569";
        targetCtx.fillRect(-7, -5, 14, 4);
        targetCtx.restore();

        targetCtx.restore();

        if (mostrarBarraVida) {
            dibujarBarraVida(targetCtx, hx, hy + 38, 64, 7, h.hpActual, h.hpMax, "#10b981");
        }
    }

    // =========================================================================
    // 9. RENDERIZADO DE VISTA 1 (ARENA) Y VISTA 2 (PREPARACIÓN)
    // =========================================================================
    function renderizarArenaCombate() {
        const w = canvas.width;
        const h = canvas.height;
        const zonaBastionY = 375;

        const gradArena = ctx.createLinearGradient(0, 0, 0, h);
        gradArena.addColorStop(0, "#0b0d13");
        gradArena.addColorStop(0.75, "#131722");
        gradArena.addColorStop(1, "#181d2b");
        ctx.fillStyle = gradArena;
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = "rgba(148, 163, 184, 0.05)";
        ctx.lineWidth = 1;
        for (let gx = 0; gx < w; gx += 48) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, h);
            ctx.stroke();
        }
        for (let gy = 0; gy < h; gy += 48) {
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(w, gy);
            ctx.stroke();
        }

        ctx.fillStyle = "rgba(255, 255, 255, 0.015)";
        [310, 395, 480, 565, 650].forEach(cx => {
            ctx.fillRect(cx - 22, 0, 44, zonaBastionY);
        });

        ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
        ctx.fillRect(0, zonaBastionY, w, h - zonaBastionY);

        ctx.save();
        ctx.setLineDash([8, 6]);
        ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(160, zonaBastionY);
        ctx.lineTo(w - 160, zonaBastionY);
        ctx.stroke();
        ctx.restore();

        dibujarProgresoOleada(w);

        const enemigosOrdenados = [...GameState.enemigosActivos].sort((a, b) => a.y - b.y);
        for (const enemigo of enemigosOrdenados) {
            dibujarEnemigo(enemigo);
        }

        const heroe = GameState.heroe;
        const respiracion = Math.sin(GameState.tiempoGlobal * 4) * 1.5;
        const lungeY = heroe.animacionGolpe > 0 ? -Math.sin((heroe.animacionGolpe / 0.16) * Math.PI) * 24 : 0;
        dibujarModeloHeroe(ctx, heroe.x, heroe.y + lungeY + respiracion, 1.0, true);

        for (const c of GameState.cortesVisuales) {
            const alpha = c.vida / c.vidaMax;
            ctx.save();
            ctx.strokeStyle = c.color;
            ctx.globalAlpha = alpha;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(c.x, c.y + 14, 36, -Math.PI * 0.85, -Math.PI * 0.15);
            ctx.stroke();
            ctx.restore();
        }

        for (const r of GameState.rayosVisuales) {
            const alpha = r.vida / r.vidaMax;
            ctx.save();

            const radioActual = r.radioOnda * (1 - alpha * 0.45);
            ctx.strokeStyle = "#38bdf8";
            ctx.globalAlpha = alpha * 0.8;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(r.x, r.y, radioActual, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = "#38bdf8";
            ctx.shadowColor = "#38bdf8";
            ctx.shadowBlur = 18;
            ctx.globalAlpha = alpha;
            ctx.lineWidth = 9 * alpha;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.beginPath();
            r.segmentos.forEach((pt, idx) => {
                if (idx === 0) ctx.moveTo(pt.x, pt.y);
                else ctx.lineTo(pt.x, pt.y);
            });
            ctx.stroke();

            ctx.strokeStyle = "#fef9c3";
            ctx.shadowColor = "#fde047";
            ctx.shadowBlur = 12;
            ctx.lineWidth = 3.5 * alpha;
            ctx.stroke();

            ctx.restore();
        }

        for (const p of GameState.particulas) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.vida / p.vidaMax);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radio, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        for (const t of GameState.textosFlotantes) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, (t.vida / t.vidaMax) * 1.4);
            ctx.font = `bold ${t.tamano}px 'Segoe UI', sans-serif`;
            ctx.textAlign = "center";
            ctx.fillStyle = "#000000";
            ctx.fillText(t.texto, t.x + 1, t.y + 1);
            ctx.fillStyle = t.color;
            ctx.fillText(t.texto, t.x, t.y);
            ctx.restore();
        }

        if (GameState.flashPantallaRayo > 0) {
            ctx.save();
            ctx.fillStyle = `rgba(186, 230, 253, ${GameState.flashPantallaRayo * 1.4})`;
            ctx.fillRect(0, 0, w, h);
            ctx.restore();
        }
    }

    function renderizarPreviewHeroe() {
        const w = previewCanvas.width;
        const h = previewCanvas.height;

        previewCtx.clearRect(0, 0, w, h);

        const grad = previewCtx.createRadialGradient(w / 2, h / 2 + 8, 10, w / 2, h / 2 + 8, 100);
        grad.addColorStop(0, "rgba(56, 189, 248, 0.18)");
        grad.addColorStop(1, "rgba(11, 13, 19, 0)");
        previewCtx.fillStyle = grad;
        previewCtx.fillRect(0, 0, w, h);

        previewCtx.strokeStyle = "rgba(56, 189, 248, 0.35)";
        previewCtx.lineWidth = 2;
        previewCtx.beginPath();
        previewCtx.ellipse(w / 2, h / 2 + 46, 56, 15, 0, 0, Math.PI * 2);
        previewCtx.stroke();

        const respiracion = Math.sin(GameState.tiempoGlobal * 3.5) * 2.2;
        dibujarModeloHeroe(previewCtx, w / 2, h / 2 + 8 + respiracion, 1.55, false);

        for (const p of GameState.particulasPreview) {
            previewCtx.save();
            previewCtx.globalAlpha = Math.max(0, p.vida / p.vidaMax);
            previewCtx.fillStyle = p.color;
            previewCtx.beginPath();
            previewCtx.arc(p.x, p.y, p.radio, 0, Math.PI * 2);
            previewCtx.fill();
            previewCtx.restore();
        }
    }

    function dibujarProgresoOleada(canvasWidth) {
        const barW = 280;
        const barH = 8;
        const x = (canvasWidth - barW) / 2;
        const y = 14;
        const progreso = GameState.totalEnemigosOleada > 0
            ? (GameState.enemigosDerrotadosOleada / GameState.totalEnemigosOleada)
            : 0;

        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.fillRect(x, y, barW, barH);

        ctx.fillStyle = (GameState.oleadaActual % 5 === 0) ? "#ef4444" : "#38bdf8";
        ctx.fillRect(x, y, barW * progreso, barH);

        ctx.strokeStyle = "#334155";
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, barW, barH);

        ctx.fillStyle = "#94a3b8";
        ctx.font = "600 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        const etiquetaJefe = (GameState.oleadaActual % 5 === 0) ? " · OLEADA DE JEFE" : "";
        ctx.fillText(
            `Oleada ${GameState.oleadaActual} — Derrotados: ${GameState.enemigosDerrotadosOleada} / ${GameState.totalEnemigosOleada}${etiquetaJefe}`,
            canvasWidth / 2,
            y + 22
        );
    }

    function dibujarEnemigo(enemigo) {
        const balanceoX = Math.sin(enemigo.faseAnim) * 2.2;
        const ex = enemigo.x + balanceoX;
        const ey = enemigo.y;
        const r = enemigo.radio;

        ctx.save();

        ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
        ctx.beginPath();
        ctx.ellipse(ex, ey + r * 0.85, r * 0.85, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = enemigo.flashImpacto > 0 ? "#ffffff" : enemigo.color;
        ctx.beginPath();
        if (enemigo.tipo === "tanque") {
            ctx.roundRect(ex - r, ey - r, r * 2, r * 2, 6);
        } else {
            ctx.arc(ex, ey, r, 0, Math.PI * 2);
        }
        ctx.fill();

        ctx.strokeStyle = "#090d16";
        ctx.lineWidth = 2;
        ctx.stroke();

        if (enemigo.tipo === "jefe") {
            ctx.fillStyle = "#fbbf24";
            ctx.beginPath();
            ctx.moveTo(ex - 14, ey - r);
            ctx.lineTo(ex - 8, ey - r - 12);
            ctx.lineTo(ex, ey - r - 4);
            ctx.lineTo(ex + 8, ey - r - 12);
            ctx.lineTo(ex + 14, ey - r);
            ctx.closePath();
            ctx.fill();
        }

        ctx.fillStyle = enemigo.flashImpacto > 0 ? "#0f172a" : "#fef08a";
        ctx.fillRect(ex - r * 0.42, ey + r * 0.2, 5, 4);
        ctx.fillRect(ex + r * 0.15, ey + r * 0.2, 5, 4);

        const anchoBarra = Math.max(34, r * 1.9);
        dibujarBarraVida(ctx, ex, ey - r - 11, anchoBarra, 5, enemigo.hpActual, enemigo.hpMax, "#ef4444");

        ctx.restore();
    }

    function dibujarBarraVida(targetCtx, cx, y, ancho, alto, actual, max, colorRelleno) {
        const x = cx - ancho / 2;
        const pct = Math.max(0, Math.min(1, actual / max));

        targetCtx.fillStyle = "rgba(15, 23, 42, 0.85)";
        targetCtx.fillRect(x, y, ancho, alto);

        targetCtx.fillStyle = colorRelleno;
        targetCtx.fillRect(x, y, ancho * pct, alto);

        targetCtx.strokeStyle = "rgba(255, 255, 255, 0.2)";
        targetCtx.lineWidth = 1;
        targetCtx.strokeRect(x, y, ancho, alto);
    }

    // =========================================================================
    // 10. INTERFAZ DOM Y ACCIONES DEL JUGADOR
    // =========================================================================
    function sincronizarUI() {
        const h = GameState.heroe;
        const armaActual = CATALOGO_ARMAS[h.armaTier];
        const armaduraActual = CATALOGO_ARMADURAS[h.armaduraTier];

        UI.monedas.textContent = formatearNumero(GameState.monedas);
        UI.oleada.textContent = GameState.oleadaActual;

        if (GameState.estadoOleada === "COMBATE") {
            UI.estadoOleada.textContent = "En combate";
            UI.estadoOleada.className = "badge badge-combat";
            UI.overlayPreparacion.classList.add("hidden");
        } else if (GameState.estadoOleada === "PREPARACION") {
            UI.estadoOleada.textContent = "Preparación";
            UI.estadoOleada.className = "badge badge-prep";
            UI.resumenOleada.textContent = GameState.ultimoMensajeOleada;
            UI.overlayPreparacion.classList.remove("hidden");
        } else {
            UI.estadoOleada.textContent = "Recuperando...";
            UI.estadoOleada.className = "badge badge-recovery";
            UI.overlayPreparacion.classList.add("hidden");
        }

        const reduccionPct = Math.round((1 - (100 / (100 + h.defensa))) * 100);
        const critPct = Math.round(h.probCritico * 100);
        const bonusMonedasPct = Math.round((h.bonusMonedas - 1) * 100);

        UI.statsAtk.textContent = `${formatearNumero(h.dano)} DMG · ${h.velAtaque.toFixed(2)}/s`;
        UI.statsDef.textContent = `${formatearNumero(h.hpMax)} HP · ${reduccionPct}% Red.`;
        UI.statsExtra.textContent = `${critPct}% Crit · +${bonusMonedasPct}% Mon.`;

        UI.btnIniciarOleada.textContent = `▶ Iniciar Oleada ${GameState.oleadaActual}`;

        // Panel Izquierdo: Arma
        UI.armaTier.textContent = `TIER ${h.armaTier + 1}`;
        UI.armaNombre.textContent = `${armaActual.nombre} +${h.armaNivel}`;
        UI.armaSwatch.style.backgroundColor = armaActual.color;
        UI.armaDetalle.textContent = `Daño total: ${formatearNumero(h.dano)} | Base Vel: ${armaActual.velAtaque.toFixed(2)}/s`;

        const costoMejoraArma = calcularCostoMejoraArma();
        const puedeMejorarArma = GameState.monedas >= costoMejoraArma;
        UI.costoMejoraArma.textContent = `${formatearNumero(costoMejoraArma)} Monedas`;
        UI.btnMejorarArma.disabled = !puedeMejorarArma;

        const siguienteArma = CATALOGO_ARMAS[h.armaTier + 1];
        let puedeCraftearArma = false;
        if (siguienteArma) {
            puedeCraftearArma = GameState.monedas >= siguienteArma.costoCrafteo;
            UI.tituloCraftArma.textContent = `Forjar ${siguienteArma.nombre}`;
            UI.costoCraftArma.textContent = `${formatearNumero(siguienteArma.costoCrafteo)} Monedas`;
            UI.btnCraftearArma.disabled = !puedeCraftearArma;
        } else {
            UI.tituloCraftArma.textContent = "Tier Máximo Alcanzado";
            UI.costoCraftArma.textContent = "MAX";
            UI.btnCraftearArma.disabled = true;
        }

        // Panel Izquierdo: Botas
        const bonusVelPct = (h.botasNivel - 1) * 4;
        const bonusMovPct = (h.botasNivel - 1) * 8;
        UI.botasNombre.textContent = `Botas de Explorador Nv. ${h.botasNivel}`;
        UI.botasDetalle.textContent = `Vel. Ataque: +${bonusVelPct}% | Agilidad: +${bonusMovPct}%`;
        const costoBotas = calcularCostoMejoraBotas();
        const puedeMejorarBotas = GameState.monedas >= costoBotas;
        UI.costoMejoraBotas.textContent = `${formatearNumero(costoBotas)} Monedas`;
        UI.btnMejorarBotas.disabled = !puedeMejorarBotas;

        // Indicador visual en el botón izquierdo
        UI.btnToggleIzq.classList.toggle("can-afford", puedeMejorarArma || puedeCraftearArma || puedeMejorarBotas);

        // Panel Derecho: Armadura
        UI.armaduraTier.textContent = `TIER ${h.armaduraTier + 1}`;
        UI.armaduraNombre.textContent = `${armaduraActual.nombre} +${h.armaduraNivel}`;
        UI.armaduraSwatch.style.backgroundColor = armaduraActual.color;
        UI.armaduraDetalle.textContent = `Vida Máx: ${formatearNumero(h.hpMax)} | Defensa: ${formatearNumero(h.defensa)}`;

        const costoMejoraArmadura = calcularCostoMejoraArmadura();
        const puedeMejorarArmadura = GameState.monedas >= costoMejoraArmadura;
        UI.costoMejoraArmadura.textContent = `${formatearNumero(costoMejoraArmadura)} Monedas`;
        UI.btnMejorarArmadura.disabled = !puedeMejorarArmadura;

        const siguienteArmadura = CATALOGO_ARMADURAS[h.armaduraTier + 1];
        let puedeCraftearArmadura = false;
        if (siguienteArmadura) {
            puedeCraftearArmadura = GameState.monedas >= siguienteArmadura.costoCrafteo;
            UI.tituloCraftArmadura.textContent = `Forjar ${siguienteArmadura.nombre}`;
            UI.costoCraftArmadura.textContent = `${formatearNumero(siguienteArmadura.costoCrafteo)} Monedas`;
            UI.btnCraftearArmadura.disabled = !puedeCraftearArmadura;
        } else {
            UI.tituloCraftArmadura.textContent = "Tier Máximo Alcanzado";
            UI.costoCraftArmadura.textContent = "MAX";
            UI.btnCraftearArmadura.disabled = true;
        }

        // Panel Derecho: Amuleto
        UI.amuletoNombre.textContent = `Amuleto Antiguo Nv. ${h.amuletoNivel}`;
        UI.amuletoDetalle.textContent = `Crítico (x2): ${critPct}% | Monedas: +${bonusMonedasPct}%`;
        const costoAmuleto = calcularCostoMejoraAmuleto();
        const puedeMejorarAmuleto = GameState.monedas >= costoAmuleto;
        UI.costoMejoraAmuleto.textContent = `${formatearNumero(costoAmuleto)} Monedas`;
        UI.btnMejorarAmuleto.disabled = !puedeMejorarAmuleto;

        // Indicador visual en el botón derecho
        UI.btnToggleDer.classList.toggle("can-afford", puedeMejorarArmadura || puedeCraftearArmadura || puedeMejorarAmuleto);

        // Panel Central: Rayo Celestial
        UI.rayoNombre.textContent = `Rayo Celestial Nv. ${h.rayoNivel}`;
        UI.rayoDetalle.textContent = `Impacto: ${formatearNumero(h.rayoDano)} DMG · Área: ${formatearNumero(h.rayoDano * 0.5)} DMG`;
        const costoRayo = calcularCostoMejoraRayo();
        UI.costoMejoraRayo.textContent = `${formatearNumero(costoRayo)} Monedas`;
        UI.btnMejorarRayo.disabled = GameState.monedas < costoRayo;

        actualizarBotonRayoUI();
    }

    function vincularEventos() {
        UI.btnIrPreparacion.addEventListener("click", () => {
            cambiarVista("PREPARACION");
        });

        UI.btnIniciarOleada.addEventListener("click", () => {
            iniciarSiguienteOleadaDesdePreparacion();
        });

        // Botones laterales de la vista de preparación
        UI.btnToggleIzq.addEventListener("click", () => {
            alternarPanelPreparacion("IZQUIERDA");
        });

        UI.btnToggleDer.addEventListener("click", () => {
            alternarPanelPreparacion("DERECHA");
        });

        UI.btnCerrarIzq.addEventListener("click", () => {
            GameState.panelPreparacionAbierto = null;
            actualizarVisibilidadPanelesPreparacion();
        });

        UI.btnCerrarDer.addEventListener("click", () => {
            GameState.panelPreparacionAbierto = null;
            actualizarVisibilidadPanelesPreparacion();
        });

        // Activación del poder Rayo Celestial (clic o tecla Espacio)
        UI.btnUsarRayo.addEventListener("click", () => {
            invocarPoderRayo();
        });

        window.addEventListener("keydown", (e) => {
            if (e.code === "Space" && GameState.vistaActual === "COMBATE" && GameState.estadoOleada === "COMBATE") {
                e.preventDefault();
                invocarPoderRayo();
            }
        });

        // Mejoras y Crafteo de Arma
        UI.btnMejorarArma.addEventListener("click", () => {
            const costo = calcularCostoMejoraArma();
            if (GameState.monedas >= costo) {
                GameState.monedas -= costo;
                GameState.heroe.armaNivel += 1;
                recalcularEstadisticasHeroe(false);
                crearParticulasPreview("#38bdf8", 16);
                guardarPartida();
                sincronizarUI();
            }
        });

        UI.btnCraftearArma.addEventListener("click", () => {
            const siguienteTier = GameState.heroe.armaTier + 1;
            const arma = CATALOGO_ARMAS[siguienteTier];
            if (arma && GameState.monedas >= arma.costoCrafteo) {
                GameState.monedas -= arma.costoCrafteo;
                GameState.heroe.armaTier = siguienteTier;
                GameState.heroe.armaNivel = 1;
                recalcularEstadisticasHeroe(false);
                crearParticulasPreview(arma.color, 28);
                guardarPartida();
                sincronizarUI();
            }
        });

        // Mejoras y Crafteo de Armadura
        UI.btnMejorarArmadura.addEventListener("click", () => {
            const costo = calcularCostoMejoraArmadura();
            if (GameState.monedas >= costo) {
                GameState.monedas -= costo;
                GameState.heroe.armaduraNivel += 1;
                recalcularEstadisticasHeroe(true);
                crearParticulasPreview("#10b981", 16);
                guardarPartida();
                sincronizarUI();
            }
        });

        UI.btnCraftearArmadura.addEventListener("click", () => {
            const siguienteTier = GameState.heroe.armaduraTier + 1;
            const armadura = CATALOGO_ARMADURAS[siguienteTier];
            if (armadura && GameState.monedas >= armadura.costoCrafteo) {
                GameState.monedas -= armadura.costoCrafteo;
                GameState.heroe.armaduraTier = siguienteTier;
                GameState.heroe.armaduraNivel = 1;
                recalcularEstadisticasHeroe(true);
                crearParticulasPreview(armadura.color, 28);
                guardarPartida();
                sincronizarUI();
            }
        });

        // Mejora de Botas
        UI.btnMejorarBotas.addEventListener("click", () => {
            const costo = calcularCostoMejoraBotas();
            if (GameState.monedas >= costo) {
                GameState.monedas -= costo;
                GameState.heroe.botasNivel += 1;
                recalcularEstadisticasHeroe(false);
                crearParticulasPreview("#22d3ee", 16);
                guardarPartida();
                sincronizarUI();
            }
        });

        // Mejora de Amuleto
        UI.btnMejorarAmuleto.addEventListener("click", () => {
            const costo = calcularCostoMejoraAmuleto();
            if (GameState.monedas >= costo) {
                GameState.monedas -= costo;
                GameState.heroe.amuletoNivel += 1;
                recalcularEstadisticasHeroe(false);
                crearParticulasPreview("#fbbf24", 16);
                guardarPartida();
                sincronizarUI();
            }
        });

        // Mejora de Poder: Rayo Celestial
        UI.btnMejorarRayo.addEventListener("click", () => {
            const costo = calcularCostoMejoraRayo();
            if (GameState.monedas >= costo) {
                GameState.monedas -= costo;
                GameState.heroe.rayoNivel += 1;
                recalcularEstadisticasHeroe(false);
                crearParticulasPreview("#fde047", 20);
                guardarPartida();
                sincronizarUI();
            }
        });

        UI.chkAutoAvanzar.addEventListener("change", (e) => {
            GameState.autoAvanzar = e.target.checked;
            guardarPartida();
        });

        UI.btnReiniciar.addEventListener("click", () => {
            if (confirm("¿Seguro que quieres borrar todo tu progreso y empezar desde la Oleada 1?")) {
                localStorage.removeItem(STORAGE_KEY);
                LEGACY_STORAGE_KEYS.forEach(k => localStorage.removeItem(k));
                location.reload();
            }
        });
    }

    // =========================================================================
    // 11. PERSISTENCIA EN LOCALSTORAGE Y GAME LOOP PRINCIPAL
    // =========================================================================
    function guardarPartida() {
        const datos = {
            monedas: GameState.monedas,
            oleadaActual: GameState.oleadaActual,
            autoAvanzar: GameState.autoAvanzar,
            armaTier: GameState.heroe.armaTier,
            armaNivel: GameState.heroe.armaNivel,
            armaduraTier: GameState.heroe.armaduraTier,
            armaduraNivel: GameState.heroe.armaduraNivel,
            botasNivel: GameState.heroe.botasNivel,
            amuletoNivel: GameState.heroe.amuletoNivel,
            rayoNivel: GameState.heroe.rayoNivel
        };
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(datos));
        } catch (err) {
            console.warn("No se pudo guardar en localStorage:", err);
        }
    }

    function cargarPartida() {
        try {
            let raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) {
                for (const legacyKey of LEGACY_STORAGE_KEYS) {
                    raw = localStorage.getItem(legacyKey);
                    if (raw) break;
                }
            }
            if (!raw) return;

            const datos = JSON.parse(raw);

            if (typeof datos.monedas === "number") {
                GameState.monedas = datos.monedas;
            } else if (typeof datos.oro === "number") {
                GameState.monedas = datos.oro;
            }

            if (typeof datos.oleadaActual === "number") GameState.oleadaActual = Math.max(1, datos.oleadaActual);
            if (typeof datos.autoAvanzar === "boolean") {
                GameState.autoAvanzar = datos.autoAvanzar;
                UI.chkAutoAvanzar.checked = datos.autoAvanzar;
            }
            if (typeof datos.armaTier === "number") {
                GameState.heroe.armaTier = Math.min(CATALOGO_ARMAS.length - 1, Math.max(0, datos.armaTier));
            }
            if (typeof datos.armaNivel === "number") {
                GameState.heroe.armaNivel = Math.max(1, datos.armaNivel);
            }
            if (typeof datos.armaduraTier === "number") {
                GameState.heroe.armaduraTier = Math.min(CATALOGO_ARMADURAS.length - 1, Math.max(0, datos.armaduraTier));
            }
            if (typeof datos.armaduraNivel === "number") {
                GameState.heroe.armaduraNivel = Math.max(1, datos.armaduraNivel);
            }
            if (typeof datos.botasNivel === "number") {
                GameState.heroe.botasNivel = Math.max(1, datos.botasNivel);
            }
            if (typeof datos.amuletoNivel === "number") {
                GameState.heroe.amuletoNivel = Math.max(1, datos.amuletoNivel);
            }
            if (typeof datos.rayoNivel === "number") {
                GameState.heroe.rayoNivel = Math.max(1, datos.rayoNivel);
            }
        } catch (err) {
            console.warn("Partida guardada corrupta, iniciando nueva:", err);
        }
    }

    let tiempoAnterior = performance.now();

    function buclePrincipal(tiempoActual) {
        const deltaTime = Math.min(0.1, (tiempoActual - tiempoAnterior) / 1000);
        tiempoAnterior = tiempoActual;

        actualizarLogica(deltaTime);

        if (GameState.vistaActual === "COMBATE") {
            renderizarArenaCombate();
        } else {
            renderizarPreviewHeroe();
        }

        requestAnimationFrame(buclePrincipal);
    }

    function iniciar() {
        cargarPartida();
        recalcularEstadisticasHeroe(true);

        if (GameState.oleadaActual > 1 || GameState.monedas > 0) {
            GameState.estadoOleada = "PREPARACION";
            GameState.ultimoMensajeOleada = `Partida cargada · Oleada ${GameState.oleadaActual} lista`;
        } else {
            prepararOleada(GameState.oleadaActual);
            GameState.estadoOleada = "COMBATE";
        }

        vincularEventos();
        cambiarVista("COMBATE");

        tiempoAnterior = performance.now();
        requestAnimationFrame(buclePrincipal);
    }

    iniciar();
})();