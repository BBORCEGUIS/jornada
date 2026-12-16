"use strict";
const $ = (id) => document.getElementById(id);
const days = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];
const norm = (v) =>
  String(v ?? "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
const paths = {
  logo: "M20 8a9 9 0 1 0 1 6 M12 6v6l4 2 M17 4l2 2 4-4",
  lock: "M6 10h12v11H6z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3",
  gear: "M3 7h5m4 0h9M3 17h10m4 0h4 M8 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M13 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  copy: "M8 8h12v13H8z M4 16V3h12",
  down: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 6v6l4 2",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  moon: "M21 14A9 9 0 0 1 10 3a9.2 9.2 0 1 0 11 11Z",
  plus: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M7 12h10M12 7v10",
  cash: "M12 2v20M18 7c-1-5-12-4-12 1s12 3 12 8-11 6-12 1",
};
const icon = (key) =>
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[key] +
  '"/></svg>';
document
  .querySelectorAll("[data-icon]")
  .forEach((e) => (e.innerHTML = icon(e.dataset.icon)));
const defaults = {
  mode: "hours",
  salary: 0,
  divisor: 240,
  rate: 0,
  limit: 8,
  meal: true,
  minutes: 30,
  threshold: 6,
  dayPct: 50,
  special: 100,
  bonus: true,
  pct: 25,
  start: "19:00",
  end: "06:00",
  rest: [5, 6],
};
const fields = [
  ["salary", "Sueldo mensual ($)"],
  ["divisor", "Divisor mensual (h)"],
  ["rate", "Valor por hora ($)"],
  ["Jornada y descanso"],
  ["limit", "Horas ordinarias por día"],
  ["meal", "Descontar tiempo de comida o descanso"],
  ["minutes", "Minutos a descontar"],
  ["threshold", "Solo si el turno supera (h)"],
  ["Recargos"],
  ["dayPct", "Extra diurna (%)"],
  ["special", "Extra nocturna, festiva o de descanso (%)"],
  ["bonus", "Aplicar recargo nocturno ordinario"],
  ["pct", "Recargo nocturno (%)"],
  ["Franja nocturna"],
  ["start", "Desde"],
  ["end", "Hasta"],
];
for (const [key, label] of fields) {
  const type = typeof defaults[key];
  $("fields").insertAdjacentHTML(
    "beforeend",
    label
      ? "<label>" +
          label +
          '<input required id="' +
          key +
          '" ' +
          (type === "number"
            ? 'type="number" min="' +
              (key === "divisor" ? "0.01" : "0") +
              '" step="' +
              (key === "minutes" ? "1" : "any") +
              '"'
            : type === "boolean"
              ? 'type="checkbox"'
              : 'type="time"') +
          "></label>"
      : "<h3>" + key + "</h3>",
  );
  if (type === "boolean") {
    $(key).required = false;
    $(key).parentNode.prepend($(key));
  }
}
for (const id of ["rest", "holidays"])
  $(id).innerHTML = days
    .map(
      (d, i) =>
        '<label title="' +
        d +
        '"><input type="checkbox" value="' +
        i +
        '">' +
        d.slice(0, 3) +
        "</label>",
    )
    .join("");
const group = (id) => Array.from($(id).querySelectorAll("input"));
const checked = (id) =>
  group(id)
    .filter((e) => e.checked)
    .map((e) => +e.value);
const storageKey = "jornada.v1";
let saved = { profiles: {} },
  people = [],
  person = null,
  demo = false,
  rules,
  report,
  timer,
  generation = 0;
try {
  saved = JSON.parse(localStorage.getItem(storageKey)) || saved;
} catch {}
function save() {
  if (demo) return;
  if (person) {
    saved.last = person.key;
    saved.profiles[person.key] = rules;
  } else saved.base = rules;
  try {
    localStorage.setItem(storageKey, JSON.stringify(saved));
    return true;
  } catch {
    $("warning").textContent =
      "Sin almacenamiento local. Exporta tu configuración antes de cerrar.";
    return false;
  }
}
function toast(msg) {
  clearTimeout(timer);
  $("toast").textContent = msg;
  timer = setTimeout(() => ($("toast").textContent = ""), 3200);
}
function visibility() {
  for (const [id, show] of Object.entries({
    salary: $("mode").value === "monthly",
    divisor: $("mode").value === "monthly",
    rate: $("mode").value === "direct",
    minutes: $("meal").checked,
    threshold: $("meal").checked,
    pct: $("bonus").checked,
  })) {
    $(id).parentNode.hidden = !show;
    $(id).disabled = !show;
  }
  $("end").setCustomValidity(
    $("start").value === $("end").value ? "Elige dos horas diferentes." : "",
  );
}
function loadRules(data) {
  rules = { ...defaults, ...data };
  for (const [id, val] of Object.entries(rules)) {
    if (id === "rest")
      group(id).forEach((e) => (e.checked = val.includes(+e.value)));
    else $(id)[typeof val === "boolean" ? "checked" : "value"] = val;
  }
  visibility();
  render();
}
function edit() {
  visibility();
  if (!$("rules").checkValidity()) return false;
  for (const [id, val] of Object.entries(defaults)) {
    const e = $(id);
    if (e.disabled) continue;
    rules[id] =
      id === "rest"
        ? checked(id)
        : typeof val === "boolean"
          ? e.checked
          : typeof val === "number"
            ? e.valueAsNumber
            : e.value;
  }
  render();
  save();
  return true;
}
$("rules").oninput = edit;
$("settings").onclick = () => {
  $("panel").showModal();
  $("panel").scrollTop = 0;
};
$("rules").onsubmit = (e) => {
  e.preventDefault();
  if (edit()) {
    $("panel").close();
    toast(
      demo
        ? "Ejemplo actualizado"
        : save()
          ? "Configuración guardada"
          : "Cambios solo para esta sesión",
    );
  }
};
$("close").onclick = () => $("panel").close();
$("panel").onclose = () => loadRules(rules);
$("reset").onclick = () => {
  group("holidays").forEach((e) => (e.checked = false));
  loadRules(defaults);
  save();
};
$("json").onclick = () => {
  if (!$("rules").reportValidity()) return;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(rules, null, 2)], { type: "application/json" }),
  );
  a.download = "configuracion.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
};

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
function calculate([a, b], i, r, holidays) {
  const x = parseTime(a),
    y = parseTime(b);
  const row = {
    in: "—",
    out: "—",
    gross: 0,
    break: 0,
    net: 0,
    normal: 0,
    night: 0,
    extra: 0,
    dayExtra: 0,
    special: 0,
    cents: 0,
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
  if (x === y) return status("Revisar horario");
  row.in = hm(x);
  row.out = hm(y) + (y < x ? " +1" : "");
  row.gross = (y - x + 1440) % 1440;
  row.break =
    r.meal && row.gross > r.threshold * 60 ? Math.min(r.minutes, row.gross) : 0;
  row.net = row.gross - row.break;
  const start = parseTime(r.start),
    end = parseTime(r.end);
  const off = r.rest.includes(i) || holidays.includes(i);
  let regularNight = 0;
  for (let j = 0; j < row.net; j++) {
    const t = (x + j) % 1440;
    const night = start > end ? t >= start || t < end : t >= start && t < end;
    if (night) row.night++;
    if (off || j >= Math.round(r.limit * 60)) {
      row.extra++;
      if (off || night) row.special++;
      else row.dayExtra++;
    } else {
      row.normal++;
      if (night) regularNight++;
    }
  }
  const rate =
    r.mode === "hours"
      ? 0
      : r.mode === "monthly"
        ? r.salary / r.divisor
        : r.rate;
  row.cents = Math.round(
    (rate / 60) *
      (row.net * 100 +
        row.dayExtra * r.dayPct +
        row.special * r.special +
        (r.bonus ? regularNight * r.pct : 0)) +
      1e-8,
  );
  return row;
}

function extract(rows) {
  const h = rows.findIndex((row) =>
    row.some((v) => /^nombres?\b/.test(norm(v))),
  );
  if (h < 0) return [];
  const head = rows[h],
    name = head.findIndex((v) => /^nombres?\b/.test(norm(v)));
  const role = head.findIndex((v) => norm(v) === "cargo");
  const cols = days.map((d) =>
    head.findIndex((v) =>
      new RegExp(
        "^" + norm(d).slice(0, 3) + "(?:\\b|" + norm(d).slice(3) + ")",
      ).test(norm(v)),
    ),
  );
  if (cols.every((c) => c < 0) && head.length >= name + 14) {
    for (let i = 0; i < 7; i++) cols[i] = name + 1 + 2 * i;
  }
  if (cols.some((c) => c <= name) || new Set(cols).size !== 7) return [];
  const seen = new Map(),
    list = [];
  for (const row of rows.slice(h + 1)) {
    const label = String(row[name] ?? "").trim();
    if (
      !label ||
      /^(nombres?|entrada|salida|total(es)?|hora de entrada)$/.test(norm(label))
    )
      continue;
    const roleName = String(row[role] ?? "").trim();
    const id = JSON.stringify([norm(label), norm(roleName)]);
    const n = (seen.get(id) || 0) + 1;
    seen.set(id, n);
    list.push({
      label:
        label +
        (roleName ? " · " + roleName : "") +
        (n > 1 ? " (" + n + ")" : ""),
      key: id + n,
      titles: cols.map(
        (c, i) =>
          days[i] +
          (typeof head[c] === "string" && head[c].match(/\b\d{1,2}\b/)
            ? " " + head[c].match(/\b\d{1,2}\b/)[0]
            : ""),
      ),
      shifts: cols.map((c) => [row[c], row[c + 1]]),
    });
  }
  return list;
}
function select() {
  person = people[$("employee").value] || null;
  loadRules(
    person && !demo
      ? saved.profiles[person.key] || saved.base
      : demo
        ? defaults
        : saved.base,
  );
  if (person) save();
}
function filter(restore = false) {
  const el = $("employee"),
    key = restore ? saved.last : person?.key;
  el.replaceChildren(new Option("Selecciona tu nombre", ""));
  people.forEach((p, i) => {
    if (norm(p.label).includes(norm($("filter").value)))
      el.add(new Option(p.label, i));
  });
  const match = Array.from(el.options).find(
    (o) => people[o.value]?.key === key && o.value !== "",
  );
  if (match) el.value = match.value;
  else if (demo && el.options.length > 1) el.selectedIndex = 1;
  if (el.options.length === 1) el.options[0].text = "Sin coincidencias";
  select();
}
$("filter").oninput = () => filter();
$("employee").onchange = select;
function begin(list, file, isDemo = false) {
  demo = isDemo;
  people = list;
  person = null;
  $("warning").textContent = "";
  $("filename").textContent = file;
  $("filter").value = "";
  $("filter").hidden = list.length < 2;
  $("employee").disabled = false;
  $("info").textContent = demo
    ? "Datos ficticios. Los cambios del ejemplo son temporales."
    : list.length + " registros · Procesados localmente";
  group("holidays").forEach((e) => (e.checked = false));
  filter(true);
}
$("sample").onclick = () => {
  generation++;
  begin(
    [
      {
        label: "Turnos de ejemplo",
        key: "demo",
        titles: days,
        shifts: [
          ["07:30", "21:00"],
          ["09:00", "17:30"],
          ["22:00", "06:00"],
          ["Otra sucursal", ""],
          [0, 0],
          ["10:00", "15:00"],
          [],
        ],
      },
    ],
    "Semana de ejemplo",
    true,
  );
};
async function read(file) {
  if (!file) return;
  const ticket = ++generation;
  $("warning").textContent = "";
  try {
    if (!/\.xlsx$/i.test(file.name)) throw Error("Elige un archivo .xlsx.");
    if (!window.XLSX)
      throw Error(
        "No se pudo cargar SheetJS. Comprueba tu conexión y recarga la página.",
      );
    const bytes = await file.arrayBuffer();
    if (ticket !== generation) return;
    if (new Uint8Array(bytes)[0] !== 80)
      throw Error("Archivo inválido o protegido.");
    const wb = XLSX.read(bytes, { type: "array", cellHTML: false });
    for (const sheet of wb.SheetNames) {
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheet], {
        header: 1,
        defval: null,
        raw: true,
      });
      const list = extract(rows);
      if (list.length) return begin(list, file.name);
    }
    throw Error(
      "Verifica la columna NOMBRE y los siete pares de entrada y salida.",
    );
  } catch (e) {
    if (ticket !== generation) return;
    $("warning").textContent =
      (person ? "Sigue visible el horario anterior. " : "") +
      (/^(Elige|No se pudo|Archivo|Verifica)/.test(e.message)
        ? e.message
        : "No se pudo leer el Excel. Revisa el formato.");
  }
}
$("drop").onclick = () => $("file").click();
$("file").onchange = (e) => {
  read(e.target.files[0]);
  e.target.value = "";
};
$("drop").ondragover = (e) => {
  e.preventDefault();
  $("drop").classList.add("over");
};
$("drop").ondragleave = () => $("drop").classList.remove("over");
$("drop").ondrop = (e) => {
  e.preventDefault();
  $("drop").ondragleave();
  read(e.dataTransfer.files[0]);
};
$("clear").onclick = () => {
  if (
    !confirm(
      "¿Borrar todas las preferencias de Jornada en este navegador y cerrar el horario?",
    )
  )
    return;
  try {
    localStorage.removeItem(storageKey);
    location.reload();
  } catch {
    toast("No se pudo acceder al almacenamiento");
  }
};
const money = (cents) => "$" + (cents / 100).toFixed(2);
const keys = ["gross", "break", "net", "normal", "night", "extra"];
function render() {
  const pay = rules.mode !== "hours",
    holidays = checked("holidays");
  const rows =
    person?.shifts.map((pair, i) => calculate(pair, i, rules, holidays)) || [];
  const total = { in: "", out: "" };
  for (const k of [...keys, "cents", "special", "dayExtra"])
    total[k] = rows.reduce((sum, row) => sum + row[k], 0);
  const cards = [
    ["clock", "Horas netas", "net"],
    ["sun", "Normales", "normal"],
    ["moon", "Nocturnas", "night"],
    ["plus", "Extras", "extra"],
  ];
  if (pay) cards.push(["cash", "Total estimado", "cents"]);
  $("cards").innerHTML = cards
    .map(
      ([ic, title, k]) =>
        '<div class="metric"><div><i>' +
        icon(ic) +
        "</i>" +
        title +
        "</div><b>" +
        (!person ? "—" : k === "cents" ? money(total[k]) : hm(total[k])) +
        "</b></div>",
    )
    .join("");
  const heads = [
    "Día",
    "Entrada",
    "Salida",
    "Brutas",
    "Pausa",
    "Netas",
    "Normales",
    "Nocturnas",
    "Extras",
    ...(pay ? ["Pago ($)"] : []),
  ];
  const table = document.querySelector("table");
  table.tHead.replaceChildren();
  table.tBodies[0].replaceChildren();
  table.tFoot.replaceChildren();
  const header = table.tHead.insertRow();
  heads.forEach((h) => {
    const th = document.createElement("th");
    th.textContent = h;
    header.append(th);
  });
  const data = [];
  for (let i = 0; i <= 7; i++) {
    const last = i === 7,
      r = last ? total : rows[i],
      tr = (last ? table.tFoot : table.tBodies[0]).insertRow();
    const title = last
      ? "Total"
      : (person?.titles || days)[i] +
        (holidays.includes(i) ? " · Festivo" : "");
    const cells = [
      title,
      r?.status || r?.in || "",
      r?.out || "",
      ...keys.map((k) => (person ? hm(r[k]) : "—")),
    ];
    if (pay) cells.push(person ? money(r.cents) : "—");
    cells.forEach((v, j) => {
      if (j === 2 && r?.status) return;
      const td = tr.insertCell();
      if (j === 1 && r?.status) {
        td.colSpan = 2;
        const badge = document.createElement("span");
        badge.className = "badge" + (v === "Libre" ? "" : " alert");
        badge.textContent = v;
        td.append(badge);
      } else td.textContent = v || (!person && !last ? "—" : "");
    });
    data.push(cells);
  }
  $("copy").disabled = !person;
  $("excel").disabled = !person || !window.XLSX;
  report = { rows, total, data, heads, pay };
}
$("copy").onclick = async () => {
  const { data, heads } = report;
  const msg = [
    "Jornada · " + person.label,
    ...data.map(
      (row) =>
        row[0] +
        " · " +
        (row[2] ? row[1] + " – " + row[2] : row[1]) +
        " · " +
        row[5] +
        " netas" +
        (report.pay ? " · " + row.at(-1) : ""),
    ),
    heads
      .slice(6, 9)
      .map((v, i) => v + " " + data[7][6 + i])
      .join(" · "),
    "Las nocturnas están incluidas. Importes estimados.",
  ].join("\n");
  try {
    await navigator.clipboard.writeText(msg);
    toast("Resumen copiado");
  } catch {
    const area = document.querySelector("textarea");
    area.value = msg;
    $("manual").showModal();
    area.select();
  }
};
document.querySelector("#manual button").onclick = () => $("manual").close();
$("excel").onclick = () => {
  const { data, heads, rows, total, pay } = report;
  const values = [
    [person.label],
    [...heads, "Extra diurna", "Extra especial"],
    ...data.map((row, i) => {
      const r = rows[i] || total;
      return [
        ...row.slice(0, 3),
        ...keys.map((k) => r[k] / 1440),
        ...(pay ? [r.cents / 100] : []),
        r.dayExtra / 1440,
        r.special / 1440,
      ];
    }),
    [
      "Las nocturnas están incluidas en las normales o extras. Importes estimados.",
    ],
  ];
  const sheet = XLSX.utils.aoa_to_sheet(values);
  sheet["!cols"] = values[1].map((_, i) => ({
    wch: i === 0 ? 28 : i === 1 ? 35 : 17,
  }));
  for (let r = 2; r < 10; r++)
    for (let c = 3; c < values[1].length; c++) {
      sheet[XLSX.utils.encode_cell({ r, c })].z =
        pay && c === 9 ? '"$"0.00' : "[h]:mm";
    }
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Semana");
  XLSX.writeFile(book, "mi-semana.xlsx");
};
loadRules(saved.base);
if (!window.XLSX)
  $("warning").textContent =
    "Sin conexión a SheetJS. Recarga la página con internet para usar Excel.";
