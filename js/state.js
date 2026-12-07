window.Bastion = window.Bastion || {};

window.Bastion.State = (() => {
    "use strict";

    const {
        CATALOGO_ARMAS,
        CATALOGO_ARMADURAS,
        MOBILE_BREAKPOINT,
        RAYO_COOLDOWN_SEGUNDOS,
        RAYO_COSTO_BASE,
        RAYO_COSTO_INCREMENTO,
        obtenerConfigArena
    } = window.Bastion.Config;

    const configInicial = obtenerConfigArena(window.innerWidth <= MOBILE_BREAKPOINT);

    const GameState = {
        vistaActual: "COMBATE",        // "COMBATE" | "PREPARACION"
        panelPreparacionAbierto: null, // null | "IZQUIERDA" | "DERECHA"
        arena: { ...configInicial },
        monedas: 0,
        oleadaActual: 1,
        autoAvanzar: true,
        estadoOleada: "COMBATE",       // "COMBATE" | "PREPARACION" | "RECUPERACION"
        ultimoMensajeOleada: "¡Oleada completada!",
        temporizadorEstado: 0,
        tiempoGlobal: 0,
        ultimoGuardado: 0,
        flashPantallaRayo: 0,

        heroe: {
            x: configInicial.ancho / 2,
            y: configInicial.heroeY,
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
            rayoCooldownActual: 0,
            rayoUsos: 0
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

    function ajustarDimensionesArena() {
        const esMovil = window.innerWidth <= MOBILE_BREAKPOINT;
        const nuevaConfig = obtenerConfigArena(esMovil);
        const anchoAnterior = GameState.arena.ancho;
        const altoAnterior = GameState.arena.alto;

        GameState.arena = { ...nuevaConfig };

        const canvas = document.getElementById("gameCanvas");
        if (canvas) {
            canvas.width = nuevaConfig.ancho;
            canvas.height = nuevaConfig.alto;
        }

        // Reubicar proporcionalmente héroe y enemigos si cambió la orientación/tamaño
        if (anchoAnterior > 0 && altoAnterior > 0 && (anchoAnterior !== nuevaConfig.ancho || altoAnterior !== nuevaConfig.alto)) {
            const h = GameState.heroe;
            const ratioX = h.x / anchoAnterior;
            h.x = Math.max(nuevaConfig.margenHeroe, Math.min(nuevaConfig.ancho - nuevaConfig.margenHeroe, ratioX * nuevaConfig.ancho));
            h.y = nuevaConfig.heroeY;

            for (const enemigo of GameState.enemigosActivos) {
                enemigo.x = (enemigo.x / anchoAnterior) * nuevaConfig.ancho;
                enemigo.y = (enemigo.y / altoAnterior) * nuevaConfig.alto;
            }

            for (const enemigoCola of GameState.colaSpawnEnemigos) {
                enemigoCola.x = (enemigoCola.x / anchoAnterior) * nuevaConfig.ancho;
            }
        } else {
            GameState.heroe.x = nuevaConfig.ancho / 2;
            GameState.heroe.y = nuevaConfig.heroeY;
        }
    }

    function calcularCostoMejoraArma() {
        const h = GameState.heroe;
        return Math.floor(20 * Math.pow(1.42, h.armaNivel - 1) * Math.pow(2.8, h.armaTier));
    }

    function calcularCostoMejoraArmadura() {
        const h = GameState.heroe;
        return Math.floor(20 * Math.pow(1.42, h.armaduraNivel - 1) * Math.pow(2.8, h.armaduraTier));
    }

    function calcularCostoMejoraBotas() {
        return Math.floor(28 * Math.pow(1.48, GameState.heroe.botasNivel - 1));
    }

    function calcularCostoMejoraAmuleto() {
        return Math.floor(35 * Math.pow(1.52, GameState.heroe.amuletoNivel - 1));
    }

    function calcularCostoMejoraRayo() {
        return Math.floor(30 * Math.pow(1.48, GameState.heroe.rayoNivel - 1));
    }

    function calcularCostoUsoRayo() {
        return RAYO_COSTO_BASE + (GameState.heroe.rayoUsos * RAYO_COSTO_INCREMENTO);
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
        h.bonusMonedas = 1 + 0.05 * (h.amuletoNivel - 1);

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

    return {
        GameState,
        ajustarDimensionesArena,
        calcularCostoMejoraArma,
        calcularCostoMejoraArmadura,
        calcularCostoMejoraBotas,
        calcularCostoMejoraAmuleto,
        calcularCostoMejoraRayo,
        calcularCostoUsoRayo,
        recalcularEstadisticasHeroe
    };
})();