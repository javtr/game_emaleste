window.Bastion = window.Bastion || {};

window.Bastion.Storage = (() => {
    "use strict";

    const { CATALOGO_ARMAS, CATALOGO_ARMADURAS, STORAGE_KEY, LEGACY_STORAGE_KEYS } = window.Bastion.Config;
    const { GameState } = window.Bastion.State;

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
            rayoNivel: GameState.heroe.rayoNivel,
            rayoUsos: GameState.heroe.rayoUsos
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

            if (typeof datos.oleadaActual === "number") {
                GameState.oleadaActual = Math.max(1, datos.oleadaActual);
            }
            if (typeof datos.autoAvanzar === "boolean") {
                GameState.autoAvanzar = datos.autoAvanzar;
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
            if (typeof datos.rayoUsos === "number") {
                GameState.heroe.rayoUsos = Math.max(0, datos.rayoUsos);
            }
        } catch (err) {
            console.warn("Partida guardada corrupta, iniciando nueva:", err);
        }
    }

    function borrarPartida() {
        localStorage.removeItem(STORAGE_KEY);
        LEGACY_STORAGE_KEYS.forEach(k => localStorage.removeItem(k));
    }

    return {
        guardarPartida,
        cargarPartida,
        borrarPartida
    };
})();