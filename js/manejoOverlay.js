// Config Supabase (mismos valores que la app principal)
const SUPABASE_URL = 'https://lloihdxxckkfcunzmhix.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_ggSHYHmqxwI_cC49Xy-YbA_JxI4RO2z';
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Parámetros de URL
const params = new URLSearchParams(window.location.search);
const userParam = params.get('user') || params.get('username');
const idParam = params.get('id');
const p1Duration = parseInt(params.get('p1') || '15000', 10); // Jugador
const p2Duration = parseInt(params.get('p2') || '10000', 10); // Jefes
const p3Duration = parseInt(params.get('p3') || '4000', 10);  // Marca de agua
// Cada 60 s por defecto y nunca menos de 30 s, para cuidar la cuota de Supabase
const refreshInterval = Math.max(30000, parseInt(params.get('refresh'), 10) || 60000);
const COLUMNS = 'id,username,avatar_url,country_code,points,alive_count,dead_count,bosses_count,'
    + 'gyms_done,gyms_flawless,e4_done,e4_flawless,e4_rematch_done,e4_rematch_flawless';

// Evita que un texto (nombre, avatar, URL) se interprete como HTML
const escapeHtml = v => String(v ?? '').replace(/[&<>"']/g, ch =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const watermarkText = params.get('watermark') || 'NUZLOCKE RANDOMIZADO';
const siglas = (params.get('siglas') || 'EML').slice(0, 3).toUpperCase();

// Estado
let playerData = null;
let playerRank = 0;
let totalPlayers = 0;

// Topes por jefe (id 1 a 18), iguales a las reglas
const JEFES = [['Brock', 14], ['Misty', 21], ['Lt. Surge', 24], ['Erika', 29], ['Koga', 43], ['Sabrina', 43],
    ['Blaine', 47], ['Giovanni', 50], ['Lorelei', 54], ['Bruno', 56], ['Agatha', 58], ['Lance', 60], ['Campeón', 63],
    ['Lorelei (2.ª)', 66], ['Bruno (2.ª)', 68], ['Agatha (2.ª)', 70], ['Lance (2.ª)', 72], ['Campeón (2.ª)', 75]];
// Mismas fechas que el calendario (GMT-5): primer día, último día, nombre
const TRAMOS = [[11, 12, 'Medallas 1–3'], [13, 15, 'Medallas 4–6'], [16, 17, 'Medallas 7–8'],
    [18, 19, 'Liga, 1.ª vuelta'], [20, 21, 'Postgame'], [22, 23, 'Liga, 2.ª vuelta']];

// Mismo orden y desempate que el ranking principal
function sortRows(a, b) {
    if (b.points !== a.points) return b.points - a.points;
    if (b.alive_count !== a.alive_count) return b.alive_count - a.alive_count;
    if (a.dead_count !== b.dead_count) return a.dead_count - b.dead_count;
    if (b.bosses_count !== a.bosses_count) return b.bosses_count - a.bosses_count;
    return (a.username || '').localeCompare(b.username || '');
}

async function loadData() {
    const { data, error } = await supabaseClient.from('ranking_view').select(COLUMNS);
    if (error) {
        console.error('Overlay: error al consultar ranking_view', error);
        return false;
    }

    const rows = (data || []).slice().sort(sortRows);
    totalPlayers = rows.length;

    let idx = -1;
    if (idParam) {
        idx = rows.findIndex(r => r.id === idParam);
    } else if (userParam) {
        const target = userParam.toLowerCase();
        idx = rows.findIndex(r => (r.username || '').toLowerCase() === target);
    }

    if (idx < 0) {
        playerData = null;
        playerRank = 0;
        return false;
    }

    playerData = rows[idx];
    playerRank = idx + 1;
    return true;
}

const lista = v => Array.isArray(v) ? v : [];

function tramoActual() {
    const ahora = new Date();
    const dia = (d, h) => new Date(`2027-01-${d}T${h}-05:00`);
    if (ahora < dia(11, '00:00:00')) return ['El evento inicia', '11 de enero'];
    const t = TRAMOS.find(([a, b]) => ahora >= dia(a, '00:00:00') && ahora <= dia(b, '23:59:59'));
    return t ? ['Tramo en curso', t[2]] : ['Evento', 'Finalizado'];
}

function vistaGeneral() {
    const p = playerData;
    if (!p) return `<div class="jugador"><span class="nombre">Sin datos</span></div>`;
    const bandera = /^[a-z]{2}$/i.test(p.country_code || '')
        ? `<img src="https://flagcdn.com/w40/${p.country_code.toLowerCase()}.png" alt="">` : '';
    const cifra = (v, t, color) => `<div style="color:${color}">${Number(v) || 0}<small>${t}</small></div>`;
    return `<div class="jugador">
            <span class="puesto">${playerRank}<small>/${totalPlayers}</small></span>
            <span class="nombre">${escapeHtml(p.username || 'Entrenador')}${bandera}</span>
        </div><div></div>
        <div class="cifras">${cifra(p.points, 'PUNTOS', '#ffcb05')}${cifra(p.alive_count, 'VIVOS', '#4ade80')}${cifra(p.dead_count, 'MUERTOS', '#f87171')}</div>`;
}

function vistaLideres() {
    const p = playerData;
    if (!p) return vistaGeneral();
    const fila = (titulo, desde, total, hechos, perfectos) => `<div class="fila"><b>${titulo}</b>${
        Array.from({ length: total }, (_, i) => {
            const id = desde + i;
            const clase = lista(perfectos).includes(id) ? 'perfecto' : lista(hechos).includes(id) ? 'done' : '';
            return `<span class="pip ${clase}">${i + 1}</span>`;
        }).join('')}</div>`;
    const vencidos = [...lista(p.gyms_done), ...lista(p.e4_done), ...lista(p.e4_rematch_done)];
    const i = JEFES.findIndex((_, n) => !vencidos.includes(n + 1));
    const siguiente = i < 0
        ? `<div class="grande">¡Completado!</div>`
        : `<div class="rotulo">Siguiente</div><div class="grande">${JEFES[i][0]}</div><div class="naranja">Tope Nv. ${JEFES[i][1]}</div>`;
    return `<div class="lideres">
            ${fila('GIMN.', 1, 8, p.gyms_done, p.gyms_flawless)}
            ${fila('LIGA 1', 9, 5, p.e4_done, p.e4_flawless)}
            ${fila('LIGA 2', 14, 5, p.e4_rematch_done, p.e4_rematch_flawless)}
        </div><div></div><div class="centro">${siguiente}</div>`;
}

function vistaMarca() {
    const [rotulo, texto] = tramoActual();
    return `<div class="centro grande">${escapeHtml(watermarkText)}</div><div></div>
        <div class="centro"><div class="rotulo">${rotulo}</div><div class="naranja">${texto}</div></div>`;
}

let pendientes = [];
let ultimoCambio = Date.now();
const despues = (fn, ms) => pendientes.push(setTimeout(fn, ms));

const VISTAS = [vistaGeneral, vistaLideres, vistaMarca];
const DURACIONES = [p1Duration, p2Duration, p3Duration];
let actual = 0;

const $ = id => document.getElementById(id);
const pintar = () => { $('info').innerHTML = VISTAS[actual](); };

function nuevo(padre, clase, etiqueta = 'div') {
    const el = document.createElement(etiqueta);
    el.className = clase;
    padre.appendChild(el);
    return el;
}
const animar = (el, pasos, duration, delay, easing = 'cubic-bezier(.6,0,.3,1)') =>
    el.animate(pasos, { duration, delay, easing, fill: 'forwards' });
const mover = (el, eje, de, a, duracion, retraso, curva) =>
    animar(el, [{ transform: `translate${eje}(${de})` }, { transform: `translate${eje}(${a})` }], duracion, retraso, curva);

// completa = franjas, siglas y logo (al volver a la vista general). Si no, solo franjas
function transicion(siguiente, completa) {
    const fx = $('fx'), logo = $('logo');
    ['#ffcb05', '#ff7a18', '#2a9d8f', '#c1121f'].forEach((color, i) => {
        const franja = nuevo(fx, 'franja');
        franja.style.background = color;
        mover(franja, 'X', '-101%', '0', completa ? 450 : 300, i * (completa ? 170 : 80));
    });
    despues(() => { actual = siguiente; pintar(); }, completa ? 1200 : 550);

    if (completa) {
        const curva = 'cubic-bezier(.7,0,1,1)';
        logo.animate([
            { left: '244px', offset: 0, easing: curva },
            { left: '486px', offset: 600 / 8300 },
            { left: '486px', offset: 7700 / 8300, easing: curva },
            { left: '244px', offset: 1 }
        ], { duration: 8300 });
        const fila = nuevo(fx, 'siglas');
        [...siglas].forEach((letra, n) => {
            const celda = nuevo(fila, 'celda');
            ['#2a9d8f', '#ff7a18', '#ffcb05', '#fff'].forEach((color, capa) => {
                const span = nuevo(celda, '', 'span');
                span.textContent = letra;
                span.style.color = color;
                // entra, sale por completo, vuelve a entrar y sale
                [[900, '-100px', '0px'], [2800, '0px', '100px'], [4100, '-100px', '0px'], [6300, '0px', '100px']]
                    .forEach(([t, de, a]) => mover(span, 'Y', de, a, 600, t + n * 200 + (3 - capa) * 90));
            });
        });
    }

    const salida = completa ? 7600 : 600, duracion = completa ? 500 : 350;
    mover(fx, 'X', '0', '101%', duracion, salida);
    despues(() => {
        limpiar();
        programar();
    }, completa ? 8350 : salida + duracion + 50);
}

// Quita todo rastro de la transición: el logo y las franjas vuelven a su estado normal
function limpiar() {
    document.getAnimations().forEach(a => a.cancel());
    $('fx').replaceChildren();
    pendientes.forEach(clearTimeout);
    pendientes = [];
}

function programar() {
    ultimoCambio = Date.now();
    despues(() => {
        const siguiente = (actual + 1) % VISTAS.length;
        transicion(siguiente, siguiente === 0);
    }, DURACIONES[actual]);
}

function reiniciar() {
    limpiar();
    actual = 0;
    pintar();
    programar();
}

// Si OBS pausa la fuente o el ciclo se detiene, se reinicia solo (esto es para que no se quede pegado, ok??)
document.addEventListener('visibilitychange', () => { if (!document.hidden) reiniciar(); });
addEventListener('obsSourceVisibleChanged', e => { if (e.detail?.visible) reiniciar(); });
setInterval(() => {
    if (Date.now() - ultimoCambio > DURACIONES[actual] + 20000) reiniciar();
}, 5000);

function prepararLogo() {
    const img = new Image();
    img.alt = '';
    img.onload = () => $('logo').replaceChildren(img);
    img.onerror = () => { $('logo').classList.add('sin-imagen'); $('logo').textContent = siglas; };
    img.src = 'img/logo.png';
}

// Se reduce si la fuente de OBS es más pequeña que la barra
function ajustar() {
    $('box').style.transform = `scale(${Math.min(1, innerWidth / 580, innerHeight / 124)})`;
}

async function init() {
    ajustar();
    addEventListener('resize', ajustar);
    prepararLogo();
    await loadData();
    pintar();
    programar();
    setInterval(async () => { await loadData(); pintar(); }, refreshInterval);
}

init();