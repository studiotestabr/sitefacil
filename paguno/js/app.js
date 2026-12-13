/* ==========================================================================
   PagUno v1.0.0 - Núcleo Reativo Oficial (Alpine.js + Directus + PDF/JPG Base64)
   Controle de Empréstimo Fiat Uno Drive 2018 (R$ 35.000,00 / 70 Parcelas)
   Arquivo: /paguno/js/app.js
   ========================================================================== */

function pagUnoApp() {
  return {
    // 1. CONFIGURAÇÃO DO SERVIDOR DIRECTUS
    DIRECTUS_URL: 'https://banco.studiotesta.com.br',

    // 2. TEMA & NAVEGAÇÃO
    tema: localStorage.getItem('paguno_tema') || 'claro',
    abaAtiva: 'resumo', // 'resumo' | 'parcelas' | 'pendentes_pai' | 'config'
    filtroParcelas: 'todas', // 'todas' | 'pendentes' | 'aguardando_aceite' | 'pagas'
    termoBusca: '',

    // 3. AUTENTICAÇÃO GOOGLE & PAPEL (PAI / FILHO)
    carregandoInicial: true,
    usuarioLogado: false,
    usuarioId: localStorage.getItem('paguno_user_id') || null,
    usuarioNome: '',
    usuarioEmail: '',
    tokenAcesso: localStorage.getItem('paguno_token') || null,
    modoVisaoTeste: localStorage.getItem('paguno_visao_teste') || 'filho', // Usado apenas se ambos e-mails forem iguais para teste
    _ultimoRefreshSessaoMs: 0,
    intervaloKeepAlive: null,

    // 4. DADOS DO EMPRÉSTIMO E PARCELAS
    emprestimo: null,
    parcelas: [],
    carregandoDados: false,
    gerandoParcelasIniciais: false,
    salvandoConfig: false,

    // Formulário de Configuração Inicial / Edição do Contrato
    formConfig: {
      titulo: 'Empréstimo Fiat Uno Drive 2018',
      valor_inicial: 35000.00,
      valor_parcela_padrao: 500.00,
      nome_filho: '',
      email_filho: '',
      nome_pai: 'Pai',
      email_pai: ''
    },

    // 5. MODAL DE PAGAMENTO (FILHO)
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

    // 6. MODAL DE VISUALIZAÇÃO / ACEITE / BAIXA (PAI E CONSULTA)
    modalComprovante: false,
    parcelaVisualizando: null,
    motivoRecusaPai: '',
    processandoBaixa: false,

    // 7. MODAL DE PARCELA EXTRA / ABATIMENTO AVULSO
    modalParcelaExtra: false,
    formExtra: {
      data_prevista: '',
      valor_parcela: '500.00',
      observacao_filho: 'Amortização / Pagamento extra'
    },

    // 8. PWA & FEEDBACK VISUAL
    estaOnline: navigator.onLine,
    isStandalone: false,
    isIOS: false,
    isMobile: false,
    temPromptInstalacao: false,
    toastMensagem: '',
    toastTimer: null,

    // =========================================================================
    // INICIALIZAÇÃO DO APP
    // =========================================================================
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
      }

      this.carregandoInicial = false;
    },

    // =========================================================================
    // TEMA, TOAST & PWA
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

      if (window.pwaDeferredPrompt) {
        this.temPromptInstalacao = true;
      }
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
        alert('No menu do seu navegador (⋮), toque em "Adicionar à tela inicial" ou "Instalar aplicativo" para ter o ícone do PagUno no celular!');
      }
    },

    // =========================================================================
    // AUTENTICAÇÃO GOOGLE VIA DIRECTUS
    // =========================================================================
    loginGoogle() {
      const urlRetorno = window.location.origin + window.location.pathname;
      window.location.href = `${this.DIRECTUS_URL}/auth/login/google?redirect=${encodeURIComponent(urlRetorno)}`;
    },

    async verificarAutenticacao() {
      // Captura eventual access_token retornado no hash ou query string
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
            localStorage.setItem('paguno_user_email', this.usuarioEmail);
            localStorage.setItem('paguno_user_name', this.usuarioNome);
            return;
          }
        }
      } catch (e) {
        // Fallback offline se já logou antes
        const cacheUid = localStorage.getItem('paguno_user_id');
        const cacheEmail = localStorage.getItem('paguno_user_email');
        if (!navigator.onLine && cacheUid && cacheEmail) {
          this.usuarioLogado = true;
          this.usuarioId = cacheUid;
          this.usuarioEmail = cacheEmail;
          this.usuarioNome = localStorage.getItem('paguno_user_name') || cacheEmail;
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
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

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
          } else {
            this.tokenAcesso = null;
            localStorage.removeItem('paguno_token');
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

    // =========================================================================
    // CACHE LOCAL & CARREGAMENTO DOS DADOS NO DIRECTUS
    // =========================================================================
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
        if (this.emprestimo) {
          localStorage.setItem('paguno_emprestimo_cache', JSON.stringify(this.emprestimo));
        }
        if (this.parcelas) {
          // Salva lista no cache preservando desempenho
          localStorage.setItem('paguno_parcelas_cache', JSON.stringify(this.parcelas));
        }
      } catch (e) {
        // Caso o cache com muitos Base64 exceda cota do localStorage, salva resumo sem Base64 pesado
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
            this.preencherFormConfig();

            const resPar = await this.fetchDirectus(
              `/items/paguno_parcelas?filter[emprestimo_id][_eq]=${this.emprestimo.id}&sort=numero_parcela,data_prevista&limit=250`
            );
            if (resPar && resPar.ok) {
              const dPar = await resPar.json();
              this.parcelas = dPar?.data || [];
            }
          } else {
            this.emprestimo = null;
            this.parcelas = [];
            this.formConfig.nome_filho = this.usuarioNome;
            this.formConfig.email_filho = this.usuarioEmail;
          }
          this.salvarCacheLocal();
        }
      } catch (err) {
        if (!silencioso) this.mostrarToast('📡 Sem conexão — exibindo dados salvos no aparelho.');
      } finally {
        this.carregandoDados = false;
      }
    },

    preencherFormConfig() {
      if (!this.emprestimo) return;
      this.formConfig = {
        titulo: this.emprestimo.titulo || 'Empréstimo Fiat Uno Drive 2018',
        valor_inicial: Number(this.emprestimo.valor_inicial) || 35000,
        valor_parcela_padrao: Number(this.emprestimo.valor_parcela_padrao) || 500,
        nome_filho: this.emprestimo.nome_filho || '',
        email_filho: this.emprestimo.email_filho || '',
        nome_pai: this.emprestimo.nome_pai || 'Pai',
        email_pai: this.emprestimo.email_pai || ''
      };
    },

    // =========================================================================
    // DETECÇÃO DE PAPEL: FILHO (PAGADOR) VS PAI (ACEITE E BAIXA)
    // =========================================================================
    get papelUsuario() {
      if (!this.emprestimo) return 'filho';
      const eu = (this.usuarioEmail || '').trim().toLowerCase();
      const emailPai = (this.emprestimo.email_pai || '').trim().toLowerCase();
      const emailFilho = (this.emprestimo.email_filho || '').trim().toLowerCase();

      // Se ambos e-mails forem iguais (para testes) ou se o e-mail do pai ainda estiver vazio, permite alternar
      if (emailPai && emailFilho && emailPai === emailFilho && eu === emailPai) {
        return this.modoVisaoTeste;
      }
      if (emailPai && eu === emailPai) return 'pai';
      if (emailFilho && eu === emailFilho) return 'filho';

      // Caso o usuário logado seja um visitante não listado no contrato
      if (emailPai && emailFilho) return 'visitante';
      return 'filho';
    },

    get podeAlternarVisaoTeste() {
      if (!this.emprestimo) return false;
      const eu = (this.usuarioEmail || '').trim().toLowerCase();
      const emailPai = (this.emprestimo.email_pai || '').trim().toLowerCase();
      const emailFilho = (this.emprestimo.email_filho || '').trim().toLowerCase();
      return (!emailPai || (emailPai === emailFilho && eu === emailFilho));
    },

    alternarVisaoTeste() {
      this.modoVisaoTeste = this.modoVisaoTeste === 'filho' ? 'pai' : 'filho';
      localStorage.setItem('paguno_visao_teste', this.modoVisaoTeste);
      this.mostrarToast(
        this.modoVisaoTeste === 'pai'
          ? '👨 Visualizando como PAI (Aprovador / Baixa)'
          : '🧑 Visualizando como FILHO (Pagador)'
      );
    },

    // =========================================================================
    // INICIALIZAÇÃO DO CONTRATO DE R$ 35.000,00 & CARGA DAS 70 PARCELAS
    // (PARCELAS 1, 2 E 3 JÁ CONSTAM COMO PAGAS!)
    // =========================================================================
    gerarCronograma70Parcelas(emprestimoId, valorTotal = 35000, valorParcela = 500) {
      const totalParcelas = Math.ceil(valorTotal / valorParcela); // 70 parcelas
      const lista = [];
      let ano = 2026;
      let mes = 11; // Novembro/2026 (1ª parcela: 05/11/2026)
      let dia = 5;

      for (let num = 1; num <= totalParcelas; num++) {
        const mesStr = String(mes).padStart(2, '0');
        const diaStr = String(dia).padStart(2, '0');
        const dataIso = `${ano}-${mesStr}-${diaStr}`;

        // Última parcela ajusta eventual centavo/diferença se houver
        const restanteTeorico = valorTotal - (num - 1) * valorParcela;
        const valParcelaAtual = restanteTeorico < valorParcela ? restanteTeorico : valorParcela;

        // Parcelas 1, 2 e 3 da planilha original JÁ SÃO CRIADAS COMO PAGAS!
        const jaPaga = num <= 3;

        lista.push({
          emprestimo_id: emprestimoId,
          numero_parcela: num,
          data_prevista: dataIso,
          valor_parcela: Number(valParcelaAtual.toFixed(2)),
          valor_pago: jaPaga ? Number(valParcelaAtual.toFixed(2)) : 0,
          status: jaPaga ? 'pago' : 'pendente',
          forma_pagamento: jaPaga ? 'PIX' : '',
          data_pagamento_informado: jaPaga ? `${dataIso}T12:00:00` : null,
          data_baixa_pai: jaPaga ? `${dataIso}T12:00:00` : null,
          observacao_filho: jaPaga ? 'Parcela já quitada conforme planilha inicial.' : '',
          observacao_pai: jaPaga ? 'Baixa inicial confirmada.' : '',
          comprovante_base64: '',
          comprovante_nome_origem: ''
        });

        // Avança para o próximo vencimento (dia 05 <-> dia 20)
        if (dia === 5) {
          dia = 20;
        } else {
          dia = 5;
          mes++;
          if (mes > 12) {
            mes = 1;
            ano++;
          }
        }
      }

      return lista;
    },

    async salvarConfiguracaoContrato(gerarParcelasSeVazio = false) {
      if (!this.formConfig.email_filho || !this.formConfig.email_filho.includes('@')) {
        alert('Informe um e-mail Google válido para quem paga (Filho).');
        return;
      }
      if (!this.formConfig.email_pai || !this.formConfig.email_pai.includes('@')) {
        alert('Informe o e-mail Google do seu pai (para ele poder dar o aceite e baixa).');
        return;
      }

      this.salvandoConfig = true;
      try {
        const payload = {
          titulo: (this.formConfig.titulo || 'Empréstimo Fiat Uno Drive 2018').trim(),
          valor_inicial: Number(this.formConfig.valor_inicial) || 35000,
          valor_parcela_padrao: Number(this.formConfig.valor_parcela_padrao) || 500,
          nome_filho: (this.formConfig.nome_filho || this.usuarioNome || 'Filho').trim(),
          email_filho: this.formConfig.email_filho.trim().toLowerCase(),
          nome_pai: (this.formConfig.nome_pai || 'Pai').trim(),
          email_pai: this.formConfig.email_pai.trim().toLowerCase()
        };

        let res;
        if (this.emprestimo && this.emprestimo.id) {
          res = await this.fetchDirectus(`/items/paguno_emprestimos/${this.emprestimo.id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload)
          });
        } else {
          res = await this.fetchDirectus('/items/paguno_emprestimos', {
            method: 'POST',
            body: JSON.stringify(payload)
          });
        }

        if (!res || !res.ok) {
          throw new Error('Falha ao gravar contrato no Directus. Verifique as permissões.');
        }

        const dataRes = await res.json();
        this.emprestimo = dataRes.data;
        this.salvarCacheLocal();

        if (gerarParcelasSeVazio && this.parcelas.length === 0) {
          await this.inicializar70ParcelasNoBanco();
        } else {
          this.mostrarToast('✅ Configurações salvas no banco!');
          this.abaAtiva = 'resumo';
        }
      } catch (err) {
        alert('Erro ao salvar: ' + err.message);
      } finally {
        this.salvandoConfig = false;
      }
    },

    async inicializar70ParcelasNoBanco() {
      if (!this.emprestimo || !this.emprestimo.id) return;
      if (this.parcelas.length > 0) {
        this.mostrarToast('As parcelas já estão cadastradas.');
        return;
      }

      this.gerandoParcelasIniciais = true;
      try {
        const valorTotal = Number(this.emprestimo.valor_inicial) || 35000;
        const valorParcela = Number(this.emprestimo.valor_parcela_padrao) || 500;
        const todas = this.gerarCronograma70Parcelas(this.emprestimo.id, valorTotal, valorParcela);

        // Envia em 2 lotes de 35 para não sobrecarregar a requisição
        const tamanhoLote = 35;
        for (let i = 0; i < todas.length; i += tamanhoLote) {
          const lote = todas.slice(i, i + tamanhoLote);
          const res = await this.fetchDirectus('/items/paguno_parcelas', {
            method: 'POST',
            body: JSON.stringify(lote)
          });
          if (!res || !res.ok) {
            throw new Error('Erro ao gravar lote de parcelas no Directus.');
          }
        }

        await this.carregarDadosCompletos();
        this.abaAtiva = 'resumo';
        this.mostrarToast('🎉 70 parcelas criadas! Parcelas #1, #2 e #3 já marcadas como Pagas!', 3800);
      } catch (err) {
        alert('Erro ao gerar parcelas: ' + err.message);
      } finally {
        this.gerandoParcelasIniciais = false;
      }
    },

    // =========================================================================
    // GETTERS FINANCEIROS & SALDOS DINÂMICOS (ESTILO PLANILHA)
    // =========================================================================
    get valorInicialTotal() {
      return Number(this.emprestimo?.valor_inicial) || 35000;
    },

    get totalPagoConfirmado() {
      return this.parcelas
        .filter(p => p.status === 'pago')
        .reduce((acc, p) => acc + (Number(p.valor_pago) || 0), 0);
    },

    get totalAguardandoAceite() {
      return this.parcelas
        .filter(p => p.status === 'aguardando_aceite')
        .reduce((acc, p) => acc + (Number(p.valor_pago) || Number(p.valor_parcela) || 0), 0);
    },

    get saldoRestanteAtual() {
      return Math.max(0, this.valorInicialTotal - this.totalPagoConfirmado);
    },

    get percentualQuitado() {
      if (this.valorInicialTotal <= 0) return 0;
      const pct = (this.totalPagoConfirmado / this.valorInicialTotal) * 100;
      return Math.min(100, Math.round(pct * 10) / 10);
    },

    get parcelasPagasList() {
      return this.parcelas.filter(p => p.status === 'pago');
    },

    get parcelasAguardandoList() {
      return this.parcelas.filter(p => p.status === 'aguardando_aceite');
    },

    get parcelasRejeitadasList() {
      return this.parcelas.filter(p => p.status === 'rejeitado');
    },

    get proximaParcelaAPagar() {
      return (
        this.parcelas.find(p => p.status === 'rejeitado') ||
        this.parcelas.find(p => p.status === 'pendente') ||
        null
      );
    },

    get parcelasComSaldoCalculado() {
      let acumuladoPago = 0;
      return this.parcelas.map(p => {
        if (p.status === 'pago') {
          acumuladoPago += (Number(p.valor_pago) || 0);
        }
        const saldoApos = Math.max(0, this.valorInicialTotal - acumuladoPago);
        return {
          ...p,
          saldo_apos_parcela: saldoApos,
          esta_vencida: this.isParcelaVencida(p)
        };
      });
    },

    get parcelasFiltradas() {
      let lista = this.parcelasComSaldoCalculado;

      if (this.filtroParcelas === 'pendentes') {
        lista = lista.filter(p => p.status === 'pendente' || p.status === 'rejeitado');
      } else if (this.filtroParcelas === 'aguardando_aceite') {
        lista = lista.filter(p => p.status === 'aguardando_aceite');
      } else if (this.filtroParcelas === 'pagas') {
        lista = lista.filter(p => p.status === 'pago');
      }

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
      if (!p || p.status === 'pago' || p.status === 'aguardando_aceite') return false;
      if (!p.data_prevista) return false;
      const hoje = new Date();
      const hojeIso = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
      return String(p.data_prevista).slice(0, 10) < hojeIso;
    },

    // =========================================================================
    // CONVERSÃO DE COMPROVANTE (PDF OU IMAGEM -> JPG BASE64 DE ALTA RESOLUÇÃO)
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

        if (isPdf) {
          jpgBase64 = await this.converterPdfParaJpgBase64(file);
        } else if (isImg) {
          jpgBase64 = await this.converterImagemParaJpgBase64(file);
        } else {
          throw new Error('Formato não suportado. Envie um arquivo PDF ou imagem (JPG/PNG).');
        }

        if (!jpgBase64 || !jpgBase64.startsWith('data:image/jpeg;base64,')) {
          throw new Error('Não foi possível converter o comprovante para JPG.');
        }

        this.formPagamento.comprovante_base64 = jpgBase64;
        const tamanhoKb = Math.round((jpgBase64.length * 3) / 4 / 1024);
        this.mostrarToast(`✅ Comprovante pronto em JPG nítido (${tamanhoKb} KB)!`);
      } catch (err) {
        alert('Erro ao ler o comprovante: ' + err.message);
        this.formPagamento.comprovante_base64 = '';
        this.formPagamento.comprovante_nome_origem = '';
      } finally {
        this.convertendoArquivo = false;
        event.target.value = '';
      }
    },

    async converterPdfParaJpgBase64(file) {
      if (!window.pdfjsLib) {
        throw new Error('Leitor de PDF ainda carregando. Tente novamente em 2 segundos.');
      }

      if (!window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc =
          'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      }

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const totalPaginas = Math.min(pdf.numPages, 2); // Comprovantes bancários têm 1 ou 2 páginas

      const canvases = [];
      let larguraMax = 0;
      let alturaTotal = 0;

      for (let i = 1; i <= totalPaginas; i++) {
        const page = await pdf.getPage(i);
        // Escala 2.5 garante ~1500px de largura -> leitura perfeitamente nítida de códigos PIX, CPF, CNPJ e valores
        const vpBase = page.getViewport({ scale: 1.0 });
        const escalaIdeal = Math.min(2.8, Math.max(1.8, 1600 / vpBase.width));
        const viewport = page.getViewport({ scale: escalaIdeal });

        const c = document.createElement('canvas');
        c.width = Math.round(viewport.width);
        c.height = Math.round(viewport.height);
        const ctx = c.getContext('2d');

        // Fundo branco obrigatório para PDFs transparentes não ficarem pretos no JPG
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
            const maxDim = 1800; // Resolução alta para leitura perfeita sem estourar banco
            let w = img.width;
            let h = img.height;

            if (w > maxDim || h > maxDim) {
              if (w >= h) {
                h = Math.round((h * maxDim) / w);
                w = maxDim;
              } else {
                w = Math.round((w * maxDim) / h);
                h = maxDim;
              }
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
          img.onerror = () => reject(new Error('Imagem inválida ou corrompida.'));
          img.src = e.target.result;
        };
        reader.onerror = () => reject(new Error('Falha ao ler arquivo de imagem.'));
        reader.readAsDataURL(file);
      });
    },

    exportarCanvasJpgOtimizado(canvas) {
      // Começa com qualidade alta (0.88) e só reduz levemente se ultrapassar ~1.8 MB
      let qualidade = 0.88;
      let dataUrl = canvas.toDataURL('image/jpeg', qualidade);

      while (dataUrl.length > 2400000 && qualidade > 0.62) {
        qualidade -= 0.08;
        dataUrl = canvas.toDataURL('image/jpeg', qualidade);
      }
      return dataUrl;
    },

    // =========================================================================
    // FLUXO DO FILHO: INFORMAR PAGAMENTO E ENVIAR COMPROVANTE
    // =========================================================================
    abrirModalPagamento(parcela) {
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
      if (!this.parcelaEmPagamento) return;
      const valor = parseFloat(String(this.formPagamento.valor_pago).replace(',', '.'));

      if (isNaN(valor) || valor <= 0) {
        alert('Informe um valor pago válido.');
        return;
      }

      if (!this.formPagamento.comprovante_base64) {
        const confSemFoto = confirm('Você ainda não anexou o comprovante (PDF ou JPG). Deseja informar o pagamento mesmo sem comprovante?');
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
          observacao_pai: '' // Limpa recusa anterior se for reenvio
        };

        if (this.formPagamento.comprovante_base64) {
          payload.comprovante_base64 = this.formPagamento.comprovante_base64;
          payload.comprovante_nome_origem = this.formPagamento.comprovante_nome_origem || 'comprovante.jpg';
        }

        const res = await this.fetchDirectus(`/items/paguno_parcelas/${this.parcelaEmPagamento.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        });

        if (!res || !res.ok) {
          throw new Error('Erro ao enviar pagamento para o banco Directus.');
        }

        await this.carregarDadosCompletos();
        this.fecharModalPagamento();
        this.mostrarToast('✅ Pagamento informado! Aguardando o aceite do seu pai.', 3400);
      } catch (err) {
        alert('Erro ao enviar pagamento: ' + err.message);
      } finally {
        this.enviandoPagamento = false;
      }
    },

    // =========================================================================
    // FLUXO DO PAI (ACEITE / BAIXA / RECUSA) & CONSULTA/DOWNLOAD EM JPG
    // =========================================================================
    async abrirModalComprovante(parcela) {
      if (!parcela) return;
      this.parcelaVisualizando = { ...parcela };
      this.motivoRecusaPai = parcela.observacao_pai || '';
      this.modalComprovante = true;

      // Caso o Base64 não tenha sido carregado completo no cache, busca fresco do banco
      if (navigator.onLine && (!parcela.comprovante_base64 || parcela.comprovante_base64 === '[BASE64_NO_BANCO]')) {
        try {
          const res = await this.fetchDirectus(`/items/paguno_parcelas/${parcela.id}`);
          if (res && res.ok) {
            const d = await res.json();
            if (d?.data) {
              this.parcelaVisualizando = d.data;
            }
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
      if (!parcela) return;
      const conf = confirm(
        `Confirmar o recebimento de ${this.formatarMoeda(parcela.valor_pago || parcela.valor_parcela)} da Parcela #${parcela.numero_parcela} e dar baixa?`
      );
      if (!conf) return;

      this.processandoBaixa = true;
      try {
        const valorFinal = Number(parcela.valor_pago) > 0
          ? Number(parcela.valor_pago)
          : Number(parcela.valor_parcela);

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

        await this.carregarDadosCompletos();
        this.fecharModalComprovante();
        if ('vibrate' in navigator) navigator.vibrate([60, 40, 60]);
        this.mostrarToast(`✅ Parcela #${parcela.numero_parcela} baixada e abatida do saldo!`, 3400);
      } catch (err) {
        alert('Erro ao dar baixa: ' + err.message);
      } finally {
        this.processandoBaixa = false;
      }
    },

    async recusarComprovantePagamento(parcela) {
      if (!parcela) return;
      const motivo = (this.motivoRecusaPai || '').trim();
      if (!motivo) {
        alert('Escreva no campo de observação o motivo da recusa (ex: "Comprovante ilegível" ou "Valor diferente") para seu filho corrigir.');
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
            observacao_pai: 'Baixa estornada para revisão.'
          })
        });

        if (!res || !res.ok) throw new Error('Erro ao estornar parcela.');

        await this.carregarDadosCompletos();
        this.fecharModalComprovante();
        this.mostrarToast(`↩️ Parcela #${parcela.numero_parcela} reaberta.`);
      } catch (err) {
        alert('Erro ao reabrir: ' + err.message);
      } finally {
        this.processandoBaixa = false;
      }
    },

    // =========================================================================
    // DOWNLOAD DO COMPROVANTE SEMPRE EM JPG LEGÍVEL
    // =========================================================================
    obterSrcImagemComprovante(parcela) {
      const b64 = parcela?.comprovante_base64 || '';
      if (!b64 || b64 === '[BASE64_NO_BANCO]') return '';
      if (b64.startsWith('data:image/')) return b64;
      return `data:image/jpeg;base64,${b64}`;
    },

    baixarComprovanteJPG(parcela) {
      const src = this.obterSrcImagemComprovante(parcela);
      if (!src) {
        alert('Esta parcela não possui comprovante anexado.');
        return;
      }

      try {
        // Converte Base64 para Blob image/jpeg para garantir download perfeito no Android/iOS/Desktop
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
        this.mostrarToast(`📥 Comprovante da Parcela #${parcela.numero_parcela} baixado em JPG!`);
      } catch (err) {
        alert('Erro ao baixar JPG: ' + err.message);
      }
    },

    // =========================================================================
    // ADICIONAR PARCELA EXTRA / ADIANTAMENTO
    // =========================================================================
    abrirModalParcelaExtra() {
      const hoje = new Date();
      this.formExtra = {
        data_prevista: `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`,
        valor_parcela: '500.00',
        observacao_filho: 'Pagamento extra para abater saldo'
      };
      this.modalParcelaExtra = true;
    },

    async criarParcelaExtra() {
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

    // =========================================================================
    // FORMATADORES VISUAIS
    // =========================================================================
    formatarMoeda(val) {
      const num = Number(val) || 0;
      return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    },

    formatarDataBR(dataStr) {
      if (!dataStr) return '--/--/----';
      const limpa = String(dataStr).slice(0, 10);
      const partes = limpa.split('-');
      if (partes.length === 3) {
        return `${partes[2]}/${partes[1]}/${partes[0]}`;
      }
      return dataStr;
    },

    formatarDataHoraBR(isoStr) {
      if (!isoStr) return '--';
      try {
        return new Date(isoStr).toLocaleString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
      } catch (e) {
        return isoStr;
      }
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