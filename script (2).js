const TIMES = ["09:20","11:20","14:20","16:20","18:20","21:30"];
const SAMPLE = ["3258","9924","4235","1743","3555","0464"]; // fallback visual

function renderResults() {
  const grid = document.getElementById("results-grid");
  grid.innerHTML = TIMES.map((t, i) => `
    <div class="result-card">
      <div class="time">${t}</div>
      <div class="number">${SAMPLE[i] || "----"}</div>
    </div>
  `).join("");
}

// Palpites (mantém a lógica anterior)
const SLOTS = TIMES;
function today() { return new Date().toISOString().slice(0,10); }
function rnd(s) { const x = Math.sin(s)*10000; return x - Math.floor(x); }
function makeP(d, i) {
  const s = +d.replace(/-/g,"") + i*3571;
  const num = String(Math.floor(rnd(s)*10000)).padStart(4,"0");
  const g = Math.floor(rnd(s+3)*25)+1;
  const b = ["Avestruz","Águia","Burro","Borboleta","Cachorro","Cabra","Carneiro","Camelo","Cobra","Coelho","Cavalo","Elefante","Galo","Gato","Jacaré","Leão","Macaco","Porco","Pavão","Peru","Touro","Tigre","Urso","Veado","Vaca"][g-1];
  return { num, g, b };
}
function loadS() { try { return JSON.parse(localStorage.getItem("ltp")||"{}"); } catch { return {}; } }
function saveS(o) { localStorage.setItem("ltp", JSON.stringify(o)); }
function nextPrev() {
  const m = new Date().getHours()*60 + new Date().getMinutes();
  let n=0, p=-1;
  for (let i=0;i<SLOTS.length;i++) {
    const [h,mi]=SLOTS[i].split(":").map(Number);
    if (m < h*60+mi) { n=i; p=i-1; break; }
    if (i===SLOTS.length-1) { n=0; p=SLOTS.length-1; }
  }
  return {n,p};
}
function renderP() {
  const k = today();
  const st = loadS();
  if (!st[k]) st[k] = {};
  const {n,p} = nextPrev();
  if (!st[k][n]) { st[k][n] = makeP(k,n); saveS(st); }
  const pl = st[k][n];
  document.getElementById("slot").textContent = SLOTS[n];
  document.getElementById("num").textContent = pl.num;
  document.getElementById("info").textContent = `Grupo ${String(pl.g).padStart(2,"0")} • ${pl.b}`;

  const bg = document.getElementById("bingo");
  const h = document.getElementById("hist");
  h.innerHTML = "";
  if (p>=0 && st[k][p]) {
    const pp = st[k][p];
    if (pp.hit) {
      bg.classList.remove("hidden");
      bg.textContent = `BINGO! ${SLOTS[p]} — ${pp.num} • ${pp.b}`;
    } else bg.classList.add("hidden");
    const d = document.createElement("div");
    d.className = "hist-item";
    d.innerHTML = `<span>${SLOTS[p]} • ${pp.num} • ${pp.b}</span>
      <button class="btn-mark" onclick="tog('${k}',${p})">${pp.hit?"BINGO":"Marcar"}</button>`;
    h.appendChild(d);
  } else bg.classList.add("hidden");
}
window.tog = (k,i) => { const s=loadS(); if(s[k]?.[i]){s[k][i].hit=!s[k][i].hit;saveS(s);renderP();} };

// Modal
const m = document.getElementById("modal");
document.getElementById("jogar").onclick = () => { m.classList.remove("hidden"); document.body.style.overflow="hidden"; };
function closeM() { m.classList.add("hidden"); document.body.style.overflow=""; }
document.getElementById("close").onclick = closeM;
document.querySelector(".overlay").onclick = closeM;

// Date
document.getElementById("load").onclick = () => {
  const d = document.getElementById("date").value;
  if (!d) return;
  document.getElementById("date-box").innerHTML = `Resultados de <strong>${d}</strong><br><br>Acesse <a href="https://www.lottotrivo.net/" target="_blank" style="color:#22c55e">lottotrivo.net</a> para o histórico completo.`;
};
document.getElementById("date").max = today();
document.getElementById("date").value = today();

renderResults();
renderP();
setInterval(renderP, 15000);
