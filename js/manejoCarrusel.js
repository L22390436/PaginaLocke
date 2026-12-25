(() => {
    const hero = document.querySelector('.hero');
    const slides = [...hero.querySelectorAll('.slide')];
    const dots = hero.querySelector('.hero-dots');
    let current = 0;

    function show(i) {
        current = (i + slides.length) % slides.length;
        hero.dataset.slide = current + 1; // permite un fondo distinto por diapositiva
        slides.forEach((s, n) => s.classList.toggle('is-current', n === current));
        [...dots.children].forEach((d, n) => d.setAttribute('aria-current', n === current));
    }

    slides.forEach((_, n) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.setAttribute('aria-label', `Ir a la diapositiva ${n + 1}`);
        dot.onclick = () => show(n);
        dots.appendChild(dot);
    });

    hero.querySelector('.hero-prev').onclick = () => show(current - 1);
    hero.querySelector('.hero-next').onclick = () => show(current + 1);

    // Flechas del teclado (solo cuando Inicio está visible)
    document.addEventListener('keydown', e => {
        if (!document.getElementById('inicio').classList.contains('active')) return;
        if (e.key === 'ArrowLeft') show(current - 1);
        if (e.key === 'ArrowRight') show(current + 1);
    });

    // Deslizar en celular
    let startX = 0;
    hero.addEventListener('touchstart', e => startX = e.touches[0].clientX, { passive: true });
    hero.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - startX;
        if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    });

    show(0);
})();