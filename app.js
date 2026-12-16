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
const defaults = { limit: 8, minutes: 30, threshold: 6, rest: [], price: "" };
const storageKey = "jornada.extras.v2";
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
$("rest").innerHTML = days
  .map(
    (d, i) =>
      '<label><input type="checkbox" value="' + i + '">' + d + "</label>",
  )
  .join("");
const checks = Array.from($("rest").querySelectorAll("input"));
function save() {
  if (demo) return;
  if (person) {
    saved.last = person.key;
    saved.profiles[person.key] = rules;
  } else saved.base = rules;
  try {
    localStorage.setItem(storageKey, JSON.stringify(saved));
  } catch {
    $("warning").textContent = "Los cambios solo durarán esta sesión.";
  }
}
function toast(msg) {
  clearTimeout(timer);
  $("toast").textContent = msg;
  timer = setTimeout(() => ($("toast").textContent = ""), 3000);
}
function loadRules(data) {
  rules = { ...defaults, ...data };
  $("price").disabled = !person;
  $("price").value = rules.price;
  render();
}
function populate(r) {
  for (const id of ["limit", "minutes", "threshold"]) $(id).value = r[id];
  checks.forEach((e) => (e.checked = r.rest.includes(+e.value)));
  $("minutes").oninput();
}
$("minutes").oninput = () => {
  $("when").hidden = +$("minutes").value === 0;
  $("threshold").disabled = $("when").hidden;
};
$("settings").onclick = $("adjust").onclick = () => {
  populate(rules);
  $("panel").showModal();
};
$("close").onclick = () => $("panel").close();
$("reset").onclick = () => populate(defaults);
$("rules").onsubmit = (e) => {
  e.preventDefault();
  rules.limit = +$("limit").value;
  rules.minutes = +$("minutes").value;
  rules.threshold = $("threshold").disabled
    ? rules.threshold
    : +$("threshold").value;
  rules.rest = checks.filter((e) => e.checked).map((e) => +e.value);
  $("panel").close();
  save();
  render();
};
function priceCents() {
  const v = $("price").value.trim().replace(",", ".");
  return /^(?:[0-9]{1,9}(?:[.][0-9]{0,2})?|[.][0-9]{1,2})$/.test(v)
    ? Math.round(Number(v) * 100)
    : null;
}
$("price").oninput = () => {
  rules.price = priceCents() === null ? "" : $("price").value;
  save();
  render();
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
function calculate([a, b], i, r) {
  const x = parseTime(a),
    y = parseTime(b);
  const row = {
    in: "—",
    out: "—",
    gross: 0,
    break: 0,
    net: 0,
    extra: 0,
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
  row.break = row.gross > r.threshold * 60 ? Math.min(r.minutes, row.gross) : 0;
  row.net = row.gross - row.break;
  row.extra = r.rest.includes(i)
    ? row.net
    : Math.max(0, row.net - Math.round(r.limit * 60));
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
          ["09:00", "18:00"],
          ["22:00", "06:00"],
          ["Sucursal B", ""],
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
    localStorage.removeItem("jornada.v1");
    location.reload();
  } catch {
    toast("No se pudo acceder al almacenamiento");
  }
};
const money = (c) => "$" + (c / 100).toFixed(2).replace(".", ",");
const duration = (m) =>
  Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) + " min" : "");
const keys = ["net", "extra"];
function render() {
  const rows = person?.shifts.map((pair, i) => calculate(pair, i, rules)) || [];
  const total = { in: "", out: "" };
  for (const k of keys) total[k] = rows.reduce((sum, r) => sum + r[k], 0);
  const rate = priceCents(),
    invalid = rate === null && $("price").value.trim() !== "";
  const amount = rate === null ? null : Math.round((total.extra * rate) / 60);
  $("hint").textContent = !person
    ? "Primero elige tu nombre."
    : invalid
      ? "Usa un monto positivo con hasta dos decimales."
      : demo
        ? "Ejemplo temporal. Prueba una tarifa."
        : "Puedes dejarlo vacío para ver solo las horas.";
  $("price").setAttribute("aria-invalid", String(invalid));
  $("basis").textContent =
    duration(Math.round(rules.limit * 60)) +
    " normales por día · " +
    (rules.minutes
      ? rules.minutes +
        " min de pausa si trabajas más de " +
        duration(Math.round(rules.threshold * 60))
      : "Sin descontar pausas") +
    (rules.rest.length
      ? " · Todo cuenta como extra los días " +
        rules.rest.map((i) => days[i]).join(", ")
      : "");
  $("cards").innerHTML =
    '<div class="metric"><div><i>' +
    icon("clock") +
    "</i>Horas extra esta semana</div><b>" +
    (person ? duration(total.extra) : "—") +
    '</b></div><div class="metric"><div><i>' +
    icon("cash") +
    "</i>Pago por horas extra</div><b>" +
    (!person || amount === null ? "—" : money(amount)) +
    "</b>" +
    (person && amount !== null
      ? "<small>" +
        duration(total.extra) +
        " × " +
        money(rate) +
        " por hora</small>"
      : "") +
    "</div>";
  document.querySelector(".detail").hidden = !person;
  if (!person) return;
  const heads = ["Día", "Entrada", "Salida", "Trabajadas", "Extra"];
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
    const title = last ? "Total" : person.titles[i];
    const cells = [
      title,
      r.status || r.in,
      r.out,
      ...keys.map((k) => duration(r[k])),
    ];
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
  report = { rows, total, data, heads, rate, amount };
}
$("copy").onclick = async () => {
  const { data, total, rate, amount } = report;
  const msg = [
    "Horas extra · " + person.label,
    ...data.slice(0, 7).map((r) => r[0] + " · " + r[4]),
    "Total de horas extra · " + duration(total.extra),
    ...(amount === null
      ? []
      : [
          "Tarifa · " + money(rate) + " por hora extra",
          "Pago por extras · " + money(amount),
        ]),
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
  const { data, heads, rows, total, rate, amount } = report;
  const values = [
    [person.label],
    heads,
    ...data.map((row, i) => [
      ...row.slice(0, 3),
      ...keys.map((k) => (rows[i] || total)[k] / 1440),
    ]),
  ];
  if (amount !== null)
    values.push(
      ["Valor por hora extra", rate / 100],
      ["Pago por horas extra", amount / 100],
    );
  const sheet = XLSX.utils.aoa_to_sheet(values);
  sheet["!cols"] = [28, 35, 17, 17, 17].map((wch) => ({ wch }));
  for (let i = 3; i <= 10; i++)
    for (const c of ["D", "E"]) sheet[c + i].z = "[h]:mm";
  if (amount !== null) sheet.B11.z = sheet.B12.z = '"$"0.00';
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Semana");
  XLSX.writeFile(book, "mi-semana.xlsx");
};
loadRules(saved.base);
if (!window.XLSX)
  $("warning").textContent =
    "Sin conexión a SheetJS. Recarga la página con internet para usar Excel.";
