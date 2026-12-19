// Manejo de pestañas
const tabButtons = document.querySelectorAll('.tab-button');
const tabPanels = document.querySelectorAll('.tab-panel');

document.querySelectorAll('.tab-button').forEach(button => {
    button.addEventListener('click', () => {
        const targetId = button.dataset.tab;

        document.querySelectorAll('.tab-button').forEach(b => {
            b.classList.remove('active');
            b.setAttribute('aria-selected', 'false');
        });
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));

        button.classList.add('active');
        button.setAttribute('aria-selected', 'true');
        const panel = document.getElementById(targetId);
        if (panel) panel.classList.add('active');
    });
});

// Sub-pestañas del Tracker
document.querySelectorAll('.sub-tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('.sub-tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.sub-tab-content').forEach(c => c.classList.remove('active'));

        e.target.classList.add('active');
        const targetId = `subtab-${e.target.dataset.subtab}`;
        const panel = document.getElementById(targetId);
        if (panel) panel.classList.add('active');
    });
});;

if (targetId === 'ranking' && typeof loadRanking === 'function') {
    loadRanking();
}