const API = "https://script.google.com/macros/s/AKfycbyQpGrbaq8q8xUB6n2qT6tabyg7cJ6zdw3l1V5yb1ftKWy2Hl8s1YdCsYZ0ARu_kk4KHg/exec?action=resultados";

const BICHOS = [
  "Avestruz","Águia","Burro","Borboleta","Cachorro","Cabra","Carneiro","Camelo","Cobra","Coelho",
  "Cavalo","Elefante","Galo","Gato","Jacaré","Leão","Macaco","Porco","Pavão","Peru",
  "Touro","Tigre","Urso","Veado","Vaca"
];

const SLOTS = ["07:30","09:30","11:30","13:30","15:30","18:30","20:30","22:30"];

async function carregarResultados() {
  const loading = document.getElementById("loading");
  const container = document.getElementById("results-container");
  loading.style.display = "block";
  container.innerHTML = "";

  try {
    const res = await fetch(API, { cache: "no-store" });
    const data = await res.json();
    if (!data.sucesso || !data.resultados) throw new Error("Falha");

    // Agrupa por dia e pega os mais recentes
    const grupos = {};
    data.resultados.forEach(r => {
      const dt = new Date(r.datetime);
      const dia = dt.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
      const hora = dt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
      const key = `${dia} ${hora}`;
      if (!grupos[key]) grupos[key] = { key, hora, numeros: r.numeros || [] };
    });

    const lista = Object.values(grupos).slice(0, 12);

    container.innerHTML = lista.map(g => `
      <div class="result-group">
        <div class="result-time">${g.key}</div>
        <div class="result-numbers">
          ${g.numeros.map(n => `<div class="result-num">${n}</div>`).join("")}
        </div>
      </div>
    `).join("");

    loading.style.display = "none";
  } catch (e) {
    loading.textContent = "Erro ao carregar resultados. Tente atualizar.";
    console.error(e);
  }
}

// Palpites
function hoje() { return new Date().toISOString().slice(0,10); }
function seed(s) { const x = Math.sin(s)*10000; return x - Math.floor(x); }
function gerarPalpite(data, idx) {
  const s = parseInt(data.replace(/-/g,"")) + idx * 7919;
  const num = String(Math.floor(seed(s)*10000)).padStart(4,"0");
  const g = Math.floor(seed(s+11)*25)+1;
  return { num, grupo: g, bicho: BICHOS[g-1] };
}
function loadStore() { try { return JSON.parse(localStorage.getItem("lt_aguia")||"{}"); } catch { return {}; } }
function saveStore(o) { localStorage.setItem("lt_aguia", JSON.stringify(o)); }

function getNextPrev() {
  const now = new Date();
  const mins = now.getHours()*60 + now.getMinutes();
  let next = 0, prev = -1;
  for (let i = 0; i < SLOTS.length; i++) {
    const [h, m] = SLOTS[i].split(":").map(Number);
    if (mins < h*60 + m) { next = i; prev = i-1; break; }
    if (i === SLOTS.length-1) { next = 0; prev = SLOTS.length-1; }
  }
  return { next, prev };
}

function renderPalpites() {
  const key = hoje();
  const store = loadStore();
  if (!store[key]) store[key] = {};
  const { next, prev } = getNextPrev();

  if (!store[key][next]) {
    store[key][next] = gerarPalpite(key, next);
    saveStore(store);
  }
  const p = store[key][next];
  document.getElementById("proximo-slot").textContent = SLOTS[next];
  document.getElementById("palpite-numero").textContent = p.num;
  document.getElementById("palpite-detalhe").textContent = `Grupo ${String(p.grupo).padStart(2,"0")} • ${p.bicho}`;

  const bingo = document.getElementById("bingo");
  const hist = document.getElementById("palpite-historico");
  hist.innerHTML = "";

  if (prev >= 0 && store[key][prev]) {
    const pp = store[key][prev];
    if (pp.hit) {
      bingo.classList.remove("hidden");
      bingo.textContent = `BINGO! ${SLOTS[prev]} — ${pp.num} • ${pp.bicho}`;
    } else bingo.classList.add("hidden");

    const item = document.createElement("div");
    item.className = "hist-item";
    item.innerHTML = `
      <span>${SLOTS[prev]} • ${pp.num} • ${pp.bicho}</span>
      <button class="btn-mark ${pp.hit?'active':''}" onclick="marcar('${key}',${prev})">
        ${pp.hit ? "BINGO" : "Marcar"}
      </button>`;
    hist.appendChild(item);
  } else bingo.classList.add("hidden");
}

window.marcar = function(k, i) {
  const s = loadStore();
  if (s[k]?.[i]) {
    s[k][i].hit = !s[k][i].hit;
    saveStore(s);
    renderPalpites();
  }
};

// Modal
const modal = document.getElementById("modal");
document.getElementById("btn-jogar").onclick = () => {
  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
};
function fechar() {
  modal.classList.add("hidden");
  document.body.style.overflow = "";
}
document.getElementById("fechar-modal").onclick = fechar;
document.querySelector(".modal-backdrop").onclick = fechar;

document.getElementById("btn-atualizar").onclick = carregarResultados;

// Init
carregarResultados();
renderPalpites();
setInterval(renderPalpites, 20000);
setInterval(carregarResultados, 90000); // atualiza a cada 90s
