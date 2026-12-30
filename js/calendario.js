// Calendario del evento. Todas las horas se definen en GMT-5
(() => {
    const fecha = (dia, hora = '00:00:00') => new Date(`2027-01-${dia}T${hora}-05:00`);
    const CIERRE = fecha('23', '23:59:59');
    const TRAMOS = [
        { dias: [11, 12], nombre: 'Medallas 1–3', jefes: ['Brock · Nv. 14', 'Misty · Nv. 21', 'Lt. Surge · Nv. 24'], nota: 'Inmunidad antes de Brock. Carameloraro permitido hasta el tope.' },
        { dias: [13, 15], nombre: 'Medallas 4–6', jefes: ['Erika · Nv. 29', 'Koga · Nv. 43', 'Sabrina · Nv. 43'], nota: 'El tramo más pesado: Silph, Safari, Rocket y más.' },
        { dias: [16, 17], nombre: 'Medallas 7–8', jefes: ['Blaine · Nv. 47', 'Giovanni · Nv. 50'], nota: 'Después de Giovanni puedes prepararte hasta Nv. 54, el tope de Lorelei.' },
        { dias: [18, 19], nombre: 'Liga, 1.ª vuelta', jefes: ['Lorelei · Nv. 54', 'Bruno · Nv. 56', 'Agatha · Nv. 58', 'Lance · Nv. 60', 'Campeón · Nv. 63'], nota: 'Al acabar la Liga se entregan los tickets. La Pokédex Nacional viene desde el inicio; si no te aparece, habla con Oak al terminar la Liga (puede pedirte 60 Pokémon registrados).' },
        { dias: [20, 21], nombre: 'Postgame y preparación', jefes: ['Islas Sevii: trama y capturas', 'Ho-Oh, Lugia y Deoxys con los tickets', 'Entrenamiento hasta Nv. 66'], nota: '<strong>Importante: consigue el Rubí y el Zafiro y entrégalos a Celio en Isla Prima.</strong> Sin completar esa misión no podrás enfrentar la 2.ª vuelta de la Liga.' },
        { dias: [22, 23], nombre: 'Liga, 2.ª vuelta', jefes: ['Lorelei · Nv. 66', 'Bruno · Nv. 68', 'Agatha · Nv. 70', 'Lance · Nv. 72', 'Campeón · Nv. 75'], nota: 'Requiere haber entregado el Rubí y el Zafiro. El evento cierra el sábado 23 a las 23:59 (GMT-5).' }
    ];
    const inicio = t => fecha(t.dias[0]);
    const fin = t => fecha(t.dias[1], '23:59:59');
    const local = d => d.toLocaleString('es-MX', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short' });
    const $ = id => document.getElementById(id);
    const actual = () => TRAMOS.findIndex(t => new Date() >= inicio(t) && new Date() <= fin(t));
    let elegido = Math.max(0, actual());

    function falta(hasta) {
        const min = Math.max(0, Math.floor((hasta - new Date()) / 60000));
        const d = Math.floor(min / 1440), h = Math.floor(min % 1440 / 60), m = min % 60;
        return `${d} d ${h} h ${m} min`;
    }

    function pintar() {
        const ahora = new Date(), i = actual();
        const sig = TRAMOS.find(t => inicio(t) > ahora);
        $('cal-cuenta').textContent = ahora > CIERRE ? 'El evento ha terminado.'
            : i < 0 ? `El evento empieza en ${falta(sig.dias[0] ? inicio(sig) : CIERRE)}.`
                : sig ? `Siguiente tramo en ${falta(inicio(sig))}.`
                    : `El evento cierra en ${falta(CIERRE)}.`;

        $('cal-linea').replaceChildren(...TRAMOS.map((t, n) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = `cal-tramo${n === i ? ' actual' : ''}${ahora > fin(t) ? ' pasado' : ''}`;
            b.setAttribute('aria-pressed', n === elegido);
            b.innerHTML = `<b>${t.dias[0]}–${t.dias[1]} ene</b><span>${t.nombre}</span>${n === i ? '<em>En curso</em>' : ''}`;
            b.onclick = () => { elegido = n; pintar(); };
            return b;
        }));

        const t = TRAMOS[elegido];
        $('cal-detalle').innerHTML = `<h3>${t.nombre}</h3>
            <ul>${t.jefes.map(j => `<li>${j}</li>`).join('')}</ul>
            <p>${t.nota}</p>
            <p class="cal-hora">Abre: ${local(inicio(t))} · Termina: ${local(fin(t))} <small>(tu hora local)</small></p>`;
    }

    pintar();
    setInterval(pintar, 60000);
})();