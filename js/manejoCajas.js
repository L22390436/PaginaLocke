// Ficha lateral (Equipo, Caja y Cementerio), cajas de 30 espacios y equipo junto a la caja
(() => {
    const $ = id => document.getElementById(id);
    const source = $('box-grid'), party = $('party-grid'), dead = $('dead-grid'), search = $('box-search');
    const cardsOf = grid => [...grid.querySelectorAll('.pokemon-card')];
    const el = (tag, cls) => Object.assign(document.createElement(tag), { className: cls || '' });
    const nameOf = card => card.querySelector('.pkm-header strong').textContent;

    function showCard(ficha, card, emptyText) {
        if (!card) { ficha.textContent = emptyText; return; }
        const copy = card.cloneNode(true);
        copy.removeAttribute('id');
        copy.removeAttribute('tabindex');
        copy.classList.remove('selected');
        ficha.replaceChildren(copy);
    }

    // Caja: ficha | cuadrícula | equipo
    const ui = el('div', 'pc');
    ui.innerHTML = `<div class="ficha"></div>
        <div class="pc-box">
            <div class="pc-head">
                <button type="button" aria-label="Caja anterior">‹</button>
                <strong aria-live="polite"></strong>
                <button type="button" aria-label="Caja siguiente">›</button>
            </div>
            <div class="pc-slots"></div>
        </div>
        <div class="pc-team"><h4>Equipo</h4><div></div></div>`;
    source.after(ui);
    const [prev, title, next] = ui.querySelector('.pc-head').children;
    const slots = ui.querySelector('.pc-slots'), team = ui.querySelector('.pc-team > div');
    const ficha = ui.querySelector('.ficha');
    let box = 0, selected = null;

    function pick(card, current, withName) {
        const btn = el('button', card && card === current ? 'current' : '');
        btn.type = 'button';
        btn.disabled = !card;
        if (!card) return btn;
        const img = card.querySelector('.sprite').cloneNode();
        btn.title = `${nameOf(card)} · ${img.dataset.species}`;
        btn.setAttribute('aria-label', btn.title);
        btn.append(img);
        if (withName) btn.append(Object.assign(el('span'), {
            textContent: `${nameOf(card)} · ${card.querySelector('.pkm-level').textContent}`
        }));
        btn.onclick = () => { selected = card.id; renderBox(); };
        return btn;
    }

    function renderBox() {
        const q = search.value.toLowerCase();
        const cards = cardsOf(source)
            .sort((a, b) => Number(a.id.slice(5)) - Number(b.id.slice(5)))
            .filter(c => c.textContent.toLowerCase().includes(q));
        const total = Math.max(1, Math.ceil(cards.length / 30));
        box = (box + total) % total;
        const page = cards.slice(box * 30, box * 30 + 30);
        const mates = cardsOf(party);
        const current = [...page, ...mates].find(c => c.id === selected) || page[0] || mates[0];

        title.textContent = `Caja ${box + 1} de ${total}`;
        slots.replaceChildren(...Array.from({ length: 30 }, (_, i) => pick(page[i], current)));
        team.replaceChildren(...Array.from({ length: 6 }, (_, i) => pick(mates[i], current, true)));
        showCard(ficha, current, q ? 'Sin resultados.' : 'Caja vacía.');
    }

    prev.onclick = () => { box--; selected = null; renderBox(); };
    next.onclick = () => { box++; selected = null; renderBox(); };
    search.addEventListener('input', () => { box = 0; selected = null; renderBox(); });

    // Equipo y Cementerio: ficha | tarjetas
    function withFicha(grid, emptyText) {
        const wrap = el('div', 'split'), side = el('div', 'ficha');
        grid.before(wrap);
        wrap.append(side, grid);
        let chosen = null;
        const render = () => {
            const cards = cardsOf(grid);
            const card = cards.find(c => c.id === chosen) || cards[0];
            cards.forEach(c => c.classList.toggle('selected', c === card));
            showCard(side, card, emptyText);
        };
        const choose = e => {
            const card = e.target.closest('.pokemon-card');
            if (!card || (e.type === 'keydown' && e.key !== 'Enter')) return;
            chosen = card.id;
            setTimeout(render); // después de manejoPanel
        };
        grid.addEventListener('click', choose);
        grid.addEventListener('keydown', choose);
        new MutationObserver(render).observe(grid, { childList: true });
        render();
    }
    withFicha(party, 'Sin Pokémon en el equipo.');
    withFicha(dead, 'Sin bajas por ahora.');

    const watch = new MutationObserver(renderBox);
    watch.observe(source, { childList: true });
    watch.observe(party, { childList: true });
    renderBox();
})();