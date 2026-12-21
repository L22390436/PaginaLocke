// Manejo del raking
let rankingInterval = null;
const rankingTabState = {}; // { playerId: 'gyms' | 'liga' }

async function loadRanking() {
    const list = document.getElementById('ranking-list');
    if (!list) return;

    const { data, error } = await supabaseClient
        .from('ranking_view')
        .select('*');

    if (error) {
        console.error("Error al cargar ranking:", error);
        list.innerHTML = `<p class="lead" style="color: var(--negative);">No se pudo cargar el ranking.</p>`;
        return;
    }

    // Orden + desempate
    const rows = (data || []).slice().sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.alive_count !== a.alive_count) return b.alive_count - a.alive_count;
        if (a.dead_count !== b.dead_count) return a.dead_count - b.dead_count;
        if (b.bosses_count !== a.bosses_count) return b.bosses_count - a.bosses_count;
        return (a.username || '').localeCompare(b.username || '');
    });

    if (rows.length === 0) {
        list.innerHTML = '<p class="lead">Aún no hay participantes registrados.</p>';
        return;
    }

    // Guardar qué pestaña estaba activa en cada tarjeta (para no resetearla en el auto-refresco)
    list.querySelectorAll('.rank-card').forEach(card => {
        const pid = card.dataset.playerId;
        const activeTab = card.querySelector('.gym-tab.active')?.dataset.gymTab;
        if (pid && activeTab) rankingTabState[pid] = activeTab;
    });

    list.innerHTML = rows.map((r, idx) => {
        const pos = idx + 1;
        const rankClass = pos <= 3 ? `rank-${pos}` : '';
        const displayName = r.username || 'Entrenador';
        const avatar = r.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=1b1b2e&color=ffcb05&bold=true`;
        const flagHtml = r.country_code
            ? `<img class="rank-flag" src="https://flagcdn.com/w40/${r.country_code.toLowerCase()}.png" alt="${r.country_code}">`
            : '';

        // Gimnasios 1..8
        const gymsDone = Array.isArray(r.gyms_done) ? r.gyms_done : [];
        const gymsFlawless = Array.isArray(r.gyms_flawless) ? r.gyms_flawless : [];

        const gymPips = Array.from({ length: 8 }, (_, i) => {
            const gymId = i + 1;
            const done = gymsDone.includes(gymId);
            const flawless = gymsFlawless.includes(gymId);
            const cls = done ? (flawless ? 'done flawless' : 'done') : '';
            const title = done
                ? `Gimnasio ${gymId}${flawless ? ' · sin muertes' : ''}`
                : `Gimnasio ${gymId} · pendiente`;
            return `<span class="gym-pip ${cls}" title="${title}">${gymId}</span>`;
        }).join('');

        // --- Liga (Alto Mando + Campeón, 2 vueltas) ---
        const E4_MEMBERS = ['Lorelei', 'Bruno', 'Agatha', 'Lance', 'Campeón'];

        const renderE4Row = (doneArr, flawlessArr, baseId) => {
            return Array.from({ length: 5 }, (_, i) => {
                const bossId = baseId + i;
                const done = doneArr.includes(bossId);
                const flawless = flawlessArr.includes(bossId);
                const cls = done ? (flawless ? 'done flawless' : 'done') : '';
                const title = done
                    ? `${E4_MEMBERS[i]}${flawless ? ' · sin muertes' : ''}`
                    : `${E4_MEMBERS[i]} · pendiente`;
                return `<span class="gym-pip ${cls}" title="${title}">${i + 1}</span>`;
            }).join('');
        };

        const e4Done = Array.isArray(r.e4_done) ? r.e4_done : [];
        const e4Flawless = Array.isArray(r.e4_flawless) ? r.e4_flawless : [];
        const e4RematchDone = Array.isArray(r.e4_rematch_done) ? r.e4_rematch_done : [];
        const e4RematchFlawless = Array.isArray(r.e4_rematch_flawless) ? r.e4_rematch_flawless : [];

        const e4Row1 = renderE4Row(e4Done, e4Flawless, 9);
        const e4Row2 = renderE4Row(e4RematchDone, e4RematchFlawless, 14);
        const e4Total = e4Done.length + e4RematchDone.length;

        const activeTab = rankingTabState[r.id] || 'gyms';

        const twitchHtml = r.twitch_url
            ? `<a class="btn-twitch" href="${r.twitch_url}" target="_blank" rel="noopener">Twitch</a>`
            : `<span class="twitch-off">Sin canal</span>`;

        return `
            <div class="rank-card ${rankClass}" data-player-id="${r.id}">
                <div class="rank-pos">#${pos}</div>

                <div class="rank-player">
                    <img class="rank-avatar" src="${avatar}" alt="${displayName}">
                    <div class="rank-info">
                        <div class="rank-name-row">
                            <span>${displayName}</span>
                            ${flagHtml}
                        </div>
                        <div class="rank-sub">Wipes: ${r.wipes}</div>
                    </div>
                </div>

                <div class="rank-points-box">
                    <div class="rank-points">${r.points}</div>
                    <div class="rank-points-label">Puntos</div>
                </div>

                <div class="rank-status-box">
                    <span class="status-pill pill-alive"><span>Vivos</span><span>${r.alive_count}</span></span>
                    <span class="status-pill pill-dead"><span>Muertos</span><span>${r.dead_count}</span></span>
                </div>

                <div class="rank-gyms-box">
                    <div class="gym-tabs">
                        <button type="button"
                                class="gym-tab ${activeTab === 'gyms' ? 'active' : ''}"
                                data-gym-tab="gyms">
                            Gimnasios <span class="gym-tab-count">${gymsDone.length}/8</span>
                        </button>
                        <button type="button"
                                class="gym-tab ${activeTab === 'liga' ? 'active' : ''}"
                                data-gym-tab="liga">
                            Liga <span class="gym-tab-count">${e4Total}/10</span>
                        </button>
                    </div>

                    <div class="gym-tab-panel ${activeTab === 'gyms' ? 'active' : ''}" data-gym-panel="gyms">
                        <div class="badge-row">${gymPips}</div>
                    </div>

                    <div class="gym-tab-panel ${activeTab === 'liga' ? 'active' : ''}" data-gym-panel="liga">
                        <div class="liga-row">
                            <span class="liga-tag">1ª</span>
                            <div class="badge-row">${e4Row1}</div>
                        </div>
                        <div class="liga-row">
                            <span class="liga-tag">2ª</span>
                            <div class="badge-row">${e4Row2}</div>
                        </div>
                    </div>
                </div>

                <div class="rank-twitch-box">
                    ${twitchHtml}
                </div>
            </div>
        `;
    }).join('');
}

// Refresco automático cuando la pestaña está visible (cada 20 s)
function startRankingAutoRefresh() {
    if (rankingInterval) clearInterval(rankingInterval);
    rankingInterval = setInterval(() => {
        const panel = document.getElementById('ranking');
        if (panel && panel.classList.contains('active')) {
            loadRanking();
        }
    }, 5000); // antes 20000
}

document.addEventListener('DOMContentLoaded', () => {
    loadRanking();
    startRankingAutoRefresh();

    const btn = document.getElementById('btn-refresh-ranking');
    if (btn) btn.addEventListener('click', loadRanking);
});

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        const panel = document.getElementById('ranking');
        if (panel && panel.classList.contains('active')) {
            loadRanking();
        }
    }
});

document.addEventListener('click', (e) => {
    const tab = e.target.closest('.gym-tab');
    if (!tab) return;
    const box = tab.closest('.rank-gyms-box');
    const card = tab.closest('.rank-card');
    if (!box) return;

    const target = tab.dataset.gymTab;
    if (card && card.dataset.playerId) {
        rankingTabState[card.dataset.playerId] = target;
    }

    box.querySelectorAll('.gym-tab').forEach(t => t.classList.toggle('active', t === tab));
    box.querySelectorAll('.gym-tab-panel').forEach(p => {
        p.classList.toggle('active', p.dataset.gymPanel === target);
    });
});