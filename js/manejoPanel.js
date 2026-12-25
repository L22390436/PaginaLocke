// Menú, resumen, buscadores y selección del panel de entrenador
(() => {
    const panel = document.getElementById('dashboard-view');
    const $ = id => document.getElementById(id);

    panel.addEventListener('click', e => {
        const nav = e.target.closest('.panel-nav-btn');
        if (nav) {
            panel.querySelectorAll('.panel-nav-btn').forEach(b => b.classList.toggle('active', b === nav));
            panel.querySelectorAll('.panel-view').forEach(v => v.classList.toggle('active', v.dataset.panel === nav.dataset.view));
        }
        const card = e.target.closest('.pokemon-card');
        if (card && !e.target.closest('button')) select(card);
    });
    panel.addEventListener('keydown', e => {
        if (e.key === 'Enter' && e.target.matches('.pokemon-card')) select(e.target);
    });
    function select(card) {
        const was = card.classList.contains('selected');
        panel.querySelectorAll('.pokemon-card').forEach(c => c.classList.remove('selected'));
        card.classList.toggle('selected', !was);
    }

    function filter() {
        const q = $('route-search').value.toLowerCase(), f = $('route-filter').value;
        $('route-list-container').querySelectorAll('.route-row').forEach(row => {
            const state = row.querySelector('.route-select').value;
            row.hidden = !row.textContent.split('Pendiente')[0].toLowerCase().includes(q) || (f !== 'all' && state !== f);
        });
    }
    ['route-search', 'route-filter'].forEach(id => $(id).addEventListener('input', filter));

    let timer;
    async function summary() {
        filter();
        const { data: { session } } = await supabaseClient.auth.getSession();
        if (!session) return;
        const count = sel => panel.querySelectorAll(sel).length;
        $('stat-alive').textContent = count('#party-grid .pokemon-card, #box-grid .pokemon-card');
        $('stat-dead').textContent = count('#dead-grid .pokemon-card');
        $('stat-badges').textContent = currentBossProgress.filter(b => b.is_gym).length + '/8';
        $('stat-spins').textContent = $('spins-available').textContent;
        $('stat-points').textContent = await calcularPuntosJugador(session.user.id);
    }
    // Se actualiza cuando los otros archivos redibujan las listas
    const watch = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(summary, 250); });
    ['party-grid', 'box-grid', 'dead-grid', 'route-list-container', 'boss-list-container', 'roulette-history']
        .forEach(id => watch.observe($(id), { childList: true }));

    // Arrastrar y soltar el .sav
    const zone = $('drop-zone');
    zone.addEventListener('dragover', e => e.preventDefault());
    zone.addEventListener('drop', e => {
        e.preventDefault();
        $('sav-file-input').files = e.dataTransfer.files;
        $('sav-file-input').dispatchEvent(new Event('change'));
    });
})();