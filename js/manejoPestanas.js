// Manejo de pestañas
const TABS_VALIDOS = ['inicio', 'reglas', 'calendario', 'ranking', 'tracker', 'creditos'];

function activarPestana(targetId, actualizarUrl = true) {
    if (!TABS_VALIDOS.includes(targetId)) targetId = 'inicio';

    document.querySelectorAll('.tab-button').forEach(b => {
        const isActive = b.dataset.tab === targetId;
        b.classList.toggle('active', isActive);
        b.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    document.querySelectorAll('.tab-panel').forEach(p => {
        p.classList.toggle('active', p.id === targetId);
    });

    if (actualizarUrl) {
        const url = new URL(window.location.href);
        url.searchParams.set('tab', targetId);
        history.replaceState(null, '', url.toString());
    }

    try {
        localStorage.setItem('nuzlocke_active_tab', targetId);
    } catch (e) { /* ignorar si está bloqueado */ }

    if (targetId === 'ranking') {
        if (typeof cargarRankingSiToca === 'function') cargarRankingSiToca();
        else if (typeof loadRanking === 'function') loadRanking();
    }
}

// Clic en pestañas principales
document.querySelectorAll('.tab-button').forEach(button => {
    button.addEventListener('click', () => {
        activarPestana(button.dataset.tab, true);
    });
});

// Restaurar pestaña al cargar / recargar
document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    let inicial = params.get('tab');

    if (!inicial || !TABS_VALIDOS.includes(inicial)) {
        try {
            inicial = localStorage.getItem('nuzlocke_active_tab');
        } catch (e) {}
    }

    activarPestana(inicial || 'inicio', true);
});