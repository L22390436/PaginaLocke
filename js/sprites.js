// Pon el sprite de Esmeralda (PokéAPI) a cada <img data-species="...">
(() => {
    const BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iii/emerald/';
    const slug = name => String(name).toLowerCase()
        .replace('♀', '-f').replace('♂', '-m')
        .replace(/[.'’]/g, '').trim().replace(/\s+/g, '-');

    // nombre -> número de Pokédex (1 a 386)
    const ids = fetch('https://pokeapi.co/api/v2/pokemon-species?limit=386')
        .then(r => r.json())
        .then(d => new Map(d.results.map((p, i) => [p.name, i + 1])));

    async function paint() {
        const map = await ids;
        document.querySelectorAll('img[data-species]:not([src])').forEach(img => {
            const id = map.get(slug(img.dataset.species));
            if (id) img.src = `${BASE}${id}.png`;
        });
    }

    new MutationObserver(paint).observe(document.getElementById('tracker'), { childList: true, subtree: true });
})();