window.Bastion = window.Bastion || {};

window.Bastion.Renderer = (() => {
    "use strict";

    const { CATALOGO_ARMAS, CATALOGO_ARMADURAS } = window.Bastion.Config;
    const { GameState } = window.Bastion.State;

    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");

    const previewCanvas = document.getElementById("heroPreviewCanvas");
    const previewCtx = previewCanvas.getContext("2d");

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

    function dibujarProgresoOleada(canvasWidth) {
        const barW = Math.min(280, canvasWidth - 40);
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
        const etiquetaJefe = (GameState.oleadaActual % 5 === 0) ? " · JEFE" : "";
        ctx.fillText(
            `Oleada ${GameState.oleadaActual} — ${GameState.enemigosDerrotadosOleada} / ${GameState.totalEnemigosOleada}${etiquetaJefe}`,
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

    function renderizarArenaCombate() {
        const arena = GameState.arena;
        const w = canvas.width;
        const h = canvas.height;
        const zonaBastionY = arena.zonaBastionY;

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

        // Carriles guía adaptados al ancho móvil o escritorio
        ctx.fillStyle = "rgba(255, 255, 255, 0.015)";
        arena.carrilesX.forEach(cx => {
            ctx.fillRect(cx - 22, 0, 44, zonaBastionY);
        });

        // Zona inferior del Bastión
        ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
        ctx.fillRect(0, zonaBastionY, w, h - zonaBastionY);

        const margenLinea = arena.esMovil ? 24 : 160;
        ctx.save();
        ctx.setLineDash([8, 6]);
        ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(margenLinea, zonaBastionY);
        ctx.lineTo(w - margenLinea, zonaBastionY);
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

    return {
        renderizarArenaCombate,
        renderizarPreviewHeroe
    };
})();