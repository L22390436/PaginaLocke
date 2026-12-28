const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('sav-file-input');
const fileStatus = document.getElementById('file-status');

let subiendo = false;

const progressBar = document.createElement('progress');
progressBar.hidden = true;
progressBar.style.cssText = 'width:100%; accent-color:var(--accent); margin-top:0.5rem;';
fileStatus.after(progressBar);

// Avisa antes de cerrar o recargar a media subida
window.addEventListener('beforeunload', e => { if (subiendo) e.preventDefault(); });

dropZone.addEventListener('click', () => { if (!subiendo) fileInput.click(); });

fileInput.addEventListener('change', async (e) => {
    if (subiendo || e.target.files.length === 0) return;

    const file = e.target.files[0];
    fileStatus.textContent = "Procesando archivo y sincronizando...";
    fileStatus.style.color = "var(--gold)";
    subiendo = true;
    const panel = document.querySelector('.panel-body');
    if (panel) panel.inert = true;
    progressBar.hidden = false;
    progressBar.removeAttribute('value'); // barra indeterminada mientras lee la partida

    try {
        const {data: {session}} = await supabaseClient.auth.getSession();
        if (!session) throw new Error("No hay sesión activa.");
        const playerId = session.user.id;

        if (!window.pkhexEngine) {
            window.pkhexEngine = await window.createEngine();
        }
        const engine = window.pkhexEngine;

        await engine.game.load(file);

        const partyMons = await engine.party.get();
        const boxMons = await engine.box.get();

        // Empaquetamos conservando si este viene del equipo o de la caja
        const allMons = [
            ...partyMons.map(p => ({pkm: p, isParty: true})),
            ...boxMons.map(p => ({pkm: p, isParty: false}))
        ];

        if (allMons.length === 0) throw new Error("No se encontraron Pokémon en esta partida.");

        const {data: currentEncounters} = await supabaseClient
            .from('encounters')
            .select('id,pid,species,nickname,route_id,level,status,lost_pokemon,is_party')
            .eq('player_id', playerId);

        const {data: extraSpins} = await supabaseClient
            .from('roulette_spins')
            .select('id')
            .eq('player_id', playerId)
            .eq('prize_key', 'extra_capture');

        const encountersList = currentEncounters || [];
        const extraEarned = (extraSpins || []).length;
        let extraUsed = encountersList.filter(
            e => e.route_id >= 901 && e.route_id <= 908
        ).length;

        let insertados = 0;
        let actualizados = 0;
        let fusionados = 0;
        let erroresDeAsignacion = 0;
        let fallidos = 0;

        let procesados = 0;
        progressBar.max = allMons.length;

        for (const item of allMons) {
            progressBar.value = ++procesados;
            fileStatus.textContent = `Subiendo Pokémon ${procesados} de ${allMons.length}... no cierres la página.`;

            const pkm = item.pkm;
            const isParty = item.isParty;

            const detalles = await engine.pokemon.details(pkm.at);
            if (detalles.isEgg) continue;

            const baseRouteId = detalles.metLocation || 0;

            // --- CASO 1: Ya existe por PID ---
            const existePorPid = encountersList.find(e => e.pid === detalles.pid);
            if (existePorPid) {
                // Si no cambió nada, no se envía nada a Supabase
                if (existePorPid.level === detalles.level &&
                    existePorPid.species === pkm.species &&
                    existePorPid.is_party === isParty) continue;

                // Solo se actualiza el nivel, especie e is_party. }}
                const { error } = await supabaseClient.from('encounters').update({
                    level: detalles.level,
                    species: pkm.species,
                    is_party: isParty
                }).eq('id', existePorPid.id);
                if (error) { console.error(error); fallidos++; continue; }

                existePorPid.level = detalles.level;
                existePorPid.species = pkm.species;
                existePorPid.is_party = isParty;
                actualizados++;
                continue;
            }

            // --- CASO 2: Fusión con registro manual (solo alive + pid 0) ---
            const registroManual = encountersList.find(e =>
                e.pid === 0 &&
                e.status === 'alive' &&
                (
                    e.route_id === baseRouteId ||
                    (SPECIAL_ROUTE_MAP[baseRouteId] && SPECIAL_ROUTE_MAP[baseRouteId].includes(e.route_id)) ||
                    (e.route_id >= 901 && e.route_id <= 908)
                )
            );

            if (registroManual) {
                const nombreCoincide = (registroManual.species === pkm.species) || (registroManual.species === 'Desconocido');
                if (nombreCoincide) {
                    const { error } = await supabaseClient.from('encounters').update({
                        pid: detalles.pid,
                        species: pkm.species,
                        nickname: detalles.nickname || pkm.species,
                        level: detalles.level,
                        status: 'alive',
                        is_party: isParty
                    }).eq('id', registroManual.id);
                    if (error) { console.error(error); fallidos++; continue; }

                    registroManual.pid = detalles.pid;
                    registroManual.species = pkm.species;
                    registroManual.nickname = detalles.nickname || pkm.species;
                    registroManual.level = detalles.level;
                    registroManual.status = 'alive';
                    registroManual.is_party = isParty;
                    fusionados++;
                    continue;
                }
            }

            // --- CASO 3: Buscar hueco libre ---
            let targetRouteId = null;

            // ¿La ruta base existe como ruta visible en KANTO_ROUTES?
            const baseEsVisible = typeof KANTO_ROUTES !== 'undefined' &&
                KANTO_ROUTES.some(r => r.id === baseRouteId);

            // Prioridad 1: Ruta Base (solo si es una ruta visible/normal)
            if (baseEsVisible) {
                const baseOcupada = encountersList.find(e => e.route_id === baseRouteId);
                if (!baseOcupada) {
                    targetRouteId = baseRouteId;
                }
            }

            // Prioridad 2: Huecos especiales (estáticos, regalos, fósiles, casino, eventos)
            if (!targetRouteId && SPECIAL_ROUTE_MAP[baseRouteId]) {
                for (const rutaId of SPECIAL_ROUTE_MAP[baseRouteId]) {
                    const ocupada = encountersList.find(e => e.route_id === rutaId);
                    if (!ocupada) {
                        targetRouteId = rutaId;
                        break;
                    }
                }
            }

            // Prioridad 3: Capturas Extra (901-908) si ganó el premio y aún le quedan
            if (!targetRouteId && extraUsed < extraEarned) {
                for (let extraId = 901; extraId <= 908; extraId++) {
                    const ocupada = encountersList.find(e => e.route_id === extraId);
                    if (!ocupada) {
                        targetRouteId = extraId;
                        extraUsed++;
                        break;
                    }
                }
            }

            // Prioridad 4: Limbo (999)
            if (!targetRouteId) {
                targetRouteId = 999;
                erroresDeAsignacion++;
            }

            // --- CASO 4: Insertar ---
            if (targetRouteId) {
                const pokemonData = {
                    player_id: playerId,
                    pid: detalles.pid,
                    species: pkm.species,
                    nickname: detalles.nickname || pkm.species,
                    route_id: targetRouteId,
                    level: detalles.level,
                    status: 'alive',
                    is_party: isParty
                };

                const {error} = await supabaseClient.from('encounters').insert(pokemonData);
                if (!error) {
                    insertados++;
                    encountersList.push(pokemonData);
                } else {
                    console.error(error);
                    fallidos++;
                }
            }
        }

        fileStatus.textContent = `¡Sincronización! (${insertados} nuevos, ${actualizados} act., ${fusionados} fus.)`;
        fileStatus.style.color = "var(--positive)";

        const avisos = [];
        if (fallidos > 0) {
            fileStatus.textContent = `Subida incompleta: ${fallidos} Pokémon no se guardaron.`;
            fileStatus.style.color = "var(--negative)";
            avisos.push(`${fallidos} Pokémon no se guardaron. Vuelve a subir el mismo archivo.`);
        }
        if (erroresDeAsignacion > 0) {
            avisos.push(`${erroresDeAsignacion} Pokémon no encontraron ruta libre y fueron al Limbo (ID 999). Revisa tu tabla.`);
        }
        if (avisos.length) avisar(avisos.join(' '));

        invalidar();
        await loadMyPokemon();

    } catch (error) {
        console.error("Error al procesar el .sav:", error);
        fileStatus.textContent = "Error: " + (error.message || "Archivo no válido");
        fileStatus.style.color = "var(--negative)";
    } finally {
        invalidar(); // aunque falle a medias, lo siguiente se lee de nuevo
        subiendo = false;
        if (panel) panel.inert = false;
        progressBar.hidden = true;
        fileInput.value = ''; // permite volver a elegir un archivo con el mismo nombre
    }
});