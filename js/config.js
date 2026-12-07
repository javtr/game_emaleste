window.Bastion = window.Bastion || {};

window.Bastion.Config = (() => {
    "use strict";

    const CATALOGO_ARMAS = [
        { id: 0, nombre: "Espada de Madera",      danoBase: 12,   velAtaque: 1.10, costoCrafteo: 0,     color: "#b08968", largo: 34, brillo: false },
        { id: 1, nombre: "Espada de Hierro",      danoBase: 45,   velAtaque: 1.25, costoCrafteo: 280,   color: "#94a3b8", largo: 40, brillo: false },
        { id: 2, nombre: "Hacha de Acero Rúnico", danoBase: 165,  velAtaque: 1.40, costoCrafteo: 1850,  color: "#38bdf8", largo: 45, brillo: true },
        { id: 3, nombre: "Sable de Plasma",       danoBase: 580,  velAtaque: 1.65, costoCrafteo: 9500,  color: "#22d3ee", largo: 50, brillo: true },
        { id: 4, nombre: "Hoja del Vacío",        danoBase: 2100, velAtaque: 1.95, costoCrafteo: 45000, color: "#c084fc", largo: 56, brillo: true }
    ];

    const CATALOGO_ARMADURAS = [
        { id: 0, nombre: "Túnica de Cuero",       hpBase: 120,   defensaBase: 5,   costoCrafteo: 0,     color: "#8d6e63", escudo: false },
        { id: 1, nombre: "Cota de Malla",         hpBase: 360,   defensaBase: 18,  costoCrafteo: 220,   color: "#cbd5e1", escudo: false },
        { id: 2, nombre: "Armadura de Placas",    hpBase: 1100,  defensaBase: 52,  costoCrafteo: 1500,  color: "#60a5fa", escudo: true },
        { id: 3, nombre: "Exoesqueleto Titán",    hpBase: 3500,  defensaBase: 140, costoCrafteo: 8200,  color: "#fbbf24", escudo: true },
        { id: 4, nombre: "Égida Estelar",         hpBase: 11500, defensaBase: 340, costoCrafteo: 38000, color: "#f472b6", escudo: true }
    ];

    const STORAGE_KEY = "bastion_incremental_save_v5";
    const LEGACY_STORAGE_KEYS = [
        "bastion_incremental_save_v4",
        "bastion_incremental_save_v3",
        "bastion_incremental_save_v2"
    ];

    const MOBILE_BREAKPOINT = 680;
    const ANCHO_PREVIEW = 210;
    const ALTO_PREVIEW = 215;

    const RAYO_COOLDOWN_SEGUNDOS = 5.0;
    const RAYO_RADIO_IMPACTO = 95;
    const RAYO_COSTO_BASE = 5;
    const RAYO_COSTO_INCREMENTO = 5;

    function obtenerConfigArena(esMovil) {
        if (esMovil) {
            return {
                esMovil: true,
                ancho: 420,
                alto: 620,
                zonaBastionY: 495,
                heroeY: 555,
                margenHeroe: 48,
                carrilesX: [54, 132, 210, 288, 366]
            };
        }
        return {
            esMovil: false,
            ancho: 960,
            alto: 500,
            zonaBastionY: 375,
            heroeY: 435,
            margenHeroe: 230,
            carrilesX: [310, 395, 480, 565, 650]
        };
    }

    function formatearNumero(num) {
        if (num < 1000) return Math.floor(num).toString();
        const sufijos = ["", "K", "M", "B", "T"];
        const tier = Math.floor(Math.log10(num) / 3);
        if (tier >= sufijos.length) return num.toExponential(2);
        const escala = Math.pow(10, tier * 3);
        const escalado = num / escala;
        return escalado.toFixed(escalado < 10 ? 2 : 1) + sufijos[tier];
    }

    return {
        CATALOGO_ARMAS,
        CATALOGO_ARMADURAS,
        STORAGE_KEY,
        LEGACY_STORAGE_KEYS,
        MOBILE_BREAKPOINT,
        ANCHO_PREVIEW,
        ALTO_PREVIEW,
        RAYO_COOLDOWN_SEGUNDOS,
        RAYO_RADIO_IMPACTO,
        RAYO_COSTO_BASE,
        RAYO_COSTO_INCREMENTO,
        obtenerConfigArena,
        formatearNumero
    };
})();