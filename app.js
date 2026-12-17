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

const themeKey = "jornada.theme";
function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  for (const mode of ["light", "dark"])
    $(mode).setAttribute("aria-pressed", String(mode === theme));
}
let preference;
try {
  preference = localStorage.getItem(themeKey);
} catch {}
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
const followSystem = () => setTheme(systemTheme.matches ? "dark" : "light");
if (["light", "dark"].includes(preference)) setTheme(preference);
else {
  followSystem();
  systemTheme.addEventListener("change", followSystem);
}
for (const mode of ["light", "dark"])
  $(mode).onclick = () => {
    systemTheme.removeEventListener("change", followSystem);
    setTheme(mode);
    try {
      localStorage.setItem(themeKey, mode);
    } catch {
      toast("Tema aplicado solo en esta sesión");
    }
  };
const defaults = {
  limit: 8,
  minutes: 30,
  price: "",
  night: "",
  premium: "",
  bonus: false,
  meal: true,
  threshold: 8,
  offset: 4,
};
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
const rates = ["price", "night", "premium"];
const fields = ["limit", "minutes", "threshold", "offset"];
function loadRules(data) {
  rules = { ...defaults, ...data };
  for (const k of rates) $(k).value = rules[k];
  $("bonus").checked = rules.bonus;
  render();
}
function explanation(r) {
  return (
    "Las extras empiezan tras " +
    duration(Math.round(r.limit * 60)) +
    " de trabajo efectivo." +
    (r.meal && r.minutes
      ? " Si el turno supera " +
        duration(Math.round(r.threshold * 60)) +
        ", se descuentan " +
        r.minutes +
        " min de comida."
      : " Sin descuento de comida.")
  );
}
function readRules() {
  const r = { ...rules, meal: $("meal").checked };
  for (const k of fields) if (!$(k).disabled) r[k] = Number($(k).value);
  return r;
}
function preview() {
  $("mealFields").hidden = !$("meal").checked;
  for (const el of $("mealFields").querySelectorAll("input"))
    el.disabled = $("mealFields").hidden;
  const r = readRules();
  $("minutes").setCustomValidity(
    r.meal && Math.round(r.limit * 60) + r.minutes > 1440
      ? "La jornada con comida no puede superar 24 horas."
      : "",
  );
  $("preview").textContent = $("rules").checkValidity() ? explanation(r) : "";
}
function populate(r) {
  for (const k of fields) $(k).value = r[k];
  $("meal").checked = r.meal;
  preview();
}
$("rules").oninput = preview;
$("settings").onclick = $("adjust").onclick = () => {
  populate(rules);
  $("panel").showModal();
};
$("close").onclick = () => $("panel").close();
$("reset").onclick = () => populate(defaults);
$("rules").onsubmit = (e) => {
  e.preventDefault();
  rules = readRules();
  $("panel").close();
  save();
  render();
};
for (const k of rates)
  $(k).oninput = () => {
    rules[k] = $(k).value;
    if (cents(rules[k]) === null && rules[k].trim()) rules[k] = "";
    save();
    render();
  };
$("bonus").onchange = () => {
  rules.bonus = $("bonus").checked;
  save();
  render();
};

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
        ? { ...defaults, price: "1.80", night: "2.20" }
        : saved.base,
  );
  if (person) {
    save();
    const cards = $("cards");
    cards.classList.remove("animate__animated", "animate__fadeInUp");
    requestAnimationFrame(() =>
      cards.classList.add("animate__animated", "animate__fadeInUp"),
    );
  }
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
          ["13:00", "22:00"],
          ["22:00", "06:00"],
          ["CUMBAYÁ", ""],
          ["14:00", "21:00"],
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
    localStorage.removeItem(themeKey);
    localStorage.removeItem("jornada.v1");
    location.reload();
  } catch {
    toast("No se pudo acceder al almacenamiento");
  }
};
const money = (c) => "$" + (c / 100).toFixed(2).replace(".", ",");
const duration = (m) =>
  m > 0 && m < 60
    ? m + " min"
    : Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) + " min" : "");
const keys = ["meal", "day", "ordinaryNight", "extraDay", "extraNight"];
const heads = ["Día y horario", "Horas extra", "Pago adicional"];
function splitExtra(r) {
  return [
    r.extraDay && duration(r.extraDay) + " de día",
    r.extraNight && duration(r.extraNight) + " de noche",
  ]
    .filter(Boolean)
    .join(" + ");
}
function normalNight(r) {
  if (!r.ordinaryNight) return "";
  return (
    duration(r.ordinaryNight) +
    " de noche dentro del horario normal" +
    (rules.bonus ? " · Recargo " + cash(r.pay[2]) : "")
  );
}
const cash = (c) => (c === null ? "—" : money(c));
function render() {
  $("premium").disabled = !rules.bonus;
  let invalid = false;
  for (const k of rates) {
    const bad =
      !$(k).disabled && !!$(k).value.trim() && cents($(k).value) === null;
    $(k).setAttribute("aria-invalid", String(bad));
    invalid ||= bad;
  }
  const rows = person?.shifts.map((pair) => calculate(pair, rules)) || [];
  const total = { in: "", out: "" };
  for (const k of [...keys, "extra"])
    total[k] = rows.reduce((sum, row) => sum + row[k], 0);
  for (const row of rows) row.pay = payment(row, rules);
  total.pay = [0, 1, 2, 3].map((i) =>
    rows.some((r) => r.pay[i] === null)
      ? null
      : rows.reduce((s, r) => s + r.pay[i], 0),
  );
  $("hint").textContent = invalid
    ? "Escribe tarifas no negativas con hasta dos decimales."
    : total.pay[3] === null
      ? "Completa las tarifas pendientes para ver el pago total."
      : "Trabajar entre las 19:00 y las 06:00 solo cuenta como extra si ya completaste tu jornada.";
  $("basis").textContent = explanation(rules);
  const cards = [
    [
      "clock",
      "Horas extra de la semana",
      duration(total.extra),
      splitExtra(total) || "Sin horas extra",
    ],
    [
      "cash",
      "Pago adicional",
      cash(total.pay[3]),
      [
        total.extraDay && cash(total.pay[0]) + " de día",
        total.extraNight && cash(total.pay[1]) + " de noche",
        rules.bonus &&
          total.ordinaryNight &&
          cash(total.pay[2]) + " de recargo",
      ]
        .filter(Boolean)
        .join(" + ") || "Sin pagos adicionales",
    ],
  ];
  $("cards").innerHTML = cards
    .map(
      ([img, label, value, detail]) =>
        '<div class="metric"><div><i>' +
        icon(img) +
        "</i>" +
        label +
        "</div><b>" +
        (person ? value : "—") +
        "</b><small>" +
        (person ? detail : "") +
        "</small></div>",
    )
    .join("");

  $("cards").hidden = !person;
  if (person) {
    const chart = document.createElement("figure");
    const max = Math.max(1, ...rows.map((r) => r.extra));
    const bars = rows
      .map((r, i) => {
        const d = (64 * r.extraDay) / max,
          n = (64 * r.extraNight) / max;
        return (
          '<g transform="translate(' +
          (i * 42 + 10) +
          ' 0)"><title>' +
          days[i] +
          " · " +
          duration(r.extra) +
          '</title><rect width="22" height="64" y="6" rx="5" fill="var(--track)"/><rect width="22" height="' +
          d +
          '" y="' +
          (70 - d) +
          '" fill="var(--day)"/><rect width="22" height="' +
          n +
          '" y="' +
          (70 - d - n) +
          '" fill="var(--night)"/><text x="11" y="87" text-anchor="middle" fill="currentColor">' +
          days[i].slice(0, 3) +
          "</text></g>"
        );
      })
      .join("");
    chart.innerHTML =
      '<svg role="img" aria-label="Horas extra por día de la semana" viewBox="0 0 294 92">' +
      bars +
      "</svg><figcaption><span>De día</span><span>De noche</span></figcaption>";
    $("cards").append(chart);
  }
  document.querySelector(".detail").hidden = !person;
  if (!person) return;
  const table = document.querySelector("table");
  for (const section of [table.tHead, table.tBodies[0], table.tFoot])
    section.replaceChildren();
  const header = table.tHead.insertRow();
  for (const label of heads) {
    const th = document.createElement("th");
    th.textContent = label;
    header.append(th);
  }
  const data = [...rows, total].map((r, i) => {
    const last = r === total;
    const tr = (last ? table.tFoot : table.tBodies[0]).insertRow();
    const day = last ? "Total semanal" : person.titles[i];
    const schedule = last ? "" : r.status || r.in + " – " + r.out;
    const extras = r.extra ? duration(r.extra) : "Sin extras";
    const amount = r.status ? "—" : cash(r.pay[3]);
    const detail = splitExtra(r);
    const note = last && !rules.bonus ? "" : normalNight(r);
    function cell(title, subtext) {
      const td = tr.insertCell();
      td.textContent = title;
      if (subtext) {
        const small = document.createElement("small");
        small.textContent = subtext;
        td.append(small);
      }
    }
    tr.classList.toggle(
      "quiet",
      !last && !r.extra && !r.pay[3] && r.pay[3] !== null,
    );
    cell(day, schedule);
    cell(r.status ? "—" : extras, detail);
    cell(amount, r.pay[3] === null ? "Falta tarifa" : "");
    if (note) {
      const line = document.createElement("small");
      line.className = "ordinary";
      line.textContent = note;
      tr.cells[1].append(line);
    }
    return [day, schedule, r.status ? "" : extras, detail, amount, note];
  });
  $("copy").disabled = false;
  $("excel").disabled = !window.XLSX;
  report = { rows, total, data };
}
$("copy").onclick = async () => {
  const { data } = report;
  const msg = [
    "Jornada · " + person.label,
    ...data.map(([day, schedule, extra, detail, pay, note]) =>
      [
        day,
        schedule,
        extra && (extra === "Sin extras" ? extra : extra + " extra"),
        detail && "(" + detail + ")",
        pay,
        note,
      ]
        .filter(Boolean)
        .join(" · "),
    ),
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
  const { rows, total, data } = report;
  const dollars = (n) => (n === null ? "Pendiente" : n / 100);
  const values = [
    [person.label],
    [
      "Día",
      "Horario",
      "Total horas extra",
      "Desglose de las extras",
      "Pago adicional",
      "Horario normal nocturno",
    ],
    ...[...rows, total].map((r, i) => [
      data[i][0],
      data[i][1],
      r.extra / 1440,
      data[i][3],
      dollars(r.pay[3]),
      data[i][5],
    ]),
    ["$/h extra diurna", dollars(cents(rules.price))],
    ["$/h extra nocturna", dollars(cents(rules.night))],
    [
      "$/h recargo ordinario",
      rules.bonus ? dollars(cents(rules.premium)) : "Desactivado",
    ],
  ];
  const sheet = XLSX.utils.aoa_to_sheet(values);
  sheet["!cols"] = [28, 32, 22, 48, 20, 68].map((wch) => ({ wch }));
  for (let i = 3; i <= 10; i++) {
    sheet["C" + i].z = "[h]:mm";
    sheet["E" + i].z = '"$"0.00';
  }
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Semana");
  const detail = XLSX.utils.aoa_to_sheet([
    [
      "Día",
      "Entrada",
      "Salida",
      "Comida",
      "Normales de día",
      "Normales de noche",
      "Extras de día",
      "Extras de noche",
      "Pago adicional",
      "$ extras de día",
      "$ extras de noche",
      "$ recargo normal",
    ],
    ...[...rows, total].map((r, i) => [
      data[i][0],
      r.status || r.in,
      r.out,
      ...keys.map((k) => r[k] / 1440),
      ...[3, 0, 1, 2].map((k) => dollars(r.pay[k])),
    ]),
  ]);
  detail["!cols"] = [26, 34, ...Array(10).fill(22)].map((wch) => ({ wch }));
  for (let i = 2; i <= 9; i++) {
    for (const col of "DEFGH") detail[col + i].z = "[h]:mm";
    for (const col of "IJKL") detail[col + i].z = '"$"0.00';
  }
  XLSX.utils.book_append_sheet(book, detail, "Detalle");
  XLSX.writeFile(book, "mi-semana.xlsx");
};
loadRules(saved.base);
if (!window.XLSX)
  $("warning").textContent =
    "Sin conexión a SheetJS. Recarga la página con internet para usar Excel.";
