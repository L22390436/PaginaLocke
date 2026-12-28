//
async function loadMyPokemon() {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) return;

    const playerId = session.user.id;

    let mons;
    try {
        mons = await datos('encounters', playerId);
    } catch (error) {
        console.error(error);
        avisar('No se pudieron cargar tus datos. Revisa tu conexión y recarga la página.');
        return;
    }

    const realMons = mons.filter(m => m.species && m.species !== 'Desconocido' && m.species !== '???');

    const party = realMons.filter(m => m.is_party && ['alive', 'gift', 'traded'].includes(m.status));
    const boxes = realMons.filter(m => !m.is_party && ['alive', 'gift', 'traded'].includes(m.status));
    const dead = realMons.filter(m => ['fainted', 'sacrificed'].includes(m.status));

    document.getElementById('party-grid').innerHTML =
        party.map(createPokemonCardHTML).join('') || '<p class="lead">No tienes Pokémon en el equipo.</p>';
    document.getElementById('box-grid').innerHTML =
        boxes.map(createPokemonCardHTML).join('') || '<p class="lead">Caja vacía.</p>';
    document.getElementById('dead-grid').innerHTML =
        dead.map(createPokemonCardHTML).join('') || '<p class="lead">Sin bajas por ahora. ¡Bien hecho!</p>';

    const routeContainer = document.getElementById('route-list-container');
    routeContainer.innerHTML = '';

    KANTO_ROUTES.forEach(route => {
        const encounter = mons.find(m => m.route_id === route.id);
        const esCapturadoReal = encounter && encounter.species && encounter.species !== 'Desconocido' && encounter.species !== '???';

        let currentStatus = encounter ? encounter.status : 'missed';
        if (esCapturadoReal && ['fainted', 'sacrificed'].includes(currentStatus)) {
            currentStatus = 'alive'; // La ruta sigue siendo "Capturado"
        }
        const statusClass = `status-${currentStatus}`;

        // 1. Columna Pokémon
        let pokemonColumnHTML = '-';

        if (currentStatus === 'fled' || currentStatus === 'fainted') {
            pokemonColumnHTML = `
                <input type="text" list="pokemon-list-global" class="table-select"
                       placeholder="¿Qué Pokémon se perdió?"
                       value="${encounter?.lost_pokemon || ''}"
                       onchange="updateLostPokemon('${encounter ? encounter.id : ''}', ${route.id}, this.value)">
            `;
        } else if (currentStatus === 'alive' && encounter && encounter.pid === 0) {
            pokemonColumnHTML = `
                <input type="text" list="pokemon-list-global" class="table-select"
                       placeholder="¿Qué Pokémon recibió?"
                       value="${encounter?.species !== 'Desconocido' ? encounter.species : ''}"
                       onchange="updateManualCapture('${encounter.id}', this.value)">
            `;
        } else if (currentStatus !== 'cancelled' && encounter && encounter.species && encounter.species !== 'Desconocido') {
            const deadMark = ['fainted', 'sacrificed'].includes(encounter.status) ? '☠️' : '';
            pokemonColumnHTML = `<span class="pkm-captured">${encounter.species}${deadMark}</span>`;
        }

        // 2. Columna Apodo
        let nicknameColumnHTML = '-';

        if (currentStatus === 'alive' && encounter && encounter.pid === 0) {
            nicknameColumnHTML = `
                <input type="text" class="table-select"
                       placeholder="Escribe apodo..."
                       value="${encounter?.nickname || ''}"
                       onchange="updateNickname('${encounter.id}', this.value)">
            `;
        } else if (!['fled', 'fainted', 'cancelled'].includes(currentStatus) && encounter && encounter.nickname) {
            nicknameColumnHTML = encounter.nickname;
        }

        // 3. Columna Estado
        const statusSelect = `
            <select class="route-select ${statusClass}" onchange="updateRouteStatus(${route.id}, this.value, '${encounter ? encounter.id : ''}', ${encounter ? (encounter.pid || 0) : 0})">
                <option value="missed" ${currentStatus === 'missed' ? 'selected' : ''}>Pendiente</option>
                <option value="alive" ${currentStatus === 'alive' ? 'selected' : ''}>Capturado</option>
                <option value="fainted" ${currentStatus === 'fainted' ? 'selected' : ''}>Muerto</option>
                <option value="fled" ${currentStatus === 'fled' ? 'selected' : ''}>Se escapó</option>
                <option value="cancelled" ${currentStatus === 'cancelled' ? 'selected' : ''}>Anulado (Ruleta)</option>
            </select>
        `;

        routeContainer.innerHTML += `
            <div class="route-row" id="route-row-${route.id}">
                <span><strong>${route.name}</strong></span>
                <span>${pokemonColumnHTML}</span>
                <span>${nicknameColumnHTML}</span>
                <span>${statusSelect}</span>
            </div>
        `;
    });

    await recalcularPuntos(playerId);
    await loadBossesAndRoulette(playerId);
}

function createPokemonCardHTML(pkm) {
    const isDead = ['fainted', 'sacrificed'].includes(pkm.status);
    const isSacrificed = pkm.status === 'sacrificed';
    const statusClass = isDead ? 'card-fainted' : '';
    const statusText = isSacrificed ? 'Sacrificado' : (isDead ? 'Debilitado' : 'Vivo');
    const routeName = getRouteName(pkm.route_id);

    const actionButton = isDead
        ? `<button class="btn-revive" onclick="revivirPokemon('${pkm.id}')">Revivir Pokémon</button>`
        : `
          <button class="btn-kill" onclick="marcarMuerto(${pkm.id})">Marcar como Debilitado</button>
          <button class="btn-sacrifice" onclick="marcarSacrificado(${pkm.id})">🎲 Sacrificar (Ruleta)</button>
        `;

    // Botón extra solo si el Pokémon cayó al Limbo (999)
    const moveButton = pkm.route_id === 999
        ? `<button class="btn-huevo" onclick="moverAHuevo(${pkm.id})">🥚 Mover a Huevo (205)</button>`
        : '';

    return `
        <div class="pokemon-card ${statusClass}" id="card-${pkm.id}" tabindex="0">
            <img class="sprite" data-species="${pkm.species}" alt="" width="96" height="96">
            <div class="pkm-header">
                <strong>${pkm.nickname}</strong>
                <span class="pkm-level">Nv. ${pkm.level}</span>
            </div>
            <p class="pkm-species">${pkm.species}</p>
            <p class="pkm-route">${routeName}</p>
            <p class="pkm-status">${statusText}</p>
            ${actionButton}
            ${moveButton}
        </div>
    `;
}

window.marcarMuerto = async function (encounterId) {
    if (!await confirmarEnFicha('kill', '¿Este Pokémon se debilitó?', 'Sí, debilitado')) return;
    await guardar(supabaseClient.from('encounters').update({ status: 'fainted' }).eq('id', encounterId));
    invalidar('encounters');
    await loadMyPokemon();
};

window.marcarSacrificado = async function (encounterId) {
    if (!await confirmarEnFicha('sacrifice', '¿Sacrificar este Pokémon por la ruleta? No restará puntos.', 'Sí, sacrificar')) return;
    await guardar(supabaseClient.from('encounters').update({ status: 'sacrificed' }).eq('id', encounterId));
    invalidar('encounters');
    await loadMyPokemon();
};

window.revivirPokemon = async function (encounterId) {
    if (!await confirmarEnFicha('revive', '¿Revivir a este Pokémon? Se quitará la penalización.', 'Sí, revivir')) return;
    await guardar(supabaseClient.from('encounters').update({ status: 'alive' }).eq('id', encounterId));
    invalidar('encounters');
    await loadMyPokemon();
};

window.moverAHuevo = async function (encounterId) {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) return;

    // Comprobar si el hueco 205 está libre
    const { data: existentes, error: errCheck } = await supabaseClient
        .from('encounters')
        .select('id')
        .eq('player_id', session.user.id)
        .eq('route_id', 205);

    if (errCheck) {
        console.error(errCheck);
        avisar('No se pudo comprobar el hueco del huevo. Inténtalo de nuevo.');
        return;
    }
    if (existentes && existentes.length > 0) {
        avisar('El hueco del Huevo (205) ya está ocupado. Libera ese hueco antes de mover otro Pokémon ahí.');
        return;
    }

    const ok = await guardar(
        supabaseClient.from('encounters').update({ route_id: 205 }).eq('id', encounterId)
    );
    if (!ok) return;

    invalidar('encounters');
    await loadMyPokemon();
    avisar('Pokémon movido a Huevo de Aquarinto (205).');
};

window.updateRouteStatus = async function (routeId, newStatus, encounterId, pid) {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) return;

    // Si existe un registro, verificamos si es una captura real confirmada por el .sav
    if (encounterId) {
        const esCapturadoReal = Number(pid) > 0;

        if (esCapturadoReal && newStatus !== 'alive') {
            avisar("Este Pokémon ya fue capturado (confirmado por tu .sav). Para marcarlo como debilitado o sacrificado usa el botón en su tarjeta. Para anular una ruta, hazlo antes de capturar.");
            await loadMyPokemon(); // Revertir visualmente
            return;
        }
    }

    if (newStatus === 'missed') {
        if (encounterId) await guardar(supabaseClient.from('encounters').delete().eq('id', encounterId));
        invalidar('encounters');
    } else if (encounterId) {
        await guardar(supabaseClient.from('encounters').update({ status: newStatus }).eq('id', encounterId));
        invalidar('encounters');
    } else {
        await guardar(supabaseClient.from('encounters').insert({
            player_id: session.user.id,
            route_id: routeId,
            status: newStatus,
            species: 'Desconocido',
            nickname: '???',
            level: 5,
            pid: 0,
            is_party: false
        }));
        invalidar('encounters');
    }
    await loadMyPokemon();
};

window.updateLostPokemon = async function (encounterId, routeId, pokemonName) {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) return;

    if (encounterId) {
        await guardar(supabaseClient.from('encounters').update({ lost_pokemon: pokemonName }).eq('id', encounterId));
        invalidar('encounters');
    } else {
        await guardar(supabaseClient.from('encounters').insert({
            player_id: session.user.id,
            route_id: routeId,
            status: 'fled',
            species: 'Desconocido',
            nickname: null,
            level: 5,
            pid: 0,
            lost_pokemon: pokemonName
        }));
        invalidar('encounters');
    }
    await loadMyPokemon();
};

window.updateNickname = async function (encounterId, nickname) {
    const finalNickname = nickname.trim() === '' ? null : nickname;
    await guardar(supabaseClient.from('encounters').update({ nickname: finalNickname }).eq('id', encounterId));
    invalidar('encounters');
    await loadMyPokemon();
};

window.updateManualCapture = async function (encounterId, pokemonName) {
    if (!pokemonName) return;
    await guardar(supabaseClient.from('encounters').update({ species: pokemonName }).eq('id', encounterId));
    invalidar('encounters');
    await loadMyPokemon();
};

window.declararDerrota = async function () {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) return;

    const playerId = session.user.id;
    invalidar(); // antes de borrar, datos recién leídos

    // 1. Verificación: solo se permite si no quedan Pokémon vivos
    const { data: encounters } = await supabaseClient
        .from('encounters')
        .select('status, species, pid')
        .eq('player_id', playerId);

    const esFantasma = (e) =>
        e.pid === 0 && (!e.species || e.species === 'Desconocido' || e.species === '???');

    const vivos = (encounters || []).filter(e =>
        !esFantasma(e) && ['alive', 'gift', 'traded'].includes(e.status)
    );

    if (vivos.length > 0) {
        avisar(`Aún tienes ${vivos.length} Pokémon vivos. No puedes declarar derrota hasta perder toda la run.`);
        return;
    }

    // 2. Confirmación fuerte
    const confirmado = await dialogoPanel({
        titulo: 'Declarar derrota',
        mensaje: 'Esto BORRARÁ tus capturas y jefes. Se registrará la derrota y empezarás de cero con −5 puntos.',
        textoSi: 'Declarar derrota',
        palabra: 'PERDER'
    });
    if (!confirmado) return;

    // 3. Calcular resumen para el registro
    const finalPoints = await calcularPuntosJugador(playerId);

    const { data: bosses } = await supabaseClient
        .from('boss_progress').select('boss_id').eq('player_id', playerId);

    const capturas = (encounters || []).filter(e => !esFantasma(e) && e.pid > 0).length;
    const muertes = (encounters || []).filter(e => e.status === 'fainted' && !esFantasma(e)).length;
    const jefes = (bosses || []).length;

    // 4. Registrar derrota
    if (!await guardar(supabaseClient.from('run_history').insert({
        player_id: playerId,
        final_points: finalPoints,
        captures: capturas,
        deaths: muertes,
        bosses: jefes
    }))) return;

    // 5. Borrar el progreso actual
    if (!await guardar(supabaseClient.from('encounters').delete().eq('player_id', playerId))) return;
    invalidar('encounters');
    if (!await guardar(supabaseClient.from('boss_progress').delete().eq('player_id', playerId))) return;

    invalidar();
    avisar('Derrota registrada. Empiezas de cero con −5 puntos. Sube el .sav de tu nueva partida cuando estés listo.');

    await loadMyPokemon();
};

// Confirmación dentro de la ficha (sin ventanas emergentes del navegador)
function confirmarEnFicha(tipo, pregunta, textoSi) {
    const card = document.querySelector('.panel-view.active .ficha .pokemon-card');
    if (!card || card.querySelector('.confirm-box')) return Promise.resolve(false);

    const box = document.createElement('div');
    box.className = `confirm-box confirm-${tipo}`;
    box.setAttribute('role', 'alertdialog');
    box.setAttribute('aria-label', pregunta);
    box.innerHTML = `<button type="button" class="confirm-close" aria-label="Cerrar">✕</button>
        <p>${pregunta}</p>
        <button type="button" class="confirm-yes">${textoSi}</button>`;

    const fondo = [...card.children];
    fondo.forEach(el => el.inert = true);
    card.classList.add('asking');
    card.append(box);
    box.querySelector('.confirm-close').focus();

    return new Promise(resolve => {
        const cerrar = respuesta => {
            fondo.forEach(el => el.inert = false);
            card.classList.remove('asking');
            box.remove();
            resolve(respuesta);
        };
        box.querySelector('.confirm-close').onclick = () => cerrar(false);
        box.querySelector('.confirm-yes').onclick = () => cerrar(true);
        box.onkeydown = e => { if (e.key === 'Escape') cerrar(false); };
    });
}


// Caja grande sobre el área de contenido, para mensajes importantes
function dialogoPanel({ titulo, mensaje, textoSi = 'Entendido', palabra }) {
    const body = document.querySelector('.panel-body');
    if (body.querySelector('.big-box')) return Promise.resolve(false);

    const box = document.createElement('div');
    box.className = 'big-box';
    box.setAttribute('role', 'alertdialog');
    box.setAttribute('aria-label', titulo);
    box.innerHTML = `<button type="button" class="big-close" aria-label="Cerrar">✕</button>
        <h3></h3><p></p>
        ${palabra ? `<label>Escribe ${palabra} para confirmar<input type="text" autocomplete="off"></label>` : ''}
        <button type="button" class="big-yes"></button>`;
    box.querySelector('h3').textContent = titulo;
    box.querySelector('p').textContent = mensaje;
    const yes = box.querySelector('.big-yes'), input = box.querySelector('input');
    yes.textContent = textoSi;

    const fondo = [...body.children, document.querySelector('.panel-top')];
    fondo.forEach(el => el.inert = true);
    body.append(box);
    if (input) {
        yes.disabled = true;
        input.oninput = () => yes.disabled = input.value !== palabra;
    }
    (input || yes).focus();

    return new Promise(resolve => {
        const cerrar = respuesta => {
            fondo.forEach(el => el.inert = false);
            box.remove();
            resolve(respuesta);
        };
        box.querySelector('.big-close').onclick = () => cerrar(false);
        yes.onclick = () => cerrar(true);
        box.onkeydown = e => { if (e.key === 'Escape') cerrar(false); };
    });
}

const avisar = mensaje => dialogoPanel({ titulo: 'Atención', mensaje });