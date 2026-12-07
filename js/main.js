(() => {
    "use strict";

    const { GameState, ajustarDimensionesArena, recalcularEstadisticasHeroe } = window.Bastion.State;
    const { cargarPartida } = window.Bastion.Storage;
    const { prepararOleada, actualizarLogica } = window.Bastion.Combat;
    const { renderizarArenaCombate, renderizarPreviewHeroe } = window.Bastion.Renderer;
    const { cambiarVista, vincularEventos } = window.Bastion.UI;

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
        ajustarDimensionesArena();
        window.addEventListener("resize", ajustarDimensionesArena);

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