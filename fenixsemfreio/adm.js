/* =========================================================
   FÊNIX - SEM FREIO | Painel de Moderação (adm.js)
   Autenticação & Gestão via Directus API
   ========================================================= */

const DIRECTUS_URL = "https://banco.studiotesta.com.br";
const COLLECTION = "opinioes_gremio";

const STORAGE_ACCESS = "fenix_adm_access_token";
const STORAGE_REFRESH = "fenix_adm_refresh_token";

const STATUS_LABELS = {
  recebida: "Recebida (Pendente)",
  em_analise: "Em análise",
  aprovada: "Aprovada",
  realizada: "Realizada",
  recusada: "Recusada"
};

let todasIdeias = [];
let filtroAtual = "recebida";
let termoBusca = "";
let toastTimer = null;

document.addEventListener("DOMContentLoaded", () => {
  initYear();
  initAuthHandlers();
  initDashboardHandlers();
  verificarSessaoInicial();
});

/* ---------------------------------------------------------
   1. Ano no rodapé
   --------------------------------------------------------- */
function initYear() {
  const yearEl = document.getElementById("current-year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
}

/* ---------------------------------------------------------
   2. Sessão e Login Directus
   --------------------------------------------------------- */
async function verificarSessaoInicial() {
  const token = localStorage.getItem(STORAGE_ACCESS);
  if (!token) {
    mostrarTelaLogin();
    return;
  }

  const ok = await carregarPerfilUsuario();
  if (ok) {
    mostrarPainel();
    await carregarIdeias();
  } else {
    const renovado = await tentarRenovarToken();
    if (renovado && (await carregarPerfilUsuario())) {
      mostrarPainel();
      await carregarIdeias();
    } else {
      limparSessao();
      mostrarTelaLogin();
    }
  }
}

function initAuthHandlers() {
  const loginForm = document.getElementById("adm-login-form");
  const emailInput = document.getElementById("login-email");
  const passInput = document.getElementById("login-password");
  const feedbackBox = document.getElementById("login-feedback");
  const btnLogin = document.getElementById("btn-login");
  const btnLogout = document.getElementById("btn-logout");

  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    ocultarFeedback(feedbackBox);

    const email = emailInput.value.trim();
    const password = passInput.value;

    if (!email || !password) {
      mostrarErro(feedbackBox, "Preencha seu e-mail e senha.");
      return;
    }

    setButtonLoading(btnLogin, true, "Entrando...", "Entrar no Painel");

    try {
      const response = await fetch(`${DIRECTUS_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, mode: "json" })
      });

      const json = await response.json().catch(() => null);

      if (!response.ok || !json?.data?.access_token) {
        const msg = json?.errors?.[0]?.message || "E-mail ou senha incorretos.";
        throw new Error(msg);
      }

      localStorage.setItem(STORAGE_ACCESS, json.data.access_token);
      if (json.data.refresh_token) {
        localStorage.setItem(STORAGE_REFRESH, json.data.refresh_token);
      }

      passInput.value = "";
      await carregarPerfilUsuario();
      mostrarPainel();
      await carregarIdeias();
    } catch (err) {
      mostrarErro(feedbackBox, err.message || "Não foi possível entrar agora.");
    } finally {
      setButtonLoading(btnLogin, false, "Entrando...", "Entrar no Painel");
    }
  });

  btnLogout?.addEventListener("click", async () => {
    const refresh_token = localStorage.getItem(STORAGE_REFRESH);
    if (refresh_token) {
      fetch(`${DIRECTUS_URL}/auth/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token, mode: "json" })
      }).catch(() => {});
    }
    limparSessao();
    todasIdeias = [];
    mostrarTelaLogin();
  });
}

async function tentarRenovarToken() {
  const refresh_token = localStorage.getItem(STORAGE_REFRESH);
  if (!refresh_token) return false;

  try {
    const response = await fetch(`${DIRECTUS_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token, mode: "json" })
    });

    const json = await response.json().catch(() => null);
    if (!response.ok || !json?.data?.access_token) return false;

    localStorage.setItem(STORAGE_ACCESS, json.data.access_token);
    if (json.data.refresh_token) {
      localStorage.setItem(STORAGE_REFRESH, json.data.refresh_token);
    }
    return true;
  } catch {
    return false;
  }
}

async function fetchAutenticado(url, options = {}) {
  let token = localStorage.getItem(STORAGE_ACCESS);
  if (!token) throw new Error("Sessão expirada. Faça login novamente.");

  const buildHeaders = (t) => ({
    ...(options.headers || {}),
    Authorization: `Bearer ${t}`
  });

  let response = await fetch(url, { ...options, headers: buildHeaders(token) });

  if (response.status === 401) {
    const renovado = await tentarRenovarToken();
    if (renovado) {
      token = localStorage.getItem(STORAGE_ACCESS);
      response = await fetch(url, { ...options, headers: buildHeaders(token) });
    } else {
      limparSessao();
      mostrarTelaLogin();
      throw new Error("Sua sessão expirou. Entre novamente.");
    }
  }

  return response;
}

async function carregarPerfilUsuario() {
  try {
    const res = await fetchAutenticado(`${DIRECTUS_URL}/users/me?fields=first_name,last_name,email`);
    if (!res.ok) return res.status !== 401;

    const json = await res.json();
    const user = json?.data;
    const nomeCompleto = [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim();
    const userEl = document.getElementById("adm-user-name");

    if (userEl) {
      userEl.textContent = nomeCompleto || user?.email || "Diretoria";
    }
    return true;
  } catch {
    return false;
  }
}

function mostrarTelaLogin() {
  document.getElementById("login-section").hidden = false;
  document.getElementById("dashboard-section").hidden = true;
  document.getElementById("adm-user-name").hidden = true;
  document.getElementById("btn-logout").hidden = true;
}

function mostrarPainel() {
  document.getElementById("login-section").hidden = true;
  document.getElementById("dashboard-section").hidden = false;
  document.getElementById("adm-user-name").hidden = false;
  document.getElementById("btn-logout").hidden = false;
}

function limparSessao() {
  localStorage.removeItem(STORAGE_ACCESS);
  localStorage.removeItem(STORAGE_REFRESH);
}

/* ---------------------------------------------------------
   3. Carregamento, Filtros e Moderação (Aprovar / Recusar / Deletar)
   --------------------------------------------------------- */
function initDashboardHandlers() {
  const filtersEl = document.getElementById("adm-filters");
  const searchEl = document.getElementById("adm-search");
  const refreshBtn = document.getElementById("btn-refresh");
  const listEl = document.getElementById("adm-list");

  filtersEl?.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-pill");
    if (!btn) return;

    filtersEl.querySelectorAll(".filter-pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    filtroAtual = btn.getAttribute("data-filter") || "all";
    renderizarLista();
  });

  searchEl?.addEventListener("input", () => {
    termoBusca = searchEl.value.trim().toLowerCase();
    renderizarLista();
  });

  refreshBtn?.addEventListener("click", () => {
    carregarIdeias(true);
  });

  // Delegação de clique nos botões de moderação dos cards
  listEl?.addEventListener("click", async (e) => {
    const btn = e.target.closest(".act-btn");
    if (!btn) return;

    const card = btn.closest(".adm-card");
    const id = card?.getAttribute("data-id");
    const action = btn.getAttribute("data-action");
    if (!id || !action) return;

    const botoesCard = card.querySelectorAll(".act-btn");

    // Ação de exclusão permanente do banco
    if (action === "delete") {
      const itemAlvo = todasIdeias.find((item) => String(item.id) === String(id));
      const titulo = itemAlvo?.titulo_ideia ? `"${itemAlvo.titulo_ideia}"` : "esta solicitação";
      const confirmou = window.confirm(
        `Tem certeza que deseja EXCLUIR ${titulo} permanentemente do banco de dados?\n\nEssa ação não pode ser desfeita.`
      );
      if (!confirmou) return;

      botoesCard.forEach((b) => (b.disabled = true));

      try {
        const res = await fetchAutenticado(`${DIRECTUS_URL}/items/${COLLECTION}/${id}`, {
          method: "DELETE"
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => null);
          if (res.status === 403) {
            throw new Error("Sem permissão de Delete. Libere o Delete na política Diretoria Gremio no Directus.");
          }
          throw new Error(errData?.errors?.[0]?.message || `Erro HTTP ${res.status}`);
        }

        todasIdeias = todasIdeias.filter((item) => String(item.id) !== String(id));
        atualizarEstatisticas();
        renderizarLista();
        mostrarToast("🗑️ Solicitação excluída permanentemente do banco!");
      } catch (err) {
        mostrarToast(`Erro ao excluir: ${err.message}`, true);
        botoesCard.forEach((b) => (b.disabled = false));
      }
      return;
    }

    // Ações de atualização de status (PATCH)
    const replyInput = card.querySelector(".adm-reply-input");
    const resposta_gremio = replyInput ? replyInput.value.trim() || null : null;

    let payload = {};
    let toastMsg = "";

    switch (action) {
      case "approve":
        payload = { status_ideia: "aprovada", exibir_no_mural: true, resposta_gremio };
        toastMsg = "✅ Ideia aprovada e publicada no Mural!";
        break;
      case "analysis":
        payload = { status_ideia: "em_analise", exibir_no_mural: true, resposta_gremio };
        toastMsg = "🔎 Marcada como 'Em análise' e publicada no Mural!";
        break;
      case "done":
        payload = { status_ideia: "realizada", exibir_no_mural: true, resposta_gremio };
        toastMsg = "🎉 Marcada como 'Realizada' no Mural!";
        break;
      case "reject":
        payload = { status_ideia: "recusada", exibir_no_mural: false, resposta_gremio };
        toastMsg = "🚫 Solicitação recusada e ocultada do Mural.";
        break;
      default:
        return;
    }

    botoesCard.forEach((b) => (b.disabled = true));

    try {
      const res = await fetchAutenticado(`${DIRECTUS_URL}/items/${COLLECTION}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.errors?.[0]?.message || `Erro HTTP ${res.status}`);
      }

      const idx = todasIdeias.findIndex((item) => String(item.id) === String(id));
      if (idx !== -1) {
        todasIdeias[idx] = { ...todasIdeias[idx], ...payload };
      }

      atualizarEstatisticas();
      renderizarLista();
      mostrarToast(toastMsg);
    } catch (err) {
      mostrarToast(`Erro ao salvar: ${err.message}`, true);
      botoesCard.forEach((b) => (b.disabled = false));
    }
  });
}

async function carregarIdeias(mostrarAviso = false) {
  const listEl = document.getElementById("adm-list");
  if (!listEl) return;

  listEl.innerHTML = `<div class="mural-skeleton"></div><div class="mural-skeleton"></div>`;

  try {
    const params = new URLSearchParams({
      sort: "-date_created",
      limit: "100",
      fields: "id,date_created,categoria,titulo_ideia,descricao,anonimo,nome_aluno,turma_serie,status_ideia,exibir_no_mural,resposta_gremio"
    });

    const res = await fetchAutenticado(`${DIRECTUS_URL}/items/${COLLECTION}?${params.toString()}`);
    if (!res.ok) {
      const errData = await res.json().catch(() => null);
      throw new Error(errData?.errors?.[0]?.message || `Erro HTTP ${res.status}`);
    }

    const json = await res.json();
    todasIdeias = Array.isArray(json.data) ? json.data : [];

    atualizarEstatisticas();
    renderizarLista();
    if (mostrarAviso) mostrarToast("Lista atualizada!");
  } catch (err) {
    listEl.innerHTML = `
      <div class="mural-empty">
        <p><strong>Não foi possível carregar as ideias.</strong><br>${escapeHtml(err.message)}</p>
      </div>
    `;
  }
}

function atualizarEstatisticas() {
  const recebidas = todasIdeias.filter((i) => i.status_ideia === "recebida" || !i.status_ideia).length;
  const analise = todasIdeias.filter((i) => i.status_ideia === "em_analise").length;
  const mural = todasIdeias.filter((i) => i.exibir_no_mural === true).length;
  const recusadas = todasIdeias.filter((i) => i.status_ideia === "recusada").length;

  document.getElementById("stat-recebidas").textContent = String(recebidas);
  document.getElementById("stat-analise").textContent = String(analise);
  document.getElementById("stat-mural").textContent = String(mural);
  document.getElementById("stat-recusadas").textContent = String(recusadas);
}

function renderizarLista() {
  const listEl = document.getElementById("adm-list");
  if (!listEl) return;

  let filtradas =
    filtroAtual === "all"
      ? todasIdeias
      : todasIdeias.filter((item) => (item.status_ideia || "recebida") === filtroAtual);

  if (termoBusca) {
    filtradas = filtradas.filter((item) => {
      const texto = [
        item.categoria,
        item.titulo_ideia,
        item.descricao,
        item.nome_aluno,
        item.turma_serie,
        item.resposta_gremio
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return texto.includes(termoBusca);
    });
  }

  if (filtradas.length === 0) {
    listEl.innerHTML = `
      <div class="mural-empty">
        <p><strong>Nenhuma solicitação encontrada neste filtro.</strong><br>
        Clique em "Todas" acima para visualizar todo o histórico.</p>
      </div>
    `;
    return;
  }

  listEl.innerHTML = filtradas
    .map((item) => {
      const statusKey = STATUS_LABELS[item.status_ideia] ? item.status_ideia : "recebida";
      const statusLabel = STATUS_LABELS[statusKey];
      const isPending = statusKey === "recebida";

      const alunoTexto = item.anonimo
        ? "🕵️ Envio 100% Anônimo"
        : `👤 ${escapeHtml(item.nome_aluno || "Nome não informado")}${
            item.turma_serie ? ` • ${escapeHtml(item.turma_serie)}` : ""
          }`;

      const muralTag = item.exibir_no_mural
        ? `<span class="mural-flag on">Visível no Mural</span>`
        : `<span class="mural-flag off">Oculta do Mural</span>`;

      return `
        <article class="adm-card ${isPending ? "is-pending" : ""}" data-id="${escapeHtml(item.id)}">
          <div class="adm-card-top">
            <div class="adm-badges">
              <span class="cat-tag">${escapeHtml(item.categoria || "Geral")}</span>
              <span class="status-pill status-${statusKey}">${statusLabel}</span>
              ${muralTag}
            </div>
            <span class="adm-meta">${formatarDataHora(item.date_created)}</span>
          </div>

          <div class="adm-student">${alunoTexto}</div>

          <h3>${escapeHtml(item.titulo_ideia)}</h3>
          <p class="adm-desc">${escapeHtml(item.descricao)}</p>

          <div class="adm-reply-box">
            <label>Resposta Oficial do Grêmio (aparece no Mural se publicar):</label>
            <textarea class="adm-reply-input" placeholder="Ex: Boa ideia! Vamos conversar com a direção nesta sexta...">${escapeHtml(
              item.resposta_gremio || ""
            )}</textarea>
          </div>

          <div class="adm-actions">
            <button type="button" class="act-btn act-approve" data-action="approve">
              ✅ Aprovar e Publicar
            </button>
            <button type="button" class="act-btn act-analysis" data-action="analysis">
              🔎 Em Análise (Mural)
            </button>
            <button type="button" class="act-btn act-done" data-action="done">
              🎉 Marcar Realizada
            </button>
            <button type="button" class="act-btn act-reject" data-action="reject">
              🚫 Recusar / Ocultar
            </button>
            <button type="button" class="act-btn act-delete" data-action="delete">
              🗑️ Excluir do Banco
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

/* ---------------------------------------------------------
   4. Utilitários
   --------------------------------------------------------- */
function setButtonLoading(btn, isLoading, loadingText, defaultText) {
  if (!btn) return;
  const textSpan = btn.querySelector(".btn-text");
  const loaderSpan = btn.querySelector(".btn-loader");
  btn.disabled = isLoading;
  if (textSpan) textSpan.textContent = isLoading ? loadingText : defaultText;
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

function mostrarToast(msg, isError = false) {
  const toast = document.getElementById("adm-toast");
  if (!toast) return;

  toast.textContent = msg;
  toast.className = isError ? "adm-toast error" : "adm-toast";
  toast.hidden = false;

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 3600);
}

function formatarDataHora(isoString) {
  if (!isoString) return "Recentemente";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Recentemente";
  return date.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function escapeHtml(text) {
  if (text === null || text === undefined) return "";
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}