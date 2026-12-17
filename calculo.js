"use strict";
const norm = (v) =>
  String(v ?? "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
function parseTime(v) {
  if (typeof v === "number" && v >= 0 && Number.isFinite(v))
    return Math.round((v % 1) * 1440) % 1440;
  const m = String(v ?? "")
    .trim()
    .match(/^(\d{1,2}):([0-5]\d)(?::([0-5]\d))?\s*([ap])?\.?\s*m?\.?$/i);
  if (!m || +m[1] > (m[4] ? 12 : 23) || (m[4] && +m[1] === 0)) return null;
  const hour = m[4] ? (+m[1] % 12) + (/p/i.test(m[4]) ? 12 : 0) : +m[1];
  return (hour * 60 + Number(m[2]) + Math.round((m[3] || 0) / 60)) % 1440;
}
const pad = (n) => String(n).padStart(2, "0");
const hm = (n) => pad(Math.floor(n / 60)) + ":" + pad(n % 60);
function calculate([a, b], r) {
  const x = parseTime(a),
    y = parseTime(b);
  const row = {
    in: "—",
    out: "—",
    day: 0,
    ordinaryNight: 0,
    extraDay: 0,
    extraNight: 0,
    meal: 0,
    extra: 0,
    elapsed: 0,
  };
  const status = (s) => ({ ...row, status: s });
  if ((!norm(a) || x === 0) && (!norm(b) || y === 0)) return status("Libre");
  if (x === null || y === null) {
    const labels = [a, b].filter(
      (v) => parseTime(v) === null && norm(v) && /\p{L}/u.test(v),
    );
    if (labels.some((v) => /^(libre|descanso)$/.test(norm(v))))
      return status("Libre");
    return status(
      labels.length
        ? "Otra sede · " + [...new Set(labels)].join(" / ")
        : "Revisar horario",
    );
  }
  if (!x || !y || x === y) return status("Revisar horario");
  row.in = hm(x);
  row.out = hm(y) + (y < x ? " +1" : "");
  const elapsed = (y - x + 1440) % 1440;

  row.elapsed = elapsed;
  const ordinary = Math.round(r.limit * 60);
  // El archivo solo contiene las marcas de entrada y salida.
  row.meal =
    r.meal && elapsed > Math.round(r.threshold * 60)
      ? Math.min(r.minutes, elapsed)
      : 0;
  const mealStart = Math.min(
    Math.round(r.offset * 60),
    ordinary,
    elapsed - row.meal,
  );
  const boundary = ordinary + row.meal;
  for (let i = 0; i < elapsed; i++) {
    if (i >= mealStart && i < mealStart + row.meal) continue;
    const clock = (x + i) % 1440;
    const night = clock >= 19 * 60 || clock < 6 * 60;
    const extra = i >= boundary;
    const key = extra
      ? night
        ? "extraNight"
        : "extraDay"
      : night
        ? "ordinaryNight"
        : "day";
    row[key]++;
  }
  row.extra = row.extraDay + row.extraNight;
  return row;
}

function cents(value) {
  const s = String(value ?? "")
    .trim()
    .replace(",", ".");
  return /^(?:[0-9]{1,8}(?:[.][0-9]{0,2})?|[.][0-9]{1,2})$/.test(s)
    ? Math.round(Number(s) * 100)
    : null;
}
// Se redondea cada concepto por día, después de acumular sus minutos.
function payment(row, r) {
  const cost = (minutes, rate) =>
    !minutes ? 0 : rate === null ? null : Math.round((minutes * rate) / 60);
  const amounts = [
    cost(row.extraDay, cents(r.price)),
    cost(row.extraNight, cents(r.night)),
    cost(row.ordinaryNight, r.bonus ? cents(r.premium) : 0),
  ];
  return [
    ...amounts,
    amounts.includes(null) ? null : amounts.reduce((a, b) => a + b, 0),
  ];
}
