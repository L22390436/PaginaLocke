// Datos del jugador en memoria: cada tabla se descarga una vez y solo se vuelve a pedir si cambia
const cacheDatos = new Map();

function datos(tabla, playerId) {
    const clave = `${tabla}:${playerId}`;
    if (!cacheDatos.has(clave)) {
        const columnas = {
            encounters: 'id,pid,species,nickname,route_id,level,status,lost_pokemon,is_party',
            boss_progress: 'id,boss_id,boss_name,is_gym,flawless',
            roulette_spins: 'id,prize_key,prize_name,created_at',
            run_history: 'id,wiped_at,final_points'
        }[tabla] || '*';

        const consulta = supabaseClient.from(tabla).select(columnas).eq('player_id', playerId)
            .then(({ data, error }) => {
                if (error) { cacheDatos.delete(clave); throw error; }
                return data;
            });
        cacheDatos.set(clave, consulta);
    }
    return cacheDatos.get(clave);
}

// invalidar('encounters') olvida esa tabla; invalidar() las olvida todas
function invalidar(...tablas) {
    for (const clave of [...cacheDatos.keys()]) {
        if (!tablas.length || tablas.includes(clave.split(':')[0])) cacheDatos.delete(clave);
    }
}

document.getElementById('btn-logout')?.addEventListener('click', () => invalidar());

// Ejecuta un guardado y avisa si falla. Devuelve true si se guardó
async function guardar(consulta) {
    const { error } = await consulta;
    if (!error) return true;
    console.error('No se pudo guardar:', error);
    invalidar(); // la pantalla vuelve a mostrar lo que hay en Supabase
    avisar('No se pudo guardar el cambio. Revisa tu conexión e inténtalo de nuevo.');
    return false;
}