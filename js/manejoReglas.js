(() => {
    const panel = document.getElementById('reglas');
    const stage = panel.querySelector('.rules-content');
    const links = [...panel.querySelectorAll('.rules-index a')];

    // Cada apartado = un título .section-title y todo lo que le sigue
    const sections = [];
    [...stage.children].forEach(el => {
        if (el.matches('.section-title')) {
            const box = document.createElement('div');
            box.className = 'rules-section';
            box.dataset.id = el.id;
            sections.push(box);
        }
        sections.at(-1)?.appendChild(el);
    });
    stage.replaceChildren(...sections);

    // Conserva la numeración de las listas al paginar
    stage.querySelectorAll('ol').forEach(ol => [...ol.children].forEach((li, i) => li.value = i + 1));

    const pager = document.createElement('div');
    pager.className = 'rules-pager';
    pager.innerHTML = '<button type="button">Anterior</button><span aria-live="polite"></span><button type="button">Siguiente</button>';
    stage.after(pager);
    const [prev, label, next] = pager.children;

    let section = 0, page = 0, pages = [];

    const unitsOf = box => [...box.querySelectorAll('li, .evo-item, tbody tr')];

    // Muestra solo los elementos indicados (y oculta listas o tablas vacías)
    function display(box, visible) {
        unitsOf(box).forEach(u => u.hidden = !visible.includes(u));
        box.querySelectorAll('.group, ol, ul, .evo-grid, .table-wrapper').forEach(c =>
            c.hidden = !unitsOf(c).some(u => !u.hidden));
    }

    // Reparte los elementos en páginas según el alto disponible
    function paginate(box) {
        const result = [[]];
        unitsOf(box).forEach(unit => {
            const last = result.at(-1);
            display(box, [...last, unit]);
            if (last.length && stage.scrollHeight > stage.clientHeight + 1) result.push([unit]);
            else last.push(unit);
        });
        return result;
    }

    function render() {
        if (!stage.clientHeight) return; // pestaña oculta
        const box = sections[section];
        sections.forEach(s => s.hidden = s !== box);
        pages = paginate(box);
        page = Math.max(0, Math.min(page, pages.length - 1));
        display(box, pages[page]);
        stage.scrollTop = 0;
        label.textContent = `Página ${page + 1} de ${pages.length}`;
        prev.disabled = section === 0 && page === 0;
        next.disabled = section === sections.length - 1 && page === pages.length - 1;
        links.forEach(a => a.classList.toggle('current', a.hash === '#' + box.dataset.id));
    }

    // Transición: se desvanece, cambia y vuelve a aparecer
    function change(update) {
        stage.classList.add('fading');
        setTimeout(() => {
            update();
            render();
            stage.classList.remove('fading');
        }, 180);
    }

    function step(dir) {
        if ((dir < 0 ? prev : next).disabled) return;
        change(() => {
            page += dir;
            if (page < 0) { section--; page = Infinity; }         // última del anterior
            else if (page >= pages.length) { section++; page = 0; }
        });
    }

    prev.onclick = () => step(-1);
    next.onclick = () => step(1);
    links.forEach(a => a.addEventListener('click', e => {
        e.preventDefault();
        change(() => { section = sections.findIndex(s => '#' + s.dataset.id === a.hash); page = 0; });
    }));
    document.addEventListener('keydown', e => {
        if (!panel.classList.contains('active')) return;
        if (e.key === 'ArrowLeft') step(-1);
        if (e.key === 'ArrowRight') step(1);
    });

    new ResizeObserver(render).observe(stage);
    document.fonts.ready.then(render);
})();