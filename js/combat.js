window.Bastion = window.Bastion || {};

window.Bastion.Combat = (() => {
    "use strict";

    const {
        CATALOGO_ARMAS,
        ANCHO_ARENA,
        ANCHO_PREVIEW,
        ALTO_PREVIEW,
        RAYO_RADIO_IMPACTO,
        formatearNumero
    } = window.Bastion.Config;

    const {
        GameState,
        calcularCostoUsoRayo,
        recalcularEstadisticasHeroe
    } = window.Bastion.State;

    const { guardarPartida } = window.Bastion.Storage;

    // =========================================================================
    // EFECTOS VISUALES (PARTÍCULAS Y TEXTOS FLOTANTES)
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
        const cx = ANCHO_PREVIEW / 2;
        const cy = ALTO_PREVIEW / 2 + 8;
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
    // OLEADAS Y COMBATE (ECONOMÍA REBALANCEADA)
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
                multMonedas = 3.0;
                velocidad = 48;
                radio = 32;
                color = "#ef4444";
                tipo = "jefe";
            } else if (esTanque) {
                multHp = 1.85;
                multDano = 1.2;
                multMonedas = 1.5;
                velocidad = 62;
                radio = 24;
                color = "#a855f7";
                tipo = "tanque";
            }

            const hpMax = 30 * Math.pow(1.18, numeroOleada - 1) * multHp;
            const dano = 6 * Math.pow(1.12, numeroOleada - 1) * multDano;
            // Recompensa rebalanceada: base 6 y crecimiento 1.105 por oleada
            const recompensaMonedas = Math.max(3, Math.floor(6 * Math.pow(1.105, numeroOleada - 1) * multMonedas));

            const carrilAleatorio = carrilesX[Math.floor(Math.random() * carrilesX.length)];

            GameState.colaSpawnEnemigos.push({
                x: esJefe ? ANCHO_ARENA / 2 : carrilAleatorio,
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

    function iniciarSiguienteOleada() {
        recalcularEstadisticasHeroe(true);
        prepararOleada(GameState.oleadaActual);
        GameState.estadoOleada = "COMBATE";
        if (window.Bastion.UI) {
            window.Bastion.UI.cambiarVista("COMBATE");
        }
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

            if (window.Bastion.UI) {
                window.Bastion.UI.sincronizarUI();
            }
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

    function invocarPoderRayo() {
        const h = GameState.heroe;
        if (GameState.estadoOleada !== "COMBATE") return;
        if (h.rayoCooldownActual > 0) return;
        if (GameState.enemigosActivos.length === 0) return;

        const costoUso = calcularCostoUsoRayo();
        if (GameState.monedas < costoUso) return;

        // Descontar monedas y aumentar el costo del siguiente uso en +5
        GameState.monedas -= costoUso;
        h.rayoUsos += 1;
        crearTextoFlotante(h.x, h.y - 68, `-${formatearNumero(costoUso)} Monedas`, "#fbbf24", 14);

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

        guardarPartida();
        if (window.Bastion.UI) {
            window.Bastion.UI.sincronizarUI();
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
            if (window.Bastion.UI) {
                window.Bastion.UI.sincronizarUI();
            }
        }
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
        if (window.Bastion.UI) {
            window.Bastion.UI.actualizarBotonRayoUI();
        }

        if (GameState.tiempoGlobal - GameState.ultimoGuardado >= 10) {
            guardarPartida();
            GameState.ultimoGuardado = GameState.tiempoGlobal;
        }

        actualizarParticulasPreview(dt);

        if (GameState.estadoOleada === "PREPARACION") {
            const centroX = ANCHO_ARENA / 2;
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
                if (window.Bastion.UI) {
                    window.Bastion.UI.sincronizarUI();
                }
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

            // Separación suave entre enemigos para rodear sin superponerse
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
            const targetX = Math.max(230, Math.min(ANCHO_ARENA - 230, objetivo.x));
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
            if (window.Bastion.UI) {
                window.Bastion.UI.sincronizarUI();
            }
        }

        actualizarEfectosVisuales(dt);
    }

    return {
        crearParticulas,
        crearParticulasPreview,
        crearTextoFlotante,
        prepararOleada,
        iniciarSiguienteOleada,
        invocarPoderRayo,
        actualizarLogica
    };
})();