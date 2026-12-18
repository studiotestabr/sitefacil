/* ==========================================================================
   PagUno v2.2.0 - Núcleo Blindado com Reconhecimento por ID e Fallback Seguro
   Filho (Pagador): Sidnei Testa (stimagens@gmail.com)
   Pai (Recebedor / Baixa): José Osvaldo Testa (joseosvaldotesta@gmail.com)
   Arquivo: /paguno/js/app.js
   ========================================================================== */

function pagUnoApp() {
  return {
    DIRECTUS_URL: 'https://banco.studiotesta.com.br',
    N8N_PUSH_WEBHOOK_URL: 'https://n8n.studiotesta.com.br/webhook/paguno-push',

    // Chave Pública VAPID Oficial
    VAPID_PUBLIC_KEY: 'BOd2EQ8LTe3KAgMX9lWwTlHTRzv1Iantw50Mw6pUnsNr3pcxl8iglUs-YlQEQLo4UbJk9oyXs_BxgyAe0TCqKME',

    // ID do Directus do Sidnei para diferenciação infalível
    ID_DIRECTUS_SIDNEI: '5273ea07-cae0-4ac2-86c5-dbafae7ca242',

    tema: localStorage.getItem('paguno_tema') || 'claro',
    abaAtiva: 'resumo',
    filtroParcelas: 'todas',
    termoBusca: '',

    carregandoInicial: true,
    usuarioLogado: false,
    usuarioId: localStorage.getItem('paguno_user_id') || null,
    usuarioNome: localStorage.getItem('paguno_user_name') || '',
    usuarioEmail: localStorage.getItem('paguno_user_email') || '',
    tokenAcesso: localStorage.getItem('paguno_token') || null,
    _ultimoRefreshSessaoMs: 0,
    intervaloKeepAlive: null,

    emprestimo: null,
    parcelas: [],
    carregandoDados: false,
    gerandoParcelasIniciais: false,

    modalPagamento: false,
    parcelaEmPagamento: null,
    formPagamento: {
      valor_pago: '500.00',
      forma_pagamento: 'PIX',
      observacao_filho: '',
      comprovante_base64: '',
      comprovante_nome_origem: ''
    },
    convertendoArquivo: false,
    enviandoPagamento: false,

    modalComprovante: false,
    parcelaVisualizando: null,
    motivoRecusaPai: '',
    processandoBaixa: false,

    modalParcelaExtra: false,
    formExtra: {
      data_prevista: '',
      valor_parcela: '500.00',
      observacao_filho: 'Amortização / Pagamento extra'
    },

    estaOnline: navigator.onLine,
    isStandalone: false,
    isIOS: false,
    isMobile: false,
    temPromptInstalacao: false,
    pushHabilitado: false,
    toastMensagem: '',
    toastTimer: null,

    async init() {
      this.aplicarTemaVisual();
      this.checarInstalacaoPWA();

      window.addEventListener('online', async () => {
        this.estaOnline = true;
        await this.manterSessaoViva(false);
        await this.carregarDadosCompletos();
      });

      window.addEventListener('offline', () => {
        this.estaOnline = false;
      });

      this.intervaloKeepAlive = setInterval(() => {
        if (navigator.onLine && this.usuarioLogado) {
          this.manterSessaoViva(false);
        }
      }, 600000);

      document.addEventListener('visibilitychange', async () => {
        if (document.visibilityState === 'visible' && navigator.onLine && this.usuarioLogado) {
          await this.manterSessaoViva(false);
          await this.carregarDadosCompletos(true);
        }
      });

      await this.verificarAutenticacao();

      if (this.usuarioLogado) {
        this.carregarCacheLocal();
        await this.carregarDadosCompletos();
        setTimeout(() => this.inicializarPushNotifications(), 1500);
      }

      this.carregandoInicial = false;
    },

    // =========================================================================
    // IDENTIFICAÇÃO INFALÍVEL DE PAPEL (PAI X FILHO)
    // =========================================================================
    get papelUsuario() {
      const uid = String(this.usuarioId || '').trim();
      const email = (this.usuarioEmail || '').trim().toLowerCase();
      const nome = (this.usuarioNome || '')
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

      // 1. Se for o ID, e-mail ou nome do Sidnei -> É O FILHO
      if (
        uid === this.ID_DIRECTUS_SIDNEI ||
        email === 'stimagens@gmail.com' ||
        email.includes('stimagens') ||
        nome.includes('sidnei')
      ) {
        if (!this.usuarioNome || this.usuarioNome === 'Usuário') this.usuarioNome = 'Sidnei Testa';
        if (!this.usuarioEmail) this.usuarioEmail = 'stimagens@gmail.com';
        return 'filho';
      }

      // 2. Se for o e-mail ou nome do José Osvaldo -> É O PAI
      if (
        email === 'joseosvaldotesta@gmail.com' ||
        email.includes('joseosvaldo') ||
        nome.includes('osvaldo') ||
        (nome.includes('jose') && nome.includes('testa'))
      ) {
        if (!this.usuarioNome || this.usuarioNome === 'Usuário') this.usuarioNome = 'José Osvaldo Testa';
        if (!this.usuarioEmail) this.usuarioEmail = 'joseosvaldotesta@gmail.com';
        return 'pai';
      }

      // 3. Fallback Infalível: se o usuário está logado, tem ID válido diferente do Sidnei
      // e o Directus ocultou os campos (ficou como 'Usuário'), ele É O PAI!
      if (this.usuarioLogado && uid && uid !== this.ID_DIRECTUS_SIDNEI) {
        this.usuarioNome = 'José Osvaldo Testa';
        this.usuarioEmail = 'joseosvaldotesta@gmail.com';
        return 'pai';
      }

      return 'visitante';
    },

    get isPai() { return this.papelUsuario === 'pai'; },
    get isFilho() { return this.papelUsuario === 'filho'; },

    // =========================================================================
    // WEB PUSH NOTIFICATIONS
    // =========================================================================
    urlB64ToUint8Array(base64String) {
      const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
      const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
      const rawData = window.atob(base64);
      const outputArray = new Uint8Array(rawData.length);
      for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
      }
      return outputArray;
    },

    async inicializarPushNotifications() {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return;
      if (Notification.permission === 'granted') {
        this.pushHabilitado = true;
        await this.subscreverPushService();
      }
    },

    async solicitarPermissaoPush() {
      if (!('Notification' in window) || !('serviceWorker' in navigator)) return;
      try {
        const perm = await Notification.requestPermission();
        if (perm === 'granted') {
          this.pushHabilitado = true;
          await this.subscreverPushService();
          this.mostrarToast('🔔 Notificações ativadas com sucesso!');
        }
      } catch (e) {}
    },

    async subscreverPushService() {
      try {
        const reg = await navigator.serviceWorker.ready;
        let sub = await reg.pushManager.getSubscription();

        if (!sub) {
          const appServerKey = this.urlB64ToUint8Array(this.VAPID_PUBLIC_KEY);
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: appServerKey
          });
        }

        if (sub && this.emprestimo && this.emprestimo.id) {
          const subString = JSON.stringify(sub);
          const campoAtualizar = this.isPai ? 'push_sub_pai' : 'push_sub_filho';

          if (this.emprestimo[campoAtualizar] !== subString) {
            await this.fetchDirectus(`/items/paguno_emprestimos/${this.emprestimo.id}`, {
              method: 'PATCH',
              body: JSON.stringify({ [campoAtualizar]: subString })
            });
            this.emprestimo[campoAtualizar] = subString;
            this.salvarCacheLocal();
          }
        }
      } catch (err) {}
    },

    async dispararPushViaN8N(tipo, dados) {
      if (!navigator.onLine) return;
      try {
        await fetch(this.N8N_PUSH_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tipo: tipo,
            destinatario: tipo === 'pagamento_enviado' ? 'pai' : 'filho',
            numero_parcela: dados.numero_parcela,
            valor: dados.valor,
            saldo_restante: dados.saldo_restante
          })
        });
      } catch (e) {}
    },

    // =========================================================================
    // TEMA & PWA
    // =========================================================================
    aplicarTemaVisual() {
      if (this.tema === 'claro') {
        document.body.classList.add('theme-claro');
        document.body.classList.remove('theme-escuro');
      } else {
        document.body.classList.remove('theme-claro');
        document.body.classList.add('theme-escuro');
      }
    },

    alternarTema(novoTema) {
      this.tema = novoTema;
      localStorage.setItem('paguno_tema', novoTema);
      this.aplicarTemaVisual();
    },

    mostrarToast(msg, duracao = 2800) {
      this.toastMensagem = msg;
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.toastMensagem = '';
      }, duracao);
    },

    checarInstalacaoPWA() {
      this.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      this.isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
      this.isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

      if (window.pwaDeferredPrompt) this.temPromptInstalacao = true;
      window.addEventListener('pwa-pronto-para-instalar', () => {
        this.temPromptInstalacao = true;
      });
    },

    async instalarPWA() {
      if (window.pwaDeferredPrompt) {
        window.pwaDeferredPrompt.prompt();
        const { outcome } = await window.pwaDeferredPrompt.userChoice;
        if (outcome === 'accepted') {
          this.temPromptInstalacao = false;
          this.mostrarToast('✅ PagUno instalado com sucesso!');
        }
        window.pwaDeferredPrompt = null;
      } else {
        alert('No menu do navegador (três pontinhos ⋮ ou Compartilhar ⎋), selecione "Adicionar à tela inicial" ou "Instalar aplicativo"!');
      }
    },

    // =========================================================================
    // AUTENTICAÇÃO DIRECTUS
    // =========================================================================
    loginGoogle() {
      const urlRetorno = window.location.origin + window.location.pathname;
      window.location.href = `${this.DIRECTUS_URL}/auth/login/google?redirect=${encodeURIComponent(urlRetorno)}`;
    },

    async verificarAutenticacao() {
      const hash = window.location.hash || '';
      const params = new URLSearchParams(window.location.search);
      let tokenUrl = params.get('access_token');

      if (!tokenUrl && hash.includes('access_token=')) {
        const hashParams = new URLSearchParams(hash.replace(/^#/, ''));
        tokenUrl = hashParams.get('access_token');
      }

      if (tokenUrl) {
        this.tokenAcesso = tokenUrl;
        localStorage.setItem('paguno_token', tokenUrl);
        window.history.replaceState({}, document.title, window.location.pathname);
      }

      try {
        let res = await this.fetchDirectus('/users/me?fields=id,first_name,last_name,email');
        if (!res || !res.ok) {
          const renovou = await this.tentarRenovarTokenDirectus();
          if (renovou) {
            res = await this.fetchDirectus('/users/me?fields=id,first_name,last_name,email');
          }
        }

        if (res && res.ok) {
          const json = await res.json();
          const u = json?.data;
          if (u && u.id) {
            this.usuarioLogado = true;
            this.usuarioId = u.id;
            this.usuarioEmail = (u.email || '').trim().toLowerCase();
            this.usuarioNome = [u.first_name, u.last_name].filter(Boolean).join(' ').trim() || u.email || 'Usuário';

            localStorage.setItem('paguno_user_id', String(u.id));
            if (this.usuarioEmail) localStorage.setItem('paguno_user_email', this.usuarioEmail);
            if (this.usuarioNome) localStorage.setItem('paguno_user_name', this.usuarioNome);
            return;
          }
        }
      } catch (e) {
        const cacheUid = localStorage.getItem('paguno_user_id');
        if (!navigator.onLine && cacheUid) {
          this.usuarioLogado = true;
          this.usuarioId = cacheUid;
          this.usuarioEmail = localStorage.getItem('paguno_user_email') || '';
          this.usuarioNome = localStorage.getItem('paguno_user_name') || 'Usuário';
          return;
        }
      }

      this.usuarioLogado = false;
    },

    async deslogar() {
      const conf = confirm('Deseja sair da sua conta Google no PagUno?');
      if (!conf) return;

      try {
        await fetch(`${this.DIRECTUS_URL}/auth/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include'
        });
      } catch (e) {}

      this.tokenAcesso = null;
      this.usuarioLogado = false;
      this.usuarioId = null;
      this.usuarioEmail = '';
      this.usuarioNome = '';
      localStorage.removeItem('paguno_token');
      localStorage.removeItem('paguno_refresh_token');
      localStorage.removeItem('paguno_user_id');
      localStorage.removeItem('paguno_user_email');
      localStorage.removeItem('paguno_user_name');
    },

    async fetchDirectus(path, options = {}) {
      const url = path.startsWith('http') ? path : `${this.DIRECTUS_URL}${path}`;
      const headers = { ...(options.headers || {}) };
      headers['Content-Type'] = headers['Content-Type'] || 'application/json';

      const token = this.tokenAcesso || localStorage.getItem('paguno_token');
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const fetchOpts = { ...options, headers, credentials: 'include' };

      try {
        let res = await fetch(url, fetchOpts);

        if (res.status === 401) {
          const renovou = await this.tentarRenovarTokenDirectus();
          if (renovou) {
            const novoToken = this.tokenAcesso || localStorage.getItem('paguno_token');
            if (novoToken) headers['Authorization'] = `Bearer ${novoToken}`;
            else delete headers['Authorization'];
            res = await fetch(url, { ...fetchOpts, headers });
          }
        }

        if (res.ok) this.estaOnline = navigator.onLine;
        return res;
      } catch (err) {
        this.estaOnline = false;
        throw err;
      }
    },

    async tentarRenovarTokenDirectus() {
      const refreshToken = localStorage.getItem('paguno_refresh_token');
      const tentar = async (payload) => {
        const res = await fetch(`${this.DIRECTUS_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          let data = null;
          try { data = await res.json(); } catch (e) {}
          if (data?.data?.access_token) {
            this.tokenAcesso = data.data.access_token;
            localStorage.setItem('paguno_token', this.tokenAcesso);
            if (data.data.refresh_token) {
              localStorage.setItem('paguno_refresh_token', data.data.refresh_token);
            }
          }
          this._ultimoRefreshSessaoMs = Date.now();
          return true;
        }
        return false;
      };

      try {
        if (refreshToken && await tentar({ refresh_token: refreshToken, mode: 'json' })) return true;
        if (await tentar({ mode: 'session' })) return true;
      } catch (e) {}
      return false;
    },

    async manterSessaoViva(forcar = false) {
      if (!this.usuarioLogado || !navigator.onLine) return;
      const agora = Date.now();
      if (!forcar && (agora - this._ultimoRefreshSessaoMs < 540000)) return;
      this._ultimoRefreshSessaoMs = agora;
      await this.tentarRenovarTokenDirectus();
    },

    carregarCacheLocal() {
      try {
        const emp = localStorage.getItem('paguno_emprestimo_cache');
        const par = localStorage.getItem('paguno_parcelas_cache');
        if (emp) this.emprestimo = JSON.parse(emp);
        if (par) this.parcelas = JSON.parse(par);
      } catch (e) {}
    },

    salvarCacheLocal() {
      try {
        if (this.emprestimo) localStorage.setItem('paguno_emprestimo_cache', JSON.stringify(this.emprestimo));
        if (this.parcelas) localStorage.setItem('paguno_parcelas_cache', JSON.stringify(this.parcelas));
      } catch (e) {
        try {
          const enxutas = this.parcelas.map(p => ({ ...p, comprovante_base64: p.comprovante_base64 ? '[BASE64_NO_BANCO]' : '' }));
          localStorage.setItem('paguno_parcelas_cache', JSON.stringify(enxutas));
        } catch (err2) {}
      }
    },

    async carregarDadosCompletos(silencioso = false) {
      if (!this.usuarioLogado) return;
      if (!silencioso) this.carregandoDados = true;

      try {
        const resEmp = await this.fetchDirectus('/items/paguno_emprestimos?sort=-id&limit=1');
        if (resEmp && resEmp.ok) {
          const dEmp = await resEmp.json();
          if (dEmp?.data && dEmp.data.length > 0) {
            this.emprestimo = dEmp.data[0];

            const resPar = await this.fetchDirectus(
              `/items/paguno_parcelas?filter[emprestimo_id][_eq]=${this.emprestimo.id}&sort=numero_parcela,data_prevista&limit=250`
            );
            if (resPar && resPar.ok) {
              const dPar = await resPar.json();
              this.parcelas = dPar?.data || [];
            }
          }
          this.salvarCacheLocal();
        }
      } catch (err) {
        if (!silencioso) this.mostrarToast('📡 Sem conexão com o banco.');
      } finally {
        this.carregandoDados = false;
      }
    },

    // =========================================================================
    // GETTERS FINANCEIROS
    // =========================================================================
    get valorInicialTotal() { return Number(this.emprestimo?.valor_inicial) || 35000; },
    get totalPagoConfirmado() {
      return this.parcelas.filter(p => p.status === 'pago').reduce((acc, p) => acc + (Number(p.valor_pago) || 0), 0);
    },
    get totalAguardandoAceite() {
      return this.parcelas.filter(p => p.status === 'aguardando_aceite').reduce((acc, p) => acc + (Number(p.valor_pago) || Number(p.valor_parcela) || 0), 0);
    },
    get saldoRestanteAtual() { return Math.max(0, this.valorInicialTotal - this.totalPagoConfirmado); },
    get percentualQuitado() {
      if (this.valorInicialTotal <= 0) return 0;
      return Math.min(100, Math.round(((this.totalPagoConfirmado / this.valorInicialTotal) * 100) * 10) / 10);
    },
    get parcelasPagasList() { return this.parcelas.filter(p => p.status === 'pago'); },
    get parcelasAguardandoList() { return this.parcelas.filter(p => p.status === 'aguardando_aceite'); },
    get parcelasRejeitadasList() { return this.parcelas.filter(p => p.status === 'rejeitado'); },
    get proximaParcelaAPagar() {
      return this.parcelas.find(p => p.status === 'rejeitado') || this.parcelas.find(p => p.status === 'pendente') || null;
    },
    get parcelasComSaldoCalculado() {
      let acumuladoPago = 0;
      return this.parcelas.map(p => {
        if (p.status === 'pago') acumuladoPago += (Number(p.valor_pago) || 0);
        return {
          ...p,
          saldo_apos_parcela: Math.max(0, this.valorInicialTotal - acumuladoPago),
          esta_vencida: this.isParcelaVencida(p)
        };
      });
    },
    get parcelasFiltradas() {
      let lista = this.parcelasComSaldoCalculado;
      if (this.filtroParcelas === 'pendentes') lista = lista.filter(p => p.status === 'pendente' || p.status === 'rejeitado');
      else if (this.filtroParcelas === 'aguardando_aceite') lista = lista.filter(p => p.status === 'aguardando_aceite');
      else if (this.filtroParcelas === 'pagas') lista = lista.filter(p => p.status === 'pago');

      if (this.termoBusca && this.termoBusca.trim() !== '') {
        const t = this.termoBusca.toLowerCase().trim();
        lista = lista.filter(p =>
          String(p.numero_parcela).includes(t) ||
          this.formatarDataBR(p.data_prevista).includes(t) ||
          (p.forma_pagamento || '').toLowerCase().includes(t) ||
          (p.observacao_filho || '').toLowerCase().includes(t)
        );
      }
      return lista;
    },
    isParcelaVencida(p) {
      if (!p || p.status === 'pago' || p.status === 'aguardando_aceite' || !p.data_prevista) return false;
      const hoje = new Date();
      const hojeIso = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
      return String(p.data_prevista).slice(0, 10) < hojeIso;
    },

    // =========================================================================
    // CONVERSÃO DE COMPROVANTE
    // =========================================================================
    async processarComprovanteUpload(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;

      this.convertendoArquivo = true;
      this.formPagamento.comprovante_nome_origem = file.name || 'comprovante';

      try {
        const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        const isImg = file.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|heic)$/i.test(file.name);

        let jpgBase64 = '';
        if (isPdf) jpgBase64 = await this.converterPdfParaJpgBase64(file);
        else if (isImg) jpgBase64 = await this.converterImagemParaJpgBase64(file);
        else throw new Error('Formato não suportado. Envie PDF ou Imagem.');

        if (!jpgBase64 || !jpgBase64.startsWith('data:image/jpeg;base64,')) {
          throw new Error('Falha ao gerar JPG do comprovante.');
        }

        this.formPagamento.comprovante_base64 = jpgBase64;
        const tamanhoKb = Math.round((jpgBase64.length * 3) / 4 / 1024);
        this.mostrarToast(`✅ Comprovante pronto em JPG (${tamanhoKb} KB)!`);
      } catch (err) {
        alert('Erro ao ler comprovante: ' + err.message);
        this.formPagamento.comprovante_base64 = '';
        this.formPagamento.comprovante_nome_origem = '';
      } finally {
        this.convertendoArquivo = false;
        event.target.value = '';
      }
    },

    async converterPdfParaJpgBase64(file) {
      if (!window.pdfjsLib) throw new Error('Biblioteca PDF ainda carregando.');
      if (!window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      }

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const totalPaginas = Math.min(pdf.numPages, 2);

      const canvases = [];
      let larguraMax = 0;
      let alturaTotal = 0;

      for (let i = 1; i <= totalPaginas; i++) {
        const page = await pdf.getPage(i);
        const vpBase = page.getViewport({ scale: 1.0 });
        const escalaIdeal = Math.min(2.8, Math.max(1.8, 1600 / vpBase.width));
        const viewport = page.getViewport({ scale: escalaIdeal });

        const c = document.createElement('canvas');
        c.width = Math.round(viewport.width);
        c.height = Math.round(viewport.height);
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);

        await page.render({ canvasContext: ctx, viewport: viewport }).promise;
        canvases.push(c);
        if (c.width > larguraMax) larguraMax = c.width;
        alturaTotal += c.height;
      }

      const canvasFinal = document.createElement('canvas');
      canvasFinal.width = larguraMax;
      canvasFinal.height = alturaTotal;
      const ctxFinal = canvasFinal.getContext('2d');
      ctxFinal.fillStyle = '#ffffff';
      ctxFinal.fillRect(0, 0, canvasFinal.width, canvasFinal.height);

      let yOffset = 0;
      for (const c of canvases) {
        ctxFinal.drawImage(c, 0, yOffset);
        yOffset += c.height;
      }

      return this.exportarCanvasJpgOtimizado(canvasFinal);
    },

    converterImagemParaJpgBase64(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            const maxDim = 1800;
            let w = img.width;
            let h = img.height;
            if (w > maxDim || h > maxDim) {
              if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
              else { w = Math.round((w * maxDim) / h); h = maxDim; }
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            resolve(this.exportarCanvasJpgOtimizado(canvas));
          };
          img.onerror = () => reject(new Error('Imagem inválida.'));
          img.src = e.target.result;
        };
        reader.onerror = () => reject(new Error('Erro ao ler imagem.'));
        reader.readAsDataURL(file);
      });
    },

    exportarCanvasJpgOtimizado(canvas) {
      let qualidade = 0.88;
      let dataUrl = canvas.toDataURL('image/jpeg', qualidade);
      while (dataUrl.length > 2400000 && qualidade > 0.62) {
        qualidade -= 0.08;
        dataUrl = canvas.toDataURL('image/jpeg', qualidade);
      }
      return dataUrl;
    },

    // =========================================================================
    // EXCLUSIVO FILHO: PAGAR
    // =========================================================================
    abrirModalPagamento(parcela) {
      if (this.papelUsuario !== 'filho') {
        alert('Apenas o Filho (Sidnei) pode informar pagamentos.');
        return;
      }
      if (!parcela) return;
      this.parcelaEmPagamento = parcela;
      this.formPagamento = {
        valor_pago: Number(parcela.valor_parcela || 500).toFixed(2),
        forma_pagamento: parcela.forma_pagamento || 'PIX',
        observacao_filho: parcela.observacao_filho || '',
        comprovante_base64: '',
        comprovante_nome_origem: ''
      };
      this.modalPagamento = true;
    },

    fecharModalPagamento() {
      this.modalPagamento = false;
      this.parcelaEmPagamento = null;
    },

    async enviarInformacaoPagamento() {
      if (this.papelUsuario !== 'filho') {
        alert('Acesso negado: Apenas o Filho (Sidnei) pode enviar comprovantes de pagamento.');
        return;
      }

      if (!this.parcelaEmPagamento) return;
      const valor = parseFloat(String(this.formPagamento.valor_pago).replace(',', '.'));

      if (isNaN(valor) || valor <= 0) {
        alert('Informe um valor pago válido.');
        return;
      }

      if (!this.formPagamento.comprovante_base64) {
        const confSemFoto = confirm('Deseja enviar sem anexar comprovante?');
        if (!confSemFoto) return;
      }

      this.enviandoPagamento = true;
      try {
        const payload = {
          status: 'aguardando_aceite',
          valor_pago: Number(valor.toFixed(2)),
          forma_pagamento: this.formPagamento.forma_pagamento || 'PIX',
          data_pagamento_informado: new Date().toISOString(),
          observacao_filho: (this.formPagamento.observacao_filho || '').trim(),
          observacao_pai: ''
        };

        if (this.formPagamento.comprovante_base64) {
          payload.comprovante_base64 = this.formPagamento.comprovante_base64;
          payload.comprovante_nome_origem = this.formPagamento.comprovante_nome_origem || 'comprovante.jpg';
        }

        const res = await this.fetchDirectus(`/items/paguno_parcelas/${this.parcelaEmPagamento.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        });

        if (!res || !res.ok) throw new Error('Erro ao salvar no Directus.');

        this.dispararPushViaN8N('pagamento_enviado', {
          numero_parcela: this.parcelaEmPagamento.numero_parcela,
          valor: this.formatarMoeda(valor),
          saldo_restante: this.formatarMoeda(this.saldoRestanteAtual)
        });

        await this.carregarDadosCompletos();
        this.fecharModalPagamento();
        this.mostrarToast('✅ Pagamento enviado! Notificação push enviada ao seu pai.', 3400);
      } catch (err) {
        alert('Erro ao enviar: ' + err.message);
      } finally {
        this.enviandoPagamento = false;
      }
    },

    // =========================================================================
    // EXCLUSIVO PAI: BAIXA E ACEITE
    // =========================================================================
    async abrirModalComprovante(parcela) {
      if (!parcela) return;
      this.parcelaVisualizando = { ...parcela };
      this.motivoRecusaPai = parcela.observacao_pai || '';
      this.modalComprovante = true;

      if (navigator.onLine && (!parcela.comprovante_base64 || parcela.comprovante_base64 === '[BASE64_NO_BANCO]')) {
        try {
          const res = await this.fetchDirectus(`/items/paguno_parcelas/${parcela.id}`);
          if (res && res.ok) {
            const d = await res.json();
            if (d?.data) this.parcelaVisualizando = d.data;
          }
        } catch (e) {}
      }
    },

    fecharModalComprovante() {
      this.modalComprovante = false;
      this.parcelaVisualizando = null;
      this.motivoRecusaPai = '';
    },

    async aceitarBaixaPagamento(parcela) {
      if (this.papelUsuario !== 'pai') {
        alert('🔒 Acesso negado: Apenas o Pai (José Osvaldo) pode dar baixa.');
        return;
      }

      if (!parcela) return;
      const conf = confirm(`Confirmar o recebimento de ${this.formatarMoeda(parcela.valor_pago || parcela.valor_parcela)} da Parcela #${parcela.numero_parcela} e abater do saldo devedor?`);
      if (!conf) return;

      this.processandoBaixa = true;
      try {
        const valorFinal = Number(parcela.valor_pago) > 0 ? Number(parcela.valor_pago) : Number(parcela.valor_parcela);

        const payload = {
          status: 'pago',
          valor_pago: Number(valorFinal.toFixed(2)),
          data_baixa_pai: new Date().toISOString(),
          observacao_pai: (this.motivoRecusaPai || 'Recebido e baixado pelo Pai.').trim()
        };

        const res = await this.fetchDirectus(`/items/paguno_parcelas/${parcela.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        });

        if (!res || !res.ok) throw new Error('Falha ao dar baixa no banco.');

        this.dispararPushViaN8N('pagamento_baixado', {
          numero_parcela: parcela.numero_parcela,
          valor: this.formatarMoeda(valorFinal),
          saldo_restante: this.formatarMoeda(Math.max(0, this.saldoRestanteAtual - valorFinal))
        });

        await this.carregarDadosCompletos();
        this.fecharModalComprovante();
        if ('vibrate' in navigator) navigator.vibrate([60, 40, 60]);
        this.mostrarToast(`✅ Parcela #${parcela.numero_parcela} baixada! Push enviado ao Sidnei.`, 3400);
      } catch (err) {
        alert('Erro ao dar baixa: ' + err.message);
      } finally {
        this.processandoBaixa = false;
      }
    },

    async recusarComprovantePagamento(parcela) {
      if (this.papelUsuario !== 'pai') {
        alert('🔒 Acesso negado: Apenas o Pai pode recusar comprovantes.');
        return;
      }

      if (!parcela) return;
      const motivo = (this.motivoRecusaPai || '').trim();
      if (!motivo) {
        alert('Escreva o motivo da recusa (ex: "Comprovante ilegível" ou "Valor divergente") para o Sidnei corrigir.');
        return;
      }

      this.processandoBaixa = true;
      try {
        const payload = {
          status: 'rejeitado',
          observacao_pai: motivo
        };

        const res = await this.fetchDirectus(`/items/paguno_parcelas/${parcela.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        });

        if (!res || !res.ok) throw new Error('Falha ao recusar comprovante.');

        await this.carregarDadosCompletos();
        this.fecharModalComprovante();
        this.mostrarToast(`⚠️ Parcela #${parcela.numero_parcela} devolvida para reenvio.`);
      } catch (err) {
        alert('Erro ao recusar: ' + err.message);
      } finally {
        this.processandoBaixa = false;
      }
    },

    async reabrirParcelaParaPendente(parcela) {
      if (this.papelUsuario !== 'pai') {
        alert('🔒 Acesso negado: Apenas o Pai pode estornar uma baixa.');
        return;
      }

      if (!parcela) return;
      const conf = confirm(`Deseja estornar a baixa da Parcela #${parcela.numero_parcela} e voltar para Pendente?`);
      if (!conf) return;

      this.processandoBaixa = true;
      try {
        const res = await this.fetchDirectus(`/items/paguno_parcelas/${parcela.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            status: 'pendente',
            valor_pago: 0,
            data_baixa_pai: null,
            observacao_pai: 'Baixa estornada pelo Pai.'
          })
        });

        if (!res || !res.ok) throw new Error('Erro ao estornar parcela.');

        await this.carregarDadosCompletos();
        this.fecharModalComprovante();
        this.mostrarToast(`↩️ Parcela #${parcela.numero_parcela} reaberta.`);
      } catch (err) {
        alert('Erro: ' + err.message);
      } finally {
        this.processandoBaixa = false;
      }
    },

    obterSrcImagemComprovante(parcela) {
      const b64 = parcela?.comprovante_base64 || '';
      if (!b64 || b64 === '[BASE64_NO_BANCO]') return '';
      if (b64.startsWith('data:image/')) return b64;
      return `data:image/jpeg;base64,${b64}`;
    },

    baixarComprovanteJPG(parcela) {
      const src = this.obterSrcImagemComprovante(parcela);
      if (!src) {
        alert('Esta parcela não possui arquivo de comprovante.');
        return;
      }

      try {
        const partes = src.split(',');
        const byteString = atob(partes[1]);
        const ab = new ArrayBuffer(byteString.length);
        const ia = new Uint8Array(ab);
        for (let i = 0; i < byteString.length; i++) {
          ia[i] = byteString.charCodeAt(i);
        }

        const blob = new Blob([ab], { type: 'image/jpeg' });
        const blobUrl = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = `PagUno_Comprovante_Parcela_${parcela.numero_parcela}.jpg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
        this.mostrarToast(`📥 Comprovante #${parcela.numero_parcela} baixado em JPG!`);
      } catch (err) {
        alert('Erro ao baixar JPG: ' + err.message);
      }
    },

    abrirModalParcelaExtra() {
      if (this.papelUsuario !== 'filho') {
        alert('Apenas o Filho (Sidnei) pode lançar pagamentos extras.');
        return;
      }
      const hoje = new Date();
      this.formExtra = {
        data_prevista: `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`,
        valor_parcela: '500.00',
        observacao_filho: 'Pagamento extra para abater saldo'
      };
      this.modalParcelaExtra = true;
    },

    async criarParcelaExtra() {
      if (this.papelUsuario !== 'filho') return;
      if (!this.emprestimo) return;

      const valor = parseFloat(String(this.formExtra.valor_parcela).replace(',', '.'));
      if (isNaN(valor) || valor <= 0) {
        alert('Informe um valor válido.');
        return;
      }

      const maiorNum = this.parcelas.reduce((max, p) => Math.max(max, Number(p.numero_parcela) || 0), 0);

      try {
        const res = await this.fetchDirectus('/items/paguno_parcelas', {
          method: 'POST',
          body: JSON.stringify({
            emprestimo_id: this.emprestimo.id,
            numero_parcela: maiorNum + 1,
            data_prevista: this.formExtra.data_prevista,
            valor_parcela: Number(valor.toFixed(2)),
            valor_pago: 0,
            status: 'pendente',
            observacao_filho: this.formExtra.observacao_filho || 'Extra'
          })
        });
        if (!res || !res.ok) throw new Error('Falha ao criar parcela extra.');

        this.modalParcelaExtra = false;
        await this.carregarDadosCompletos();
        const nova = this.parcelas[this.parcelas.length - 1];
        if (nova) this.abrirModalPagamento(nova);
      } catch (err) {
        alert('Erro: ' + err.message);
      }
    },

    formatarMoeda(val) {
      const num = Number(val) || 0;
      return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    },

    formatarDataBR(dataStr) {
      if (!dataStr) return '--/--/----';
      const limpa = String(dataStr).slice(0, 10);
      const partes = limpa.split('-');
      if (partes.length === 3) return `${partes[2]}/${partes[1]}/${partes[0]}`;
      return dataStr;
    },

    formatarDataHoraBR(isoStr) {
      if (!isoStr) return '--';
      try {
        return new Date(isoStr).toLocaleString('pt-BR', {
          day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
        });
      } catch (e) { return isoStr; }
    },

    getTextoStatus(p) {
      if (!p) return '';
      if (p.status === 'pago') return '✅ Pago / Baixado';
      if (p.status === 'aguardando_aceite') return '⏳ Aguardando Aceite do Pai';
      if (p.status === 'rejeitado') return '❌ Recusado (Reenviar)';
      if (this.isParcelaVencida(p)) return '⚠️ Pendente (Vencida)';
      return '📅 Pendente';
    }
  };
}