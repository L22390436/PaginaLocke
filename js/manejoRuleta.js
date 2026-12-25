const BOSS_LIST = [
    // Gimnasios (primera vuelta)
    { id: 1,  name: "Brock",         isGym: true,  round: 1 },
    { id: 2,  name: "Misty",         isGym: true,  round: 1 },
    { id: 3,  name: "Lt. Surge",     isGym: true,  round: 1 },
    { id: 4,  name: "Erika",         isGym: true,  round: 1 },
    { id: 5,  name: "Koga",          isGym: true,  round: 1 },
    { id: 6,  name: "Sabrina",       isGym: true,  round: 1 },
    { id: 7,  name: "Blaine",        isGym: true,  round: 1 },
    { id: 8,  name: "Giovanni",      isGym: true,  round: 1 },

    // Alto Mando y Campeón (1ª vuelta)
    { id: 9,  name: "Lorelei",       isGym: false, round: 1 },
    { id: 10, name: "Bruno",         isGym: false, round: 1 },
    { id: 11, name: "Agatha",        isGym: false, round: 1 },
    { id: 12, name: "Lance",         isGym: false, round: 1 },
    { id: 13, name: "Campeón",       isGym: false, round: 1 },

    // Alto Mando y Campeón (2ª vuelta / rematch)
    { id: 14, name: "Lorelei (2ª)",  isGym: false, round: 2 },
    { id: 15, name: "Bruno (2ª)",    isGym: false, round: 2 },
    { id: 16, name: "Agatha (2ª)",   isGym: false, round: 2 },
    { id: 17, name: "Lance (2ª)",    isGym: false, round: 2 },
    { id: 18, name: "Campeón (2ª)",  isGym: false, round: 2 }
];

const ROULETTE_PRIZES = {
    nothing:       { key: 'nothing',       name: 'Nada',                             shortName: 'Nada',        color: '#3a3a55' },
    spin_again:    { key: 'spin_again',    name: 'Volver a girar',                   shortName: 'Otra vez',    color: '#2e4a7a' },
    cancel_next:   { key: 'cancel_next',   name: 'Anular captura en siguiente ruta', shortName: 'Anular',      color: '#4a2e7a' },
    evo_item:      { key: 'evo_item',      name: 'Objeto evolutivo',                 shortName: 'Objeto evo.', color: '#2e7a5a' },
    choose_3:      { key: 'choose_3',      name: 'Elegir entre 3 Pokémon',           shortName: 'Elegir 3',    color: '#7a5a2e' },
    sacrifice:     { key: 'sacrifice',     name: 'Sacrificar un Pokémon',            shortName: 'Sacrificio',  color: '#7a2e2e' },
    revive:        { key: 'revive',        name: 'Revivir un Pokémon',               shortName: 'Revivir',     color: '#2e7a7a' },
    extra_capture: { key: 'extra_capture', name: 'Captura extra en siguiente ruta',  shortName: 'Extra',       color: '#7a2e6a' }
};

// 21 sectores iguales: extra_capture = 1 (más raro), revive = 2 (segundo más raro)
const WHEEL_SECTORS = [
    'nothing', 'spin_again', 'cancel_next', 'nothing', 'evo_item', 'choose_3',
    'spin_again', 'sacrifice', 'nothing', 'cancel_next', 'revive', 'evo_item',
    'spin_again', 'choose_3', 'sacrifice', 'cancel_next', 'evo_item', 'choose_3',
    'sacrifice', 'revive', 'extra_capture'
];

let currentBossProgress = [];
let currentSpins = [];
let lastWipeAt = 0;

// Solo cuentan los giros posteriores a la última derrota
function availableSpins() {
    const gyms = currentBossProgress.filter(b => b.is_gym).length;
    const used = currentSpins.filter(s =>
        s.prize_key !== 'spin_again' && new Date(s.created_at) > lastWipeAt).length;
    return Math.max(0, gyms - used);
}
let wheelRotation = 0;
let isSpinning = false;

// ---------- Dibujo ----------
function drawWheel() {
    const canvas = document.getElementById('roulette-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const R = size / 2 - 12;
    const sectorCount = WHEEL_SECTORS.length;
    const slice = (2 * Math.PI) / sectorCount;

    ctx.clearRect(0, 0, size, size);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(wheelRotation);

    for (let i = 0; i < sectorCount; i++) {
        const key = WHEEL_SECTORS[i];
        const prize = ROULETTE_PRIZES[key];
        const startAngle = i * slice;
        const endAngle = startAngle + slice;

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, R, startAngle, endAngle);
        ctx.closePath();
        ctx.fillStyle = prize.color;
        ctx.fill();
        ctx.strokeStyle = '#0e0e1a';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.save();
        ctx.rotate(startAngle + slice / 2);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#f0f0ff';
        ctx.font = 'bold 10px system-ui';
        ctx.fillText(prize.shortName, R - 10, 0);
        ctx.restore();
    }

    ctx.restore();

    // Centro
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, 2 * Math.PI);
    ctx.fillStyle = '#12121f';
    ctx.fill();
    ctx.strokeStyle = '#ff4d2e';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#ffcb05';
    ctx.font = 'bold 16px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎲', cx, cy + 1);
}

// ---------- Puntos ----------
async function calcularPuntosJugador(playerId) {
    if (!playerId) return 0;

    const { data: encounters } = await supabaseClient
        .from('encounters')
        .select('status, species, pid')
        .eq('player_id', playerId);

    const { data: bosses } = await supabaseClient
        .from('boss_progress')
        .select('flawless')
        .eq('player_id', playerId);

    // Contar derrotas totales (sin traer filas, solo el count)
    const { count: wipes } = await supabaseClient
        .from('run_history')
        .select('*', { count: 'exact', head: true })
        .eq('player_id', playerId);

    let puntos = 0;

    const esFantasma = (e) =>
        e.pid === 0 && (!e.species || e.species === 'Desconocido' || e.species === '???');

    (encounters || []).forEach(e => {
        if (esFantasma(e)) return;
        const fueCapturado = ['alive', 'gift', 'traded', 'fainted', 'sacrificed'].includes(e.status);
        if (fueCapturado) puntos += 1;
        if (e.status === 'fainted') puntos -= 2;
    });

    (bosses || []).forEach(b => {
        puntos += 2;
        if (b.flawless) puntos += 3;
    });

    // −5 por run perdida
    if (wipes > 0) puntos -= 5;

    return puntos;
}

// Actualiza la caché del perfil (se usa al cargar el tracker)
async function recalcularPuntos(playerId) {
    const puntos = await calcularPuntosJugador(playerId);
    await supabaseClient
        .from('profiles')
        .update({ total_points: puntos })
        .eq('id', playerId);
    return puntos;
}

// ---------- Jefes + historial + disponibles ----------
async function loadBossesAndRoulette(playerId) {
    const bossContainer = document.getElementById('boss-list-container');
    const spinsEl = document.getElementById('spins-available');
    const btnSpin = document.getElementById('btn-spin');
    const historyContainer = document.getElementById('roulette-history');

    if (!bossContainer || !spinsEl || !btnSpin || !historyContainer) return;

    const { data: bosses } = await supabaseClient
        .from('boss_progress').select('*').eq('player_id', playerId);

    const { data: spins } = await supabaseClient
        .from('roulette_spins').select('*').eq('player_id', playerId).order('created_at', { ascending: false });

    currentBossProgress = bosses || [];
    currentSpins = spins || [];

    const { data: wipes } = await supabaseClient
        .from('run_history').select('wiped_at').eq('player_id', playerId)
        .order('wiped_at', { ascending: false }).limit(1);
    lastWipeAt = wipes?.length ? new Date(wipes[0].wiped_at) : 0;

    const renderBossRow = (boss) => {
        const prog = currentBossProgress.find(b => b.boss_id === boss.id);
        const defeated = !!prog;
        const flawless = prog ? prog.flawless : false;
        const typeLabel = boss.isGym ? "(Gimnasio)" : "(Liga)";

        return `
            <div class="route-row" style="grid-template-columns: 1.5fr 1fr 1.5fr;">
                <span><strong>${boss.name}</strong> ${typeLabel}</span>
                <span>
                    <label style="cursor:pointer;">
                        <input type="checkbox" ${defeated ? 'checked' : ''}
                               onchange="toggleBoss(${boss.id}, '${boss.name}', ${boss.isGym}, this.checked)">
                        Derrotado
                    </label>
                </span>
                <span>
                    <label style="cursor:pointer; opacity: ${defeated ? 1 : 0.4};">
                        <input type="checkbox" ${flawless ? 'checked' : ''} ${defeated ? '' : 'disabled'}
                               onchange="toggleBossFlawless(${boss.id}, this.checked)">
                        Sin muertes (+3)
                    </label>
                </span>
            </div>
        `;
    };

    const gyms = BOSS_LIST.filter(b => b.isGym);
    const liga1 = BOSS_LIST.filter(b => !b.isGym && b.round === 1);
    const liga2 = BOSS_LIST.filter(b => !b.isGym && b.round === 2);

    bossContainer.innerHTML = `
        <h4 class="section-subtitle">Gimnasios</h4>
        ${gyms.map(renderBossRow).join('')}

        <h4 class="section-subtitle">Alto Mando y Campeón (1ª vuelta)</h4>
        ${liga1.map(renderBossRow).join('')}

        <h4 class="section-subtitle">Alto Mando y Campeón (2ª vuelta)</h4>
        ${liga2.map(renderBossRow).join('')}
    `;

    const available = availableSpins();

    spinsEl.textContent = available;
    btnSpin.disabled = available <= 0 || isSpinning;

    historyContainer.innerHTML = currentSpins.length === 0
        ? '<p class="lead">Aún no hay giros registrados.</p>'
        : currentSpins.map(s => `
            <div class="route-row" style="grid-template-columns: 2fr 1.5fr;">
                <span>🎁 <strong>${s.prize_name}</strong></span>
                <span style="color:var(--text-dim); font-size:0.85rem;">${new Date(s.created_at).toLocaleString()}</span>
            </div>
        `).join('');

    const { data: encForDefeat } = await supabaseClient
        .from('encounters')
        .select('status, species, pid')
        .eq('player_id', playerId);

    const esFantasmaLocal = (e) =>
        e.pid === 0 && (!e.species || e.species === 'Desconocido' || e.species === '???');

    const vivosCount = (encForDefeat || []).filter(e =>
        !esFantasmaLocal(e) && ['alive', 'gift', 'traded'].includes(e.status)
    ).length;

    const btnDefeat = document.getElementById('btn-declare-defeat');
    const defeatStatus = document.getElementById('defeat-status');

    if (btnDefeat) {
        btnDefeat.disabled = vivosCount > 0;
        if (defeatStatus) {
            defeatStatus.textContent = vivosCount > 0
                ? `Aún tienes ${vivosCount} Pokémon vivos.`
                : 'No te quedan Pokémon vivos. Puedes declarar la derrota.';
            defeatStatus.style.color = vivosCount > 0 ? 'var(--text-dim)' : 'var(--negative)';
        }
    }

    if (!isSpinning) drawWheel();
}

window.toggleBoss = async function (bossId, bossName, isGym, isChecked) {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) return;

    if (isChecked) {
        await supabaseClient.from('boss_progress').upsert({
            player_id: session.user.id,
            boss_id: bossId,
            boss_name: bossName,
            is_gym: isGym,
            flawless: false
        }, { onConflict: 'player_id,boss_id' });
    } else {
        await supabaseClient.from('boss_progress').delete()
            .eq('player_id', session.user.id).eq('boss_id', bossId);
    }
    await loadMyPokemon();
};

window.toggleBossFlawless = async function (bossId, isFlawless) {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) return;

    await supabaseClient.from('boss_progress')
        .update({ flawless: isFlawless })
        .eq('player_id', session.user.id).eq('boss_id', bossId);
    await loadMyPokemon();
};

// ---------- Girar ----------
async function finishSpin(prize) {
    const spinResult = document.getElementById('spin-result');
    if (spinResult) {
        spinResult.textContent = `¡Resultado: ${prize.name}!`;
        spinResult.style.color = prize.key === 'nothing' ? 'var(--text-dim)' : 'var(--gold)';
    }

    isSpinning = false;

    const btnSpin = document.getElementById('btn-spin');
    if (btnSpin) btnSpin.textContent = 'Girar Ruleta';

    await loadMyPokemon();
}

async function spinRoulette() {
    if (isSpinning || availableSpins() <= 0) return;

    isSpinning = true;
    const btnSpin = document.getElementById('btn-spin');
    const spinResult = document.getElementById('spin-result');
    if (btnSpin) { btnSpin.disabled = true; btnSpin.textContent = 'Girando...'; }
    if (spinResult) spinResult.textContent = '';

    // Supabase sortea y guarda el premio ANTES de animar
    const { data: selectedIndex, error } = await supabaseClient.rpc('girar_ruleta');
    if (error) {
        console.error(error);
        isSpinning = false;
        if (btnSpin) btnSpin.textContent = 'Girar Ruleta';
        if (spinResult) spinResult.textContent = 'No se pudo girar. Recarga la página y revisa tu historial.';
        await loadMyPokemon();
        return;
    }

    const sectorCount = WHEEL_SECTORS.length;
    const selectedPrize = ROULETTE_PRIZES[WHEEL_SECTORS[selectedIndex]];

    // Ángulo central del sector elegido
    const slice = (2 * Math.PI) / sectorCount;
    const midAngle = selectedIndex * slice + slice / 2;

    // Rotación objetivo para que el puntero (arriba = -PI/2) apunte al centro del sector
    const targetMod = ((-Math.PI / 2) - midAngle) % (2 * Math.PI);
    const currentMod = wheelRotation % (2 * Math.PI);
    let delta = targetMod - currentMod;
    if (delta < 0) delta += 2 * Math.PI;

    const turns = 6;
    const targetRotation = wheelRotation + delta + turns * 2 * Math.PI;

    const duration = 4200;
    const start = performance.now();
    const startRotation = wheelRotation;

    function animate(now) {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        wheelRotation = startRotation + (targetRotation - startRotation) * eased;
        drawWheel();

        if (t < 1) {
            requestAnimationFrame(animate);
        } else {
            wheelRotation = targetRotation % (2 * Math.PI);
            drawWheel();
            finishSpin(selectedPrize);
        }
    }
    requestAnimationFrame(animate);
}

const btnSpinEl = document.getElementById('btn-spin');
if (btnSpinEl) {
    btnSpinEl.addEventListener('click', spinRoulette);
}

const btnDefeatEl = document.getElementById('btn-declare-defeat');
if (btnDefeatEl) {
    btnDefeatEl.addEventListener('click', declararDerrota);
}

document.addEventListener('DOMContentLoaded', drawWheel);