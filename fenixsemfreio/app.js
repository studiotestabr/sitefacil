/* =========================================================
   FÊNIX - SEM FREIO | E.E. Agenor de Campos
   Integração Directus + Efeitos Visuais & Interatividade
   ========================================================= */

const DIRECTUS_URL = "https://banco.studiotesta.com.br";
const COLLECTION = "opinioes_gremio";

const STATUS_LABELS = {
  recebida: "Recebida",
  em_analise: "Em análise",
  aprovada: "Aprovada",
  realizada: "Realizada"
};

let todasIdeiasMural = [];
let filtroAtual = "all";

document.addEventListener("DOMContentLoaded", () => {
  initYear();
  initMobileMenu();
  initScrollReveal();
  initEmbersCanvas();
  initFormInteractions();
  initMuralFilters();
  carregarMural();
});

/* ---------------------------------------------------------
   1. Ano atual no rodapé
   --------------------------------------------------------- */
function initYear() {
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
}

/* ---------------------------------------------------------
   2. Menu Mobile
   --------------------------------------------------------- */
function initMobileMenu() {
  const btn = document.getElementById("mobile-menu-btn");
  const nav = document.getElementById("nav-links");
  if (!btn || !nav) return;

  btn.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(isOpen));
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    });
  });
}

/* ---------------------------------------------------------
   3. Scroll Reveal Suave
   --------------------------------------------------------- */
function initScrollReveal() {
  const elements = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    elements.forEach((el) => el.classList.add("visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  elements.forEach((el) => observer.observe(el));
}

/* ---------------------------------------------------------
   4. Partículas Hipnóticas de Brasas Luminosas
   --------------------------------------------------------- */
function initEmbersCanvas() {
  const canvas = document.getElementById("embers-canvas");
  if (!canvas) return;

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) return;

  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let particles = [];

  const COLORS = [
    "rgba(217, 35, 35, 0.32)",
    "rgba(255, 90, 31, 0.35)",
    "rgba(245, 158, 11, 0.38)"
  ];

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }

  function createParticle(startAtBottom = false) {
    return {
      x: Math.random() * width,
      y: startAtBottom ? height + Math.random() * 40 : Math.random() * height,
      radius: 1.5 + Math.random() * 3.2,
      speedY: 0.35 + Math.random() * 0.75,
      speedX: (Math.random() - 0.5) * 0.4,
      wobble: Math.random() * Math.PI * 2,
      color: COLORS[Math.floor(Math.random() * COLORS.length)]
    };
  }

  function setup() {
    resize();
    const total = Math.min(34, Math.max(16, Math.floor(width / 42)));
    particles = Array.from({ length: total }, () => createParticle(false));
  }

  function animate() {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.wobble += 0.02;
      p.y -= p.speedY;
      p.x += p.speedX + Math.sin(p.wobble) * 0.25;

      if (p.y < -15) {
        particles[i] = createParticle(true);
      }

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    }

    requestAnimationFrame(animate);
  }

  window.addEventListener("resize", setup);
  setup();
  animate();
}

/* ---------------------------------------------------------
   5. Interações do Formulário & Envio ao Directus
   --------------------------------------------------------- */
function initFormInteractions() {
  const form = document.getElementById("ideia-form");
  const successBox = document.getElementById("form-success");
  const btnNovaIdeia = document.getElementById("btn-nova-ideia");

  const categoriaInput = document.getElementById("categoria");
  const tituloInput = document.getElementById("titulo_ideia");
  const descricaoInput = document.getElementById("descricao");
  const charCount = document.getElementById("char-count");

  const anonimoToggle = document.getElementById("anonimo");
  const identFields = document.getElementById("identificacao-fields");
  const nomeInput = document.getElementById("nome_aluno");
  const turmaInput = document.getElementById("turma_serie");

  const feedbackBox = document.getElementById("form-feedback");
  const btnEnviar = document.getElementById("btn-enviar");

  if (!form) return;

  // Contador de caracteres
  descricaoInput?.addEventListener("input", () => {
    if (charCount) {
      charCount.textContent = descricaoInput.value.length;
    }
  });

  // Chips de inspiração rápida
  document.querySelectorAll(".chip-btn").forEach((chip) => {
    chip.addEventListener("click", () => {
      const cat = chip.getAttribute("data-cat");
      const title = chip.getAttribute("data-title");

      if (categoriaInput && cat) categoriaInput.value = cat;
      if (tituloInput && title) tituloInput.value = title;

      descricaoInput?.focus();
    });
  });

  // Alternar campos de identificação quando modo anônimo é ativado
  anonimoToggle?.addEventListener("change", () => {
    if (anonimoToggle.checked) {
      identFields?.classList.add("is-hidden");
    } else {
      identFields?.classList.remove("is-hidden");
    }
  });

  // Botão para enviar outra ideia após sucesso
  btnNovaIdeia?.addEventListener("click", () => {
    form.reset();
    if (charCount) charCount.textContent = "0";
    identFields?.classList.remove("is-hidden");
    successBox.hidden = true;
    form.hidden = false;
  });

  // Envio do formulário
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    ocultarFeedback(feedbackBox);

    const categoria = categoriaInput.value.trim();
    const titulo_ideia = tituloInput.value.trim();
    const descricao = descricaoInput.value.trim();
    const anonimo = Boolean(anonimoToggle.checked);
    const nome_aluno = anonimo ? null : (nomeInput.value.trim() || null);
    const turma_serie = anonimo ? null : (turmaInput.value.trim() || null);

    // Validação amigável
    if (!categoria) {
      mostrarErro(feedbackBox, "Escolha a área da melhoria para direcionar sua ideia.");
      categoriaInput.focus();
      return;
    }
    if (titulo_ideia.length < 4) {
      mostrarErro(feedbackBox, "Escreva um resumo da ideia com pelo menos 4 caracteres.");
      tituloInput.focus();
      return;
    }
    if (descricao.length < 10) {
      mostrarErro(feedbackBox, "Conte um pouco mais nos detalhes (mínimo 10 caracteres).");
      descricaoInput.focus();
      return;
    }

    setLoading(btnEnviar, true);

    try {
      const response = await fetch(`${DIRECTUS_URL}/items/${COLLECTION}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          categoria,
          titulo_ideia,
          descricao,
          anonimo,
          nome_aluno,
          turma_serie
        })
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        const directusMsg = errData?.errors?.[0]?.message || "";
        const err = new Error(directusMsg || `Erro HTTP ${response.status}`);
        err.status = response.status;
        throw err;
      }

      form.hidden = true;
      successBox.hidden = false;
    } catch (err) {
      console.error("Erro ao enviar ideia para o Directus:", err);

      if (!navigator.onLine) {
        mostrarErro(feedbackBox, "Você parece estar sem internet. Reconecte e tente novamente.");
      } else if (err.status === 403) {
        mostrarErro(
          feedbackBox,
          `Permissão negada no Directus (403): ${err.message}. Libere o Create da política Public em ${COLLECTION}.`
        );
      } else if (err.status === 400) {
        mostrarErro(
          feedbackBox,
          `Campo inválido ou obrigatório no Directus (400): ${err.message}.`
        );
      } else if (err.status) {
        mostrarErro(feedbackBox, `Erro ${err.status} do servidor: ${err.message}`);
      } else {
        mostrarErro(
          feedbackBox,
          "Conexão bloqueada (provável CORS no Directus). Confira CORS_ENABLED=true e CORS_ORIGIN=true no Portainer."
        );
      }
    } finally {
      setLoading(btnEnviar, false);
    }
  });
}

function setLoading(btn, isLoading) {
  if (!btn) return;
  const textSpan = btn.querySelector(".btn-text");
  const loaderSpan = btn.querySelector(".btn-loader");

  btn.disabled = isLoading;
  if (textSpan) textSpan.textContent = isLoading ? "Enviando..." : "Acender essa Ideia";
  if (loaderSpan) loaderSpan.hidden = !isLoading;
}

function mostrarErro(box, msg) {
  if (!box) return;
  box.textContent = msg;
  box.className = "form-feedback error";
  box.hidden = false;
}

function ocultarFeedback(box) {
  if (!box) return;
  box.hidden = true;
  box.textContent = "";
}

/* ---------------------------------------------------------
   6. Mural de Transparência (Leitura Pública do Directus)
   --------------------------------------------------------- */
function initMuralFilters() {
  const container = document.getElementById("mural-filters");
  if (!container) return;

  container.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-pill");
    if (!btn) return;

    container.querySelectorAll(".filter-pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    filtroAtual = btn.getAttribute("data-filter") || "all";
    renderizarMural();
  });
}

async function carregarMural() {
  const grid = document.getElementById("mural-grid");
  if (!grid) return;

  const params = new URLSearchParams({
    "filter[exibir_no_mural][_eq]": "true",
    sort: "-date_created",
    fields: "id,date_created,categoria,titulo_ideia,descricao,status_ideia,resposta_gremio",
    limit: "30"
  });

  try {
    const response = await fetch(`${DIRECTUS_URL}/items/${COLLECTION}?${params.toString()}`);
    if (!response.ok) {
      throw new Error(`Erro HTTP ${response.status}`);
    }

    const json = await response.json();
    todasIdeiasMural = Array.isArray(json.data) ? json.data : [];
    renderizarMural();
  } catch (err) {
    console.error("Erro ao carregar mural:", err);
    grid.innerHTML = `
      <div class="mural-empty">
        <p><strong>O mural está sendo atualizado.</strong><br>
        Enquanto isso, envie sua sugestão no formulário acima!</p>
      </div>
    `;
  }
}

function renderizarMural() {
  const grid = document.getElementById("mural-grid");
  const countEl = document.getElementById("mural-count");
  if (!grid) return;

  const filtradas =
    filtroAtual === "all"
      ? todasIdeiasMural
      : todasIdeiasMural.filter((item) => item.status_ideia === filtroAtual);

  if (countEl) {
    countEl.textContent = String(todasIdeiasMural.length);
  }

  if (filtradas.length === 0) {
    grid.innerHTML = `
      <div class="mural-empty">
        <p><strong>Ainda não há ideias publicadas aqui.</strong><br>
        Seja o primeiro aluno a acender uma mudança enviando sua ideia acima!</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtradas
    .map((item) => {
      const statusKey = STATUS_LABELS[item.status_ideia] ? item.status_ideia : "recebida";
      const statusLabel = STATUS_LABELS[statusKey];
      const dataFormatada = formatarData(item.date_created);
      const respostaHtml = item.resposta_gremio
        ? `
          <div class="mural-response">
            <strong>Resposta da Fênix - Sem Freio</strong>
            <span>${escapeHtml(item.resposta_gremio)}</span>
          </div>
        `
        : "";

      return `
        <article class="mural-card">
          <div class="mural-card-header">
            <span class="cat-tag">${escapeHtml(item.categoria || "Geral")}</span>
            <span class="status-pill status-${statusKey}">${statusLabel}</span>
          </div>
          <h3 class="mural-card-title">${escapeHtml(item.titulo_ideia)}</h3>
          <p class="mural-card-desc">${escapeHtml(item.descricao)}</p>
          ${respostaHtml}
          <div class="mural-card-footer">
            Enviada em ${dataFormatada}
          </div>
        </article>
      `;
    })
    .join("");
}

function formatarData(isoString) {
  if (!isoString) return "Recentemente";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Recentemente";
  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
}

function escapeHtml(text) {
  if (!text) return "";
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}