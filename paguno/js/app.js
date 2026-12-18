/* ==========================================================================
   PagUno v2.4.0 - Núcleo Oficial Completo e Blindado
   Filho (Pagador): Sidnei Testa (stimagens@gmail.com)
   Pai (Recebedor / Baixa): José Osvaldo Testa (joseosvaldotesta@gmail.com)
   Arquivo: /paguno/js/app.js
   ========================================================================== */

function pagUnoApp() {
  return {
    // 1. CONFIGURAÇÃO DOS SERVIDORES
    DIRECTUS_URL: 'https://banco.studiotesta.com.br',
    N8N_PUSH_WEBHOOK_URL: 'https://n8n.studiotesta.com.br/webhook/paguno-push',
    VAPID_PUBLIC_KEY: 'BOd2EQ8LTe3KAgMX9lWwTlHTRzv1Iantw50Mw6pUnsNr3pcxl8iglUs-YlQEQLo4UbJk9oyXs_BxgyAe0TCqKME',
    ID_DIRECTUS_SIDNEI: '5273ea07-cae0-4ac2-86c5-dbafae7ca242',

    // 2. TEMA & NAVEGAÇÃO
    tema: localStorage.getItem('paguno_tema') || 'claro',
    abaAtiva: 'resumo', // 'resumo' | 'parcelas' | 'pendentes_pai' | 'config'
    filtroParcelas: 'todas', // 'todas' | 'pendentes' | 'aguardando_aceite' | 'pagas'
    termoBusca: '',

    // 3. AUTENTICAÇÃO GOOGLE & IDENTIFICAÇÃO ESTRITA
    carregandoInicial: true,
    usuarioLogado: false,
    usuarioId: localStorage.getItem('paguno_user_id') || null,
    usuarioNome: localStorage.getItem('paguno_user_name') || '',
    usuarioEmail: localStorage.getItem('paguno_user_email') || '',
    tokenAcesso: localStorage.getItem('paguno_token') || null,
    _ultimoRefreshSessaoMs: 0,
    intervaloKeepAlive: null,
    intervaloAutoRefresh: null,

    // 4. DADOS DO EMPRÉSTIMO E PARCELAS
    emprestimo: null,
    parcelas: [],
    carregandoDados: false,
    gerandoParcelasIniciais: false,
    salvandoConfig: false,

    formConfig: {
      titulo: 'Empréstimo Fiat Uno Drive 2018',
      valor_inicial: 35000.00,
      valor_parcela_padrao: 500.00,
      nome_filho: 'Sidnei Testa',
      email_filho: 'stimagens@gmail.com',
      nome_pai: 'José Osvaldo Testa',
      email_pai: 'joseosvaldotesta@gmail.com'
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

    // 6. MODAL DE VISUALIZAÇÃO / ACEITE / BAIXA (PAI)
    modalComprovante: false,
    parcelaVisualizando: null,
    motivoRecusaPai: '',
    processandoBaixa: false,

    // 7. MODAL DE PARCELA EXTRA / ADIANTAMENTO (FILHO)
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
    pushHabilitado: false,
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
      }, 300000);

      // Auto-refresh silencioso a cada 20 segundos
      this.intervaloAutoRefresh = setInterval(() => {
        if (document.visibilityState === 'visible' && navigator.onLine && this.usuarioLogado && !this.modalPagamento && !this.modalComprovante) {
          this.carregarDadosCompletos(true);
        }
      }, 20000);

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

      // 1. Sidnei Testa -> Filho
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

      // 2. José Osvaldo Testa -> Pai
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

      // 3. Fallback: Usuário autenticado com ID diferente do Sidnei -> Pai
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
    // EXCLUSIVO PAI: BAIXA COM DIAGNÓSTICO E TRATAMENTO DE ERROS
    // =========================================================================
    async aceitarBaixaPagamento(parcela) {
      if (!this.isPai) {
        alert('🔒 Acesso negado: Apenas o Pai (José Osvaldo) pode dar baixa nos pagamentos.');
        return;
      }

      if (!parcela) return;
      const conf = confirm(
        `Confirmar o recebimento de ${this.formatarMoeda(parcela.valor_pago || parcela.valor_parcela)} da Parcela #${parcela.numero_parcela} e abater do saldo devedor?`
      );
      if (!conf) return;

      this.processandoBaixa = true;
      try {
        const valorFinal = Number(parcela.valor_pago) > 0 ? Number(parcela.valor_pago) : Number(parcela.valor_parcela);
        const agora = new Date();

        const payload = {
          status: 'pago',
          valor_pago: Number(valorFinal.toFixed(2)),
          data_baixa_pai: agora.toISOString(),
          observacao_pai: (this.motivoRecusaPai || 'Recebido e baixado pelo Pai.').trim()
        };

        let res = await this.fetchDirectus(`/items/paguno_parcelas/${parcela.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        });

        // Fallback: se data_baixa_pai for tipo Date (AAAA-MM-DD) no banco
        if (res && res.status === 400) {
          payload.data_baixa_pai = agora.toISOString().slice(0, 10);
          res = await this.fetchDirectus(`/items/paguno_parcelas/${parcela.id}`, {
            method: 'PATCH',
            body: JSON.stringify(payload)
          });
        }

        if (!res || !res.ok) {
          let msgErro = `Código HTTP ${res?.status || 'desconhecido'}`;
          try {
            const errData = await res.json();
            if (errData?.errors?.[0]?.message) {
              msgErro = errData.errors[0].message;
            }
          } catch(e) {}

          if (res?.status === 403) {
            throw new Error(`Permissão Negada (403): Verifique se a Access Policy "paguno" no Directus está com Update liberado.`);
          } else if (res?.status === 401) {
            throw new Error(`Sessão Expirada (401): Saia do app e faça login com o Google novamente.`);
          } else {
            throw new Error(`Falha no banco: ${msgErro}`);
          }
        }

        // Dispara notificação push para o filho
        this.dispararPushViaN8N('pagamento_baixado', {
          numero_parcela: parcela.numero_parcela,
          valor: this.formatarMoeda(valorFinal),
          saldo_restante: this.formatarMoeda(Math.max(0, this.saldoRestanteAtual - valorFinal))
        });

        await this.carregarDadosCompletos();
        this.fecharModalComprovante();
        if ('vibrate' in navigator) navigator.vibrate([60, 40, 60]);
        this.mostrarToast(`✅ Parcela #${parcela.numero_parcela} baixada com sucesso no banco!`, 3400);
      } catch (err) {
        alert('⚠️ ATENÇÃO:\n\n' + err.message);
      } finally {
        this.processandoBaixa = false;
      }
    },

    async recusarComprovantePagamento(parcela) {
      if (!this.isPai) {
        alert('🔒 Acesso negado: Apenas o Pai pode recusar comprovantes.');
        return;
      }

      if (!parcela) return;
      const motivo = (this.motivoRecusaPai || '').trim();
      if (!motivo) {
        alert('Escreva o motivo da recusa para o Sidnei corrigir.');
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

        if (!res || !res.ok) throw new Error('Falha ao recusar comprovante no banco.');

        await this.carregarDadosCompletos();
        this.fecharModalComprovante();
        this.mostrarToast(`⚠️ Parcela #${parcela.numero_parcela} devolvida para reenvio.`);
      } catch (err) {
        alert('Erro: ' + err.message);
      } finally {
        this.processandoBaixa = false;
      }
    },

    async reabrirParcelaParaPendente(parcela) {
      if (!this.isPai) return;
      if (!confirm(`Deseja estornar a baixa da Parcela #${parcela.numero_parcela}?`)) return;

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

        if (!res || !res.ok) throw new Error('Erro ao estornar parcela no banco.');

        await this.carregarDadosCompletos();
        this.fecharModalComprovante();
        this.mostrarToast(`↩️ Parcela #${parcela.numero_parcela} reaberta.`);
      } catch (err) {
        alert('Erro: ' + err.message);
      } finally {
        this.processandoBaixa = false;
      }
    },

    // =========================================================================
    // EXCLUSIVO FILHO: INFORMAR PAGAMENTO E PARCELA EXTRA
    // =========================================================================
    abrirModalPagamento(parcela) {
      if (!this.isFilho || !parcela) return;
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
      if (!this.isFilho || !this.parcelaEmPagamento) return;
      const valor = parseFloat(String(this.formPagamento.valor_pago).replace(',', '.'));

      if (isNaN(valor) || valor <= 0) {
        alert('Informe um valor pago válido.');
        return;
      }

      if (!this.formPagamento.comprovante_base64 && !confirm('Deseja enviar sem anexar comprovante?')) {
        return;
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

        if (!res || !res.ok) throw new Error('Erro ao salvar no banco Directus.');

        // Dispara push para o celular do pai
        this.dispararPushViaN8N('pagamento_enviado', {
          numero_parcela: this.parcelaEmPagamento.numero_parcela,
          valor: this.formatarMoeda(valor),
          saldo_restante: this.formatarMoeda(this.saldoRestanteAtual)
        });

        await this.carregarDadosCompletos();
        this.fecharModalPagamento();
        this.mostrarToast('✅ Pagamento enviado para o seu pai dar baixa!', 3400);
      } catch (err) {
        alert('Erro ao enviar: ' + err.message);
      } finally {
        this.enviandoPagamento = false;
      }
    },

    abrirModalParcelaExtra() {
      if (!this.isFilho) {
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
      if (!this.isFilho || !this.emprestimo) return;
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
        if (!res || !res.ok) throw new Error('Falha ao criar parcela extra no banco.');

        this.modalParcelaExtra = false;
        await this.carregarDadosCompletos();
        const nova = this.parcelas[this.parcelas.length - 1];
        if (nova) this.abrirModalPagamento(nova);
      } catch (err) {
        alert('Erro: ' + err.message);
      }
    },

    // =========================================================================
    // VISUALIZADOR & COMPROVANTES (PDF/IMAGEM -> BASE64 JPG)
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

    obterSrcImagemComprovante(parcela) {
      const b64 = parcela?.comprovante_base64 || '';
      if (!b64 || b64 === '[BASE64_NO_BANCO]') return '';
      if (b64.startsWith('data:image/')) return b64;
      return `data:image/jpeg;base64,${b64}`;
    },

    baixarComprovanteJPG(parcela) {
      const src = this.obterSrcImagemComprovante(parcela);
      if (!src) { alert('Comprovante indisponível.'); return; }
      try {
        const partes = src.split(',');
        const byteString = atob(partes[1]);
        const ia = new Uint8Array(byteString.length);
        for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
        const blobUrl = URL.createObjectURL(new Blob([ia], { type: 'image/jpeg' }));
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = `Comprovante_Parcela_${parcela.numero_parcela}.jpg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
      } catch (err) { alert('Erro ao baixar JPG: ' + err.message); }
    },

    async processarComprovanteUpload(event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      this.convertendoArquivo = true;
      this.formPagamento.comprovante_nome_origem = file.name || 'comprovante';
      try {
        const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        let jpgBase64 = '';
        if (isPdf) jpgBase64 = await this.converterPdfParaJpgBase64(file);
        else jpgBase64 = await this.converterImagemParaJpgBase64(file);

        this.formPagamento.comprovante_base64 = jpgBase64;
        this.mostrarToast(`✅ Comprovante pronto em JPG!`);
      } catch (err) {
        alert('Erro ao ler comprovante: ' + err.message);
      } finally {
        this.convertendoArquivo = false;
        event.target.value = '';
      }
    },

    async converterPdfParaJpgBase64(file) {
      if (!window.pdfjsLib) throw new Error('Biblioteca PDF indisponível.');
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      const page = await pdf.getPage(1);
      const vpBase = page.getViewport({ scale: 1.0 });
      const viewport = page.getViewport({ scale: Math.min(2.5, Math.max(1.5, 1400 / vpBase.width)) });

      const c = document.createElement('canvas');
      c.width = viewport.width;
      c.height = viewport.height;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      await page.render({ canvasContext: ctx, viewport }).promise;
      return c.toDataURL('image/jpeg', 0.85);
    },

    converterImagemParaJpgBase64(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            const maxDim = 1600;
            let w = img.width, h = img.height;
            if (w > maxDim || h > maxDim) {
              if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
              else { w = Math.round((w * maxDim) / h); h = maxDim; }
            }
            const canvas = document.createElement('canvas');
            canvas.width = w; canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL('image/jpeg', 0.85));
          };
          img.onerror = () => reject(new Error('Imagem inválida.'));
          img.src = e.target.result;
        };
        reader.readAsDataURL(file);
      });
    },

    // =========================================================================
    // CRIAÇÃO E CONFIGURAÇÃO DE SEGURANÇA DAS 70 PARCELAS
    // =========================================================================
    gerarCronograma70Parcelas(emprestimoId, valorTotal = 35000, valorParcela = 500) {
      const totalParcelas = Math.ceil(valorTotal / valorParcela);
      const lista = [];
      let ano = 2026;
      let mes = 11;
      let dia = 5;

      for (let num = 1; num <= totalParcelas; num++) {
        const mesStr = String(mes).padStart(2, '0');
        const diaStr = String(dia).padStart(2, '0');
        const dataIso = `${ano}-${mesStr}-${diaStr}`;

        const restanteTeorico = valorTotal - (num - 1) * valorParcela;
        const valParcelaAtual = restanteTeorico < valorParcela ? restanteTeorico : valorParcela;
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
          observacao_filho: jaPaga ? 'Quitada conforme planilha de controle inicial.' : '',
          observacao_pai: jaPaga ? 'Baixa confirmada.' : '',
          comprovante_base64: '',
          comprovante_nome_origem: ''
        });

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
      this.salvandoConfig = true;
      try {
        const payload = {
          titulo: (this.formConfig.titulo || 'Empréstimo Fiat Uno Drive 2018').trim(),
          valor_inicial: Number(this.formConfig.valor_inicial) || 35000,
          valor_parcela_padrao: Number(this.formConfig.valor_parcela_padrao) || 500,
          nome_filho: (this.formConfig.nome_filho || 'Sidnei Testa').trim(),
          email_filho: (this.formConfig.email_filho || 'stimagens@gmail.com').trim().toLowerCase(),
          nome_pai: (this.formConfig.nome_pai || 'José Osvaldo Testa').trim(),
          email_pai: (this.formConfig.email_pai || 'joseosvaldotesta@gmail.com').trim().toLowerCase()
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

        if (!res || !res.ok) throw new Error('Falha ao salvar contrato no Directus.');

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
        alert('Erro: ' + err.message);
      } finally {
        this.salvandoConfig = false;
      }
    },

    async inicializar70ParcelasNoBanco() {
      if (!this.emprestimo || !this.emprestimo.id) return;
      this.gerandoParcelasIniciais = true;
      try {
        const valorTotal = Number(this.emprestimo.valor_inicial) || 35000;
        const valorParcela = Number(this.emprestimo.valor_parcela_padrao) || 500;
        const todas = this.gerarCronograma70Parcelas(this.emprestimo.id, valorTotal, valorParcela);

        const tamanhoLote = 35;
        for (let i = 0; i < todas.length; i += tamanhoLote) {
          const lote = todas.slice(i, i + tamanhoLote);
          const res = await this.fetchDirectus('/items/paguno_parcelas', {
            method: 'POST',
            body: JSON.stringify(lote)
          });
          if (!res || !res.ok) throw new Error('Erro ao gravar parcelas no Directus.');
        }

        await this.carregarDadosCompletos();
        this.abaAtiva = 'resumo';
        this.mostrarToast('🎉 70 parcelas geradas! Parcelas #1, #2 e #3 já pagas!', 4000);
      } catch (err) {
        alert('Erro: ' + err.message);
      } finally {
        this.gerandoParcelasIniciais = false;
      }
    },

    // =========================================================================
    // GETTERS FINANCEIROS & SALDOS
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
      return String(p.data_prevista).slice(0, 10) < `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
    },

    // =========================================================================
    // COMUNICAÇÃO DIRECTUS & SESSÃO
    // =========================================================================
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
      try {
        const res = await fetch(`${this.DIRECTUS_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ mode: 'session' })
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.data?.access_token) {
            this.tokenAcesso = data.data.access_token;
            localStorage.setItem('paguno_token', this.tokenAcesso);
            return true;
          }
        }
      } catch (e) {}
      return false;
    },

    async manterSessaoViva(forcar = false) {
      if (!this.usuarioLogado || !navigator.onLine) return;
      const agora = Date.now();
      if (!forcar && (agora - this._ultimoRefreshSessaoMs < 300000)) return;
      this._ultimoRefreshSessaoMs = agora;
      await this.tentarRenovarTokenDirectus();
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
      } catch (e) {}
    },

    loginGoogle() {
      window.location.href = `${this.DIRECTUS_URL}/auth/login/google?redirect=${encodeURIComponent(window.location.origin + window.location.pathname)}`;
    },

    async verificarAutenticacao() {
      const hash = window.location.hash || '';
      const params = new URLSearchParams(window.location.search);
      let tokenUrl = params.get('access_token');
      if (!tokenUrl && hash.includes('access_token=')) {
        tokenUrl = new URLSearchParams(hash.replace(/^#/, '')).get('access_token');
      }

      if (tokenUrl) {
        this.tokenAcesso = tokenUrl;
        localStorage.setItem('paguno_token', tokenUrl);
        window.history.replaceState({}, document.title, window.location.pathname);
      }

      try {
        let res = await this.fetchDirectus('/users/me?fields=id,first_name,last_name,email');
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
      } catch (e) {}

      this.usuarioLogado = false;
    },

    async deslogar() {
      if (!confirm('Deseja sair da sua conta Google no PagUno?')) return;
      try {
        await fetch(`${this.DIRECTUS_URL}/auth/logout`, { method: 'POST', credentials: 'include' });
      } catch (e) {}
      localStorage.clear();
      window.location.reload();
    },

    // =========================================================================
    // PUSH NOTIFICATIONS
    // =========================================================================
    urlB64ToUint8Array(base64String) {
      const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
      const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
      const rawData = window.atob(base64);
      const output = new Uint8Array(rawData.length);
      for (let i = 0; i < rawData.length; ++i) output[i] = rawData.charCodeAt(i);
      return output;
    },

    async inicializarPushNotifications() {
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || Notification.permission !== 'granted') return;
      this.pushHabilitado = true;
      this.subscreverPushService();
    },

    async subscreverPushService() {
      try {
        const reg = await navigator.serviceWorker.ready;
        let sub = await reg.pushManager.getSubscription();
        if (!sub) {
          sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: this.urlB64ToUint8Array(this.VAPID_PUBLIC_KEY)
          });
        }
        if (sub && this.emprestimo?.id) {
          const subStr = JSON.stringify(sub);
          const campo = this.isPai ? 'push_sub_pai' : 'push_sub_filho';
          if (this.emprestimo[campo] !== subStr) {
            await this.fetchDirectus(`/items/paguno_emprestimos/${this.emprestimo.id}`, {
              method: 'PATCH',
              body: JSON.stringify({ [campo]: subStr })
            });
            this.emprestimo[campo] = subStr;
            this.salvarCacheLocal();
          }
        }
      } catch (e) {}
    },

    async dispararPushViaN8N(tipo, dados) {
      if (!navigator.onLine) return;
      try {
        await fetch(this.N8N_PUSH_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tipo,
            destinatario: tipo === 'pagamento_enviado' ? 'pai' : 'filho',
            numero_parcela: dados.numero_parcela,
            valor: dados.valor,
            saldo_restante: dados.saldo_restante
          })
        });
      } catch (e) {}
    },

    // =========================================================================
    // FORMATADORES VISUAIS & UTILITÁRIOS
    // =========================================================================
    formatarMoeda(val) {
      return (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    },
    formatarDataBR(dataStr) {
      if (!dataStr) return '--/--/----';
      const partes = String(dataStr).slice(0, 10).split('-');
      return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : dataStr;
    },
    formatarDataHoraBR(isoStr) {
      if (!isoStr) return '--';
      try {
        return new Date(isoStr).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      } catch (e) { return isoStr; }
    },
    getTextoStatus(p) {
      if (!p) return '';
      if (p.status === 'pago') return '✅ Pago / Baixado';
      if (p.status === 'aguardando_aceite') return '⏳ Aguardando Aceite do Pai';
      if (p.status === 'rejeitado') return '❌ Recusado (Reenviar)';
      if (this.isParcelaVencida(p)) return '⚠️ Pendente (Vencida)';
      return '📅 Pendente';
    },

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
      this.toastTimer = setTimeout(() => this.toastMensagem = '', duracao);
    },
    checarInstalacaoPWA() {
      this.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      this.isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
      this.isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    },
    async instalarPWA() {
      if (window.pwaDeferredPrompt) {
        window.pwaDeferredPrompt.prompt();
        window.pwaDeferredPrompt = null;
      } else {
        alert('Toque no menu (⋮) do navegador e selecione "Adicionar à tela inicial" ou "Instalar aplicativo"!');
      }
    }
  };
}