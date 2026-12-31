// Cálculo de turnos, sin pantalla. Fechas siempre en UTC para que no baile el cambio de hora.
const Turnos = (() => {
  const DIA = 864e5, LETRAS = 'DMTNL';
  // «6D4L», «2M 2T 2N 4L» o «MMTTNNLLLL» → «MMTTNNLLLL». null si no se entiende.
  function ciclo(s) {
    s = String(s).toUpperCase().replace(/[\s,.\-+/]/g, '');
    if (!/^(\d{0,2}[DMTNL])+$/.test(s)) return null;
    const r = s.replace(/(\d*)([DMTNL])/g, (_, n, l) => l.repeat(n === '' ? 1 : +n));
    return r.length && r.length <= 120 ? r : null;
  }
  const corto = c => c.replace(/(.)\1*/g, m => m.length + m[0]);
  function fecha(s) {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s);
    if (!m) return NaN;
    const t = Date.UTC(+m[1], m[2] - 1, +m[3]);
    return new Date(t).toISOString().slice(0, 10) === s ? t : NaN;
  }
  const turno = (c, inicio, t) => c[(((t - inicio) / DIA) % c.length + c.length) % c.length];
  function resumen(c, inicio, ano) {
    const r = { D: 0, M: 0, T: 0, N: 0, L: 0, findes: 0 };
    for (let t = Date.UTC(ano, 0, 1); t < Date.UTC(ano + 1, 0, 1); t += DIA) {
      const x = turno(c, inicio, t); r[x]++;
      if (new Date(t).getUTCDay() === 6 && x === 'L' && turno(c, inicio, t + DIA) === 'L') r.findes++;
    }
    r.trabajo = r.D + r.M + r.T + r.N;
    return r;
  }
  function ics(c, inicio, ano, nombres) {
    const f = t => new Date(t).toISOString().slice(0, 10).replace(/-/g, '');
    const fin = Date.UTC(ano + 1, 0, 1), l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//chema.dev//Turnos//ES', 'X-WR-CALNAME:Turnos ' + ano];
    for (let t = Date.UTC(ano, 0, 1), i = 0; i < c.length && t < fin; i++, t += DIA) {
      const x = turno(c, inicio, t);
      if (x === 'L') continue;
      l.push('BEGIN:VEVENT', 'UID:turnos-' + f(t) + '-' + corto(c) + '@chema.dev', 'DTSTAMP:' + f(Date.UTC(ano, 0, 1)) + 'T000000Z', 'DTSTART;VALUE=DATE:' + f(t), 'DTEND;VALUE=DATE:' + f(t + DIA),
        'RRULE:FREQ=DAILY;INTERVAL=' + c.length + ';UNTIL=' + f(fin - DIA), 'SUMMARY:' + nombres[x], 'TRANSP:TRANSPARENT', 'END:VEVENT');
    }
    return l.concat('END:VCALENDAR', '').join('\r\n');
  }
  // Reparte de «23:00» a «07:00» en n partes; los minutos que sobran van a los primeros.
  function repartir(de, a, n) {
    const m = s => { const x = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(s); return x ? x[1] * 60 + +x[2] : NaN; };
    const i = m(de), f = m(a);
    if (Number.isNaN(i + f) || !Number.isInteger(n) || n < 1) return null;
    const total = (f - i + 1440) % 1440 || 1440;
    if (n > total) return null;
    const base = Math.floor(total / n), sobra = total % n, h = x => String(Math.floor(x / 60) % 24).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0');
    let t = i;
    return Array.from({ length: n }, (_, k) => { const d = base + (k < sobra ? 1 : 0), r = { de: h(t), a: h(t + d), min: d }; t += d; return r; });
  }
  return { ciclo, corto, fecha, turno, resumen, ics, repartir, DIA, LETRAS };
})();
