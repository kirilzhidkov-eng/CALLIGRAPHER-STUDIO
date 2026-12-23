"use strict";
const $ = (q) => document.querySelector(q),
  panel = $("#panel"),
  page = $("#page"),
  err = $("#error");
const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (k) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[k],
  );
const money = (n) => Number(n).toLocaleString("ru-RU") + " ₽",
  idText = (i) => "CS-" + String(i).padStart(6, "0");
const kinds = {
    notes: "Конспект",
    essay: "Реферат",
    lab: "Лабораторная",
    draw: "Черчение",
    course: "Курсовая",
  },
  papers = { grid: "Тетрадь в клетку", line: "Тетрадь в линейку", a4: "Листы А4" },
  inks = { blue: "Синяя", black: "Чёрная" },
  styles = { std: "Почерк студии", new: "Добавить мой", saved: "Мой из базы" },
  takes = { self: "Самовывоз", delivery: "Доставка" };
const arts = [
  '<g transform="rotate(-12 50 42)"><rect x="20" y="12" width="56" height="65" rx="4" fill="#d9b894"/><rect x="17" y="8" width="56" height="65" rx="4" fill="#fff9ed"/><path d="M27 8v65M12 17h10m-10 9h10m-10 9h10m-10 9h10m-10 9h10m-10 9h10M34 22h28M34 30h25m-25 8h19m-19 8h28m-28 8h15"/></g><path fill="#d9b894" d="m51 69 5-15 33-38 7 6-33 38z"/><path d="m57 54 6 6m20-37 7 6"/>',
  '<g transform="rotate(10 52 42)"><path fill="#d9b894" d="M22 14h54v65H22z"/><path fill="#fff9ed" d="M28 7h44l12 12v54H28z"/><path d="M72 7v13h12M39 22h20m-20 8h32M39 38h32m-32 8h29M39 54h32m-32 8h21M35 14V8q0-9 9-5v12q-4 5-5 0V7"/></g>',
  '<path fill="#fff9ed" d="M30 11h29v5h-5v19l22 33q4 8-7 8H20q-11 0-7-8l22-33V16h-5z"/><path fill="#d9b894" d="M18 69 32 48q8-5 17 0l9 1 13 20q1 3-4 3H21z"/><path d="M35 16h19M35 24h7m-7 6h5m-8 9h7M66 31h9m-4-5v10M81 42h6m-3-3v6"/><circle cx="40" cy="58" r="4"/><circle cx="53" cy="64" r="2"/><circle cx="75" cy="14" r="5"/>',
  '<path fill="#fff9ed" fill-rule="evenodd" d="M10 73 70 8v65zM32 63h28V32z"/><path d="M22 73v-5m9 5v-6m9 6v-5m9 5v-6m9 6v-5M70 25h-4m4 8h-4m4 8h-4m4 8h-4"/><g transform="rotate(16 84 44)"><path fill="#d9b894" d="M80 9h9v55l-5 12-4-12z"/><path d="M80 64h9m-9-49h9m-4 0v48"/></g>',
  '<g transform="rotate(-8 52 42)"><rect x="22" y="6" width="57" height="70" rx="4" fill="#d9b894"/><rect x="27" y="5" width="56" height="68" rx="3" fill="#fff9ed"/><path d="M34 5v67M43 21h29m-29 7h26m-26 7h15"/><circle cx="66" cy="50" r="9" fill="#d9b894"/><path d="m60 57-3 10 8-4 6 5 1-11"/></g>',
];
let conf = {
    prices: {
      essay: 300,
      notes: 18,
      side: 18,
      double: 78,
      lab: 400,
      draw: 300,
      course: 500,
      topic: 300,
      book: 100,
      pen: 80,
      sheet: 40,
      sleeve: 100,
      new: 500,
    },
    contact: "https://t.me/THE_CALLIGRAPHER_STUDIO",
    gallery: [],
    blocked: [],
  },
  me = null,
  screen = "",
  active = 0,
  phone = "",
  retry = 0,
  afterLogin = "",
  bind = "",
  step = 0,
  quote,
  locked = false,
  timer,
  toastTimer,
  ready = false;
const startData = () => ({
  kind: "notes",
  paper: "grid",
  ink: "blue",
  take: "self",
  style: "std",
  sleeve: 0,
  pens: 1,
  books: 1,
  without: false,
  topic: "",
  pages: 5,
  date: "",
  wish: "",
  promo: "",
  files: [],
  nonce: Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-"),
});
let calc = startData(),
  draft = startData(),
  incoming = null;
const button = (id, label, cls = "primary") =>
  '<button type="button" class="' + cls + '" data-do="' + id + '">' + label + "</button>";
const line = (a, b) => '<div class="line"><span>' + esc(a) + "</span><b>" + esc(b) + "</b></div>";
const actions = (...b) => '<div class="actions">' + b.join("") + "</div>";
const contact = () =>
  '<a href="' + esc(conf.contact) + '" target="_blank" rel="noopener">Связаться со студией</a>';
const link = (a, b) => button(a, b, "link");
function say(msg) {
  const t = $("#toast");
  panel.open ? panel.append(t) : document.body.append(t);
  clearTimeout(toastTimer);
  t.textContent = msg;
  t.hidden = false;
  toastTimer = setTimeout(() => (t.hidden = true), 3200);
}
function error(e) {
  if (!panel.open) return say(e.message);
  err.textContent = e.message;
  err.scrollIntoView({ block: "nearest" });
}
function show(mode, title, html, tag = "The Calligrapher’s Studio") {
  screen = mode;
  panel.className = ({ calc: "calc", wizard: "book", menu: "studio-menu" })[mode] || "";
  remember(mode);
  err.textContent = "";
  $("#tag").textContent = tag;
  const content = '<h2 id="title">' + title + "</h2>" + html;
  page.innerHTML = mode === "wizard" ? spread(content) : content;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  Reflect.get(window, "Telegram")?.WebApp?.BackButton?.show?.();
}
async function api(path, data) {
  const upload = data instanceof FormData;
  const res = await fetch(
    "/site/" + path,
    data === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          keepalive: path === "draft",
          headers: { "X-Studio": "1", ...(upload ? {} : { "Content-Type": "application/json" }) },
          body: upload ? data : JSON.stringify(data),
        },
  );
  if (res.status === 401) {
    signedIn(false);
    me = null;
    if (path === "me") return null;
  }
  if (!res.ok) {
    const msg = await res.text();
    throw Error(
      msg.length < 200 && !msg.includes("<") ? msg : "Сервер студии недоступен. Попробуйте позже.",
    );
  }
  return res.json();
}
function signedIn(active) {
  document.querySelectorAll('[data-do="profile"]').forEach((el) => {
    el.classList.toggle("signed-in", !!active);
    el.setAttribute("aria-label", active ? "Профиль, вход выполнен" : "Профиль");
  });
}
function landing() {
  const p = conf.prices;
  $("#handPrice").textContent = money(p.new);
  $("#work").innerHTML = Object.entries(kinds)
    .map(([k, v], i) =>
      button(
        "kind:" + k,
        '<span class="jump"><svg><use href="#arrow"/></svg></span><svg class="art" viewBox="0 0 106 86">' +
          arts[i] +
          "</svg><h3>" +
          v +
          "</h3><p>" +
          (k === "notes"
            ? money(p.side) + " за страницу"
            : ["essay", "course", "draw"].includes(k)
              ? "от " + money(p[k]).replace(" ₽", "₽")
              : money(p[k])) +
          "</p>",
        "service",
      ),
    )
    .join("");
  $("#rates").innerHTML =
    "<div><h3>Работы</h3>" +
    [
      ["Лабораторная работа", "lab"],
      ["Реферат", "essay"],
      ["Черчение", "draw"],
      ["Курсовые", "course"],
      ["Тетрадный лист · 1 сторона", "side"],
      ["А4 · запись с двух сторон", "double"],
      ["Подготовка текста без файла", "topic"],
    ]
      .map(([l, k]) =>
        line(
          l,
          ["essay", "course", "draw"].includes(k)
            ? "от " + money(p[k]).replace(" ₽", "₽")
            : money(p[k]),
        ),
      )
      .join("") +
    "</div><div><h3>Материалы и услуги</h3>" +
    [
      ["Тетрадь в клетку или линейку", "book"],
      ["Синяя гелевая ручка", "pen"],
      ["Чёрная гелевая ручка", "pen"],
      ["Внесение почерка в базу", "new"],
      ["Лист бумаги А4", "sheet"],
      ["Прозрачный файл · 1 шт.", "sleeve"],
    ]
      .map(([l, k]) => line(l, money(p[k])))
      .join("") +
    "</div>";
  document.querySelectorAll("a.contact").forEach((a) => (a.href = conf.contact));
  $("#examples").innerHTML =
    conf.gallery
      .map((g) =>
        g.video
          ? '<video controls playsinline preload="none" src="/site/gallery/' + g.id + '"></video>'
          : '<img loading="lazy" alt="Пример работы студии" src="/site/gallery/' + g.id + '">',
      )
      .join("") ||
    '<p class="sub">Пока образцы готовятся к публикации, их можно запросить в студии. ' +
      contact() +
      "</p>";
  $("#notice").hidden = !conf.paused;
  $("#notice").textContent =
    "Приём заказов временно приостановлен. " +
    (conf.paused ? "Можно проверить статус уже оформленных работ." : "");
}
function field(name, title, type = "text", opts = "") {
  const val = screen === "calc" ? calc[name] : draft[name];
  let item =
    typeof type === "object"
      ? '<select name="' +
        name +
        '">' +
        Object.entries(type)
          .map(
            ([v, l]) =>
              '<option value="' +
              esc(v) +
              '" ' +
              (val === v ? "selected" : "") +
              ">" +
              esc(l) +
              "</option>",
          )
          .join("") +
        "</select>"
      : type === "textarea"
        ? '<textarea name="' + name + '" ' + opts + ">" + esc(val) + "</textarea>"
        : '<input type="' + type + '" name="' + name + '" value="' + esc(val) + '" ' + opts + ">";
  return '<label class="field">' + title + item + "</label>";
}
const number = (n, t, min = 1, max = 100) =>
  field(n, t, "number", 'min="' + min + '" max="' + max + '" required inputmode="numeric"');
const grid = (...fields) => '<div class="grid">' + fields.join("") + "</div>";
function materialCount(name, title, min = 1) {
  if (screen !== "calc") return number(name, title, min);
  return '<div class="field countField"><span>'+title+'</span><div class="counter">'+
    '<button type="button" data-do="less:'+name+'" aria-label="Уменьшить количество · '+title+'">−</button>'+
    '<input type="number" inputmode="numeric" required min="'+min+'" max="100" name="'+name+
    '" aria-label="'+title+'" value="'+esc(calc[name])+'">'+
    '<button type="button" data-do="more:'+name+'" aria-label="Увеличить количество · '+title+'">+</button></div></div>';
}
function materials(d) {
  return grid(
    field("paper", "Бумага", screen === "calc" ? {grid:"В клетку", line:"В линейку", a4:papers.a4} : papers),
    field("ink", "Цвет ручки", inks),
    field(
      "style",
      "Почерк",
      screen === "wizard"
        ? me.hand
          ? { std: styles.std, saved: styles.saved }
          : { std: styles.std, new: styles.new }
        : styles,
    ),
    materialCount("pens", "Ручек, шт."),
    d.paper !== "a4" ? materialCount("books", "Тетрадей, шт.") : "",
    materialCount("sleeve", "Прозрачных файлов", 0),
  );
}
function estimate(d) {
  const p = conf.prices,
    n = d.pages,
    sheets = Math.ceil(n / 2),
    a = d.paper === "a4",
    lines = [];
  const add = (l, k, q = 1) => lines.push([l, q, p[k], p[k] * q]);
  if (["draw", "lab", "course"].includes(d.kind)) add(kinds[d.kind], d.kind);
  else if (a) add("Запись А4", "double", sheets);
  else add("Тетрадные страницы", "side", 2 * n);
  if (d.without) add("Подготовка текста", "topic");
  if (a) add("Бумага А4", "sheet", sheets);
  else add("Тетрадь", "book", d.books);
  add("Ручка", "pen", d.pens);
  if (d.sleeve) add("Файл", "sleeve", d.sleeve);
  if (d.style === "new") add("Внесение почерка", "new");
  let total = lines.reduce((s, l) => s + l[3], 0);
  if (d.kind === "essay" && total < p.essay) {
    lines.push(["До минимума", 1, 0, p.essay - total]);
    total = p.essay;
  }
  return { lines, total };
}
function receipt(b) {
  return (
    b.lines.map(([l, q, , v]) => line(l + (q > 1 ? " × " + q : ""), money(v))).join("") +
    (b.off ? line("Скидка " + b.percent + "%", "−" + money(b.off)) : "") +
    '<div class="total">Итого <b>' +
    money(b.total) +
    "</b></div>"
  );
}
// Each stroke is measured once. The ink and the pen tip share the same path.
document.fonts?.load('26px "Studio Caveat"','Расчёт').catch(()=>{});
const notebook = (() => {
 const glyphs = {
  0:'M9 1 C4 -1 -3 19 3 20 C10 23 16 -2 8 1 Q6 2 5 4',
  1:'M1 7 Q6 4 10 0 Q7 9 4 20',
  2:'M1 6 C7 -4 17 0 9 9 L0 19 Q4 17 12 19',
  3:'M1 4 C9 -3 19 0 4 10 C19 5 5 26 0 18',
  4:'M8 0 Q6 5 0 13 L13 12 M12 4 L7 20',
  5:'M13 1 L5 1 L1 10 C15 1 12 23 0 19',
  6:'M12 0 C5 3 -4 20 3 20 C10 21 14 4 2 12',
  7:'M1 2 Q7 0 14 1 Q6 11 3 20 M3 10 L11 9',
  8:'M9 1 C4 0 0 6 6 10 C19 21 -9 25 3 13 C8 9 18 0 9 1',
  9:'M11 3 C9 -4 -2 9 2 12 Q6 15 12 2 Q11 9 4 20',
  '₽':'M2 20 Q5 8 7 1 M3 2 C19 -3 18 11 2 11 M0 15 L10 15'
 };
 const paths=new Map();
 const fit=x=>Math.max(0,Math.min(1,x));
 function stroke(d){
  if(!paths.has(d)){
   const path=document.createElementNS('http://www.w3.org/2000/svg','path');
   path.setAttribute('d',d);
   const length=path.getTotalLength(), n=Math.ceil(length*1.8);
   paths.set(d,Array.from({length:n+1},(_,i)=>path.getPointAtLength(i*length/n)));
  }
  return paths.get(d);
 }
 // Centre lines in the local Caveat font at 100 px, baseline 80.
 const alphabet={
 'В':'M35 18 L11 76 M31 19 C62 9 60 41 20 52 C65 32 57 101 16 80',
 'З':'M30 22 C58 -6 70 30 32 46 C65 36 53 88 21 78 Q9 74 15 65',
 'Т':'M4 23 Q48 16 62 22 M42 21 Q30 50 20 81',
 'Р':'M33 18 Q19 46 10 82 M30 19 C63 5 69 54 17 57',
 'П':'M33 20 Q20 49 11 79 M30 18 Q35 20 68 15 L72 16 M68 16 Q52 57 50 76',
 'Б':'M30 16 L61 14 M36 16 Q6 83 19 78 C57 77 65 37 29 39',
 'А':'M7 81 Q51 -6 50 23 L46 79 M18 55 L47 51',
 'Ч':'M32 11 C22 39 4 80 55 39 M61 18 Q42 72 40 85',
 'К':'M34 17 Q14 62 10 82 M64 19 L24 49 Q30 76 46 81',
 'Л':'M8 81 Q23 75 45 18 M27 24 Q65 8 63 20 L47 79',
 'Д':'M42 16 L75 13 L56 74 M50 17 Q34 69 20 76 M6 97 L10 78 L70 73 L61 96',
 'Ф':'M50 23 C10 13 -6 82 40 72 C66 66 87 26 49 22 M54 9 Q32 68 31 86',
 'И':'M34 13 Q9 74 13 77 L73 15 L47 84',
 'а':'M38 51 Q31 35 15 57 C-4 88 23 73 39 50 Q33 71 47 73',
 'б':'M22 49 C9 64 10 89 25 70 C41 48 13 23 51 21',
 'в':'M18 49 C58 33 58 -2 30 28 C-4 72 18 95 29 55',
 'г':'M38 45 L20 47 L10 76',
 'д':'M23 20 C61 5 28 100 14 70 C8 56 31 37 37 49',
 'е':'M16 55 C33 67 45 42 28 44 C13 46 3 92 31 70',
 'и':'M21 46 C4 81 23 80 38 48 Q27 74 36 78',
 'й':'M21 46 C4 81 23 80 39 46 Q27 74 34 77 M26 29 Q29 43 44 28',
 'к':'M23 44 L12 73 M41 46 L22 60 Q31 78 36 75',
 'л':'M5 76 Q14 77 28 47 M21 47 Q42 40 37 54 L30 75',
 'м':'M9 73 L28 47 L30 70 L51 47 Q45 66 49 77',
 'н':'M23 44 L12 76 M16 62 L41 60 M43 46 L33 73',
 'о':'M35 48 C23 35 2 78 18 75 C30 74 45 47 30 46',
 'п':'M20 46 L12 74 M20 46 Q41 42 39 51 L33 73',
 'р':'M23 40 Q10 75 6 99 M16 62 C38 31 56 71 13 71',
 'с':'M33 54 C42 30 17 47 13 67 Q11 86 37 66',
 'т':'M19 44 Q7 85 17 67 Q39 32 34 63 L32 72 Q52 39 53 65 L54 72',
 'у':'M16 44 Q14 74 23 73 M37 45 Q13 109 -3 96',
 'ч':'M21 43 Q0 77 37 46 Q19 76 29 75',
 'ш':'M20 50 Q-1 96 36 49 Q20 97 56 53 Q49 74 59 73',
 'ь':'M24 43 Q1 81 20 74 C42 71 34 54 19 56',
 'я':'M26 40 Q12 80 9 75 M34 43 Q19 35 15 54 Q14 62 36 62 L29 76',
 '×':'M16 46 L42 72 M42 46 L16 72',
 '0':'M46 33 C33 17 5 67 23 77 C37 86 62 19 34 36',
 '1':'M19 46 L46 27 Q32 67 31 78',
 '2':'M23 34 C46 21 51 38 35 50 L15 73 Q38 68 49 71',
 '3':'M23 32 C57 21 52 37 24 51 C57 54 37 79 16 74',
 '4':'M34 27 Q7 65 40 53 M50 30 Q31 67 33 78',
 '5':'M47 28 Q30 24 21 43 C62 47 22 88 15 72',
 '6':'M43 30 C21 36 4 89 29 72 C57 58 42 36 18 55',
 '7':'M25 30 Q55 20 43 36 Q17 77 24 78 M23 52 L40 56',
 '8':'M31 27 C11 42 51 62 34 73 C7 93 12 55 43 45 C59 37 43 27 31 27',
 '9':'M46 32 C37 10 8 50 31 48 L47 32 Q29 68 32 78'
 };
 alphabet['ё']=alphabet['е']+' M28 32L29 29 M41 32L42 29';
 const measure=document.createElement('canvas').getContext('2d');
 // Build a local clock from curvature, so the tip slows in loops and corners.
 function score(points,w){
  const l=points.length-1;
  let clock=0;
  for(let i=0;i<=l;i++){
   const a=points[Math.max(0,i-4)],b=points[i],c=points[Math.min(l,i+4)];
   const u=b.x-a.x,v=b.y-a.y,r=c.x-b.x,s=c.y-b.y;
   const bend=1-(u*r+v*s)/(Math.hypot(u,v)*Math.hypot(r,s)||1);
   const ds=i?Math.hypot(b.x-points[i-1].x,b.y-points[i-1].y):0;
   clock+=ds*(1+.48*Math.sqrt(Math.max(0,bend)));
   b.clock=clock;
   b.pressure=w*(.92+.15*(v+s)/(Math.hypot(u+r,v+s)||1));
  }
  return clock;
 }
 function plan(bill,previous){
  const rows=bill.lines.map(([label,n,unit,sum])=>({label:label==='Тетрадные страницы'?'Запись':label,
   detail:n>1?n+' × '+unit:'', sum}));
  const bottom=130+rows.length*44, height=bottom+65;
  const segments=[],fixed=[],labels=[];
  let head={x:465,y:23},time=0;
  function travel(end,duration,lift){
   const start=head;
   segments.push({time,duration,start,end,lift});time+=duration;head=end;
  }
  function add(points,w,change,color='#23436d'){
   const start=points[0],end=points[points.length-1];
   const length=score(points,w);
   const part={points,w,length,color};
   if(!change){fixed.push(part);return}
   const dist=Math.hypot(start.x-head.x,start.y-head.y);
   if(dist>.1)travel(start,.035+.026*Math.sqrt(dist),Math.min(.95,.09+dist/155));
   const duration=.032+length/246;
   segments.push({...part,time,duration});time+=duration;head=end;
  }
  function write(s,left,y,size,width,change){
   measure.font=size+'px "Studio Caveat",cursive';
   const scaleX=Math.min(1,width/measure.measureText(s).width);
   const word={s,left,y,size,width,paths:[],begin:time};
   labels.push(word);
   if(change){
    for(let i=0;i<s.length;i++){
     if(!alphabet[s[i]])continue;
     const x=left+measure.measureText(s.slice(0,i)).width*scaleX;
     for(const part of alphabet[s[i]].split('M').slice(1)){
      const pts=stroke('M'+part).map(pt=>({x:x+pt.x*size*scaleX/100,y:y+(pt.y-80)*size/100}));
      add(pts,size*.177,true);
      const seg=segments.at(-1);
      seg.word=word;word.paths.push(seg);
     }
    }
   }
   word.end=time;
  }
  function number(value,y,size,old){
   const s=String(value)+' ₽',z=Math.min(size,125/(s.length*15));
   let x=331-(s.length*15-8)*z;
   for(const letter of s){
    if(letter===' '){x+=7*z;continue}
    for(const part of glyphs[letter].split('M').slice(1)){
     const pts=stroke('M'+part).map(p=>({x:x+z*p.x,y:y+z*(p.y-20)}));
     add(pts,1.82*z,value!==old);
    }
    x+=15*z;
   }
  }
  write('Ваш расчёт',46,75,36,205,!previous);
  add(stroke('M46 82 Q108 74 188 79').map(({x,y})=>({x,y})),1.6,!previous,'#b2674a');
  rows.forEach((row,i)=>{
   const prev=previous?.lines[i], y=125+44*i;
   const old=prev?.[1]>1?prev[1]+' × '+prev[2]:'';
   const notes=row.label==='Запись';
   write(row.label,46,y,26,row.detail?125:169,prev?.[0]!==bill.lines[i][0]);
   if(row.detail)write(row.detail,notes?136:171,y,21,notes?83:50,old!==row.detail);
   number(row.sum,y,1.03,prev?.[3]);
  });
  write('Итого',46,bottom+25,36,137,!previous);
  number(bill.total,bottom+25,1.47,previous?.total);
  add(stroke('M213 0 Q266 -9 339 -6').map(p=>({x:p.x,y:bottom+43+p.y})),2,bill.total!==previous?.total);
  if(time)travel({x:443,y:bottom-22},.37,.9);
  return {height,bottom,time,segments,fixed,labels};
 }
 function nib(g,x,y,h,t){
  g.save();g.translate(x,y);// Ease the barrel upright close to the right margin without shifting the nib.
  const room = Math.max(0, 368 - x);
  const tilt = 0.47*Math.tanh(room / 78);
  g.rotate(-Math.PI / 2 + tilt + .009*Math.sin(t*2.2) - h*.025);
  g.scale(.73,.90);
  function metal(...colors){const f=g.createLinearGradient(0,-8,0,8);colors.forEach((c,i)=>f.addColorStop(i/(colors.length-1),c));return f}
  const gold=metal('#7a491d','#f6cd7e','#fff3ce','#bf843c','#774217','#e5ae5f');
  function rect(x,y,w,h,r,color){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
  g.shadowColor='rgba(48,26,13,.32)';g.shadowBlur=7+h*15;g.shadowOffsetX=4+h*6;g.shadowOffsetY=6+h*12;
  g.fillStyle=gold;g.fill(new Path2D('M0 0 Q13 -5 26 -6 L33 -6 L33 6 L26 6 Q13 5 0 0Z'));
  rect(26,-8,174,16,7,metal('#091721','#223c56','#536777','#213349','#101e2b','#060e17'));
  g.shadowColor='transparent';
  rect(0,-.85,4,1.7,.8,'#132131');
  for(const k of [27,31,66,70,185])rect(k,-8,2.1,16,.8,gold);
  for(let k=36;k<63;k+=3)rect(k,-7.8,.8,15.6,.3,'#ffffff2b');
  rect(139,-6,46,3,1.5,gold);rect(137,-6,6,4,2,gold);
  g.restore();
 }
 // The moving mask only reveals ink inside the actual Caveat letterforms.
 const mask=document.createElement("canvas");
 mask.width=945;mask.height=180;
 const brush=mask.getContext("2d");
 function draw(g,p,t){
  const ctx=g;
  g.clearRect(0,-90,378,p.height+91);g.lineCap=g.lineJoin='round';
  g.strokeStyle='#2b496975';g.lineWidth=1.3;g.stroke(new Path2D('M45 '+(p.bottom-20)+'q120 -2 288 0'));
  function render({points,length,color},fraction,g=ctx){
   const target=length*fraction;
   let a=points[0],x=a.x,y=a.y;
   g.strokeStyle=color;g.lineWidth=g===brush?a.pressure*1.25:a.pressure;
   g.beginPath();g.moveTo(x,y);
   for(let i=1;i<points.length;i++){
    const b=points[i];
    const f=fit((target-a.clock)/(b.clock-a.clock||1));
    x=a.x+f*(b.x-a.x);y=a.y+f*(b.y-a.y);
    g.lineTo(x,y);
    if(b.clock>=target)break;
    if(g!==brush && i%6===0 && Math.abs(b.pressure-g.lineWidth)>.11){
     g.stroke();g.beginPath();g.moveTo(x,y);g.lineWidth=b.pressure;
    }
    a=b;
   }
   g.stroke();return {x,y};
  }
  function paint(c,w){
   c.fillStyle="#23436d";
   c.font=w.size+'px "Studio Caveat",cursive';
   c.fillText(w.s,w.left,w.y,w.width);
  }
  let active=null;
  for(const w of p.labels){
   if(!w.paths.length || t>=w.end)paint(g,w);
   else if(t>=w.begin){
    active=w;
    brush.setTransform(1,0,0,1,0,0);
    brush.clearRect(0,0,mask.width,mask.height);
    brush.setTransform(2.5,0,0,2.5,0,100-w.y*2.5);
    brush.lineCap=brush.lineJoin="round";
   }
  }
  for(const f of p.fixed)render(f,1);
  let tip,high=0;
  for(const s of p.segments){
   if(t<s.time)break;
   const u=fit((t-s.time)/s.duration);
   if(s.points){
    if(s.word && s.word!==active)continue;
    high=0;
    // Short acceleration and braking phases, constant speed in the middle.
    const d=Math.min(.23,.055/s.duration);
    const pos=u<d?u*u/(2*d):u>1-d?1-d-(1-u)**2/(2*d):u-d/2;
    tip=render(s,pos/(1-d),s.word?brush:g);
   }else{
    const v=u*u*u*(10-15*u+6*u*u);
    high=16*u*u*(1-u)*(1-u)*s.lift;
    tip={x:s.start.x+(s.end.x-s.start.x)*v,y:s.start.y+(s.end.y-s.start.y)*v-high*20};
   }
  }
  if(active){
   brush.globalCompositeOperation="source-in";
   paint(brush,active);
   brush.globalCompositeOperation="source-over";
   g.drawImage(mask,0,active.y-40,378,72);
  }
  if(tip && t<p.time)nib(g,tip.x,tip.y,high,t);
 }
 function update(c,bill){
  cancelAnimationFrame(c.raf);
  const font='26px "Studio Caveat"';
  if(document.fonts && !document.fonts.check(font,'Расчёт') && !c.fontFallback){
   const pending=c.pending=bill;
   document.fonts.load(font,'Расчёт').catch(()=>{c.fontFallback=true}).then(()=>{
    if(c.isConnected && c.pending===pending){c.fontFallback=true;c.pending=null;update(c,bill)}
   });
   return;
  }
  c.pending=null;
  const prev=c.last, p=plan(bill,prev);c.last=bill;
  c.width=945;c.height=Math.round((p.height+90)*2.5);
  const g=c.getContext('2d');g.scale(2.5,2.5);g.translate(0,90);
  c.setAttribute('aria-label',bill.lines.map(([l,q,u,v])=>l+' '+q+' × '+u+' = '+v+' ₽').join(', ')+'. Итого '+bill.total+' ₽');
  const start=performance.now(),speed=prev ? Math.max(1.76,p.time/5) : Math.max(1.98,p.time/14);
  const sheet=c.closest(".notebook");
  const finish=()=>{
    cancelAnimationFrame(c.raf);
    draw(g,p,Infinity);
    sheet.removeAttribute("role");
    sheet.removeAttribute("aria-label");
    sheet.removeAttribute("tabindex");
    sheet.onclick=sheet.onkeydown=null;
  };
  function next(now){
    if(!c.isConnected||!panel.open)return;
    const t=Math.max(0,(now-start)/1000*speed);
    if(t>=p.time)return finish();
    draw(g,p,t);c.raf=requestAnimationFrame(next);
  }
  if(!p.time||matchMedia('(prefers-reduced-motion: reduce)').matches)return finish();
  sheet.setAttribute("role","button");sheet.tabIndex=0;
  sheet.setAttribute("aria-label","Показать весь расчёт сразу");
  sheet.onclick=finish;
  sheet.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();finish()}};
  next(start);
 }
 return {plan,draw,update};
})();

function calculator() {
  const opened=screen==="calc" && page.querySelector("details")?.open;
  screen="calc";
  show("calc","Калькулятор",
   '<div class="split"><div class="parameters"><div class="quick">'+
   field("kind","Вид работы",kinds)+
   '<div class="volume"><span>Страниц в файле</span><div class="counter">'+
   '<button type="button" data-do="less" aria-label="Уменьшить">−</button>'+
   '<input aria-label="Страниц в файле" type="number" inputmode="numeric" name="pages" required min="1" max="1000" value="'+esc(calc.pages)+'">'+
   '<button type="button" data-do="more" aria-label="Увеличить">+</button></div></div></div>'+
   '<details '+(opened?'open':'')+'><summary><span class="matTitle">Материалы и количество</span>'+
   '<span class="matEdit"><span class="matClosed">Изменить</span><span class="matOpen">Свернуть</span>'+
   '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg></span>'+
   '<span id="paperSummary"></span></summary>'+
   '<label class="check"><input type="checkbox" name="without" '+(calc.without?"checked":"")+'>Нужна подготовка текста</label>'+
   materials(calc)+'</details></div>'+
   '<div class="result"><div class="notebook"><div class="rings"></div><canvas id="billCanvas" role="img"></canvas></div>'+
   '<div class="calcNote" aria-live="polite"></div>'+button("transfer","Оформить по расчёту　→","primary full")+'</div></div>',
   "Предварительная стоимость");
  refresh();
}
function refresh() {
  const valid=!page.querySelector(":invalid");
  const paper=papers[calc.paper]+(calc.paper!=="a4" && calc.books>1 ? " × "+calc.books : "");
  const pen=inks[calc.ink].toLowerCase()+" ручка"+(calc.pens>1 ? " × "+calc.pens : "");
  $("#paperSummary").textContent=[paper,pen,...(calc.sleeve>0 ? ["файлы × "+calc.sleeve] : [])].join(" · ");
  for(const input of page.querySelectorAll(".counter input")){
    input.previousElementSibling.disabled=input.value!=="" && input.valueAsNumber<=Number(input.min);
    input.nextElementSibling.disabled=input.value!=="" && input.valueAsNumber>=Number(input.max);
  }
  const c=$("#billCanvas");
  if(valid){
    const bill=estimate(calc);
    notebook.update(c,bill);
    page.querySelector("[data-do=transfer]").textContent="К заказу · "+money(bill.total)+"　→";
    $(".calcNote").textContent="Без учёта доставки и промокода";
  }else{
    $(".calcNote").textContent="Проверьте количество страниц и материалов";
    page.querySelector("[data-do=transfer]").textContent="Оформить по расчёту";
  }
  c.parentElement.hidden=!valid;
  page.querySelector("[data-do=transfer]").disabled=!valid;
}
function nationalNumber(raw) {
  const digits = raw.replace(/\D/g, "");
  return digits.length === 11 && /^[78]/.test(digits) ? digits.slice(1) : digits;
}
function displayNumber(raw) {
  return nationalNumber(raw).replace(/^(\d{3})(\d{1,3})?(\d{1,2})?(\d{1,2})?$/,
    (_, a, b, c, d) => [a, b, c, d].filter(Boolean).join(" "));
}
function formatPhone(el, event) {
  const raw = el.value;
  const before = raw.slice(0, el.selectionStart);
  let count = before.replace(/\D/g, "").length;
  if (raw.replace(/\D/g, "").length > nationalNumber(raw).length) count--;
  // Backspacing over a separator should also remove the preceding digit.
  let digits = nationalNumber(raw);
  if (event.inputType === "deleteContentBackward" && [3, 6, 8].includes(count)
      && digits.length > count && !before.endsWith(" ") && displayNumber(raw) === raw) {
    digits = digits.slice(0, count - 1) + digits.slice(count);
    count--;
  }
  el.value = displayNumber(digits);
  let pos = 0;
  while (pos < el.value.length && count > 0) {
    if (/\d/.test(el.value[pos++])) count--;
  }
  el.setSelectionRange(pos, pos);
}
function auth(next) {
  afterLogin = next;
  show(
    "login",
    "Вход по телефону",
    '<p>Код придёт в Telegram от бота студии. При первом входе подтвердите свой номер в боте.</p><form data-form="code"><label class="field">Телефон<span class="phone-field"><span>+7</span><input type="tel" inputmode="numeric" required autocomplete="tel-national" name="phone" pattern="[0-9]{3} [0-9]{3} [0-9]{2} [0-9]{2}" title="Введите 10 цифр после +7" placeholder="999 123 45 67" value="' +
      esc(displayNumber(phone)) +
      '"></span></label><label class="check"><input required type="checkbox" name="agree"><span>Даю согласие на обработку персональных данных для входа и заказов.</span></label>' +
      '<div class="documents">' +
      link("consent", "Полный текст согласия") +
      link("privacy", "Политика конфиденциальности") +
      link("policy", "Политика обработки персональных данных") +
      '</div><button class="primary full">Получить код</button></form>',
  );
}
function saveLogin() {
  try {
    sessionStorage.setItem(
      "pendingLogin",
      JSON.stringify({ phone, bind, retry, afterLogin, incoming }),
    );
  } catch {}
}
function forgetLogin() {
  try {
    sessionStorage.removeItem("pendingLogin");
  } catch {}
}
function restoreLogin() {
  try {
    const saved = JSON.parse(sessionStorage.getItem("pendingLogin"));
    if (
      !saved ||
      saved.retry < Date.now() - 240000 ||
      !["profile", "order", "orders", "payments", "updates"].includes(saved.afterLogin)
    ) {
      forgetLogin();
      return;
    }
    phone = saved.phone;
    retry = saved.retry;
    afterLogin = saved.afterLogin;
    incoming = saved.incoming;
    bind = saved.bind?.startsWith("https://t.me/" + conf.bot + "?start=bind_") ? saved.bind : "";
    codePage();
  } catch {
    forgetLogin();
  }
}
function codePage() {
  show(
    "code",
    "Введите код",
    "<p>" +
      esc(phone) +
      "</p>" +
      (bind
        ? '<p>Нажмите «Запустить» в боте, затем «Поделиться номером». Вернитесь сюда и введите полученный код.</p><a class="primary full" href="' +
          esc(bind) +
          '" target="_blank" rel="noopener">Подтвердить номер в Telegram</a>'
        : "<p>Проверьте сообщения бота. Код действует 60 секунд.</p>") +
      '<form data-form="verify"><label class="field">Код из Telegram<input name="code" autocomplete="one-time-code" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" required></label><button class="primary full">Войти</button></form><div class="row between">' +
      link("change", "Изменить номер") +
      button("resend", "Повторить", "link") +
      "</div>",
  );
  tick();
}
function tick() {
  const b = page.querySelector("[data-do=resend]");
  if (!b) return;
  const n = Math.max(0, Math.ceil((retry - Date.now()) / 1000));
  b.textContent = n ? "Новый код через " + n + " с" : "Отправить ещё раз";
  b.disabled = !!n;
}
setInterval(tick, 500);
async function requestCode() {
  const r = await api("auth/code", { phone, agree: true });
  bind = r.bind;
  retry = Date.now() + 60000;
  saveLogin();
  codePage();
}
const uploadField = (name, text, multi = false) =>
  '<label class="file">' +
  esc(text) +
  '<input type="file" data-upload="' +
  name +
  '" ' +
  (multi
    ? 'multiple accept=".doc,.docx,.odt,.pptx,.txt,.rtf,.xlsx,.pdf,.png,.jpeg,.jpg"'
    : 'accept=".pdf,.jpg,.jpeg,.png"') +
  "></label>";
let saving = Promise.resolve();
function save() {
  if (!me) return;
  clearTimeout(timer);
  const snapshot = structuredClone(draft);
  me.draft = snapshot;
  saving = saving.catch(() => {}).then(() => api("draft", snapshot));
  saving.catch(error);
}
function schedule() {
  clearTimeout(timer);
  timer = setTimeout(save, 400);
}
function selected(d) {
  return (
    line("Работа", kinds[d.kind]) +
    line("Объём", d.pages + " стр.") +
    line("Бумага", papers[d.paper]) +
    line("Почерк", styles[d.style]) +
    line("Ручка", inks[d.ink]) +
    line("Получение", takes[d.take]) +
    line("Дата", d.date) +
    (d.topic && d.without
      ? "<p>" + (d.noTopic ? "Подобрать тему · " : "Тема · ") + esc(d.topic) + "</p>"
      : "") +
    (d.wish ? "<p>" + esc(d.wish) + "</p>" : "")
  );
}
let flip = "";
function spread(content) {
  const captions = ["Что будем писать?", "Как оформить?", "Когда заберёте?", "Всё верно?"];
  const hints = [
    "Выберите вид работы и приложите исходный текст. Если его нет, расскажите, на какую тему писать.",
    "Выберите бумагу, цвет ручки и почерк. Образец понадобится только для новой настройки.",
    "Отметьте удобную дату. Если есть требования к полям, заголовкам или оформлению, оставьте их в пожеланиях.",
    "Сверьте параметры и сумму. После подтверждения откроются реквизиты для оплаты.",
  ];
  return `<div class="spread ${flip}"><aside>
 <small>THE CALLIGRAPHER’S STUDIO</small><span class="chapter">0${step + 1}</span>
 <h3>${captions[step]}</h3><p>${hints[step]}</p><div id="bookSummary"></div>
 <div class="pageNo">— ${step * 2 + 1} —</div></aside>
 <div class="rightPage">${content}<div class="pageNo">— ${step * 2 + 2} —</div></div>
 ${flip ? '<div class="leaf" aria-hidden="true"><div class="front"><svg><use href="#pen"/></svg><i>Книга заказов</i><small>THE CALLIGRAPHER’S STUDIO</small></div><div class="reverse"></div></div>' : ""}</div>`;
}
function chapter() {
  const el = $("#bookSummary");
  if (!el) return;
  const n = draft.without ? draft.pages : draft.files.reduce((v, f) => v + (Number(f.n) || 0), 0);
  el.innerHTML =
    line("Работа", kinds[draft.kind]) +
    (n ? line("Страниц", n) : "") +
    (step ? line("Бумага", papers[draft.paper]) + line("Почерк", styles[draft.style]) : "") +
    (step === 3 ? line("Итого", money(quote.total)) : "");
}
function picture(key, name = "") {
  if (!key || !/^[a-f0-9]+$/.test(key)) return "";
  const url = "/site/preview/" + key;
  if (/\.pdf$/i.test(name)) return `<a download href="${url}">Скачать PDF</a>`;
  return !name || /\.(jpe?g|png)$/i.test(name)
    ? `<img class="preview" alt="${esc(name || "Вложение")}" src="${url}" loading="lazy">`
    : "";
}
function wizard(n) {
  flip = screen !== "wizard" ? "opening" : n > step ? "forward" : n < step ? "backward" : "";
  screen = "wizard";
  step = n;
  let h = "";
  if (n === 0) {
    h =
      field("kind", "Вид работы", kinds) +
      '<div class="tabs">' +
      button("source", "Есть текст", draft.without ? "" : "on") +
      button("topic", "Есть тема", draft.without && !draft.noTopic ? "on" : "") +
      button("noTopic", "Нет темы", draft.without && draft.noTopic ? "on" : "") +
      "</div>";
    if (draft.without)
      h +=
        `<div class="topicFee" role="status"><b>+${esc(conf.prices.topic)}₽ за тему</b><span>Включено в расчёт за подготовку текста</span></div>` +
        field(
          "topic",
          draft.noTopic ? "Предмет или направление" : "Название темы",
          "textarea",
          draft.noTopic
            ? 'maxlength="210" required placeholder="Например, история России. Тему подберёт студия"'
            : 'maxlength="250" required',
        ) +
        number("pages", "Сколько нужно страниц", 1, 1000);
    else
      h +=
        uploadField("source", "＋ Прикрепить материалы", true) +
        '<p class="hint small">До 30 файлов, до 15 МБ каждый. PDF, DOCX и фото считаем автоматически. Для остальных форматов укажите страницы вручную.</p>' +
        draft.files
          .map(
            (f, i) =>
              '<div class="box"><div class="row between"><span>' +
              esc(f.name) +
              "</span>" +
              link("remove:" + i, "Убрать") +
              "</div>" +
              picture(f.key, f.name) +
              (f.manual
                ? '<label class="field">Страниц<input name="manual' +
                  i +
                  '" type="number" value="' +
                  esc(f.n || "") +
                  '" min="1" max="1000" required></label>'
                : esc(f.n) + " стр.") +
              "</div>",
          )
          .join("");
  } else if (n === 1) {
    h =
      materials(draft) +
      '<p class="strict">Строгое правило: работаем только в своих тетрадях и своими ручками.</p>';
    if (draft.style === "new")
      h +=
        "<p><b>Внесение почерка · " +
        money(conf.prices.new) +
        '</b></p><details><summary>Как подготовить образец?</summary>Напишите весь алфавит и пару строк текста. Сфотографируйте лист целиком при хорошем освещении, без подписи.<p class="abc">' +
        $("#alphabet").textContent +
        "</p></details>" +
        (draft.sample
          ? picture(draft.sample, draft.sampleName) + link("clearsample", "Открепить от заказа")
          : me.sample
            ? button("useSample", "Прикрепить из профиля", "soft full")
            : "") +
        uploadField("sample", draft.sampleName || "＋ Загрузить образец") +
        '<p class="small">JPG, PNG или PDF до 15 МБ. Файл сохранится в профиле. Можно передать образец администратору позже.</p>';
  } else if (n === 2) {
    h =
      field("date", "Желаемая дата", "date", 'min="' + conf.today + '" required') +
      (conf.blocked.length
        ? '<p class="small">Нет записи · ' + conf.blocked.map(esc).join(", ") + "</p>"
        : "") +
      field("take", "Получение", takes) +
      (draft.take === "delivery" ? "<p>Доставка оплачивается отдельно. " + contact() + "</p>" : "") +
      field("wish", "Пожелания", "textarea", 'maxlength="500"') +
      field("promo", "Промокод, если есть", "text", 'maxlength="20"');
  } else
    h =
      selected(draft) +
      '<div class="box">' +
      receipt(quote) +
      "</div><small>После подтверждения вы увидите реквизиты СБП. Доставка в сумму не входит.</small>";
  show(
    "wizard",
    ["Материалы", "Оформление", "Срок и получение", "Проверка заказа"][n],
    '<div class="stepbar">' +
      [0, 1, 2, 3].map((i) => '<i class="' + (i <= n ? "on" : "") + '"></i>').join("") +
      "</div>" +
      h +
      actions(
        n ? button("back", "Назад", "border") : "",
        button("next", n === 3 ? "Подтвердить заказ" : "Продолжить"),
      ) +
      "<small>Черновик сохраняется автоматически</small>",
    "Заказ · шаг " + (n + 1) + " из 4",
  );
  chapter();
  panel
    .querySelector(".leaf")
    ?.addEventListener("animationend", (e) => e.currentTarget.remove(), { once: true });
}
async function start() {
  if (conf.paused || me.deleting) throw Error("Приём новых заказов недоступен.");
  if (me.draft?.nonce)
    return show(
      "resume",
      "Продолжить заказ?",
      "<p>У вас есть черновик. Новый заказ заменит его.</p>" +
        actions(button("resume", "Продолжить"), button("new", "Начать заново", "border")),
    );
  newOrder();
}
function newOrder() {
  // Only a resumed draft may reuse a request identifier or uploaded files.
  const fresh = startData();
  draft = { ...fresh, ...incoming, nonce: fresh.nonce, files: [] };
  incoming = null;
  beginDraft();
}
function beginDraft() {
  if (draft.style === "saved" && !me.hand) {
    return show("styleChoice", "Почерк не найден",
      "<p>В вашем профиле пока нет сохранённого почерка. Можно выбрать почерк студии без доплаты или добавить свой.</p>" +
      button("chooseStyle:std", "Почерк студии", "primary full") +
      button("chooseStyle:new", "Добавить мой за " + money(conf.prices.new), "border full"));
  }
  if (draft.style === "new" && me.hand) draft.style = "saved";
  wizard(0);
  save();
}
function profile() {
  show(
    "profile",
    "Личный кабинет",
    "<p>" +
      esc(me.phone) +
      '</p><div class="box">' +
      line("Заказов", me.orders.length) +
      line("Ваш почерк", me.hand ? "В базе" : "Не добавлен") +
      line("Оплачено", money(me.orders.filter((o) => o.paid).reduce((s, o) => s + o.total, 0))) +
      "</div>" +
      (me.deleting ? "<p>Профиль удалится после закрытия заказов.</p>" : "") +
      '<div class="box sampleBox"><h3>Образец почерка</h3>' +
      (me.sample
        ? picture(me.sample.key, me.sample.name) +
          "<p>" +
          esc(me.sample.name) +
          "</p>" +
          link("forgetSample", "Убрать из профиля")
        : "<p>Напишите алфавит от Аа до Яя и две строки текста. Сфотографируйте страницу сверху.</p>") +
      uploadField("profileSample", me.sample ? "Заменить образец" : "＋ Загрузить образец") +
      "<small>JPG, PNG или PDF до 15 МБ. Файл виден в кабинете. За настройку почерка платите только при заказе. Замена образца не меняет готовый почерк и оформленные заказы.</small></div>" +
      button("orders", "Мои заказы", "primary full") +
      (me.draft?.nonce ? button("resume", "Продолжить черновик", "soft full") : "") +
      button("payments", "История оплат", "soft full") +
      button("updates", "Уведомления", "soft full") +
      '<div class="row between">' +
      link("logout", "Выйти") +
      button("erase", "Удалить профиль", "link danger") +
      "</div>" +
      contact(),
  );
}
function list(view = "orders") {
  const paid = view === "payments";
  let items = me.orders.filter((o) => !paid || o.paid);
  if (view === "updates") items.sort((a, b) => b.updated.localeCompare(a.updated));
  show(
    view,
    { payments: "История оплат", orders: "Мои заказы", updates: "Уведомления" }[view],
    (view === "orders" && me.draft?.nonce ? button("resume", "Продолжить черновик", "soft full") : "") +
      (items
        .map((o) =>
          button(
            "detail:" + o.id,
            '<span class="row between"><b>' +
              idText(o.id) +
              "</b>" +
              money(o.total) +
              '</span><span class="row between">' +
              kinds[o.details.kind] +
              " · " +
              esc(paid ? o.paid : o.updated) +
              '</span><span class="badge">' +
              esc(paid ? "Перевод одобрен" : o.label) +
              "</span>" +
              (o.reason ? "<p>" + esc(o.reason) + "</p>" : ""),
            "entry",
          ),
        )
        .join("") || "<p>Здесь пока нет записей.</p>") +
      actions(button("order", "Новый заказ"), link("profile", "Профиль")),
  );
}
function detail(i) {
  active = i;
  const o = me.orders.find((v) => v.id === i);
  if (!o) return list();
  const p = me.payment;
  const seq = ["pay", "check", "paid", "work", "ready", "done"];
  let h =
    '<span class="badge">' +
    esc(o.label) +
    "</span><p>" +
    kinds[o.details.kind] +
    " · " +
    esc(o.created) +
    "</p>";
  if (o.status === "pay") {
    h +=
      (o.reason
        ? '<div class="warn">Чек отклонён. ' +
          esc(o.reason) +
          "<br>Если перевод выполнен, не платите повторно.</div>"
        : "") +
      '<div class="box"><h3>Перевод по СБП</h3>' +
      line("Банк", p.bank) +
      line("Получатель", p.recipient) +
      line("Телефон", p.phone) +
      link("copy:phone", "Скопировать номер") +
      line("Сумма", money(o.total)) +
      link("copy:total", "Скопировать сумму") +
      "</div><p>После перевода прикрепите чек. Подойдёт PDF, JPG или PNG до 15 МБ.</p>" +
      uploadField("receipt", "Я оплатил · прикрепить чек") +
      link("cancel", "Отменить заказ");
  } else if (o.status !== "cancel") {
    h +=
      '<div class="progress">' +
      ["Счёт создан", "Чек отправлен", "Оплата одобрена", "В работе", "Готов к выдаче", "Выдан"]
        .map(
          (l, j) =>
            '<p class="' +
            (j <= seq.indexOf(o.status) ? "done" : "") +
            '">' +
            (j <= seq.indexOf(o.status) ? "✓ " : "○ ") +
            l +
            "</p>",
        )
        .join("") +
      "</div>";
    if (o.details.style === "new" && !me.hand)
      h +=
        "<p>После проверки образца администратор отметит почерк в вашем профиле. Если вы ещё не отправили образец, напишите в студию. " +
        contact() +
        "</p>";
    if (o.status === "ready")
      h +=
        "<p>" +
        esc(o.details.take === "self" ? me.pickup : "Договоритесь с администратором о доставке.") +
        "</p>";
    if (o.status === "done")
      h += o.stars
        ? "<p>" + "★".repeat(o.stars) + " " + esc(o.review) + "</p>"
        : '<form data-form="review"><h3>Ваш отзыв</h3>' +
          field("stars", "Оценка", { 5: "5 ★", 4: "4 ★", 3: "3 ★", 2: "2 ★", 1: "1 ★" }) +
          field("text", "Комментарий", "textarea", 'maxlength="500"') +
          '<button class="soft">Отправить отзыв</button></form>';
  }
  h +=
    "<details><summary>Состав заказа</summary>" +
    selected(o.details) +
    receipt(o.bill) +
    "</details>" +
    o.files
      .map(
        (f) =>
          picture(f.preview) + '<p><a href="' + esc(f.url) + '" download>' + esc(f.name) + "</a></p>",
      )
      .join("") +
    actions(button("orders", "Все заказы", "border"), link("repeat", "Повторить заказ")) +
    "<p>" +
    contact() +
    "</p>";
  show("detail", idText(i), h, "Заказ");
}
async function loadMe() {
  me = await api("me");
  signedIn(me);
  return me;
}
async function go(action) {
  const [a, b] = action.split(":");
  if (a === "close") {
    remember("");
    incoming = null;
    return panel.close();
  }
  if (a === "menu") {
    const sections = [
      ["services", "Услуги", "book"],
      ["price", "Прайс-лист", "price-tag"],
      ["gallery", "Примеры работ", "prints"],
      ["handwriting", "Собственный почерк", "pen"],
      ["reviews", "Отзывы", "feedback"],
      ["faq", "Вопросы", "questions"],
    ];
    const links = sections.map(([target, title, icon]) =>
      '<a class="menu-link" href="#' + target + '">' +
      '<svg aria-hidden="true"><use href="#' + icon + '"/></svg><span>' + title + '</span>' +
      '<svg class="menu-arrow" aria-hidden="true"><use href="#arrow"/></svg></a>'
    ).join("");
    return show(
      "menu",
      '<svg class="menu-nib" aria-hidden="true" viewBox="0 0 220 100">' +
      '<path d="M5 81C59 63 81 20 57 23S5 86 55 78C87 73 105 53 89 56S61 88 104 76Q120 71 135 74"/>' +
      '<g transform="translate(135 74) rotate(-39)"><path d="M0 0L42 -19Q51 -13 65 -13V13Q51 13 42 19ZM0 0H30"/>' +
      '<circle cx="34" cy="0" r="4"/><path d="M65 -16H73V16H65ZM73 -12H105V12H73"/></g></svg>Меню<svg class="menu-underline" aria-hidden="true" viewBox="0 0 134 16"><path pathLength="1" d="M3 13Q57 -1 129 5Q90 5 64 12"/></svg>',
      '<div class="menu-links" role="navigation" aria-label="Разделы сайта">' + links +
      '<a class="menu-contact" target="_blank" rel="noopener" href="' + esc(conf.contact) +
      '"><svg aria-hidden="true"><use href="#send"/></svg>Связаться со студией</a></div>',
    );
  }
  if (["privacy", "policy", "consent"].includes(a)) return openDocument(a, conf);
  if (a === "docClose") return $("#legal").close();
  if (a === "photoClose") return $("#photo").close();
  if (a === "prevReview" || a === "nextReview") {
    const feed = $("#reviewList");
    if (feed.children.length < 2) return;
    const size = feed.children[1].offsetLeft - feed.children[0].offsetLeft;
    feed.scrollBy({
      left: (a === "nextReview" ? 1 : -1) * size,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
    return;
  }
  if (
    a === "forgetSample" &&
    confirm("Убрать образец из профиля и черновика? Копии в оформленных заказах сохранятся.")
  ) {
    await saving;
    await api("sample", { key: null });
    await loadMe();
    return profile();
  }
  if (a === "useSample") {
    draft.sample = me.sample.key;
    draft.sampleName = me.sample.name;
    save();
    return wizard(1);
  }
  if ((a === "more" || a === "less") && screen === "calc") {
    const name=b||"pages";
    if(!["pages","pens","books","sleeve"].includes(name))return;
    const input=page.querySelector('.counter [name="'+name+'"]');
    if(!input)return;
    if (a==="more") input.stepUp(); else input.stepDown();
    input.dispatchEvent(new Event("input",{bubbles:true}));
    return;
  }
  if (a === "calc") {
    incoming = null;
    return calculator();
  }
  if (a === "kind" || a === "transfer") {
    if (a === "kind") incoming = { kind: b };
    else {
      const { kind, pages, paper, ink, style, books, pens, sleeve, without } = calc;
      incoming = { kind, pages, paper, ink, style, books, pens, sleeve, without };
    }
    return go("order");
  }
  if (["profile", "orders", "order", "payments", "updates"].includes(a)) {
    if (!ready) throw Error("Для входа нужен работающий сервер студии.");
    if (a === "order") {
      conf = await api("config");
      landing();
    }
    await saving.catch(() => {});
    if (!(await loadMe())) return auth(a);
    if (a === "order") return start();
    if (a === "profile") return profile();
    return list(a);
  }
  if (a === "change") {
    forgetLogin();
    return auth(afterLogin);
  }
  if (a === "resend") return requestCode();
  if (a === "chooseStyle" && screen === "styleChoice" && ["new", "std"].includes(b)) {
    draft.style = b;
    return beginDraft();
  }
  if (a === "new") return newOrder();
  if (a === "resume") {
    incoming = null;
    draft = { ...startData(), ...me.draft };
    return beginDraft();
  }
  if (a === "topic" || a === "noTopic" || a === "source") {
    draft.without = a !== "source";
    draft.noTopic = a === "noTopic";
    save();
    return wizard(0);
  }
  if (a === "clearsample") {
    delete draft.sample;
    delete draft.sampleName;
    save();
    return wizard(1);
  }
  if (a === "remove") {
    draft.files.splice(Number(b), 1);
    save();
    return wizard(0);
  }
  if (a === "back") return wizard(step - 1);
  if (a === "next") {
    const invalid = page.querySelector(":invalid");
    if (invalid) {
      page.inert = false;
      invalid.reportValidity();
      return;
    }
    if (!step && !draft.without && !draft.files.length)
      throw Error("Прикрепите текст или выберите «Есть тема» или «Нет темы».");
    if (!step && !draft.without) draft.pages = draft.files.reduce((s, f) => s + f.n, 0);
    if (!step && draft.pages > 1000) throw Error("Лимит заказа — 1000 страниц.");
    if (step === 2) {
      clearTimeout(timer);
      save();
      await saving;
      quote = (await api("quote", payload())).bill;
    }
    if (step === 3) {
      clearTimeout(timer);
      await saving;
      const r = await api("order", { ...payload(), total: quote.total });
      screen = "detail";
      draft = startData();
      await loadMe();
      detail(r.id);
      return say("Заказ создан");
    }
    clearTimeout(timer);
    save();
    return wizard(step + 1);
  }
  if (a === "detail") return detail(Number(b));
  const o = me?.orders.find((v) => v.id === active);
  if (a === "repeat") {
    incoming = {
      ...o.details,
      books: o.details.books || 1,
      pens: o.details.pens || 1,
      sleeve: Number(o.details.sleeve),
      without: !!o.details.topic,
      date: "",
      topic: o.details.topic || "",
      wish: o.details.wish || "",
    };
    return go("order");
  }
  if (a === "copy") {
    const v = b === "total" ? String(o.total) : me.payment.phone;
    try {
      await navigator.clipboard.writeText(v);
      say("Скопировано");
    } catch {
      window.prompt("Скопируйте значение", v);
    }
    return;
  }
  if (a === "cancel" && confirm("Отменить заказ? Если вы уже оплатили, свяжитесь со студией.")) {
    await api("cancel", { id: active, attempt: o.attempt });
    if (await loadMe()) detail(active);
    else panel.close();
  }
  if (
    a === "erase" &&
    confirm(
      "Удалить профиль и заказы? Если есть активные заказы, удаление произойдёт после их закрытия.",
    )
  ) {
    const r = await api("delete", {});
    if (r.delayed) {
      await loadMe();
      profile();
      say("Запрос принят");
    } else reset();
  }
  if (a === "logout") {
    await api("logout", {});
    reset();
  }
}
function reset() {
  signedIn(false);
  forgetLogin();
  clearTimeout(timer);
  me = null;
  incoming = null;
  draft = startData();
  phone = "";
  panel.close();
  page.replaceChildren();
  say("Вы вышли из профиля");
}
function payload() {
  return {
    ...draft,
    books: draft.paper === "a4" ? 1 : draft.books,
    topic: draft.without
      ? (draft.noTopic && draft.topic.trim() ? "Подобрать тему по направлению — " : "") + draft.topic
      : "",
    sample: draft.style === "new" ? draft.sample : "",
  };
}
async function busy(fn) {
  if (locked) return;
  locked = true;
  err.textContent = "";
  page.inert = true;
  panel.setAttribute("aria-busy", "true");
  try {
    await fn();
  } catch (e) {
    error(e);
  } finally {
    locked = false;
    page.inert = false;
    panel.removeAttribute("aria-busy");
  }
}
async function upload(el) {
  const role = el.dataset.upload;
  const pos = panel.scrollTop;
  for (const f of el.files) {
    if (f.size > 15 * 1024 * 1024) throw Error("Размер файла превышает 15 МБ.");
    if (["profileSample", "receipt", "sample"].includes(role) && !/\.(jpe?g|png|pdf)$/i.test(f.name))
      throw Error("Прикрепите JPG, PNG или PDF.");
    if (role === "source" && draft.files.length >= 30) throw Error("Можно прикрепить до 30 файлов.");
    const form = new FormData();
    form.append("file", f);
    const m = await api("upload", form);
    if (role === "receipt") {
      const o = me.orders.find((v) => v.id === active);
      await api("receipt", { id: active, attempt: o.attempt, key: m.key });
      await loadMe();
      detail(active);
      return say("Чек отправлен на проверку");
    }
    if (role === "sample" || role === "profileSample") {
      clearTimeout(timer);
      await saving.catch(() => {});
      await api("sample", { key: m.key });
      me.sample = m;
      if (role === "profileSample") {
        await loadMe();
        profile();
        return say("Образец сохранён");
      }
      draft.sample = m.key;
      draft.sampleName = m.name;
    } else draft.files.push({ ...m, manual: !m.n });
    save();
    await saving;
    wizard(step);
    panel.scrollTop = pos;
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-do]");
  if (b) {
    e.preventDefault();
    void busy(() => go(b.dataset.do));
  }
  if (e.target.closest('a[href^="#"]') && panel.open) panel.close();
});
panel.addEventListener("cancel", (e) => {
  if (locked) e.preventDefault();
});
panel.onclose = () => {
  remember("");
  forgetLogin();
  incoming = null;
  if (screen === "wizard") {
    clearTimeout(timer);
    save();
  }
  screen = "";
  document.body.append($("#toast"));
  Reflect.get(window, "Telegram")?.WebApp?.BackButton?.hide?.();
};
page.addEventListener("input", (e) => {
  const el = e.target,
    k = el.name;
  if (k === "phone") return formatPhone(el, e);
  if (!k || !["calc", "wizard"].includes(screen)) return;
  const obj = screen === "calc" ? calc : draft;
  const v = el.type === "checkbox" ? el.checked : el.type === "number" ? Number(el.value) : el.value;
  if (k.startsWith("manual")) draft.files[Number(k.slice(6))].n = v;
  else obj[k] = v;
  // A hidden notebook count must not invalidate an A4 order.
  if (k === "paper" && v === "a4" &&
      (!Number.isInteger(obj.books) || obj.books < 1 || obj.books > 100)) obj.books = 1;
  if (screen === "calc") refresh();
  else {
    chapter();
    schedule();
  }
});
page.addEventListener("change", (e) => {
  const el = e.target;
  if (el.dataset.upload) return void busy(() => upload(el));
  if (el.name === "paper" && screen === "calc") calculator();
  if (screen === "wizard" && ["paper", "style", "take"].includes(el.name)) {
    const pos = panel.scrollTop;
    wizard(step);
    panel.scrollTop = pos;
  }
});
page.addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target,
    data = Object.fromEntries(new FormData(form));
  void busy(async () => {
    if (form.dataset.form === "code") {
      phone = "+7" + nationalNumber(data.phone);
      await requestCode();
    } else if (form.dataset.form === "verify") {
      await api("auth/verify", { phone, code: data.code });
      forgetLogin();
      await go(afterLogin);
    } else {
      await api("review", { id: active, stars: Number(data.stars), text: data.text });
      await loadMe();
      detail(active);
      say("Спасибо за отзыв!");
    }
  });
});
async function update() {
  if (
    !ready ||
    document.hidden ||
    locked ||
    !["orders", "updates", "payments", "detail", "profile"].includes(screen)
  )
    return;
  const old = me,
    view = screen;
  try {
    const next = await api("me");
    if (!next && view === screen) {
      reset();
      return;
    }
    if (
      !next ||
      view !== screen ||
      locked ||
      old !== me ||
      JSON.stringify(old) === JSON.stringify(next)
    )
      return;
    const pos = panel.scrollTop;
    me = next;
    if (view === "detail") detail(active);
    else if (view === "profile") profile();
    else list(view);
    panel.scrollTop = pos;
    say("Данные обновлены");
  } catch {}
}
setInterval(update, 6000);
function telegram() {
  const tg = Reflect.get(window, "Telegram")?.WebApp;
  if (!tg) return;
  tg.ready();
  tg.expand?.();
  tg.BackButton?.onClick(() =>
    ($("#photo").open ? $("#photo") : $("#legal").open ? $("#legal") : panel).close(),
  );
}
function remember(view) {
  try {
    if (["profile", "detail", "orders", "payments", "updates", "wizard"].includes(view))
      sessionStorage.setItem(
        "studio.view",
        JSON.stringify({ view, id: view === "detail" ? active : 0, step }),
      );
    else sessionStorage.removeItem("studio.view");
  } catch {}
}
async function restoreView() {
  let state;
  try {
    state = JSON.parse(sessionStorage.getItem("studio.view"));
  } catch {}
  if (!state || !ready || panel.open) return;
  if (!(await loadMe())) {
    remember("");
    return;
  }
  if (panel.open) return;
  if (state.view === "profile") profile();
  else if (state.view === "detail") detail(state.id);
  else if (["orders", "payments", "updates"].includes(state.view)) list(state.view);
  else if (state.view === "wizard" && me.draft?.nonce && !conf.paused && !me.deleting) {
    draft = { ...startData(), ...me.draft };
    if (draft.style === "saved" && !me.hand) return beginDraft();
    if (draft.style === "new" && me.hand) draft.style = "saved";
    if (state.step === 3) {
      try {
        quote = (await api("quote", payload())).bill;
        return wizard(3);
      } catch {
        state.step = 2;
      }
    }
    wizard([1, 2].includes(state.step) ? state.step : 0);
  }
}
window.addEventListener("pagehide", () => {
  if (screen === "wizard" && me && !locked) {
    clearTimeout(timer);
    void api("draft", draft).catch(() => {});
  }
});
function decorations() {
  const feed = $("#reviewList");
  feed.innerHTML = reviews
    .map(
      (v, i) =>
        `<article><figure><img loading="lazy" src="${esc(v.image)}" alt="${esc(v.alt)}"></figure><div><small>${v.real ? "Отзыв" : "Пример"} · 0${i + 1}</small><h3>${esc(v.title)}</h3><p>«${esc(v.text)}»</p></div></article>`,
    )
    .join("");
  $("#reviewInfo").hidden = reviews.every((v) => v.real);
  const turns = document.querySelectorAll(".turns button");
  const limits = () => {
    turns[0].disabled = feed.scrollLeft < 2;
    turns[1].disabled = feed.scrollLeft + feed.clientWidth >= feed.scrollWidth - 2;
  };
  feed.addEventListener("scroll", limits, { passive: true });
  window.addEventListener("resize", limits);
  limits();
  if ("IntersectionObserver" in window) {
    const currentSection = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const tab = $('.dock a[href="#' + entry.target.id + '"]');
        if (entry.isIntersecting) tab.setAttribute("aria-current", "location");
        else tab.removeAttribute("aria-current");
      }
    }, { rootMargin: "-100px 0px -110px" });
    currentSection.observe($("#price"));
    currentSection.observe($("#reviews"));
    const watch = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("entered");
            watch.unobserve(e.target);
          }
        }),
      { rootMargin: "50px" },
    );
    document.querySelectorAll("main .block").forEach((e) => watch.observe(e));
  }
  function photo(e) {
    const img = e.target.closest("#examples img,figure img,img.preview");
    if (!img) return;
    const viewer = $("#photo");
    viewer.querySelector("img").src = img.src;
    viewer.querySelector("img").alt = img.alt;
    viewer.showModal();
  }
  document.addEventListener("click", photo);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches("img")) photo(e);
  });
  const focusImages = () =>
    document.querySelectorAll("#examples img,figure img,img.preview").forEach((el) => {
      el.tabIndex = 0;
      el.setAttribute("role", "button");
      el.title = "Увеличить фото";
    });
  const observer = new MutationObserver(focusImages);
  for (const target of [$("#examples"), page])
    observer.observe(target, { childList: true, subtree: true });
  focusImages();
  $("#photo").addEventListener("close", () => $("#photo img").removeAttribute("src"));
}
decorations();
async function init() {
  landing();
  telegram();
  if ("serviceWorker" in navigator && location.protocol !== "file:")
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  try {
    conf = await api("config");
    ready = true;
    landing();
    signedIn(conf.signed_in);
    if (conf.signed_in) forgetLogin();
    else if (!panel.open) restoreLogin();
    if (!screen) await restoreView().catch(error);
  } catch {
    $("#notice").hidden = false;
    $("#notice").textContent = "Предпросмотр. Для входа и заказов откройте сайт через сервер студии.";
  }
}
document.querySelector("script[async]")?.addEventListener("load", telegram, { once: true });
void init();
