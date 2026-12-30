// Ayudas (?) del panel de entrenador, con diapositivas
(() => {
    const CONFIANZA = '<p class="ay-nota">Este sistema se basa en la confianza. Si se detectan anomalías, se tomarán las medidas necesarias.</p>';
    const b = t => `<strong>${t}</strong>`;
    // Cada diapositiva: [título, texto, imagen opcional en img/ayuda/]
    const AYUDAS = {
        subir: [['Cómo registrar tu partida', `<ol><li>Juega con normalidad.</li><li>Anota las rutas en las que no hubo captura.</li><li>Cuando pares, sube tu .sav.</li><li>Marca muertes y líderes.</li></ol>`, 'subir']],
        equipo: [['Tu equipo', 'Aquí está tu equipo: los Pokémon que llevabas contigo en el último .sav que subiste.', 'equipo']],
        rutas: [
            ['Para qué sirve', 'Lleva el control de lo que pasó en cada ruta.', 'rutas'],
            ['Pendiente', 'Es el estado por defecto. Ayuda a saber qué rutas faltan y qué capturas quedan por considerar.', 'rutas-pendiente'],
            ['Muerto', `Se marca cuando el Pokémon de la ruta se debilita antes de capturarlo. ${b('Esta acción no resta puntos.')}<p class="ay-nota">No es lo mismo debilitar a un Pokémon ya capturado que debilitar al que ibas a capturar.</p>`, 'rutas-muerto'],
            ['Se escapó', `Se marca cuando el Pokémon de la ruta se escapa o te echa del combate. ${b('Esta acción no resta puntos.')}`, 'rutas-escapo'],
            ['Anulado (Ruleta)', `Se marca cuando la Ruleta te hace perder una ruta. ${b('Tampoco resta puntos.')}`, 'rutas-anulado'],
            ['Capturado', `No hace falta que marques cada captura mientras juegas. Al subir tu .sav, los Pokémon que atrapaste ${b('se registran solos')} en su ruta, así que puedes jugar con calma y subir la partida al terminar.<p class="ay-nota">Lo que sí debes marcar son las rutas sin captura (Muerto, Se escapó o Anulado), porque el .sav no lo sabe.</p>`, 'rutas-capturado'],
            ['Si lo marcas a mano', 'Puedes escribir qué Pokémon fue y su apodo. Escribe bien la especie para que se una con tu .sav. En el Ranking contará cuando subas la partida.', 'rutas-manual']
        ],
        caja: [['Caja', 'Aquí aparecen los Pokémon capturados que no van en tu equipo. Selecciona uno para marcarlo como debilitado o sacrificado.<p>Si uno aparece como extra por revisar y es tu huevo, puedes usar “Mover a Huevo”.</p>', 'caja']],
        muertos: [
            ['Cementerio', `Aquí aparecen los debilitados y sacrificados. ${b('Un debilitado resta dos puntos')}; un sacrificado no tiene penalización.<p class="ay-nota">Usa “Sacrificar” solo cuando la Ruleta te dé ese premio.</p>`, 'cementerio'],
            ['Revivir por la Ruleta', 'Si la Ruleta te da el premio Revivir, puedes revivir un Pokémon a elección.', 'cementerio-ruleta'],
            ['Revivir por error', `Si marcaste un Pokémon como debilitado por error, puedes revertirlo: recuperas los puntos y vuelve a tu equipo o caja.${CONFIANZA}`, 'cementerio-error']
        ],
        lideres: [['Líderes y Alto Mando', `Al derrotar a un líder o miembro del Alto Mando, marca “Derrotado” (+2 puntos). Si ningún Pokémon se debilitó en el encuentro, marca también “Sin muertes” (+3).${CONFIANZA}`, 'lideres']],
        ruleta: [
            ['La ruleta del evento', 'Ganas una tirada por cada líder de gimnasio: ocho en total. “Volver a girar” no gasta tirada.', 'ruleta'],
            ['Historial de giros', 'Aquí puedes consultar los premios que te han salido.', 'ruleta-historial'],
            ['Probabilidad de cada premio', tablaPremios]
        ]
    };

    // La tabla se calcula con la ruleta real (manejoRuleta.js)
    function tablaPremios() {
        const total = WHEEL_SECTORS.length;
        const filas = Object.values(ROULETTE_PRIZES)
            .map(p => [p.name, WHEEL_SECTORS.filter(k => k === p.key).length])
            .sort((x, y) => y[1] - x[1])
            .map(([nombre, n]) => `<tr><td>${nombre}</td><td>${(n * 100 / total).toFixed(1)} %</td></tr>`);
        return `<table><tr><th>Premio</th><th>Probabilidad por giro</th></tr>${filas.join('')}</table>`;
    }

    const dlg = document.createElement('dialog');
    dlg.className = 'ayuda';
    dlg.setAttribute('aria-labelledby', 'ay-titulo');
    dlg.innerHTML = `<div class="ay-caja">
        <button type="button" class="ay-x" aria-label="Cerrar">✕</button>
        <h3 id="ay-titulo"></h3>
        <div class="ay-medio">
            <button type="button" class="ay-flecha" aria-label="Anterior">‹</button>
            <div class="ay-imagen"></div>
            <button type="button" class="ay-flecha" aria-label="Siguiente">›</button>
        </div>
        <div class="ay-puntos"></div>
        <div class="ay-texto" aria-live="polite"></div>
    </div>`;
    document.body.append(dlg);
    const q = s => dlg.querySelector(s);
    const [prev, next] = dlg.querySelectorAll('.ay-flecha');
    let slides = [], i = 0;

    function pintar() {
        const [titulo, texto, imagen] = slides[i];
        q('h3').textContent = titulo;
        q('.ay-texto').innerHTML = typeof texto === 'function' ? texto() : texto;
        const hueco = q('.ay-imagen');
        hueco.replaceChildren();
        if (imagen) {
            const img = new Image();
            img.alt = '';
            img.onerror = () => img.remove(); // sin captura todavía: solo texto
            img.src = `img/ayuda/${imagen}.png`;
            hueco.append(img);
        }
        prev.hidden = next.hidden = slides.length < 2;
        q('.ay-puntos').replaceChildren(...(slides.length < 2 ? [] : slides.map((_, n) => {
            const p = document.createElement('button');
            p.type = 'button';
            p.setAttribute('aria-label', `Diapositiva ${n + 1}`);
            p.setAttribute('aria-current', n === i);
            p.onclick = () => ir(n);
            return p;
        })));
    }
    function ir(n) { i = (n + slides.length) % slides.length; pintar(); }
    function abrir(clave) { slides = AYUDAS[clave]; i = 0; pintar(); dlg.showModal(); }

    prev.onclick = () => ir(i - 1);
    next.onclick = () => ir(i + 1);
    q('.ay-x').onclick = () => dlg.close();
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); // clic fuera
    dlg.addEventListener('keydown', e => {
        if (e.key === 'ArrowLeft') ir(i - 1);
        if (e.key === 'ArrowRight') ir(i + 1);
        e.stopPropagation();
    });

    function boton(clave, etiqueta) {
        const x = document.createElement('button');
        x.type = 'button';
        x.className = 'ay-btn';
        x.textContent = '?';
        x.setAttribute('aria-label', `Ayuda: ${etiqueta}`);
        x.onclick = () => abrir(clave);
        return x;
    }
    document.querySelectorAll('.panel-view').forEach(v => {
        const titulo = v.querySelector('.section-title');
        if (titulo && AYUDAS[v.dataset.panel]) titulo.append(boton(v.dataset.panel, titulo.textContent));
    });
    document.getElementById('drop-zone')?.after(boton('subir', 'subir el .sav'));

    // Rutas se explica sola la primera vez
    document.querySelector('.panel-nav-btn[data-view="rutas"]')?.addEventListener('click', () => {
        try {
            if (localStorage.getItem('ayuda_rutas_vista')) return;
            localStorage.setItem('ayuda_rutas_vista', '1');
        } catch (e) { return; }
        abrir('rutas');
    });
})();