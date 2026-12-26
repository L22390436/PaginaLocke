// Config Supabase (mismos valores que la app principal)
const SUPABASE_URL = 'https://lloihdxxckkfcunzmhix.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_ggSHYHmqxwI_cC49Xy-YbA_JxI4RO2z';
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Parámetros de URL
const params = new URLSearchParams(window.location.search);
const userParam = params.get('user') || params.get('username');
const idParam = params.get('id');
const p1Duration = parseInt(params.get('p1') || '15000', 10); // Jugador
const p2Duration = parseInt(params.get('p2') || '10000', 10); // Jefes
const p3Duration = parseInt(params.get('p3') || '4000', 10);  // Marca de agua
// Cada 60 s por defecto y nunca menos de 30 s, para cuidar la cuota de Supabase
const refreshInterval = Math.max(30000, parseInt(params.get('refresh'), 10) || 60000);
const COLUMNS = 'id,username,avatar_url,country_code,points,alive_count,dead_count,bosses_count,'
    + 'gyms_done,gyms_flawless,e4_done,e4_flawless,e4_rematch_done,e4_rematch_flawless';

// Evita que un texto (nombre, avatar, URL) se interprete como HTML
const escapeHtml = v => String(v ?? '').replace(/[&<>"']/g, ch =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const watermarkText = params.get('watermark') || 'NUZLOCKE RANDOMIZADO';

// Estado
let playerData = null;
let playerRank = 0;
let totalPlayers = 0;

const PHASES = ['player', 'bosses', 'watermark'];
const DURATIONS = [p1Duration, p2Duration, p3Duration];

let carouselTimer = null;
let currentPhase = 0;

// Mismo orden y desempate que el ranking principal
function sortRows(a, b) {
    if (b.points !== a.points) return b.points - a.points;
    if (b.alive_count !== a.alive_count) return b.alive_count - a.alive_count;
    if (a.dead_count !== b.dead_count) return a.dead_count - b.dead_count;
    if (b.bosses_count !== a.bosses_count) return b.bosses_count - a.bosses_count;
    return (a.username || '').localeCompare(b.username || '');
}

async function loadData() {
    const { data, error } = await supabaseClient.from('ranking_view').select(COLUMNS);
    if (error) {
        console.error('Overlay: error al consultar ranking_view', error);
        return false;
    }

    const rows = (data || []).slice().sort(sortRows);
    totalPlayers = rows.length;

    let idx = -1;
    if (idParam) {
        idx = rows.findIndex(r => r.id === idParam);
    } else if (userParam) {
        const target = userParam.toLowerCase();
        idx = rows.findIndex(r => (r.username || '').toLowerCase() === target);
    }

    if (idx < 0) {
        playerData = null;
        playerRank = 0;
        return false;
    }

    playerData = rows[idx];
    playerRank = idx + 1;
    return true;
}

function renderPlayer() {
    const el = document.getElementById('phase-player');
    if (!playerData) {
        el.innerHTML = `
            <div class="player-card">
                <div class="player-info">
                    <div class="player-name">Sin datos</div>
                    <div class="player-rank">#--<span class="rank-total"> / ${totalPlayers || '--'}</span></div>
                </div>
            </div>`;
        return;
    }

    const name = playerData.username || 'Entrenador';
    const avatar = playerData.avatar_url
        || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1b1b2e&color=ffcb05&bold=true`;
    const flag = playerData.country_code
        ? `<img class="player-flag" src="https://flagcdn.com/w40/${escapeHtml(playerData.country_code.toLowerCase())}.png" alt="">`
        : '';

    el.innerHTML = `
        <div class="player-card">
            <img class="player-avatar" src="${escapeHtml(avatar)}" alt="">
            <div class="player-info">
                <div class="player-name">${escapeHtml(name)} ${flag}</div>
                <div class="player-rank">#${playerRank}<span class="rank-total"> / ${totalPlayers}</span></div>
                <div class="player-stats">
                    <div class="stat points"><span>Puntos</span><span class="stat-value">${playerData.points ?? 0}</span></div>
                    <div class="stat alive"><span>Vivos</span><span class="stat-value">${playerData.alive_count}</span></div>
                    <div class="stat dead"><span>Muertos</span><span class="stat-value">${playerData.dead_count}</span></div>
                </div>
            </div>
        </div>`;
}

function renderBosses() {
    const el = document.getElementById('phase-bosses');
    if (!playerData) {
        el.innerHTML = '';
        return;
    }

    const gymsDone = Array.isArray(playerData.gyms_done) ? playerData.gyms_done : [];
    const gymsFlawless = Array.isArray(playerData.gyms_flawless) ? playerData.gyms_flawless : [];
    const e4Done = Array.isArray(playerData.e4_done) ? playerData.e4_done : [];
    const e4Flawless = Array.isArray(playerData.e4_flawless) ? playerData.e4_flawless : [];
    const e4rDone = Array.isArray(playerData.e4_rematch_done) ? playerData.e4_rematch_done : [];
    const e4rFlawless = Array.isArray(playerData.e4_rematch_flawless) ? playerData.e4_rematch_flawless : [];

    const renderPip = (label, done, flawless, title) => {
        const cls = done ? (flawless ? 'done flawless' : 'done') : '';
        const t = done ? `${title}${flawless ? ' · sin muertes' : ''}` : `${title} · pendiente`;
        return `<span class="gym-pip ${cls}" title="${t}">${label}</span>`;
    };

    const gymPips = Array.from({ length: 8 }, (_, i) => {
        const id = i + 1;
        return renderPip(id, gymsDone.includes(id), gymsFlawless.includes(id), `Gimnasio ${id}`);
    }).join('');

    const E4_NAMES = ['Lorelei', 'Bruno', 'Agatha', 'Lance', 'Campeón'];

    const e4Pips = Array.from({ length: 5 }, (_, i) => {
        const id = 9 + i;
        return renderPip(i + 1, e4Done.includes(id), e4Flawless.includes(id), E4_NAMES[i]);
    }).join('');

    const e4rPips = Array.from({ length: 5 }, (_, i) => {
        const id = 14 + i;
        return renderPip(i + 1, e4rDone.includes(id), e4rFlawless.includes(id), `${E4_NAMES[i]} (2ª)`);
    }).join('');

    el.innerHTML = `
        <div class="bosses-panel">
            <div class="bosses-row-title">Gimnasios</div>
            <div class="bosses-row">${gymPips}</div>

            <div class="bosses-row-title">Alto Mando y Campeón</div>
            <div class="bosses-row"><span class="row-tag">1ª</span>${e4Pips}</div>
            <div class="bosses-row"><span class="row-tag">2ª</span>${e4rPips}</div>
        </div>`;
}

function renderWatermark() {
    const el = document.getElementById('phase-watermark');
    el.innerHTML = `<div class="watermark">${escapeHtml(watermarkText)}</div>`;
}

function showPhase(index) {
    document.querySelectorAll('.phase').forEach((p, i) => {
        p.classList.toggle('active', i === index);
    });
}

function startCarousel() {
    if (carouselTimer) clearTimeout(carouselTimer);
    currentPhase = 0;

    function tick() {
        showPhase(currentPhase);
        const dur = DURATIONS[currentPhase];
        currentPhase = (currentPhase + 1) % PHASES.length;
        carouselTimer = setTimeout(tick, dur);
    }
    tick();
}

async function init() {
    await loadData();
    renderPlayer();
    renderBosses();
    renderWatermark();
    startCarousel();

    // Refresco periódico de datos sin reiniciar el carrusel
    setInterval(async () => {
        await loadData();
        renderPlayer();
        renderBosses();
    }, refreshInterval);
}

init();