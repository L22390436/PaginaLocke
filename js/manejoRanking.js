// Manejo del ranking
let rankingInterval = null;
let rankingRows = [];
let rankingSort = 'rank';
let liveUsers = new Set();
let lastLiveCheck = 0;

const twitchUser = url => twitchLink(url)?.split('/').pop().toLowerCase();

// Pregunta quién está en directo, como máximo una vez por minuto
async function refreshLive() {
    if (Date.now() - lastLiveCheck < 55000) return;
    const logins = rankingRows.map(r => twitchUser(r.twitch_url)).filter(Boolean);
    if (!logins.length) return;
    lastLiveCheck = Date.now();

    const { data, error } = await supabaseClient.functions.invoke('twitch-live', { body: { logins } });
    if (error) return console.warn('No se pudo consultar Twitch:', error);
    liveUsers = new Set(data.live);
    renderRanking();
}

const escapeHtml = v => String(v ?? '').replace(/[&<>"']/g, ch =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

// Acepta "usuario", "@usuario", "twitch.tv/usuario" o la URL completa
function twitchLink(value) {
    const user = String(value || '').trim()
        .replace(/^(https?:\/\/)?((www|m)\.)?twitch\.tv\//i, '')
        .replace(/^@/, '')
        .split(/[/?#]/)[0];
    return /^\w{2,25}$/.test(user) ? `https://www.twitch.tv/${user}` : null;
}

const list_ = v => Array.isArray(v) ? v : [];

function pips(names, done, flawless, firstId) {
    return names.map((name, i) => {
        const isDone = list_(done).includes(firstId + i);
        const isFlawless = list_(flawless).includes(firstId + i);
        const cls = isDone ? (isFlawless ? 'done flawless' : 'done') : '';
        const state = isDone ? (isFlawless ? ' · sin muertes' : '') : ' · pendiente';
        return `<span class="gym-pip ${cls}" title="${name}${state}">${i + 1}</span>`;
    }).join('');
}

const GYMS = Array.from({ length: 8 }, (_, i) => `Gimnasio ${i + 1}`);
const E4 = ['Lorelei', 'Bruno', 'Agatha', 'Lance', 'Campeón'];

const SORTS = {
    rank:  (a, b) => a.pos - b.pos,
    alive: (a, b) => b.alive_count - a.alive_count || a.pos - b.pos,
    dead:  (a, b) => a.dead_count - b.dead_count || a.pos - b.pos,
    gyms:  (a, b) => list_(b.gyms_done).length - list_(a.gyms_done).length || a.pos - b.pos
};

async function loadRanking() {
    const list = document.getElementById('ranking-list');
    if (!list) return;

    ultimaCarga = Date.now(); // evita dobles cargas

    const { data, error } = await supabaseClient
        .from('ranking_view')
        .select('id,username,avatar_url,country_code,twitch_url,points,alive_count,dead_count,wipes,bosses_count,gyms_done,gyms_flawless,e4_done,e4_flawless,e4_rematch_done,e4_rematch_flawless');

    if (error) {
        console.error("Error al cargar ranking:", error);
        list.innerHTML = `<p class="lead" style="color: var(--negative);">No se pudo cargar el ranking.</p>`;
        return;
    }

    // Orden + desempate
    rankingRows = (data || []).slice().sort((a, b) =>
        b.points - a.points ||
        b.alive_count - a.alive_count ||
        a.dead_count - b.dead_count ||
        b.bosses_count - a.bosses_count ||
        (a.username || '').localeCompare(b.username || '')
    ).map((r, i) => ({ ...r, pos: i + 1 }));

    renderRanking();
    refreshLive();
}

function renderRanking() {
    const list = document.getElementById('ranking-list');
    if (rankingRows.length === 0) {
        list.innerHTML = '<p class="lead">Aún no hay participantes registrados.</p>';
        return;
    }

    const head = `<div class="sb-row sb-head"><span>#</span><span>Jugador</span><span>Puntos</span>
        <span>Vivos / Muertos</span><span>Gimnasios</span><span>Liga · 2 vueltas</span><span></span></div>`;

    list.innerHTML = head + rankingRows.slice().sort(SORTS[rankingSort]).map(r => {
        const name = r.username || 'Entrenador';
        const avatar = r.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=1b1b2e&color=ffcb05&bold=true`;
        const flag = /^[a-z]{2}$/i.test(r.country_code || '')
            ? `<img class="rank-flag" src="https://flagcdn.com/w40/${r.country_code.toLowerCase()}.png" alt="${r.country_code}">`
            : '';
        const total = r.alive_count + r.dead_count;
        const alivePct = total ? Math.round(r.alive_count * 100 / total) : 0;
        const link = twitchLink(r.twitch_url);
        const live = liveUsers.has(twitchUser(r.twitch_url));
        const twitch = link
            ? `<a class="sb-twitch" href="${link}" target="_blank" rel="noopener" aria-label="Twitch de ${escapeHtml(name)}">Twitch</a>`
            : `<span class="sb-off" title="Sin canal">—</span>`;

        return `
            <div class="sb-row ${r.pos <= 3 ? `top-${r.pos}` : ''} ${live ? 'is-live' : ''}">
                <span class="sb-pos">#${r.pos}</span>
                <div class="sb-player">
                    <span class="sb-avatar-ring"><img class="sb-avatar" src="${escapeHtml(avatar)}" alt=""></span>
                    <div>
                        <div class="sb-name">${escapeHtml(name)} ${flag} ${live ? '<span class="sb-live">Directo</span>' : ''}</div>
                        <div class="sb-sub">Wipes: ${r.wipes}</div>
                    </div>
                </div>
                <div class="sb-points">${r.points} <small>pts</small></div>
                <div class="sb-life">
                    <div class="sb-bar ${total ? '' : 'empty'}"><i style="width:${alivePct}%"></i></div>
                    <div class="sb-counts"><span>${r.alive_count} vivos</span><span>${r.dead_count} muertos</span></div>
                </div>
                <div class="sb-pips">${pips(GYMS, r.gyms_done, r.gyms_flawless, 1)}</div>
                <div class="sb-league">
                    <div class="sb-pips">${pips(E4, r.e4_done, r.e4_flawless, 9)}</div>
                    <div class="sb-pips">${pips(E4, r.e4_rematch_done, r.e4_rematch_flawless, 14)}</div>
                </div>
                <div class="sb-link">${twitch}</div>
            </div>`;
    }).join('');
}

// Solo se consulta con el Ranking abierto y la pestaña a la vista
let ultimaCarga = 0;
function cargarRankingSiToca() {
    const panel = document.getElementById('ranking');
    if (document.visibilityState !== 'visible' || !panel?.classList.contains('active')) return;
    if (Date.now() - ultimaCarga < 55000) return;
    ultimaCarga = Date.now();
    loadRanking();
}

document.addEventListener('DOMContentLoaded', () => {
    cargarRankingSiToca();
    rankingInterval = setInterval(cargarRankingSiToca, 60000);
    document.getElementById('btn-refresh-ranking')?.addEventListener('click', loadRanking);
});
document.addEventListener('visibilitychange', cargarRankingSiToca);
document.addEventListener('click', e => {
    if (e.target.closest('[data-tab="ranking"]')) setTimeout(cargarRankingSiToca);
});

// Botones "Ordenar por"
document.addEventListener('click', (e) => {
    const btn = e.target.closest('.sb-sort button');
    if (!btn) return;
    rankingSort = btn.dataset.sort;
    btn.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('active', x === btn));
    renderRanking();
});