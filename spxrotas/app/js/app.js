/* ==========================================================================
   SPXrotas Pro v3.7.1 - Núcleo Mestre Reativo Oficial
   Padrão Claro (Dia / Sol / Guidão de Moto), Parser Inteligente em 3 Camadas,
   Sistema PNR Completo (2 Níveis de Voz + Apto/Bloco + '+' GPS + Histórico),
   Agrupamento Distinto de Mesma Parada SPX (Sem Baixa Conjunta),
   Total de Paradas + Barra de Progresso na Otimização,
   Baixa Instantânea Optimistic UI (Sem Travamento / Anti-Duplo-Toque),
   Bipador Ultra-Rápido 720p Sequencial, Nome Real da Rua via OSRM /nearest,
   Hub '+' no GPS 3D com Snapshot, Bloqueio Estrito de Vencidos,
   SyncQueue Prioritária Blindada (Timeout + Zero Bloqueio em Fila) &
   Normalização de Bairros com/sem Acento
   Arquivo: /spxrotas/app/js/app.js
   ========================================================================== */

function spxRotasApp() {
  return {
    // 1. ENDPOINTS E SERVIDORES OFICIAIS
    DIRECTUS_URL: 'https://banco.studiotesta.com.br',
    N8N_WEBHOOK_URL: 'https://n8n.studiotesta.com.br/webhook/importar-shopee',
    OSRM_ROUTER_URL: 'https://rotas.studiotesta.com.br',

    // 2. TEMA, MODOS E PREFERÊNCIAS (PADRÃO CLARO / DIA PARA SOL FORTE E MOTO)
    tema: localStorage.getItem('spxrotas_tema') || 'claro',
    modo: 'carregamento', // 'carregamento' | 'rua' | 'mapa' | 'historico' | 'navegacao' | 'bipador'
    appNavegacaoEscolhido: localStorage.getItem('spxrotas_nav_app') || 'spxrotas',

    // 3. ESTADOS DE INTERFACE E MODAIS
    menuAberto: false,
    buscaAberta: false,
    termoBusca: '',
    modalImportar: false,
    modalResumoImportacao: false,
    modalResumoBipagem: false,
    resumoBipagemDados: null,
    modalAssinatura: false,
    modalCadastroObrigatorio: false,
    modalRelatorio: false,
    modalVolumoso: false,
    modalMoverPosicao: false,
    modalConfirmarPingo: false,
    modalGpsLivre: false,
    modalAcoesGPS: false,
    modalMaoUnica: false,
    modalAdicionarRadar: false,
    modalReportarPNR: false,
    novoRadarTipo: 'fixo',
    salvandoAcaoGPS: false,
    acaoGPSCoordSnapshot: null,
    dadosRelatorio: null,

    // Barra de Progresso na Otimização da Rota
    progressoOtimizacao: 0,
    textoProgressoOtimizacao: '',
    _timerProgressoOtimizacao: null,

    // Trava Anti-Duplo-Toque & Cache Debounced (Fim dos Travamentos)
    _ultimoClickBaixaMs: 0,
    _processandoBaixa: false,
    _cacheSaveTimer: null,
    _syncAuxBipTimer: null,

    // Sistema de Alertas PNR (Pedido Não Recebido)
    listaPnrs: [],
    pnrAlvoDados: null,
    pnrComplementoInput: '',
    pnrMotivoSelecionado: 'Recebeu e alegou PNR na Shopee',
    alertaPnrProximidadeFalado: false,

    // Controle da Trava do Botão Voltar (Android) & Keep-Alive de Sessão
    _travaVoltarInstalada: false,
    _ultimoRefreshSessaoMs: 0,
    _ultimoSyncVisibilityMs: 0,
    intervaloKeepAliveSessao: null,

    // Dados da Pinagem Inteligente (> 450m até 4 km)
    pingoPendenteDados: null,

    // Dados do GPS Livre (Modo Waze / Volta para Casa)
    inputDestinoLivre: '',
    sugestoesDestinoLivre: [],
    buscandoSugestoesLivre: false,
    coordDestinoLivreSalva: null,

    // Swipe Lateral na Aba Rua (#1 <-> #2 <-> #3)
    ruaSwipeInicioX: 0,
    ruaSwipeInicioY: 0,
    ruaSwipeDeltaX: 0,
    ruaSwipeAtivo: false,

    // Toast Flutuante Não-Bloqueante
    toastMensagem: '',
    toastTimer: null,

    // Controle de Reordenação Fluida (Segurar & Arrastar + Pulo Direto)
    cardArrastandoId: null,
    cardAlvoId: null,
    cardAlvoPosicao: null, // 'acima' | 'abaixo'
    longPressTimer: null,
    touchInicioX: 0,
    touchInicioY: 0,
    ultimoClientY: 0,
    bloqueioClickPosDrag: false,
    autoScrollInterval: null,
    pacoteMovendoPosicao: null,
    novaPosicaoInput: '',
    _boundMoverToque: null,
    _boundFinalizarToque: null,

    // Módulo de Objetos Volumosos (Notas & Alocação no Veículo)
    pacoteEditandoVolumoso: null,
    notaVolumosoLocal: 'Banco Traseiro',
    notaVolumosoTipo: 'Caixa Full',
    notaVolumosoTexto: '',

    // Configurações Salvas no Cache do Celular
    configVeiculo: JSON.parse(localStorage.getItem('spxrotas_config_veiculo') || '{"tipoCombustivel":"Gasolina","consumoKmL":10.0,"precoLitro":5.89}'),
    contatoEmergencia: localStorage.getItem('spxrotas_contato_emergencia') || '',

    // Partida e Chegada com Auto-Complete Inteligente e Fixação de Número
    inputPartidaModal: localStorage.getItem('spxrotas_partida_padrao') || '',
    inputChegadaModal: localStorage.getItem('spxrotas_chegada_padrao') || '',
    sugestoesPartida: [],
    buscandoSugestoesPartida: false,
    sugestoesChegada: [],
    buscandoSugestoesChegada: false,
    resumoPartidaTexto: '',
    resumoChegadaTexto: '',

    // Formulários e Estados de Pagamento
    inputNome: '',
    inputEmail: '',
    inputTelefone: '',
    erroCadastroObrigatorio: '',
    planoEscolhido: 'semanal',
    carregandoPix: false,
    salvandoPerfil: false,
    codigoPixGerado: '',
    qrCodeBase64: '',
    intervaloPollingPagamento: null,
    dataExpAntesDoPix: 0,

    // 4. DADOS DA CARGA E ROTA
    nomeArquivo: '',
    codigoATExtraido: null,
    msgErro: null,
    carregandoProcesso: false,
    pacotesExtraidos: [],
    entregas: [],
    rotasHistorico: [],
    rotaAtivaId: localStorage.getItem('spxrotas_rota_ativa_id') || null,
    entregaSelecionadaId: null,
    coordPartidaSalva: JSON.parse(localStorage.getItem('spxrotas_coord_partida') || 'null'),
    coordChegadaSalva: JSON.parse(localStorage.getItem('spxrotas_coord_chegada') || 'null'),
    rotaGeometria: localStorage.getItem('spxrotas_rota_geometria') || null,

    // 5. CAIXA-PRETA DE TELEMETRIA REAL + GPS AO VIVO DA FROTA
    telemetria: {
      inicioTimestamp: null,
      fimTimestamp: null,
      odometroMetros: 0,
      tempoTotalMs: 0,
      tempoDeslocamentoMs: 0,
      tempoAtendimentoMs: 0,
      momentoChegadaUltimaParada: null,
      momentoSaidaUltimaParada: null,
      gps_ao_vivo: null,
      conferidos_ids: [],
      volumosos: {}
    },
    _ultimoTickMovimentoMs: null,
    _ultimoSyncTelemetriaBancoMs: 0,
    _ultimoPingGpsSilenciosoMs: 0,
    intervaloGpsAoVivo: null,

    // 6. ARQUITETURA OFFLINE-FIRST & FILA DE SINCRONIZAÇÃO (SYNCQUEUE)
    estaOnline: navigator.onLine,
    syncQueue: JSON.parse(localStorage.getItem('spxrotas_sync_queue') || '[]'),
    processandoSync: false,
    _syncReexecutar: false,
    _ultimoAvisoSyncErroMs: 0,
    intervaloSyncOffline: null,

    // 7. CONFERÊNCIA ANTI-PACOTE TROCADO (LISTA DE IDS BIPADOS)
    idsConferidos: new Set(),

    // Mapa Leaflet 2D
    mapaLeaflet: null,
    grupoMarcadores: null,
    linhaTrajeto: null,

    // 8. NAVEGADOR 3D NATIVO (WAZE MAPLIBRE GL COM ECONOMIA DE BATERIA)
    entregaNavegacao: null,
    mapaNavGL: null,
    marcadorCarroGL: null,
    marcadorDestinoGL: null,
    marcadoresRadaresGL: [],
    _ultimoRadaresRenderLat: null,
    _ultimoRadaresRenderLng: null,
    _ultimaCamLat: null,
    _ultimaCamLng: null,
    _ultimaCamBearing: null,
    _ultimaRuaRealLat: null,
    _ultimaRuaRealLng: null,
    _ultimoRuaRealTs: 0,
    _buscandoRuaReal: false,
    watchPositionId: null,
    instrucaoAtual: 'Calculando melhor trajeto...',
    distanciaProximaManobra: '',
    nomeProximaRua: '',
    nomeRuaAtualCarro: '',
    nomeRuaPisoAtual: '',
    subInstrucaoEmSeguida: '',
    iconeManobraNav: '⬆️',
    velocidadeGPS: 0,
    passosRota: [],
    passoAtualIndex: 0,
    headingAtual: 0,
    ultimoHeadingEmMovimento: null,
    minSpeedKmhNav: 2.5,
    ultimaLatCarro: null,
    ultimaLngCarro: null,
    mapaArrastadoPeloUsuario: false,
    timeoutRecentralizar: null,
    vozHabilitada: true,
    chegadaAnunciada: false,
    alertaRetornoFalado: false,
    coordenadasRotaAtual: [],
    recalculandoRota: false,
    contadorForaDaRota: 0,
    ultimoRecalculoTimestamp: 0,
    _ultPosOffRoadRecalc: null,

    // 9. MOTOR DE RADARES NACIONAL AUDITADO COM CACHE LOCAL
    listaRadares: [],
    radarProximoAlerta: null,
    distanciaRadarTexto: '',
    radarExcessoVelocidade: false,
    radarVozAnunciadaId: null,
    audioContextBipe: null,
    intervaloBipeExcesso: null,

    // 10. WAKE LOCK API (TELA 100% ACESA AUTOMÁTICA)
    wakeLockSentinel: null,
    wakeLockAtivo: false,

    // 11. BIPADOR DE SACOLAS COM VOZ (SEQUENCIAL 720p + LIMITE 20-30CM)
    streamCameraBipador: null,
    cameraFacingMode: 'environment',
    lanternaAtiva: false,
    _scanBipadorAtivo: false,
    _timerBipadorLoop: null,
    statusTextoBipador: '🎯 Enquadre a etiqueta (20-30cm)',
    ultimoPacoteBipado: null,
    detectorCodigoBarras: null,
    ultimoCodigoLido: '',
    timestampUltimoBip: 0,

    // 12. USUÁRIO E SAAS
    usuarioLogado: false,
    usuarioEmail: '',
    usuarioNome: '',
    tokenAcesso: localStorage.getItem('directus_token') || null,
    usuarioId: localStorage.getItem('directus_user_id') || null,
    planoAtivo: 'gratuito',
    dataExpiracao: null,
    trialIniciado: false,
    diasRestantesTrial: 7,
    statusAssinatura: 'trial',
    assinaturaValida: true,

    // 13. TUTORIAL & PWA
    tutorialAberto: false,
    passoTutorial: 1,
    mostrarPopupInstalar: false,
    temPromptInstalacao: false,
    isStandalone: false,
    isIOS: false,
    isMobile: false,

    // =========================================================================
    // NORMALIZAÇÃO E PARSER INTELIGENTE EM 3 CAMADAS (RUA + NÚMERO EXATO)
    // =========================================================================
    normalizarTextoBasico(txt) {
      return String(txt || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    },

    normalizarLogradouro(ruaRaw) {
      let s = this.normalizarTextoBasico(ruaRaw);
      if (!s) return '';
      return s
        .replace(/^r\.?\s+/, 'rua ')
        .replace(/^av\.?\s+/, 'avenida ')
        .replace(/^est\.?\s+/, 'estrada ')
        .replace(/^rod\.?\s+/, 'rodovia ')
        .replace(/^al\.?\s+/, 'alameda ')
        .replace(/^trav\.?\s+|^tv\.?\s+/, 'travessa ')
        .replace(/\bdr\.?\s+/g, 'doutor ')
        .replace(/\bprof\.?\s+/g, 'professor ')
        .replace(/\bpres\.?\s+/g, 'presidente ')
        .replace(/\beng\.?\s+/g, 'engenheiro ')
        .replace(/\bsta\.?\s+/g, 'santa ')
        .replace(/\bsto\.?\s+/g, 'santo ')
        .replace(/[^\w\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    },

    ehRadicalRuaNumerada(baseNorm) {
      if (!baseNorm) return true;
      if (/^(?:(?:rua|avenida|travessa|viela|alameda|estrada|rodovia|passagem|via|beco|loteamento|linha|setor|quadra)\s+)?(?:projetada|particular|principal|lateral|central|marginal|nova|antiga|sem nome|proj|part|auxiliar|acesso|servidao)?$/i.test(baseNorm)) {
        return true;
      }
      if (/^(?:rua|avenida|travessa|viela|alameda|estrada|via|quadra|setor)\s+[a-z]$/i.test(baseNorm)) {
        return true;
      }
      return false;
    },

    obterRuasLimpasDaCarga(lista) {
      const setRuas = new Set();
      (lista || []).forEach(p => {
        const ruaParte = String(p?.endereco || '').split(',')[0] || '';
        const norm = this.normalizarLogradouro(ruaParte);
        if (norm && !/\d+\s*$/.test(norm)) {
          setRuas.add(norm);
        }
      });
      return setRuas;
    },

    extrairRuaENumero(item, ruasLimpasConhecidas = null) {
      if (!item) return { rua: '', numero: '', cidade: '', isSN: false };
      const end = String(item.endereco || '').trim();
      const partes = end.split(',');
      const ruaParte = (partes[0] || '').trim();
      const segNumRaw = (partes[1] || '').replace(/\b\d{5}-?\d{3}\b/g, '').trim();

      let ruaNorm = this.normalizarLogradouro(ruaParte);
      let numero = '';
      const isSN = /^\s*s\s*\/?\s*n\b/i.test(segNumRaw) || /\b(?:s\s*\/\s*n)\b/i.test(ruaParte);
      const regexComplemento = /^\s*(?:ap|apto|apartamento|casa|cs|bl|bloco|lote|lt|qd|quadra|sala|sl|loja|lj|fundos|fd|kit|kitnet|sob|sobreloja|torre|andar|cond|condominio|edf|edificio|ponto)\b/i;

      const matchTrailing = ruaNorm.match(/^(.*?)\s+(\d{1,5})\s*$/);
      if (matchTrailing && !isSN) {
        const baseSemNum = matchTrailing[1].trim();
        const numTrailing = matchTrailing[2];
        if (!this.ehRadicalRuaNumerada(baseSemNum)) {
          const temNaLista = ruasLimpasConhecidas && ruasLimpasConhecidas.has(baseSemNum);
          const segPareceComplemento = regexComplemento.test(segNumRaw);
          const semVirgula = partes.length === 1;
          const segSoDigitosComBaseLonga = (partes.length >= 2 && /^\d{1,5}$/.test(segNumRaw) && baseSemNum.split(' ').length >= 3 && temNaLista);

          if (semVirgula || segPareceComplemento || temNaLista || segSoDigitosComBaseLonga) {
            ruaNorm = baseSemNum;
            numero = numTrailing;
          }
        }
      }

      if (!numero && !isSN) {
        const m = segNumRaw.match(/(?:n[º°o.]*\s*)?(\d{1,5})\b/i);
        if (m) numero = m[1];
      }
      if (!numero && !isSN && item.numero && /^\d{1,5}$/.test(String(item.numero).trim())) {
        numero = String(item.numero).trim();
      }

      const cidade = this.normalizarTextoBasico(item.cidade || '');
      return { rua: ruaNorm, numero, cidade, isSN: isSN || (!numero) };
    },

    saoMesmoEnderecoExato(a, b, ruasLimpasConhecidas = null) {
      if (!a || !b) return false;
      const dicRuas = ruasLimpasConhecidas || this.obterRuasLimpasDaCarga(this.entregas);
      const infoA = this.extrairRuaENumero(a, dicRuas);
      const infoB = this.extrairRuaENumero(b, dicRuas);

      if (!infoA.rua || !infoB.rua) return false;
      if (infoA.cidade && infoB.cidade && infoA.cidade !== infoB.cidade) return false;
      if (infoA.rua !== infoB.rua) return false;

      if (!infoA.isSN && !infoB.isSN && infoA.numero && infoB.numero) {
        if (infoA.numero !== infoB.numero) return false;
        if (a.latitude && a.longitude && b.latitude && b.longitude) {
          const d = this.calcularDistancia(Number(a.latitude), Number(a.longitude), Number(b.latitude), Number(b.longitude));
          if (d > 500) return false;
        }
        return true;
      }

      const endA = this.normalizarTextoBasico(a.endereco);
      const endB = this.normalizarTextoBasico(b.endereco);
      if (endA === endB) return true;

      if (a.latitude && a.longitude && b.latitude && b.longitude) {
        const d = this.calcularDistancia(Number(a.latitude), Number(a.longitude), Number(b.latitude), Number(b.longitude));
        return d <= 25 && infoA.rua === infoB.rua;
      }
      return false;
    },

    // =========================================================================
    // TRAVA DO BOTÃO VOLTAR DO ANDROID (IMPEDE VOLTAR PARA DIRECTUS / GOOGLE)
    // =========================================================================
    garantirEstadoGuardaHistorico() {
      try {
        if (!window.history.state || !window.history.state.spxGuard) {
          window.history.pushState({ spxGuard: true }, '', window.location.pathname);
        }
      } catch (e) {}
    },

    instalarTravaBotaoVoltar() {
      if (this._travaVoltarInstalada) return;
      this._travaVoltarInstalada = true;

      this.garantirEstadoGuardaHistorico();

      const ativarNaInteracao = () => {
        this.garantirEstadoGuardaHistorico();
      };
      window.addEventListener('touchstart', ativarNaInteracao, { passive: true, once: true });
      window.addEventListener('pointerdown', ativarNaInteracao, { passive: true, once: true });

      window.addEventListener('popstate', () => {
        this.tratarBotaoVoltarAndroid();
      });
    },

    tratarBotaoVoltarAndroid() {
      try {
        window.history.pushState({ spxGuard: true }, '', window.location.pathname);
      } catch (e) {}

      if (this.buscaAberta) {
        this.buscaAberta = false;
        return;
      }
      if (this.menuAberto) {
        this.menuAberto = false;
        return;
      }
      if (this.modalReportarPNR) {
        this.fecharModalReportarPNR();
        return;
      }
      if (this.modalAdicionarRadar) {
        this.fecharModalAdicionarRadar();
        return;
      }
      if (this.modalMaoUnica) {
        this.fecharModalMaoUnica();
        return;
      }
      if (this.modalAcoesGPS) {
        this.fecharModalAcoesGPS();
        return;
      }
      if (this.modalResumoBipagem) {
        this.modalResumoBipagem = false;
        return;
      }
      if (this.modalConfirmarPingo) {
        this.fecharModalConfirmarPingo();
        return;
      }
      if (this.modalGpsLivre) {
        this.fecharModalGpsLivre();
        return;
      }
      if (this.modalMoverPosicao) {
        this.fecharModalMoverPosicao();
        return;
      }
      if (this.modalVolumoso) {
        this.fecharModalVolumoso();
        return;
      }
      if (this.modalRelatorio) {
        this.modalRelatorio = false;
        return;
      }
      if (this.modalResumoImportacao) {
        this.modalResumoImportacao = false;
        return;
      }
      if (this.modalImportar) {
        this.modalImportar = false;
        return;
      }
      if (this.modalAssinatura) {
        this.fecharModalAssinatura();
        return;
      }
      if (this.tutorialAberto) {
        this.concluirTutorial();
        return;
      }
      if (this.modo === 'navegacao') {
        this.pararNavegacao();
        return;
      }
      if (this.modo === 'bipador') {
        this.fecharBipadorVoz(false);
        return;
      }
      if (this.modo !== 'carregamento') {
        this.modo = 'carregamento';
        return;
      }

      if (this.usuarioLogado) {
        this.mostrarToast('🔒 Use o botão central (●) do celular para sair ou minimizar o app', 2400);
      }
    },

    // =========================================================================
    // SWIPE LATERAL NA ABA RUA (AMARELOS APÓS OS VERDES PARA REENTREGA)
    // =========================================================================
    get naoEntreguesOrdenados() {
      const rank = (e) => (e.status === 'ausente' ? 1 : 0);
      return [...this.naoEntregues].sort((a, b) => {
        const rA = rank(a);
        const rB = rank(b);
        if (rA !== rB) return rA - rB;
        return (Number(a.ordem_entrega) || 0) - (Number(b.ordem_entrega) || 0);
      });
    },

    get indiceEntregaAtualNaRua() {
      const lista = this.naoEntreguesOrdenados;
      if (!this.entregaAtual || lista.length === 0) return -1;
      return lista.findIndex(e => String(e.id) === String(this.entregaAtual.id));
    },

    navegarPacoteRua(direcao) {
      const lista = this.naoEntreguesOrdenados;
      if (!lista || lista.length <= 1) return;
      const idxAtual = this.indiceEntregaAtualNaRua;
      if (idxAtual === -1) return;

      const novoIdx = idxAtual + direcao;
      if (novoIdx < 0) {
        this.mostrarToast('Você já está no 1º pacote restante!', 1500);
        return;
      }
      if (novoIdx >= lista.length) {
        this.mostrarToast('Você já está no último pacote restante!', 1500);
        return;
      }

      this.entregaSelecionadaId = lista[novoIdx].id;
      if ('vibrate' in navigator) navigator.vibrate(25);
    },

    iniciarSwipeRua(event) {
      if (event.target && event.target.closest('button, a, input, select, textarea')) return;
      const t = event.touches && event.touches.length > 0 ? event.touches[0] : event;
      this.ruaSwipeInicioX = t.clientX;
      this.ruaSwipeInicioY = t.clientY;
      this.ruaSwipeDeltaX = 0;
      this.ruaSwipeAtivo = true;
    },

    moverSwipeRua(event) {
      if (!this.ruaSwipeAtivo) return;
      const t = event.touches && event.touches.length > 0 ? event.touches[0] : event;
      const dx = t.clientX - this.ruaSwipeInicioX;
      const dy = t.clientY - this.ruaSwipeInicioY;

      if (Math.abs(dx) > 15 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        this.ruaSwipeDeltaX = Math.max(-70, Math.min(70, dx * 0.45));
      } else if (Math.abs(dy) > 20 && Math.abs(dy) > Math.abs(dx)) {
        this.ruaSwipeAtivo = false;
        this.ruaSwipeDeltaX = 0;
      }
    },

    finalizarSwipeRua(event) {
      if (!this.ruaSwipeAtivo) {
        this.ruaSwipeDeltaX = 0;
        return;
      }
      const t = (event.changedTouches && event.changedTouches.length > 0) ? event.changedTouches[0] : event;
      const dx = t.clientX - this.ruaSwipeInicioX;
      const dy = t.clientY - this.ruaSwipeInicioY;
      this.ruaSwipeAtivo = false;
      this.ruaSwipeDeltaX = 0;

      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        if (dx < 0) {
          this.navegarPacoteRua(1);
        } else {
          this.navegarPacoteRua(-1);
        }
      }
    },

    // =========================================================================
    // TOAST NÃO-BLOQUEANTE & REORDENAÇÃO FLUIDA DE CARDS NA ABA SACOLAS
    // =========================================================================
    mostrarToast(msg, duracao = 2600) {
      this.toastMensagem = msg;
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.toastMensagem = '';
      }, duracao);
    },

    get podeReordenarSacolas() {
      if (!this.entregas || this.entregas.length < 2) return false;
      if (this.idsConferidos && this.idsConferidos.size > 0) return false;
      const jaIniciou = this.entregas.some(e =>
        e.status === 'conferido' ||
        e.status === 'entregue' ||
        e.status === 'ausente' ||
        e.status === 'recusado'
      );
      return !jaIniciou;
    },

    clicarCardSacola(item) {
      if (this.bloqueioClickPosDrag || this.cardArrastandoId !== null) return;
      this.irParaEntregaDireta(item);
    },

    iniciarToqueCard(event, item) {
      if (!item) return;
      if (event.target && event.target.closest('button, a, input, select, textarea, .js-no-drag')) {
        return;
      }

      const touch = event.touches && event.touches.length > 0 ? event.touches[0] : event;
      this.touchInicioX = touch.clientX;
      this.touchInicioY = touch.clientY;
      this.ultimoClientY = touch.clientY;

      if (this.longPressTimer) clearTimeout(this.longPressTimer);

      this.longPressTimer = setTimeout(() => {
        if (!this.podeReordenarSacolas) {
          if ('vibrate' in navigator) navigator.vibrate([40, 30, 40]);
          this.mostrarToast('🔒 Ordem travada: já existem pacotes bipados/marcados nesta rota.', 3200);
          return;
        }

        this.cardArrastandoId = item.id;
        this.cardAlvoId = null;
        this.cardAlvoPosicao = null;
        this.bloqueioClickPosDrag = true;

        if ('vibrate' in navigator) navigator.vibrate(55);
        this.mostrarToast(`↕️ Arraste o #${item.ordem_entrega} para a nova posição e solte`, 2400);

        this._boundMoverToque = (ev) => this.moverToqueCard(ev);
        this._boundFinalizarToque = () => this.finalizarToqueCard();

        window.addEventListener('touchmove', this._boundMoverToque, { passive: false });
        window.addEventListener('touchend', this._boundFinalizarToque);
        window.addEventListener('touchcancel', this._boundFinalizarToque);
        window.addEventListener('mousemove', this._boundMoverToque);
        window.addEventListener('mouseup', this._boundFinalizarToque);

        this.iniciarAutoScrollDrag();
      }, 380);
    },

    detectarAlvoPorCoordenadaY(clientY) {
      const cards = document.querySelectorAll('[data-sacola-card-id]');
      let alvoEncontrado = null;
      let posicaoEncontrada = null;

      for (const el of cards) {
        const rect = el.getBoundingClientRect();
        if (clientY >= rect.top && clientY <= rect.bottom) {
          const cid = el.getAttribute('data-sacola-card-id');
          if (String(cid) !== String(this.cardArrastandoId)) {
            alvoEncontrado = cid;
            posicaoEncontrada = (clientY < rect.top + rect.height / 2) ? 'acima' : 'abaixo';
          }
          break;
        }
      }

      if (alvoEncontrado !== null) {
        this.cardAlvoId = alvoEncontrado;
        this.cardAlvoPosicao = posicaoEncontrada;
      }
    },

    moverToqueCard(event) {
      const touch = event.touches && event.touches.length > 0 ? event.touches[0] : event;
      const clientX = touch.clientX;
      const clientY = touch.clientY;

      if (this.cardArrastandoId === null) {
        const deltaX = Math.abs(clientX - this.touchInicioX);
        const deltaY = Math.abs(clientY - this.touchInicioY);
        if (deltaX > 10 || deltaY > 10) {
          if (this.longPressTimer) {
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
          }
        }
        return;
      }

      if (event.cancelable) event.preventDefault();
      this.ultimoClientY = clientY;
      this.detectarAlvoPorCoordenadaY(clientY);
    },

    iniciarAutoScrollDrag() {
      this.pararAutoScrollDrag();
      this.autoScrollInterval = setInterval(() => {
        if (this.cardArrastandoId === null) {
          this.pararAutoScrollDrag();
          return;
        }

        const y = this.ultimoClientY;
        const zonaTopo = 205;
        const zonaBase = window.innerHeight - 95;

        if (y > 0 && y < zonaTopo) {
          const intensidade = Math.min(18, Math.max(5, Math.round((zonaTopo - y) / 7)));
          window.scrollBy(0, -intensidade);
          this.detectarAlvoPorCoordenadaY(y);
        } else if (y > zonaBase) {
          const intensidade = Math.min(18, Math.max(5, Math.round((y - zonaBase) / 5)));
          window.scrollBy(0, intensidade);
          this.detectarAlvoPorCoordenadaY(y);
        }
      }, 20);
    },

    pararAutoScrollDrag() {
      if (this.autoScrollInterval) {
        clearInterval(this.autoScrollInterval);
        this.autoScrollInterval = null;
      }
    },

    cancelarPreToqueCard() {
      if (this.cardArrastandoId === null && this.longPressTimer) {
        clearTimeout(this.longPressTimer);
        this.longPressTimer = null;
      }
    },

    finalizarToqueCard() {
      if (this.longPressTimer) {
        clearTimeout(this.longPressTimer);
        this.longPressTimer = null;
      }

      this.pararAutoScrollDrag();

      if (this._boundMoverToque) {
        window.removeEventListener('touchmove', this._boundMoverToque);
        window.removeEventListener('mousemove', this._boundMoverToque);
      }
      if (this._boundFinalizarToque) {
        window.removeEventListener('touchend', this._boundFinalizarToque);
        window.removeEventListener('touchcancel', this._boundFinalizarToque);
        window.removeEventListener('mouseup', this._boundFinalizarToque);
      }

      const idOrigem = this.cardArrastandoId;
      const idAlvo = this.cardAlvoId;
      const posicao = this.cardAlvoPosicao;

      this.cardArrastandoId = null;
      this.cardAlvoId = null;
      this.cardAlvoPosicao = null;

      if (idOrigem !== null && idAlvo !== null && String(idOrigem) !== String(idAlvo)) {
        this.reordenarEntregaPorAlvo(idOrigem, idAlvo, posicao);
      }

      if (this.bloqueioClickPosDrag) {
        setTimeout(() => {
          this.bloqueioClickPosDrag = false;
        }, 350);
      }
    },

    reordenarEntregaPorAlvo(idOrigem, idAlvo, posicao) {
      if (!this.podeReordenarSacolas) {
        this.mostrarToast('🔒 Reordenação bloqueada após início da bipagem.');
        return;
      }

      const lista = [...this.entregasOrdenadasParaSacola];
      const idxOrigem = lista.findIndex(e => String(e.id) === String(idOrigem));
      if (idxOrigem === -1) return;

      const [itemMovido] = lista.splice(idxOrigem, 1);
      let idxAlvo = lista.findIndex(e => String(e.id) === String(idAlvo));
      if (idxAlvo === -1) return;

      if (posicao === 'abaixo') idxAlvo += 1;
      lista.splice(idxAlvo, 0, itemMovido);

      this.aplicarNovaOrdemLista(lista, itemMovido);
    },

    abrirModalMoverPosicao(item) {
      if (!item) return;
      if (!this.podeReordenarSacolas) {
        if ('vibrate' in navigator) navigator.vibrate([40, 30, 40]);
        this.mostrarToast('🔒 Ordem travada: já existem pacotes bipados nesta rota.', 3200);
        return;
      }
      this.pacoteMovendoPosicao = item;
      this.novaPosicaoInput = String(item.ordem_entrega || 1);
      this.modalMoverPosicao = true;
    },

    fecharModalMoverPosicao() {
      this.modalMoverPosicao = false;
      this.pacoteMovendoPosicao = null;
      this.novaPosicaoInput = '';
    },

    confirmarMoverPosicao() {
      if (!this.pacoteMovendoPosicao || !this.podeReordenarSacolas) {
        this.fecharModalMoverPosicao();
        return;
      }

      const lista = [...this.entregasOrdenadasParaSacola];
      const total = lista.length;
      let posAlvo = parseInt(this.novaPosicaoInput, 10);

      if (isNaN(posAlvo) || posAlvo < 1) posAlvo = 1;
      if (posAlvo > total) posAlvo = total;

      const idxOrigem = lista.findIndex(e => String(e.id) === String(this.pacoteMovendoPosicao.id));
      if (idxOrigem === -1) {
        this.fecharModalMoverPosicao();
        return;
      }

      const [itemMovido] = lista.splice(idxOrigem, 1);
      lista.splice(posAlvo - 1, 0, itemMovido);

      this.aplicarNovaOrdemLista(lista, itemMovido);
      this.fecharModalMoverPosicao();
    },

    aplicarNovaOrdemLista(listaOrdenada, itemMovido) {
      const total = listaOrdenada.length;
      const alterados = [];

      listaOrdenada.forEach((p, idx) => {
        const novaOrdem = idx + 1;
        const novoCarregamento = (total - novaOrdem) + 1;
        if (Number(p.ordem_entrega) !== novaOrdem || Number(p.ordem_carregamento) !== novoCarregamento) {
          p.ordem_entrega = novaOrdem;
          p.ordem_carregamento = novoCarregamento;
          alterados.push({
            id: p.id,
            ordem_entrega: novaOrdem,
            ordem_carregamento: novoCarregamento
          });
        }
      });

      this.entregas = [...listaOrdenada];
      this.salvarCacheLocal();

      if (this.mapaLeaflet && this.grupoMarcadores) {
        this.desenharPinosERotaNoMapa();
      }

      if (alterados.length > 0) {
        alterados.forEach(alt => {
          this.enfileirarSincronizacao('PATCH', `/items/entregas/${alt.id}`, {
            ordem_entrega: alt.ordem_entrega,
            ordem_carregamento: alt.ordem_carregamento
          });
        });

        if ('vibrate' in navigator) navigator.vibrate([45, 30, 45]);
        if (itemMovido) {
          const novaSacola = Math.ceil(itemMovido.ordem_entrega / 10);
          this.mostrarToast(`✅ Canetão atualizado! Agora é #${itemMovido.ordem_entrega} (Sacola ${novaSacola})`, 3000);
        }
      }
    },

    // =========================================================================
    // AUTO-COMPLETE COM INTERPOLAÇÃO MÉTRICA DE NÚMERO (PADRÃO WAZE / UBER)
    // =========================================================================
    extrairNumeroDoTexto(texto) {
      if (!texto) return null;
      const match = texto.match(/,\s*(\d+)|\s+(\d+)\b/);
      if (match) return match[1] || match[2] || null;
      return null;
    },

    interpolarPontoNaViaPorNumero(coords, numeroAlvo) {
      if (!coords || coords.length < 2) return null;
      const num = parseInt(numeroAlvo);
      if (isNaN(num) || num <= 0) return { lat: coords[0][1], lon: coords[0][0] };

      let distAcumulada = 0;
      const distancias = [0];

      for (let i = 0; i < coords.length - 1; i++) {
        const d = this.calcularDistancia(coords[i][1], coords[i][0], coords[i + 1][1], coords[i + 1][0]);
        distAcumulada += d;
        distancias.push(distAcumulada);
      }

      if (distAcumulada === 0) return { lat: coords[0][1], lon: coords[0][0] };

      let dAlvo = Math.max(10, Math.min(num, distAcumulada - 5));

      for (let i = 0; i < distancias.length - 1; i++) {
        if (dAlvo >= distancias[i] && dAlvo <= distancias[i + 1]) {
          const segDist = distancias[i + 1] - distancias[i];
          const t = segDist > 0 ? (dAlvo - distancias[i]) / segDist : 0;
          const lon = coords[i][0] + t * (coords[i + 1][0] - coords[i][0]);
          const lat = coords[i][1] + t * (coords[i + 1][1] - coords[i][1]);
          return { lat, lon };
        }
      }

      const ultimo = coords[coords.length - 1];
      return { lat: ultimo[1], lon: ultimo[0] };
    },

    async buscarSugestoesEndereco(termo, tipo) {
      if (!termo || termo.trim().length < 3) {
        if (tipo === 'partida') this.sugestoesPartida = [];
        else if (tipo === 'chegada') this.sugestoesChegada = [];
        else if (tipo === 'livre') this.sugestoesDestinoLivre = [];
        return;
      }

      if (tipo === 'partida') this.buscandoSugestoesPartida = true;
      else if (tipo === 'chegada') this.buscandoSugestoesChegada = true;
      else if (tipo === 'livre') this.buscandoSugestoesLivre = true;

      const numeroDigitado = this.extrairNumeroDoTexto(termo);

      try {
        const qLimpa = encodeURIComponent(termo.trim());
        let resultados = [];

        try {
          const urlNom = `https://nominatim.openstreetmap.org/search?format=json&polygon_geojson=1&addressdetails=1&q=${qLimpa}&limit=5&countrycodes=br`;
          const resNom = await fetch(urlNom, { signal: AbortSignal.timeout(3500) });
          if (resNom.ok) {
            const dataN = await resNom.json();
            if (dataN && dataN.length > 0) {
              resultados = dataN.map((item, idx) => {
                const a = item.address || {};
                const nomeRua = a.road || a.pedestrian || a.street || item.display_name.split(',')[0].trim();
                const numReal = a.house_number || numeroDigitado || null;
                const bairro = a.suburb || a.neighbourhood || a.residential ? ` - ${a.suburb || a.neighbourhood || a.residential}` : '';
                const cidade = a.city || a.town || a.municipality || 'São Paulo';
                const estado = a.state ? ` - ${a.state}` : '';

                let latFinal = parseFloat(item.lat);
                let lonFinal = parseFloat(item.lon);

                if (numReal && item.geojson && item.geojson.coordinates) {
                  let coordsVia = [];
                  if (item.geojson.type === 'LineString') {
                    coordsVia = item.geojson.coordinates;
                  } else if (item.geojson.type === 'MultiLineString' && item.geojson.coordinates.length > 0) {
                    coordsVia = item.geojson.coordinates[0];
                  }

                  if (coordsVia.length >= 2) {
                    const pontoExato = this.interpolarPontoNaViaPorNumero(coordsVia, numReal);
                    if (pontoExato) {
                      latFinal = pontoExato.lat;
                      lonFinal = pontoExato.lon;
                    }
                  }
                }

                return {
                  id: `n_${idx}_${Date.now()}`,
                  principal: numReal ? `${nomeRua}, ${numReal}` : nomeRua,
                  numero: numReal,
                  secundario: `${bairro}${cidade ? ', ' + cidade : ''}${estado}`.replace(/^[\s,-]+/, ''),
                  latitude: latFinal,
                  longitude: lonFinal
                };
              });
            }
          }
        } catch (e) {}

        if (resultados.length === 0) {
          try {
            const resP = await fetch(`https://photon.komoot.io/api/?q=${qLimpa}&limit=5&lat=-24.16&lon=-46.78`, { signal: AbortSignal.timeout(3000) });
            if (resP.ok) {
              const dataP = await resP.json();
              if (dataP && dataP.features && dataP.features.length > 0) {
                resultados = dataP.features.map((f, idx) => {
                  const p = f.properties || {};
                  const coords = f.geometry?.coordinates || [0, 0];
                  const nomeRua = p.street || p.name || 'Endereço';
                  const numReal = p.housenumber || numeroDigitado || null;
                  const bairro = p.district || p.suburb ? ` - ${p.district || p.suburb}` : '';
                  const cidade = p.city ? `, ${p.city}` : '';
                  const estado = p.state ? ` - ${p.state}` : '';

                  return {
                    id: `p_${idx}_${Date.now()}`,
                    principal: numReal ? `${nomeRua}, ${numReal}` : nomeRua,
                    numero: numReal,
                    secundario: `${bairro}${cidade}${estado}`.replace(/^[\s,-]+/, ''),
                    latitude: coords[1],
                    longitude: coords[0]
                  };
                });
              }
            }
          } catch (e) {}
        }

        if (tipo === 'partida') this.sugestoesPartida = resultados;
        else if (tipo === 'chegada') this.sugestoesChegada = resultados;
        else if (tipo === 'livre') this.sugestoesDestinoLivre = resultados;
      } catch (err) {
        console.warn('Erro ao buscar sugestões:', err);
      } finally {
        if (tipo === 'partida') this.buscandoSugestoesPartida = false;
        else if (tipo === 'chegada') this.buscandoSugestoesChegada = false;
        else if (tipo === 'livre') this.buscandoSugestoesLivre = false;
      }
    },

    selecionarSugestaoEndereco(s, tipo) {
      if (!s) return;
      const endFormatado = s.secundario ? `${s.principal}, ${s.secundario}` : s.principal;

      if (tipo === 'partida') {
        this.inputPartidaModal = endFormatado;
        this.coordPartidaSalva = { latitude: s.latitude, longitude: s.longitude };
        this.sugestoesPartida = [];
        this.salvarPartidaChegadaLocal();
      } else if (tipo === 'chegada') {
        this.inputChegadaModal = endFormatado;
        this.coordChegadaSalva = { latitude: s.latitude, longitude: s.longitude };
        this.sugestoesChegada = [];
        this.salvarPartidaChegadaLocal();
      } else if (tipo === 'livre') {
        this.inputDestinoLivre = endFormatado;
        this.coordDestinoLivreSalva = { latitude: s.latitude, longitude: s.longitude };
        this.sugestoesDestinoLivre = [];
      }

      if ('vibrate' in navigator) navigator.vibrate(30);
    },

    copiarPartidaParaChegada() {
      this.inputChegadaModal = this.inputPartidaModal;
      if (this.coordPartidaSalva) {
        this.coordChegadaSalva = { ...this.coordPartidaSalva };
      }
      this.sugestoesChegada = [];
      this.salvarPartidaChegadaLocal();
      if ('vibrate' in navigator) navigator.vibrate(30);
    },

    // =========================================================================
    // GPS PÓS-ROTA (VOLTAR PARA CASA + MODO WAZE LIVRE + COPILOTO RADARES)
    // =========================================================================
    async navegarParaCasa() {
      if (!this.assinaturaValida) {
        this.modalAssinatura = true;
        this.mostrarToast('⚠️ Assinatura vencida! Renove seu plano via PIX para navegar.', 3500);
        return;
      }

      let coord = this.coordChegadaSalva;
      if ((!coord || !coord.latitude) && this.inputChegadaModal && this.inputChegadaModal.trim().length >= 3) {
        coord = await this.converterTextoParaCoord(this.inputChegadaModal);
        if (coord && coord.latitude) {
          this.coordChegadaSalva = coord;
          this.salvarPartidaChegadaLocal();
        }
      }

      if (!coord || !coord.latitude || !coord.longitude) {
        this.mostrarToast('🏠 Configure o endereço da sua casa para navegar!', 3000);
        this.abrirModalGpsLivre();
        return;
      }

      const destinoCasa = {
        id: 'gps_casa',
        is_gps_livre: true,
        is_sem_destino: false,
        ordem_entrega: '🏠',
        endereco: this.inputChegadaModal ? this.limparEnderecoVisual(this.inputChegadaModal) : 'Minha Casa (Retorno)',
        bairro: 'Volta para Casa',
        cidade: 'SPXrotas 3D',
        latitude: Number(coord.latitude),
        longitude: Number(coord.longitude),
        parada_shopee: null,
        codigo_rastreio: 'RETORNO-CASA'
      };

      this.dispararNavegacaoConfigurada(destinoCasa);
    },

    abrirModalGpsLivre() {
      if (!this.assinaturaValida) {
        this.modalAssinatura = true;
        return;
      }
      this.sugestoesDestinoLivre = [];
      this.inputDestinoLivre = '';
      this.coordDestinoLivreSalva = null;
      this.modalGpsLivre = true;
    },

    fecharModalGpsLivre() {
      this.modalGpsLivre = false;
      this.sugestoesDestinoLivre = [];
    },

    async iniciarGpsLivreComDestino() {
      if (!this.assinaturaValida) {
        this.fecharModalGpsLivre();
        this.modalAssinatura = true;
        return;
      }
      if (!this.inputDestinoLivre || this.inputDestinoLivre.trim().length < 3) {
        alert('Digite o endereço de destino ou toque em "Modo Radar Livre".');
        return;
      }

      let coord = this.coordDestinoLivreSalva;
      if (!coord || !coord.latitude) {
        coord = await this.converterTextoParaCoord(this.inputDestinoLivre);
      }

      if (!coord || !coord.latitude || !coord.longitude) {
        alert('Não foi possível localizar esse endereço. Selecione uma sugestão da lista.');
        return;
      }

      const destinoLivre = {
        id: 'gps_livre',
        is_gps_livre: true,
        is_sem_destino: false,
        ordem_entrega: '🧭',
        endereco: this.limparEnderecoVisual(this.inputDestinoLivre),
        bairro: 'Navegação Livre',
        cidade: 'SPXrotas 3D',
        latitude: Number(coord.latitude),
        longitude: Number(coord.longitude),
        parada_shopee: null,
        codigo_rastreio: 'GPS-LIVRE'
      };

      this.fecharModalGpsLivre();
      this.dispararNavegacaoConfigurada(destinoLivre);
    },

    iniciarModoRadarLivre() {
      if (!this.assinaturaValida) {
        this.fecharModalGpsLivre();
        this.modalAssinatura = true;
        this.mostrarToast('⚠️ Assinatura vencida! Renove seu plano via PIX para usar o GPS.', 3500);
        return;
      }
      this.fecharModalGpsLivre();

      const copiloto = {
        id: 'gps_radar_livre',
        is_gps_livre: true,
        is_sem_destino: true,
        ordem_entrega: '📡',
        endereco: 'Modo Copiloto • 40 Mil Radares',
        bairro: 'Monitoramento na Pista',
        cidade: 'SPXrotas 3D',
        latitude: this.ultimaLatCarro || -24.1667,
        longitude: this.ultimaLngCarro || -46.7800,
        parada_shopee: null,
        codigo_rastreio: 'RADAR-LIVRE'
      };

      this.iniciarNavegacaoNativa(copiloto);
    },

    // =========================================================================
    // MÓDULO DE OBJETOS VOLUMOSOS (NOTAS & ALOCAÇÃO NO CARRO COM VOZ)
    // =========================================================================
    abrirModalVolumoso(item) {
      if (!item) return;
      this.pacoteEditandoVolumoso = item;
      this.notaVolumosoLocal = item.nota_local || 'Banco Traseiro';
      this.notaVolumosoTipo = item.nota_tipo || 'Caixa Full';
      this.notaVolumosoTexto = item.nota_volumoso || '';
      this.modalVolumoso = true;
    },

    fecharModalVolumoso() {
      this.modalVolumoso = false;
      this.pacoteEditandoVolumoso = null;
    },

    selecionarTagLocal(tag) {
      this.notaVolumosoLocal = tag;
      if ('vibrate' in navigator) navigator.vibrate(25);
    },

    selecionarTagTipo(tag) {
      this.notaVolumosoTipo = tag;
      if ('vibrate' in navigator) navigator.vibrate(25);
    },

    salvarNotaVolumoso() {
      if (!this.pacoteEditandoVolumoso) return;

      const p = this.pacoteEditandoVolumoso;
      p.is_volumoso = true;
      p.nota_local = this.notaVolumosoLocal;
      p.nota_tipo = this.notaVolumosoTipo;
      p.nota_volumoso = (this.notaVolumosoTexto || '').trim();

      const idx = this.entregas.findIndex(e => e.id === p.id);
      if (idx !== -1) {
        this.entregas[idx].is_volumoso = true;
        this.entregas[idx].nota_local = p.nota_local;
        this.entregas[idx].nota_tipo = p.nota_tipo;
        this.entregas[idx].nota_volumoso = p.nota_volumoso;
      }

      this.salvarCacheLocalAgendado();
      this.sincronizarEstadoAuxiliarRota(true);

      const fala = `Volumoso anotado! Guardado em: ${p.nota_local}!`;
      this.falarTexto(fala);
      if ('vibrate' in navigator) navigator.vibrate([60, 40, 60]);

      this.fecharModalVolumoso();
    },

    removerNotaVolumoso(p) {
      if (!p) return;
      p.is_volumoso = false;
      p.nota_local = null;
      p.nota_tipo = null;
      p.nota_volumoso = null;

      const idx = this.entregas.findIndex(e => e.id === p.id);
      if (idx !== -1) {
        this.entregas[idx].is_volumoso = false;
        delete this.entregas[idx].nota_local;
        delete this.entregas[idx].nota_tipo;
        delete this.entregas[idx].nota_volumoso;
      }

      this.salvarCacheLocalAgendado();
      this.sincronizarEstadoAuxiliarRota(true);
      this.fecharModalVolumoso();
      if ('vibrate' in navigator) navigator.vibrate(40);
    },

    // =========================================================================
    // CONFERÊNCIA ANTI-PACOTE TROCADO (LARANJA ➔ VERDE VIVO NO APP E NO BANCO)
    // =========================================================================
    carregarConferidosLocal() {
      if (!this.rotaAtivaId) return;
      const salvos = localStorage.getItem(`spxrotas_conferidos_${this.rotaAtivaId}`);
      if (salvos) {
        try {
          this.idsConferidos = new Set(JSON.parse(salvos));
        } catch (e) {
          this.idsConferidos = new Set();
        }
      } else {
        this.idsConferidos = new Set();
      }
    },

    salvarConferidosLocal() {
      if (!this.rotaAtivaId) return;
      localStorage.setItem(`spxrotas_conferidos_${this.rotaAtivaId}`, JSON.stringify(Array.from(this.idsConferidos)));
    },

    isPacoteConferido(item) {
      if (!item) return false;
      return item.status === 'conferido' || this.idsConferidos.has(item.id) || item.status === 'entregue' || item.status === 'ausente';
    },

    marcarComoConferidoManual(item) {
      if (!item) return;
      this.idsConferidos.add(item.id);
      this.salvarConferidosLocal();

      if (item.status === 'pendente' || !item.status) {
        this.atualizarStatus(item.id, 'conferido');
      } else {
        this.salvarCacheLocalAgendado();
      }

      this.sincronizarEstadoAuxiliarRota(true);
      if ('vibrate' in navigator) navigator.vibrate(50);
    },

    get pacotesAguardandoBipagem() {
      return this.entregas.filter(e =>
        e.status !== 'entregue' &&
        e.status !== 'ausente' &&
        e.status !== 'conferido' &&
        !this.idsConferidos.has(e.id)
      );
    },

    // =========================================================================
    // CAIXA-PRETA DE TELEMETRIA REAL + GPS AO VIVO + ESPELHO ENTRE CELULARES
    // =========================================================================
    carregarTelemetriaLocal() {
      if (!this.rotaAtivaId) return;
      const salva = localStorage.getItem(`spxrotas_telemetria_${this.rotaAtivaId}`);
      if (salva) {
        try {
          this.telemetria = { ...this.telemetria, ...JSON.parse(salva) };
        } catch (e) {}
      }
    },

    salvarTelemetriaLocal() {
      if (!this.rotaAtivaId) return;
      localStorage.setItem(`spxrotas_telemetria_${this.rotaAtivaId}`, JSON.stringify(this.telemetria));
    },

    sincronizarEstadoAuxiliarRota(forcar = false) {
      if (!this.rotaAtivaId) return;
      this.telemetria.conferidos_ids = Array.from(this.idsConferidos);
      const vols = {};
      (this.entregas || []).forEach(e => {
        if (e.is_volumoso) {
          vols[String(e.id)] = {
            is_volumoso: true,
            nota_local: e.nota_local || '',
            nota_tipo: e.nota_tipo || '',
            nota_volumoso: e.nota_volumoso || ''
          };
        }
      });
      this.telemetria.volumosos = vols;
      this.salvarTelemetriaLocal();
      this.sincronizarTelemetriaRotaBanco(forcar);
    },

    salvarAuditoriaEntregaLocal(rotaId, entregaId, dados) {
      if (!rotaId || !entregaId) return;
      const chave = `spxrotas_auditoria_${rotaId}`;
      let mapa = {};
      try {
        mapa = JSON.parse(localStorage.getItem(chave) || '{}');
      } catch (e) { mapa = {}; }
      mapa[String(entregaId)] = { ...(mapa[String(entregaId)] || {}), ...dados };
      localStorage.setItem(chave, JSON.stringify(mapa));
    },

    atualizarPosicaoAoVivoTelemetria(lat, lng, velocidade = 0, heading = 0, forcarSync = false) {
      if (!this.rotaAtivaId || !lat || !lng) return;
      this.telemetria.gps_ao_vivo = {
        lat: Number(lat),
        lng: Number(lng),
        velocidade: Number(velocidade) || 0,
        heading: Math.round(Number(heading) || 0),
        modo: this.modo || 'rua',
        atualizado_em: new Date().toISOString()
      };
      this.salvarTelemetriaLocal();
      this.sincronizarTelemetriaRotaBanco(forcarSync);
    },

    capturarPosicaoAoVivoSilenciosa(forcarSync = false) {
      if (!this.usuarioLogado || !this.rotaAtivaId || !navigator.geolocation || !navigator.onLine) return;
      const agora = Date.now();
      if (!forcarSync && (agora - this._ultimoPingGpsSilenciosoMs < 35000)) return;
      this._ultimoPingGpsSilenciosoMs = agora;

      try {
        navigator.geolocation.getCurrentPosition((pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const vel = pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 0;
          const hdg = (pos.coords.heading !== null && !isNaN(pos.coords.heading)) ? pos.coords.heading : 0;
          this.ultimaLatCarro = lat;
          this.ultimaLngCarro = lng;
          this.atualizarPosicaoAoVivoTelemetria(lat, lng, vel, hdg, forcarSync);
        }, () => {}, { enableHighAccuracy: true, maximumAge: 15000, timeout: 4000 });
      } catch (e) {}
    },

    sincronizarTelemetriaRotaBanco(forcar = false) {
      if (!this.rotaAtivaId) return;
      const agora = Date.now();
      if (!forcar && (agora - this._ultimoSyncTelemetriaBancoMs < 15000)) return;
      this._ultimoSyncTelemetriaBancoMs = agora;

      const payloadRota = { telemetria: { ...this.telemetria } };
      this.enfileirarSincronizacao('PATCH', `/items/rotas/${this.rotaAtivaId}`, payloadRota);
    },

    iniciarTelemetriaSeNecessario() {
      if (!this.telemetria.inicioTimestamp) {
        this.telemetria.inicioTimestamp = Date.now();
        this.telemetria.momentoSaidaUltimaParada = Date.now();
        this.salvarTelemetriaLocal();
        this.sincronizarTelemetriaRotaBanco(true);
      }
    },

    // =========================================================================
    // ARQUITETURA OFFLINE-FIRST (SYNCQUEUE PRIORITÁRIA & SEM TRAVAMENTO)
    // =========================================================================
    get totalFilaSync() {
      return (this.syncQueue || []).length;
    },

    salvarFilaSyncLocal() {
      localStorage.setItem('spxrotas_sync_queue', JSON.stringify(this.syncQueue));
    },

    enfileirarSincronizacao(metodo, endpoint, payload) {
      if (metodo === 'PATCH' && endpoint.startsWith('/items/rotas/') && payload.telemetria) {
        this.syncQueue = this.syncQueue.filter(q => !(q.metodo === 'PATCH' && q.endpoint === endpoint && q.payload?.telemetria));
      } else if (metodo === 'PATCH' && endpoint.startsWith('/items/entregas/') && payload.status !== undefined) {
        this.syncQueue = this.syncQueue.filter(q => !(q.metodo === 'PATCH' && q.endpoint === endpoint && q.payload?.status !== undefined));
      }

      const itemFila = {
        id: 'sync_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
        metodo: metodo || 'PATCH',
        endpoint: endpoint,
        payload: payload,
        tentativas: 0,
        timestamp: Date.now()
      };

      this.syncQueue.push(itemFila);
      this.salvarFilaSyncLocal();

      if (navigator.onLine) {
        if (this.processandoSync) {
          this._syncReexecutar = true;
        } else {
          this.processarFilaSync();
        }
      }
    },

    prioridadeSyncItem(item) {
      const ep = item?.endpoint || '';
      if (ep.startsWith('/items/entregas/')) return 0;      // Baixa de entregas SEMPRE primeiro!
      if (ep.startsWith('/items/drivexps_users/')) return 1;
      if (ep.startsWith('/items/rotas/')) return 2;         // Telemetria depois
      return 3;                                             // PNR, radares, mão única, pingos
    },

    async processarFilaSync() {
      if (this.processandoSync) {
        this._syncReexecutar = true;
        return;
      }
      if (!this.syncQueue || this.syncQueue.length === 0) return;
      if (!navigator.onLine) {
        this.estaOnline = false;
        return;
      }

      this.processandoSync = true;
      let precisaReexecutar = false;

      try {
        do {
          this._syncReexecutar = false;
          const filaOrdenada = [...this.syncQueue].sort((a, b) => {
            const pA = this.prioridadeSyncItem(a);
            const pB = this.prioridadeSyncItem(b);
            if (pA !== pB) return pA - pB;
            return (a.timestamp || 0) - (b.timestamp || 0);
          });

          let erroRedeGlobal = false;

          for (const item of filaOrdenada) {
            if (!navigator.onLine) {
              this.estaOnline = false;
              erroRedeGlobal = true;
              break;
            }

            const ehEntrega = item.endpoint && item.endpoint.startsWith('/items/entregas/');

            try {
              let res = await this.fetchDirectus(item.endpoint, {
                method: item.metodo,
                body: JSON.stringify(item.payload)
              });

              if (res && (res.status === 400 || res.status === 403) && item.metodo === 'PATCH' && ehEntrega && item.payload?.status !== undefined && Object.keys(item.payload).length > 1) {
                res = await this.fetchDirectus(item.endpoint, {
                  method: 'PATCH',
                  body: JSON.stringify({ status: item.payload.status })
                });
              }

              if (res && (res.ok || res.status === 404)) {
                if (res.ok) this.estaOnline = true;
                this.syncQueue = this.syncQueue.filter(q => q.id !== item.id);
                this.salvarFilaSyncLocal();
                continue;
              }

              if (res && res.status === 401) {
                const agora = Date.now();
                if (agora - this._ultimoAvisoSyncErroMs > 20000) {
                  this._ultimoAvisoSyncErroMs = agora;
                  this.mostrarToast('⚠️ Sessão expirada — entre novamente para sincronizar entregas!', 4500);
                }
                erroRedeGlobal = true;
                break;
              }

              if (res && (res.status === 400 || res.status === 403)) {
                console.warn('[SPXrotas Sync] Item rejeitado pelo servidor:', res.status, item.endpoint, item.payload);
                if (ehEntrega) {
                  const agora = Date.now();
                  if (agora - this._ultimoAvisoSyncErroMs > 15000) {
                    this._ultimoAvisoSyncErroMs = agora;
                    this.mostrarToast(`⚠️ Falha ao salvar entrega no banco (HTTP ${res.status})`, 4000);
                  }
                }
                this.syncQueue = this.syncQueue.filter(q => q.id !== item.id);
                this.salvarFilaSyncLocal();
                continue;
              }

              const refItem = this.syncQueue.find(q => q.id === item.id);
              if (refItem) refItem.tentativas = (refItem.tentativas || 0) + 1;
              this.salvarFilaSyncLocal();
              if (res && res.status >= 500) {
                this.estaOnline = false;
                erroRedeGlobal = true;
                break;
              }
            } catch (err) {
              if (err && err.name === 'AbortError') {
                if (ehEntrega) {
                  erroRedeGlobal = true;
                  break;
                }
                continue;
              }
              this.estaOnline = false;
              erroRedeGlobal = true;
              break;
            }
          }

          precisaReexecutar = this._syncReexecutar && !erroRedeGlobal && this.syncQueue.length > 0 && navigator.onLine;
        } while (precisaReexecutar);
      } finally {
        this.processandoSync = false;
      }
    },

    // =========================================================================
    // NAVEGAÇÃO VIÁRIA OFFLINE (RESGATANDO DA POLILINHA VROOM MESTRA)
    // =========================================================================
    obterTrechoViarioOffline(latOrigem, lngOrigem, latDestino, lngDestino) {
      if (!this.rotaGeometria || this.rotaGeometria.length < 10) return null;

      try {
        const coordsTodas = this.decodePolyline(this.rotaGeometria);
        if (!coordsTodas || coordsTodas.length < 2) return null;

        let idxInicio = 0;
        let menorDistInicio = Infinity;
        for (let i = 0; i < coordsTodas.length; i++) {
          const d = this.calcularDistancia(latOrigem, lngOrigem, coordsTodas[i][0], coordsTodas[i][1]);
          if (d < menorDistInicio) {
            menorDistInicio = d;
            idxInicio = i;
          }
        }

        let idxFim = coordsTodas.length - 1;
        let menorDistFim = Infinity;
        for (let j = idxInicio; j < coordsTodas.length; j++) {
          const d = this.calcularDistancia(latDestino, lngDestino, coordsTodas[j][0], coordsTodas[j][1]);
          if (d < menorDistFim) {
            menorDistFim = d;
            idxFim = j;
          }
        }

        let subTrecho = [];
        if (idxInicio <= idxFim) {
          subTrecho = coordsTodas.slice(idxInicio, idxFim + 1);
        } else {
          subTrecho = coordsTodas.slice(idxFim, idxInicio + 1).reverse();
        }

        if (subTrecho.length >= 2) {
          return subTrecho.map(c => [Number(c[1]), Number(c[0])]);
        }
      } catch (e) {
        console.warn('Erro ao fatiar geometria offline:', e);
      }
      return null;
    },

    // =========================================================================
    // TRAVA E VALIDAÇÃO DE PARTIDA E RETORNO (PASSO 1 OBRIGATÓRIO)
    // =========================================================================
    get temPartidaEChegadaValida() {
      return Boolean(
        this.inputPartidaModal && this.inputPartidaModal.trim().length >= 3 &&
        this.inputChegadaModal && this.inputChegadaModal.trim().length >= 3
      );
    },

    salvarPartidaChegadaLocal() {
      if (this.inputPartidaModal) {
        localStorage.setItem('spxrotas_partida_padrao', this.inputPartidaModal.trim());
      }
      if (this.inputChegadaModal) {
        localStorage.setItem('spxrotas_chegada_padrao', this.inputChegadaModal.trim());
      }
      if (this.coordPartidaSalva) {
        localStorage.setItem('spxrotas_coord_partida', JSON.stringify(this.coordPartidaSalva));
      }
      if (this.coordChegadaSalva) {
        localStorage.setItem('spxrotas_coord_chegada', JSON.stringify(this.coordChegadaSalva));
      }
    },

    processarArquivoExcelComValidacao(event) {
      if (!this.temPartidaEChegadaValida) {
        alert('⚠️ ATENÇÃO:\n\nPreencha o Ponto de Partida e o Ponto de Retorno no Passo 1 antes de selecionar a planilha!\n\nO cálculo viário precisa desses dados para eliminar a marcha à ré.');
        event.target.value = '';
        return;
      }
      this.salvarPartidaChegadaLocal();
      this.processarArquivoExcel(event);
    },

    // =========================================================================
    // WAKE LOCK API (TELA SEMPRE ACESA EM SEGUNDO PLANO)
    // =========================================================================
    async ativarWakeLock() {
      if ('wakeLock' in navigator) {
        try {
          this.wakeLockSentinel = await navigator.wakeLock.request('screen');
          this.wakeLockAtivo = true;
          this.wakeLockSentinel.addEventListener('release', () => {
            this.wakeLockAtivo = false;
          });
        } catch (err) {
          this.wakeLockAtivo = false;
        }
      }
    },

    liberarWakeLock() {
      if (this.wakeLockSentinel !== null) {
        try {
          this.wakeLockSentinel.release();
        } catch (e) {}
        this.wakeLockSentinel = null;
        this.wakeLockAtivo = false;
      }
    },

    // =========================================================================
    // BOTÃO S.O.S DE EMERGÊNCIA
    // =========================================================================
    salvarContatoEmergencia() {
      const tel = (this.contatoEmergencia || '').replace(/\D/g, '');
      this.contatoEmergencia = tel;
      localStorage.setItem('spxrotas_contato_emergencia', tel);
      alert('✅ Contato de emergência salvo com sucesso!');
    },

    dispararEmergenciaSOS() {
      if (!this.contatoEmergencia || this.contatoEmergencia.length < 10) {
        alert('⚠️ Cadastre o WhatsApp do seu contato de emergência no menu lateral antes de usar o S.O.S!');
        this.menuAberto = true;
        return;
      }

      const conf = confirm('🚨 ATENÇÃO: Deseja enviar um alerta de emergência com sua localização em tempo real para seu contato cadastrado?');
      if (!conf) return;

      const lat = this.ultimaLatCarro || (this.entregaNavegacao?.latitude) || '-24.1667';
      const lng = this.ultimaLngCarro || (this.entregaNavegacao?.longitude) || '-46.7800';
      const linkMaps = `https://maps.google.com/?q=${lat},${lng}`;
      const nomeMot = this.usuarioNome || 'Motorista Parceiro SPX';

      const mensagem = `🚨 *ALERTA DE EMERGÊNCIA SPXROTAS* 🚨\n\nOlá, sou ${nomeMot}. Estou em rota de entregas e precisei acionar o botão de S.O.S do aplicativo.\n\n📍 Minha localização atual é:\n${linkMaps}\n\nPor favor, entre em contato comigo urgente!`;

      const numFormatado = this.contatoEmergencia.startsWith('55') ? this.contatoEmergencia : `55${this.contatoEmergencia}`;
      const urlWa = `https://wa.me/${numFormatado}?text=${encodeURIComponent(mensagem)}`;
      window.open(urlWa, '_blank');
    },

    // =========================================================================
    // HUB '+' NO GPS 3D (PINGO INTELIGENTE + MÃO ÚNICA + RADAR + ALERTA PNR)
    // =========================================================================
    abrirModalAcoesGPS() {
      const dir = (this.ultimoHeadingEmMovimento !== null)
        ? this.ultimoHeadingEmMovimento
        : (this.headingAtual !== null && !isNaN(this.headingAtual) ? this.headingAtual : 0);
      const rua = (this.nomeRuaAtualCarro || this.nomeRuaPisoAtual || 'Via Monitorada').slice(0, 120);

      if (this.ultimaLatCarro && this.ultimaLngCarro) {
        this.acaoGPSCoordSnapshot = {
          lat: Number(this.ultimaLatCarro),
          lng: Number(this.ultimaLngCarro),
          dir: dir,
          rua: rua,
          timestamp: Date.now()
        };
      } else {
        this.acaoGPSCoordSnapshot = null;
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              if (!this.acaoGPSCoordSnapshot) {
                this.acaoGPSCoordSnapshot = {
                  lat: Number(pos.coords.latitude),
                  lng: Number(pos.coords.longitude),
                  dir: (pos.coords.heading !== null && !isNaN(pos.coords.heading)) ? pos.coords.heading : dir,
                  rua: rua,
                  timestamp: Date.now()
                };
              }
            },
            () => {},
            { enableHighAccuracy: true, maximumAge: 0, timeout: 3500 }
          );
        }
      }

      if ('vibrate' in navigator) navigator.vibrate(25);
      this.modalAcoesGPS = true;
    },

    fecharModalAcoesGPS() {
      this.modalAcoesGPS = false;
      this.acaoGPSCoordSnapshot = null;
    },

    abrirModalMaoUnica() {
      this.modalAcoesGPS = false;
      this.modalMaoUnica = true;
    },

    fecharModalMaoUnica() {
      this.modalMaoUnica = false;
      this.acaoGPSCoordSnapshot = null;
    },

    abrirModalAdicionarRadar() {
      this.modalAcoesGPS = false;
      this.novoRadarTipo = 'fixo';
      this.modalAdicionarRadar = true;
    },

    fecharModalAdicionarRadar() {
      this.modalAdicionarRadar = false;
      this.acaoGPSCoordSnapshot = null;
    },

    calcularPontoDeslocado(lat, lng, bearingDeg, distMetros) {
      const R = 6371e3;
      const d = distMetros / R;
      const brng = (bearingDeg * Math.PI) / 180;
      const lat1 = (lat * Math.PI) / 180;
      const lng1 = (lng * Math.PI) / 180;

      const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(brng));
      const lng2 = lng1 + Math.atan2(
        Math.sin(brng) * Math.sin(d) * Math.cos(lat1),
        Math.cos(d) - Math.sin(lat1) * Math.sin(lat2)
      );
      return {
        lat: (lat2 * 180) / Math.PI,
        lng: (lng2 * 180) / Math.PI
      };
    },

    async reportarMaoUnica(modoSentido) {
      this.salvandoAcaoGPS = true;
      const snap = this.acaoGPSCoordSnapshot;

      const obterCoordAtual = () => new Promise((resolve) => {
        if (snap && snap.lat && snap.lng) {
          resolve({ lat: snap.lat, lng: snap.lng, dir: snap.dir, rua: snap.rua });
          return;
        }
        if (this.ultimaLatCarro && this.ultimaLngCarro) {
          resolve({ lat: this.ultimaLatCarro, lng: this.ultimaLngCarro, dir: null, rua: null });
          return;
        }
        if (!navigator.geolocation) { resolve(null); return; }
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, dir: pos.coords.heading, rua: null }),
          () => resolve(null),
          { enableHighAccuracy: true, timeout: 4000 }
        );
      });

      try {
        const pos = await obterCoordAtual();
        if (!pos) {
          alert('Não foi possível obter sua coordenada GPS atual.');
          return;
        }

        const dirBase = (pos.dir !== null && pos.dir !== undefined && !isNaN(pos.dir))
          ? pos.dir
          : ((this.ultimoHeadingEmMovimento !== null) ? this.ultimoHeadingEmMovimento : (this.headingAtual || 0));
        const pontoFrente = this.calcularPontoDeslocado(pos.lat, pos.lng, dirBase, 35);

        const origem = (modoSentido === 'sentido_oposto') ? pontoFrente : pos;
        const destino = (modoSentido === 'sentido_oposto') ? pos : pontoFrente;

        let nodes = [];
        let nomeVia = pos.rua || this.nomeRuaAtualCarro || this.nomeRuaPisoAtual || 'Via reportada';

        if (navigator.onLine) {
          try {
            const urlNodes = `${this.OSRM_ROUTER_URL}/route/v1/driving/${origem.lng},${origem.lat};${destino.lng},${destino.lat}?annotations=nodes&overview=false`;
            const res = await fetch(urlNodes, { signal: AbortSignal.timeout(3500) });
            if (res.ok) {
              const data = await res.json();
              const leg = data?.routes?.[0]?.legs?.[0];
              if (leg?.annotation?.nodes && leg.annotation.nodes.length >= 2) {
                nodes = leg.annotation.nodes;
              }
              const stepName = leg?.steps?.[0]?.name;
              if (stepName && stepName.trim()) nomeVia = stepName.trim();
            }
          } catch (e) {}
        }

        if (nodes.length < 2) {
          alert('⚠️ Sinal de internet ou malha OSRM indisponível no momento para capturar os nós da rua.');
          return;
        }

        const cidadeAtual = (this.entregaNavegacao && !this.entregaNavegacao.is_gps_livre ? this.entregaNavegacao.cidade : '') || 'Brasil';
        const paresGravados = new Set();

        for (let i = 0; i < nodes.length - 1; i++) {
          const u = String(nodes[i]);
          const v = String(nodes[i + 1]);
          if (u === v) continue;
          const chave = `${u}_${v}`;
          if (paresGravados.has(chave)) continue;
          paresGravados.add(chave);

          this.enfileirarSincronizacao('POST', '/items/spxrotas_maos_unicas', {
            rua: nomeVia,
            cidade: cidadeAtual,
            from_node: u,
            to_node: v,
            latitude: String(Number(pos.lat).toFixed(7)),
            longitude: String(Number(pos.lng).toFixed(7)),
            reportado_por: this.usuarioId || 'motorista_app',
            status: 'ativo'
          });
          if (paresGravados.size >= 2) break;
        }

        this.fecharModalMaoUnica();
        if ('vibrate' in navigator) navigator.vibrate([70, 40, 70]);
        this.mostrarToast(`🚫 Mão única registrada na ${nomeVia}!`, 3200);
      } finally {
        this.salvandoAcaoGPS = false;
      }
    },

    async salvarNovoRadar(velocidade) {
      const vel = Number(velocidade) || 60;
      this.salvandoAcaoGPS = true;
      const snap = this.acaoGPSCoordSnapshot;

      const obterCoordAtual = () => new Promise((resolve) => {
        if (snap && snap.lat && snap.lng) {
          resolve({ lat: snap.lat, lng: snap.lng, dir: snap.dir, rua: snap.rua });
          return;
        }
        if (this.ultimaLatCarro && this.ultimaLngCarro) {
          resolve({ lat: this.ultimaLatCarro, lng: this.ultimaLngCarro, dir: null, rua: null });
          return;
        }
        if (!navigator.geolocation) { resolve(null); return; }
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude, dir: pos.coords.heading, rua: null }),
          () => resolve(null),
          { enableHighAccuracy: true, timeout: 4000 }
        );
      });

      try {
        const pos = await obterCoordAtual();
        if (!pos) {
          alert('Não foi possível obter sua coordenada GPS atual.');
          return;
        }

        const lat = Number(pos.lat.toFixed(7));
        const lng = Number(pos.lng.toFixed(7));
        const dir = (pos.dir !== null && pos.dir !== undefined && !isNaN(pos.dir))
          ? Math.round(pos.dir)
          : ((this.ultimoHeadingEmMovimento !== null)
            ? Math.round(this.ultimoHeadingEmMovimento)
            : (this.headingAtual !== null && !isNaN(this.headingAtual) ? Math.round(this.headingAtual) : null));

        const rua = (pos.rua || this.nomeRuaAtualCarro || this.nomeRuaPisoAtual || 'Via Monitorada').slice(0, 120);
        const cidade = (this.entregaNavegacao && !this.entregaNavegacao.is_gps_livre ? this.entregaNavegacao.cidade : '') || 'Brasil';
        const osmId = Date.now();

        const payload = {
          osm_id: osmId,
          latitude: lat,
          longitude: lng,
          velocidade: vel,
          tipo: this.novoRadarTipo || 'fixo',
          direcao: dir,
          rodovia_rua: rua,
          cidade: cidade
        };

        this.listaRadares.push({
          id: `local_${osmId}`,
          latitude: lat,
          longitude: lng,
          velocidade: vel,
          tipo: payload.tipo,
          rodovia_rua: rua
        });
        localStorage.setItem('spxrotas_radares_cache', JSON.stringify(this.listaRadares));
        this._ultimoRadaresRenderLat = null;
        this.renderizarRadaresNaPistaGL(lat, lng);

        this.enfileirarSincronizacao('POST', '/items/drivexps_radares', payload);

        this.fecharModalAdicionarRadar();
        if ('vibrate' in navigator) navigator.vibrate([80, 40, 80]);
        this.falarTexto(`Radar de ${vel} por hora salvo no ponto exato!`);
        this.mostrarToast(`📷 Radar ${vel} km/h adicionado em ${rua}!`, 3200);
      } finally {
        this.salvandoAcaoGPS = false;
      }
    },

    // =========================================================================
    // SISTEMA PNR (REGISTRO, CACHE OFFLINE, CRUZAMENTO E VOZ EM 2 NÍVEIS)
    // =========================================================================
    carregarPnrsDoCacheOffline() {
      const cache = localStorage.getItem('spxrotas_pnr_cache');
      if (cache) {
        try {
          const parsed = JSON.parse(cache);
          if (Array.isArray(parsed)) this.listaPnrs = parsed;
        } catch (e) {}
      }
    },

    async carregarPnrsDoBanco() {
      this.carregarPnrsDoCacheOffline();
      if (!navigator.onLine || !this.usuarioLogado) {
        this.aplicarAlertasPnrNaCarga(this.entregas);
        return;
      }
      try {
        const res = await this.fetchDirectus('/items/spxrotas_pnr?filter[status][_eq]=ativo&sort=-id&limit=2000');
        if (res && res.ok) {
          const d = await res.json();
          if (Array.isArray(d?.data)) {
            this.listaPnrs = d.data;
            localStorage.setItem('spxrotas_pnr_cache', JSON.stringify(this.listaPnrs));
            this.aplicarAlertasPnrNaCarga(this.entregas);
          }
        }
      } catch (e) {
        this.aplicarAlertasPnrNaCarga(this.entregas);
      }
    },

    aplicarAlertasPnrNaCarga(lista) {
      if (!Array.isArray(lista) || lista.length === 0) return;
      const pnrs = this.listaPnrs || [];
      if (pnrs.length === 0) return;

      const dicRuas = this.obterRuasLimpasDaCarga(lista);

      lista.forEach(item => {
        const infoItem = this.extrairRuaENumero(item, dicRuas);
        if (!infoItem.rua) return;

        const autoresUnicos = new Set();
        const complementosSet = new Set();
        const motivosSet = new Set();

        pnrs.forEach(p => {
          const ruaPnr = this.normalizarLogradouro(p.rua_normalizada || (p.endereco_original || '').split(',')[0]);
          const cidPnr = this.normalizarTextoBasico(p.cidade || '');
          if (!ruaPnr || ruaPnr !== infoItem.rua) return;
          if (infoItem.cidade && cidPnr && cidPnr !== infoItem.cidade) return;

          let bateu = false;
          const numPnr = String(p.numero || '').replace(/^~/, '').trim();

          if (!infoItem.isSN && infoItem.numero && numPnr && !/s\s*\/?\s*n/i.test(numPnr)) {
            if (infoItem.numero === numPnr) {
              if (item.latitude && item.longitude && p.latitude && p.longitude) {
                const dist = this.calcularDistancia(Number(item.latitude), Number(item.longitude), Number(p.latitude), Number(p.longitude));
                if (dist <= 500) bateu = true;
              } else {
                bateu = true;
              }
            }
          } else if (item.latitude && item.longitude && p.latitude && p.longitude) {
            const dist = this.calcularDistancia(Number(item.latitude), Number(item.longitude), Number(p.latitude), Number(p.longitude));
            if (dist <= 30) bateu = true;
          }

          if (bateu) {
            const autorKey = p.reportado_por ? String(p.reportado_por) : `reg_${p.id || Math.random()}`;
            autoresUnicos.add(autorKey);
            if (p.complemento && String(p.complemento).trim()) complementosSet.add(String(p.complemento).trim());
            if (p.motivo && String(p.motivo).trim()) motivosSet.add(String(p.motivo).trim());
          }
        });

        const totalRelatos = autoresUnicos.size;
        if (totalRelatos > 0) {
          item.alerta_pnr = true;
          item.pnr_total = totalRelatos;
          item.pnr_complementos = Array.from(complementosSet).join(', ');
          item.pnr_motivos = Array.from(motivosSet).join(' • ');
        } else {
          item.alerta_pnr = false;
          item.pnr_total = 0;
          item.pnr_complementos = '';
          item.pnr_motivos = '';
        }
      });
    },

    abrirModalReportarPNR(itemOrigem = null) {
      this.modalAcoesGPS = false;
      const snap = this.acaoGPSCoordSnapshot;

      if (itemOrigem && !itemOrigem.is_gps_livre) {
        const info = this.extrairRuaENumero(itemOrigem);
        this.pnrAlvoDados = {
          endereco: itemOrigem.endereco || '',
          numero: info.numero || (itemOrigem.numero && !String(itemOrigem.numero).startsWith('~') ? itemOrigem.numero : 'S/N'),
          bairro: itemOrigem.bairro || '',
          cidade: itemOrigem.cidade || '',
          latitude: itemOrigem.latitude || snap?.lat || this.ultimaLatCarro || '',
          longitude: itemOrigem.longitude || snap?.lng || this.ultimaLngCarro || ''
        };
      } else {
        const ruaAtual = snap?.rua || this.nomeRuaAtualCarro || this.nomeRuaPisoAtual || '';
        this.pnrAlvoDados = {
          endereco: ruaAtual ? `${ruaAtual}` : '',
          numero: '',
          bairro: '',
          cidade: this.entregaNavegacao?.cidade || 'Mongaguá',
          latitude: snap?.lat || this.ultimaLatCarro || '',
          longitude: snap?.lng || this.ultimaLngCarro || ''
        };
      }

      this.pnrComplementoInput = '';
      this.pnrMotivoSelecionado = 'Recebeu e alegou PNR na Shopee';
      this.modalReportarPNR = true;
    },

    fecharModalReportarPNR() {
      this.modalReportarPNR = false;
      this.pnrAlvoDados = null;
      this.acaoGPSCoordSnapshot = null;
    },

    salvarReportePNR() {
      if (!this.pnrAlvoDados) return;
      const endDigitado = String(this.pnrAlvoDados.endereco || '').trim();
      if (!endDigitado || endDigitado.length < 3) {
        alert('Informe o endereço da ocorrência de PNR.');
        return;
      }

      const numDigitado = String(this.pnrAlvoDados.numero || '').trim();
      const endCompleto = (numDigitado && !endDigitado.includes(','))
        ? `${endDigitado}, ${numDigitado}`
        : endDigitado;

      const info = this.extrairRuaENumero({
        endereco: endCompleto,
        numero: numDigitado,
        cidade: this.pnrAlvoDados.cidade || ''
      });

      const numFinal = info.numero || numDigitado || 'S/N';
      const compFinal = (this.pnrComplementoInput || '').trim();
      const latFinal = this.pnrAlvoDados.latitude ? String(Number(this.pnrAlvoDados.latitude).toFixed(7)) : '';
      const lngFinal = this.pnrAlvoDados.longitude ? String(Number(this.pnrAlvoDados.longitude).toFixed(7)) : '';

      const registro = {
        rua_normalizada: info.rua || this.normalizarLogradouro(endDigitado),
        numero: numFinal,
        complemento: compFinal || null,
        cidade: info.cidade || this.normalizarTextoBasico(this.pnrAlvoDados.cidade || 'brasil'),
        endereco_original: endCompleto,
        bairro: this.pnrAlvoDados.bairro || '',
        latitude: latFinal,
        longitude: lngFinal,
        motivo: this.pnrMotivoSelecionado || 'PNR Confirmado',
        reportado_por: this.usuarioId || 'motorista_app',
        status: 'ativo'
      };

      this.listaPnrs.unshift({ id: `local_${Date.now()}`, ...registro });
      localStorage.setItem('spxrotas_pnr_cache', JSON.stringify(this.listaPnrs));
      this.aplicarAlertasPnrNaCarga(this.entregas);

      this.enfileirarSincronizacao('POST', '/items/spxrotas_pnr', registro);

      this.fecharModalReportarPNR();
      if ('vibrate' in navigator) navigator.vibrate([80, 40, 80]);
      this.mostrarToast('🚨 Alerta PNR gravado para este endereço!', 3200);
    },

    // =========================================================================
    // PINGO INTELIGENTE EM 3 CAMADAS (RESOLVE DESVIOS > 450m SEM ABRIR BRECHA)
    // =========================================================================
    async corrigirPingoPeloGPS(entrega) {
      this.modalAcoesGPS = false;
      if (!entrega || entrega.is_gps_livre) {
        alert('Nenhum pacote selecionado para fixar o portão.');
        return;
      }

      if (!navigator.geolocation) {
        alert('GPS indisponível no aparelho.');
        return;
      }

      navigator.geolocation.getCurrentPosition(async (pos) => {
        const novaLat = pos.coords.latitude;
        const novaLng = pos.coords.longitude;
        const precisao = Math.round(pos.coords.accuracy || 15);
        const velKmh = pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : (this.velocidadeGPS || 0);

        let distOriginal = 0;
        if (entrega.latitude && entrega.longitude) {
          distOriginal = this.calcularDistancia(novaLat, novaLng, Number(entrega.latitude), Number(entrega.longitude));
        }

        if (distOriginal > 4000) {
          const distKm = (distOriginal / 1000).toFixed(1);
          alert(`⚠️ BLOQUEADO POR SEGURANÇA:\n\nVocê está a ${distKm} km de distância do endereço da planilha!\n\nO limite máximo para correção de pino desviado é de 4 km.`);
          return;
        }

        if (distOriginal <= 450) {
          const conf = confirm(`Deseja salvar sua posição atual como o portão correto para o endereço:\n\n"${entrega.endereco}"?`);
          if (!conf) return;
          this.executarGravacaoPingo(entrega, novaLat, novaLng);
          return;
        }

        if (velKmh > 15) {
          alert(`⚠️ DESACELERE PARA PINAR:\n\nEste pino tem um desvio grande (${Math.round(distOriginal)}m).\nPare o veículo na porta do cliente antes de fixar (velocidade atual: ${velKmh} km/h).`);
          return;
        }

        if (precisao > 55) {
          alert(`📡 SINAL GPS FRACO (±${precisao}m):\n\nAguarde alguns segundos no local até o GPS estabilizar antes de fixar um desvio grande.`);
          return;
        }

        let ruaGPS = '';
        let ruaBateu = false;
        const ruaPacote = (entrega.endereco || '').split(',')[0].toLowerCase().trim();

        if (navigator.onLine) {
          try {
            const resRev = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${novaLat}&lon=${novaLng}&addressdetails=1`, {
              signal: AbortSignal.timeout(2500)
            });
            if (resRev.ok) {
              const dataRev = await resRev.json();
              const a = dataRev?.address || {};
              ruaGPS = a.road || a.pedestrian || a.street || '';
              if (ruaGPS && ruaPacote) {
                const rGpsNorm = ruaGPS.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                const rPctNorm = ruaPacote.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                const palavras = rPctNorm
                  .replace(/\b(rua|r|avenida|av|alameda|al|travessa|trav|estrada|est|rodovia|rod)\b/g, '')
                  .trim()
                  .split(/\s+/)
                  .filter(w => w.length >= 3);

                if (rGpsNorm.includes(rPctNorm) || rPctNorm.includes(rGpsNorm) || (palavras.length > 0 && palavras.some(w => rGpsNorm.includes(w)))) {
                  ruaBateu = true;
                }
              }
            }
          } catch (e) {}
        }

        this.pingoPendenteDados = {
          entrega: entrega,
          novaLat: novaLat,
          novaLng: novaLng,
          distMetros: Math.round(distOriginal),
          precisaoMetros: precisao,
          ruaGPS: ruaGPS || this.nomeRuaAtualCarro || 'Via sem nome no mapa',
          ruaBateu: ruaBateu
        };
        this.modalConfirmarPingo = true;
      }, (err) => {
        alert('Erro ao obter coordenadas do GPS: ' + err.message);
      }, { enableHighAccuracy: true });
    },

    fecharModalConfirmarPingo() {
      this.modalConfirmarPingo = false;
      this.pingoPendenteDados = null;
    },

    confirmarPingoForcado() {
      if (!this.pingoPendenteDados) return;
      const d = this.pingoPendenteDados;
      this.modalConfirmarPingo = false;
      this.pingoPendenteDados = null;
      this.executarGravacaoPingo(d.entrega, d.novaLat, d.novaLng);
    },

    executarGravacaoPingo(entrega, novaLat, novaLng) {
      if (!entrega) return;
      entrega.latitude = novaLat;
      entrega.longitude = novaLng;

      const idx = this.entregas.findIndex(e => e.id === entrega.id);
      if (idx !== -1) {
        this.entregas[idx].latitude = novaLat;
        this.entregas[idx].longitude = novaLng;
        this.salvarCacheLocalAgendado();
      }

      this.enfileirarSincronizacao('PATCH', `/items/entregas/${entrega.id}`, { latitude: novaLat, longitude: novaLng });
      this.enfileirarSincronizacao('POST', '/items/spxrotas_pingos_corrigidos', {
        endereco: entrega.endereco,
        cidade: entrega.cidade,
        bairro: entrega.bairro,
        latitude: novaLat,
        longitude: novaLng,
        corrigido_por: this.usuarioId || 'motorista_app'
      });

      if (this.modo === 'navegacao' && this.entregaNavegacao && String(this.entregaNavegacao.id) === String(entrega.id)) {
        this.entregaNavegacao.latitude = novaLat;
        this.entregaNavegacao.longitude = novaLng;
        this.atualizarMarcadorDestinoGL(novaLat, novaLng);
        this.atualizarLinhaNavGL([[Number(novaLng), Number(novaLat)]]);
        this.distanciaProximaManobra = '0 m';
      }

      if ('vibrate' in navigator) navigator.vibrate([100, 50, 100]);
      this.mostrarToast('📍 Portão exato gravado! Nas próximas rotas este endereço já cai aqui.', 3200);
    },

    // =========================================================================
    // BIPADOR DE SACOLAS COM VOZ (ULTRA-RÁPIDO 720p + LOOP SEQUENCIAL)
    // =========================================================================
    async abrirBipadorVoz() {
      if (!this.entregas || this.entregas.length === 0) {
        alert('Carregue uma rota primeiro antes de iniciar o Bipador.');
        return;
      }

      this.modalResumoBipagem = false;
      this.modo = 'bipador';
      this.ultimoPacoteBipado = null;
      this.ultimoCodigoLido = '';
      this.statusTextoBipador = '⏳ Abrindo câmera do leitor...';

      if ('BarcodeDetector' in window) {
        try {
          this.detectorCodigoBarras = new BarcodeDetector({
            formats: ['code_128', 'code_39', 'qr_code', 'ean_13', 'data_matrix']
          });
        } catch (e) {
          this.detectorCodigoBarras = null;
        }
      }

      setTimeout(() => {
        this.iniciarCameraBipador();
      }, 200);
    },

    async iniciarCameraBipador() {
      const video = document.getElementById('videoScannerBipador');
      if (!video) return;

      this.pararCameraBipador();

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: this.cameraFacingMode },
            width: { ideal: 1280, min: 640 },
            height: { ideal: 720, min: 480 }
          },
          audio: false
        });

        this.streamCameraBipador = stream;
        video.srcObject = stream;
        await video.play();

        this.statusTextoBipador = '🎯 Enquadre a etiqueta (20-30cm)';
        this.iniciarLoopLeituraBipador();
      } catch (err) {
        this.statusTextoBipador = '❌ Erro ao acessar câmera';
        alert('Não foi possível abrir a câmera. Verifique as permissões do navegador.');
        this.modo = 'carregamento';
      }
    },

    iniciarLoopLeituraBipador() {
      if (this._timerBipadorLoop) {
        clearTimeout(this._timerBipadorLoop);
        this._timerBipadorLoop = null;
      }
      this._scanBipadorAtivo = true;

      const video = document.getElementById('videoScannerBipador');

      const processarFrame = async () => {
        if (!this._scanBipadorAtivo || this.modo !== 'bipador') return;

        if (video && video.readyState === video.HAVE_ENOUGH_DATA && this.detectorCodigoBarras) {
          const vw = video.videoWidth || 0;
          const vh = video.videoHeight || 0;

          if (vw > 0 && vh > 0) {
            try {
              const codigos = await this.detectorCodigoBarras.detect(video);
              if (codigos && codigos.length > 0) {
                const minDim = Math.min(vw, vh);
                let melhorCandidato = null;
                let melhorRazao = 0;

                for (const c of codigos) {
                  const raw = (c.rawValue || '').toUpperCase().trim();
                  if (!raw || raw.length < 4) continue;

                  const box = c.boundingBox;
                  if (box && box.width > 0 && box.height > 0) {
                    const cx = box.x + box.width / 2;
                    const cy = box.y + box.height / 2;

                    const naMiraCentro = cx >= vw * 0.14 && cx <= vw * 0.86 && cy >= vh * 0.14 && cy <= vh * 0.86;
                    if (!naMiraCentro) continue;

                    const maiorLado = Math.max(box.width, box.height);
                    const razao = maiorLado / minDim;

                    const fmt = (c.format || '').toLowerCase();
                    const is2D = fmt === 'qr_code' || fmt === 'data_matrix';
                    const limiarMinimo = is2D ? 0.07 : 0.135;

                    if (razao >= limiarMinimo && razao > melhorRazao) {
                      melhorRazao = razao;
                      melhorCandidato = raw;
                    }
                  }
                }

                if (melhorCandidato) {
                  this.processarLeituraEtiqueta(melhorCandidato);
                } else if (!this.ultimoPacoteBipado && (Date.now() - this.timestampUltimoBip > 1500)) {
                  this.statusTextoBipador = '📏 Aproxime a câmera (20 a 30 cm)';
                }
              }
            } catch (e) {}
          }
        }

        if (this._scanBipadorAtivo && this.modo === 'bipador') {
          this._timerBipadorLoop = setTimeout(processarFrame, 75);
        }
      };

      this._timerBipadorLoop = setTimeout(processarFrame, 75);
    },

    processarLeituraEtiqueta(codigo) {
      if (!codigo || codigo.length < 4) return;

      const agora = Date.now();
      if (codigo === this.ultimoCodigoLido && (agora - this.timestampUltimoBip < 2500)) {
        return;
      }

      const match = this.entregas.find(e => {
        const rastreio = (e.codigo_rastreio || '').toUpperCase();
        return rastreio === codigo || rastreio.includes(codigo) || codigo.includes(rastreio) || rastreio.endsWith(codigo.slice(-4));
      });

      if (match) {
        this.ultimoCodigoLido = codigo;
        this.timestampUltimoBip = agora;
        this.ultimoPacoteBipado = match;

        this.idsConferidos.add(match.id);
        this.salvarConferidosLocal();

        if (match.status === 'pendente' || !match.status) {
          match.status = 'conferido';
          this.enfileirarSincronizacao('PATCH', `/items/entregas/${match.id}`, { status: 'conferido' });
        }

        this.salvarCacheLocalAgendado();
        if (this._syncAuxBipTimer) clearTimeout(this._syncAuxBipTimer);
        this._syncAuxBipTimer = setTimeout(() => {
          this.sincronizarEstadoAuxiliarRota(false);
        }, 3500);

        this.tocarBipScanner();
        if ('vibrate' in navigator) navigator.vibrate([80, 40, 80]);

        const canetao = match.ordem_entrega;
        const sacola = Math.ceil(canetao / 10);

        let textoAudio = `Canetão ${canetao}! Sacola ${sacola}!`;
        if (match.is_volumoso) {
          textoAudio = `Canetão ${canetao}! Objeto volumoso no ${match.nota_local || 'veículo'}!`;
        } else if (!match.parada_shopee || Number(match.parada_shopee) <= 0 || match.parada_shopee === '-') {
          textoAudio = `Canetão ${canetao}! Sacola ${sacola}! Pacote Avulso!`;
        }

        this.falarTexto(textoAudio);
        this.statusTextoBipador = `✅ Canetão #${canetao} identificado!`;
      }
    },

    tocarBipScanner() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!this.audioContextBipe) {
          this.audioContextBipe = new AudioCtx();
        }
        if (this.audioContextBipe.state === 'suspended') {
          this.audioContextBipe.resume();
        }
        const osc = this.audioContextBipe.createOscillator();
        const gain = this.audioContextBipe.createGain();
        osc.connect(gain);
        gain.connect(this.audioContextBipe.destination);
        osc.type = 'square';
        osc.frequency.setValueAtTime(2400, this.audioContextBipe.currentTime);
        gain.gain.setValueAtTime(0.25, this.audioContextBipe.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.audioContextBipe.currentTime + 0.08);
        osc.start(this.audioContextBipe.currentTime);
        osc.stop(this.audioContextBipe.currentTime + 0.09);
      } catch (e) {}
    },

    async alternarLanternaBipador() {
      if (!this.streamCameraBipador) return;
      const track = this.streamCameraBipador.getVideoTracks()[0];
      if (!track || !track.applyConstraints) return;

      this.lanternaAtiva = !this.lanternaAtiva;
      try {
        await track.applyConstraints({ advanced: [{ torch: this.lanternaAtiva }] });
      } catch (e) {
        this.lanternaAtiva = false;
      }
    },

    alternarCameraBipador() {
      this.cameraFacingMode = (this.cameraFacingMode === 'environment') ? 'user' : 'environment';
      this.iniciarCameraBipador();
    },

    pararCameraBipador() {
      this._scanBipadorAtivo = false;
      if (this._timerBipadorLoop) {
        clearTimeout(this._timerBipadorLoop);
        this._timerBipadorLoop = null;
      }
      if (this.streamCameraBipador) {
        try {
          this.streamCameraBipador.getTracks().forEach(t => t.stop());
        } catch (e) {}
        this.streamCameraBipador = null;
      }
      this.lanternaAtiva = false;
    },

    abrirModalResumoBipagem(comAudio = false) {
      const faltantes = [...this.pacotesAguardandoBipagem].sort((a, b) => (Number(a.ordem_entrega) || 0) - (Number(b.ordem_entrega) || 0));
      const total = (this.entregas || []).length;
      const conferidos = Math.max(0, total - faltantes.length);

      this.resumoBipagemDados = {
        total,
        conferidos,
        faltantes
      };
      this.modalResumoBipagem = true;

      if (comAudio && total > 0) {
        if (faltantes.length === 0) {
          if ('vibrate' in navigator) navigator.vibrate([70, 40, 70]);
          this.falarTexto(`Sucesso! Todos os ${total} pacotes foram bipados e conferidos nas sacolas!`);
        } else {
          if ('vibrate' in navigator) navigator.vibrate([120, 60, 120, 60, 120]);
          if (faltantes.length <= 5) {
            const listaCanetoes = faltantes.map(p => `Canetão ${p.ordem_entrega}`).join(', ');
            this.falarTexto(`Atenção! Ainda faltam ${faltantes.length} pacotes sem bipar: ${listaCanetoes}.`);
          } else {
            this.falarTexto(`Atenção! Ainda faltam ${faltantes.length} pacotes sem bipar! Verifique a lista na tela.`);
          }
        }
      }
    },

    fecharBipadorVoz(verificarConclusao = false) {
      this.pararCameraBipador();
      if (this._syncAuxBipTimer) {
        clearTimeout(this._syncAuxBipTimer);
        this._syncAuxBipTimer = null;
      }
      this.salvarCacheLocal();
      this.modo = 'carregamento';
      this.sincronizarEstadoAuxiliarRota(true);
      if (navigator.onLine) {
        this.processarFilaSync();
      }
      if (verificarConclusao && this.entregas && this.entregas.length > 0) {
        setTimeout(() => {
          this.abrirModalResumoBipagem(true);
        }, 120);
      }
    },

    // =========================================================================
    // NAVEGADOR PADRÃO (SPXROTAS 3D / WAZE / MAPS)
    // =========================================================================
    selecionarAppNavegacao(appKey) {
      this.appNavegacaoEscolhido = appKey;
      localStorage.setItem('spxrotas_nav_app', appKey);
      if ('vibrate' in navigator) navigator.vibrate(30);
    },

    getIconeBotaoNavegacao() {
      if (this.appNavegacaoEscolhido === 'waze') return '🚗';
      if (this.appNavegacaoEscolhido === 'maps') return '🗺️';
      return '🧭';
    },

    getTextoBotaoNavegacao() {
      if (this.appNavegacaoEscolhido === 'waze') return 'Navegar com Waze';
      if (this.appNavegacaoEscolhido === 'maps') return 'Navegar com Google Maps';
      return 'Navegar no SPXrotas (3D)';
    },

    getEstiloBotaoNavegacao() {
      if (this.appNavegacaoEscolhido === 'waze') {
        return 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-cyan-600/30';
      }
      if (this.appNavegacaoEscolhido === 'maps') {
        return 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30';
      }
      return 'bg-orange-600 hover:bg-orange-500 text-white shadow-orange-600/40';
    },

    dispararNavegacaoConfigurada(entrega) {
      if (!this.assinaturaValida) {
        this.modalAssinatura = true;
        this.mostrarToast('⚠️ Assinatura vencida! Renove seu plano via PIX para navegar.', 3500);
        return;
      }

      if (!entrega || (!entrega.is_sem_destino && (!entrega.latitude || !entrega.longitude))) {
        alert('Coordenadas indisponíveis para este destino.');
        return;
      }

      if (!entrega.is_gps_livre) {
        this.iniciarTelemetriaSeNecessario();
      }

      if (!entrega.is_sem_destino && this.appNavegacaoEscolhido === 'waze') {
        this.capturarPosicaoAoVivoSilenciosa(true);
        window.location.href = `waze://?ll=${entrega.latitude},${entrega.longitude}&navigate=yes`;
        return;
      }

      if (!entrega.is_sem_destino && this.appNavegacaoEscolhido === 'maps') {
        this.capturarPosicaoAoVivoSilenciosa(true);
        const isAndroid = /android/i.test(navigator.userAgent);
        if (isAndroid) {
          window.location.href = `google.navigation:q=${entrega.latitude},${entrega.longitude}`;
        } else {
          window.open(`https://www.google.com/maps/dir/?api=1&destination=${entrega.latitude},${entrega.longitude}`, '_system');
        }
        return;
      }

      this.iniciarNavegacaoNativa(entrega);
    },

    // =========================================================================
    // RELATÓRIOS EXECUTIVOS & TELEMETRIA REAL AUDITADA (POR ROTA INDIVIDUAL)
    // =========================================================================
    salvarConfigVeiculo() {
      localStorage.setItem('spxrotas_config_veiculo', JSON.stringify(this.configVeiculo));
      alert('✅ Dados de consumo atualizados com sucesso!');
    },

    async abrirModalRelatorio(rota) {
      if (!rota || !this.usuarioId) return;
      if (rota.user_created && String(rota.user_created) !== String(this.usuarioId)) {
        alert('Acesso negado: esta rota pertence a outra conta.');
        return;
      }

      try {
        const isRotaAtiva = String(this.rotaAtivaId) === String(rota.id);
        let rotaCompleta = rota;
        let entregasDaRota = [];

        if (isRotaAtiva && this.entregas && this.entregas.length > 0) {
          entregasDaRota = this.entregas;
          if (!rotaCompleta.geometria && this.rotaGeometria) {
            rotaCompleta = { ...rota, geometria: this.rotaGeometria };
          }
        } else {
          try {
            const [resR, resE] = await Promise.all([
              this.fetchDirectus(`/items/rotas/${rota.id}`),
              this.fetchDirectus(`/items/entregas?filter[rota_id][_eq]=${rota.id}&filter[user_created][_eq]=${encodeURIComponent(this.usuarioId)}&sort=ordem_entrega&limit=500`)
            ]);
            if (resR && resR.ok) {
              const dr = await resR.json();
              if (dr?.data) {
                if (dr.data.user_created && String(dr.data.user_created) !== String(this.usuarioId)) {
                  alert('Acesso negado: esta rota pertence a outra conta.');
                  return;
                }
                rotaCompleta = dr.data;
              }
            }
            if (resE && resE.ok) {
              const de = await resE.json();
              entregasDaRota = de.data || [];
            }
          } catch (netErr) {}

          try {
            const aud = JSON.parse(localStorage.getItem(`spxrotas_auditoria_${rota.id}`) || '{}');
            entregasDaRota.forEach(e => {
              const infoLocal = aud[String(e.id)];
              if (infoLocal) {
                if (!e.entregue_em && infoLocal.entregue_em) e.entregue_em = infoLocal.entregue_em;
                if (!e.tempo_atendimento_seg && infoLocal.tempo_atendimento_seg) e.tempo_atendimento_seg = infoLocal.tempo_atendimento_seg;
              }
            });
          } catch (e) {}
        }

        this.aplicarAlertasPnrNaCarga(entregasDaRota);

        const moduloRelatorio = window.SPXrotasRelatorio || window.DriveXPSRelatorio;
        if (moduloRelatorio) {
          const telemetriaPassar = isRotaAtiva ? this.telemetria : null;
          this.dadosRelatorio = moduloRelatorio.compilarDados(rotaCompleta, entregasDaRota, this.configVeiculo, telemetriaPassar);
          this.modalRelatorio = true;
        } else {
          alert('Módulo de relatórios carregando, tente em instantes.');
        }
      } catch (e) {
        alert('Erro ao carregar dados do relatório: ' + e.message);
      }
    },

    baixarPDFRelatorio() {
      const moduloRelatorio = window.SPXrotasRelatorio || window.DriveXPSRelatorio;
      if (!this.dadosRelatorio || !moduloRelatorio) return;
      moduloRelatorio.exportarPDF(this.dadosRelatorio, this.usuarioNome || 'Motorista Parceiro SPX');
    },

    // =========================================================================
    // COMUNICAÇÃO DIRECTUS (COM TIMEOUT REAL, RENOVAÇÃO & BLINDAGEM)
    // =========================================================================
    async fetchDirectus(path, options = {}) {
      const url = path.startsWith('http') ? path : `${this.DIRECTUS_URL}${path}`;
      const headers = { ...(options.headers || {}) };
      headers['Content-Type'] = headers['Content-Type'] || 'application/json';

      const token = this.tokenAcesso || localStorage.getItem('directus_token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const executarComTimeout = async (fetchUrl, fetchParams, timeoutMs = 8000) => {
        if (fetchParams.signal) return await fetch(fetchUrl, fetchParams);
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
          return await fetch(fetchUrl, { ...fetchParams, signal: controller.signal });
        } finally {
          clearTimeout(timer);
        }
      };

      const fetchOpts = { ...options, headers, credentials: 'include' };

      try {
        let res = await executarComTimeout(url, fetchOpts, 8000);

        if (res.status >= 500) {
          this.estaOnline = false;
          return res;
        }

        if (res.status === 401) {
          const renovou = await this.tentarRenovarTokenDirectus();
          if (renovou) {
            const novoToken = this.tokenAcesso || localStorage.getItem('directus_token');
            if (novoToken) {
              headers['Authorization'] = `Bearer ${novoToken}`;
            } else {
              delete headers['Authorization'];
            }
            res = await executarComTimeout(url, { ...fetchOpts, headers }, 8000);
          }
        }

        if (res.ok) {
          this.estaOnline = navigator.onLine;
        }
        return res;
      } catch (networkError) {
        if (!networkError || networkError.name !== 'AbortError') {
          this.estaOnline = false;
        }
        throw networkError;
      }
    },

    async tentarRenovarTokenDirectus() {
      const refreshToken = localStorage.getItem('directus_refresh_token');

      const tentarComModo = async (payload) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        try {
          const res = await fetch(`${this.DIRECTUS_URL}/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(payload),
            signal: controller.signal
          });
          if (res.ok) {
            let data = null;
            try { data = await res.json(); } catch (e) {}
            if (data?.data?.access_token) {
              this.tokenAcesso = data.data.access_token;
              localStorage.setItem('directus_token', this.tokenAcesso);
              if (data.data.refresh_token) {
                localStorage.setItem('directus_refresh_token', data.data.refresh_token);
              }
            } else {
              this.tokenAcesso = null;
              localStorage.removeItem('directus_token');
            }
            this._ultimoRefreshSessaoMs = Date.now();
            return true;
          }
        } finally {
          clearTimeout(timer);
        }
        return false;
      };

      try {
        if (refreshToken) {
          const okJson = await tentarComModo({ refresh_token: refreshToken, mode: 'json' });
          if (okJson) return true;
        }
        const okSession = await tentarComModo({ mode: 'session' });
        if (okSession) {
          if (refreshToken) localStorage.removeItem('directus_refresh_token');
          return true;
        }
      } catch (e) {}
      return false;
    },

    async manterSessaoViva(forcar = false) {
      if (!this.usuarioLogado || !navigator.onLine) return;
      const agora = Date.now();
      if (!forcar && (agora - this._ultimoRefreshSessaoMs < 600000)) return;
      this._ultimoRefreshSessaoMs = agora;
      await this.tentarRenovarTokenDirectus();
    },

    // =========================================================================
    // GETTERS REATIVOS & FILTROS (MÉTODO CANETÃO, MESMO ENDEREÇO & MESMA PARADA)
    // =========================================================================
    limparEnderecoVisual(end) {
      if (!end) return '';
      return end
        .replace(/,\s*N\/A/gi, '')
        .replace(/,\s*(São Paulo|SP)\b.*$/gi, '')
        .replace(/,\s*\d{5}-?\d{3}.*$/gi, '')
        .replace(/,\s*\d{7,8}.*$/gi, '')
        .trim();
    },

    formatarParada(val) {
      if (val === null || val === undefined || val === '') return '-';
      if (typeof val === 'number' && val < 0) return '+' + Math.abs(val);
      if (typeof val === 'string' && Number(val) < 0) return '+' + Math.abs(Number(val));
      return val;
    },

    get totalParadasResumo() {
      const lista = this.pacotesExtraidos || [];
      if (lista.length === 0) return 0;
      const dicRuas = this.obterRuasLimpasDaCarga(lista);
      const chaves = new Set();
      lista.forEach(p => {
        const info = this.extrairRuaENumero(p, dicRuas);
        if (info.rua && !info.isSN && info.numero) {
          chaves.add(`${info.rua}_${info.numero}_${info.cidade}`);
        } else {
          chaves.add(`sn_${Number(p.latitude).toFixed(5)}_${Number(p.longitude).toFixed(5)}`);
        }
      });
      return chaves.size || lista.length;
    },

    get entregasOrdenadasParaSacola() {
      const rank = (e) => {
        if (e.status === 'entregue') return 2;
        if (e.status === 'ausente') return 1;
        return 0;
      };
      return [...this.entregas].sort((a, b) => {
        const rA = rank(a);
        const rB = rank(b);
        if (rA !== rB) return rA - rB;
        return (Number(a.ordem_entrega) || 0) - (Number(b.ordem_entrega) || 0);
      });
    },

    get naoEntregues() {
      return this.entregas.filter(e => e.status !== 'entregue');
    },

    get entregaAtual() {
      if (this.entregaSelecionadaId) {
        const sel = this.entregas.find(e => e.id === this.entregaSelecionadaId);
        if (sel && sel.status !== 'entregue') return sel;
      }
      const primeiroPronto = this.entregas.find(e => e.status === 'conferido' || (e.status === 'pendente' && this.idsConferidos.has(e.id)));
      if (primeiroPronto) return primeiroPronto;
      const primeiroNaoEntregue = this.entregas.find(e => e.status === 'pendente');
      if (primeiroNaoEntregue) return primeiroNaoEntregue;
      const primeiroAusente = this.entregas.find(e => e.status === 'ausente');
      if (primeiroAusente) return primeiroAusente;
      return null;
    },

    get ehMesmaRuaQueAnterior() {
      if (!this.entregaAtual) return false;
      const idx = this.entregas.findIndex(e => e.id === this.entregaAtual.id);
      if (idx <= 0) return false;
      const anterior = this.entregas[idx - 1];
      const ruaAtual = (this.entregaAtual.endereco || '').split(',')[0].toLowerCase().trim();
      const ruaAnterior = (anterior.endereco || '').split(',')[0].toLowerCase().trim();
      return ruaAtual === ruaAnterior;
    },

    get pacotesMesmoLocal() {
      if (!this.entregaAtual) return [];
      const cur = this.entregaAtual;
      const dicRuas = this.obterRuasLimpasDaCarga(this.entregas);
      const lista = this.naoEntregues.filter(e => this.saoMesmoEnderecoExato(e, cur, dicRuas));

      if (lista.length > 1 && 'vibrate' in navigator) navigator.vibrate(80);
      return lista;
    },

    get pacotesMesmaParadaOutrosEnderecos() {
      if (!this.entregaAtual) return [];
      const cur = this.entregaAtual;
      const paradaCur = Number(cur.parada_shopee);
      if (!paradaCur || isNaN(paradaCur) || paradaCur <= 0) return [];
      const dicRuas = this.obterRuasLimpasDaCarga(this.entregas);
      return this.naoEntregues.filter(e =>
        Number(e.parada_shopee) === paradaCur &&
        !this.saoMesmoEnderecoExato(e, cur, dicRuas)
      );
    },

    get entregasNoBairroRestantes() {
      if (!this.entregaAtual) return 0;
      const bAtual = this.normalizarTextoBasico(this.entregaAtual.bairro || '');
      return this.naoEntregues.filter(e => this.normalizarTextoBasico(e.bairro || '') === bAtual).length;
    },

    get entregasFiltradas() {
      if (!this.termoBusca) return [];
      const t = this.termoBusca.toLowerCase().trim();
      const apenasNumeros = /^\d+$/.test(t);

      return this.entregasOrdenadasParaSacola.filter(e => {
        const paradaStr = this.formatarParada(e.parada_shopee).toString().toLowerCase();
        const ordemStr = this.formatarParada(e.ordem_shopee).toString().toLowerCase();
        const sacolaNum = Math.ceil(e.ordem_entrega / 10).toString();
        const canetaoStr = e.ordem_entrega.toString();
        const rastreioCompleto = (e.codigo_rastreio || '').toLowerCase();
        const finalRastreio = rastreioCompleto.slice(-4);

        if (canetaoStr === t || paradaStr === t || ordemStr === t || sacolaNum === t) return true;
        if (t.startsWith('#') && t.replace('#', '') === canetaoStr) return true;
        if (t.startsWith('+') && t === paradaStr) return true;

        if (finalRastreio === t || (t.length >= 3 && finalRastreio.endsWith(t))) return true;

        if (apenasNumeros && t.length <= 3 && canetaoStr !== t) return false;

        return (e.endereco && e.endereco.toLowerCase().includes(t)) ||
               (e.bairro && e.bairro.toLowerCase().includes(t)) ||
               rastreioCompleto.includes(t);
      });
    },

    getTextoStatusAssinatura() {
      if (this.planoAtivo === 'vitalicio') return 'Assinatura Ativa (VITALÍCIO)';
      if (this.statusAssinatura === 'vencido' || !this.assinaturaValida) return 'Assinatura Expirada ⚠️';
      let nomePlano = 'Plano Semanal';
      if (this.planoAtivo === 'mensal') nomePlano = 'Plano Mensal';
      else if (this.planoAtivo === 'gratuito' || this.statusAssinatura === 'trial') nomePlano = 'Período de Teste';

      if (!this.dataExpiracao) return 'Teste Grátis (Começa na 1ª rota)';
      const exp = new Date(this.dataExpiracao);
      const agora = new Date();
      const diffDias = Math.ceil((exp - agora) / (1000 * 60 * 60 * 24));
      if (diffDias <= 0) return 'Assinatura Expirada ⚠️';
      return `${nomePlano} • Vence em ${exp.toLocaleDateString('pt-BR')} (${diffDias}d restantes)`;
    },

    // =========================================================================
    // INICIALIZAÇÃO DO APP (COM TRAVA VOLTAR, KEEP-ALIVE, PNR & SYNC CROSS-DEVICE)
    // =========================================================================
    limparCacheRotasLocal() {
      this.rotaAtivaId = null;
      this.entregas = [];
      this.rotasHistorico = [];
      this.rotaGeometria = null;
      this.idsConferidos.clear();
      this.syncQueue = [];
      localStorage.removeItem('spxrotas_rota_ativa_id');
      localStorage.removeItem('spxrotas_entregas_cache');
      localStorage.removeItem('spxrotas_rotas_historico_cache');
      localStorage.removeItem('spxrotas_rota_geometria');
      localStorage.removeItem('spxrotas_sync_queue');
    },

    async init() {
      this.aplicarTemaVisual();
      this.checarInstalacaoPWA();
      this.instalarTravaBotaoVoltar();

      this.ativarWakeLock();

      window.addEventListener('online', async () => {
        this.estaOnline = true;
        await this.manterSessaoViva(false);
        await this.processarFilaSync();
      });

      window.addEventListener('offline', () => {
        this.estaOnline = false;
      });

      this.intervaloSyncOffline = setInterval(() => {
        if (navigator.onLine && this.syncQueue.length > 0) {
          this.processarFilaSync();
        }
      }, 10000);

      this.intervaloKeepAliveSessao = setInterval(() => {
        if (navigator.onLine && this.usuarioLogado) {
          this.manterSessaoViva(false);
        }
      }, 720000);

      this.intervaloGpsAoVivo = setInterval(() => {
        if (document.visibilityState === 'visible' && this.modo !== 'navegacao') {
          this.capturarPosicaoAoVivoSilenciosa(false);
        }
      }, 45000);

      this.carregarRadaresDoCacheOffline();
      this.carregarPnrsDoCacheOffline();

      await this.verificarAutenticacao();

      if (this.usuarioLogado && this.usuarioId) {
        const cacheOwnerId = localStorage.getItem('spxrotas_cache_owner_id');

        if (cacheOwnerId && String(cacheOwnerId) !== String(this.usuarioId)) {
          this.limparCacheRotasLocal();
        } else {
          const cacheEntregas = localStorage.getItem('spxrotas_entregas_cache');
          if (cacheEntregas) {
            try {
              const parsed = JSON.parse(cacheEntregas);
              if (Array.isArray(parsed)) {
                this.entregas = parsed.filter(e => !e.user_created || String(e.user_created) === String(this.usuarioId));
              }
            } catch (e) {}
          }

          const cacheHistorico = localStorage.getItem('spxrotas_rotas_historico_cache');
          if (cacheHistorico) {
            try {
              const parsedH = JSON.parse(cacheHistorico);
              if (Array.isArray(parsedH)) {
                this.rotasHistorico = parsedH.filter(r => !r.user_created || String(r.user_created) === String(this.usuarioId));
              }
            } catch (e) {}
          }
        }

        localStorage.setItem('spxrotas_cache_owner_id', String(this.usuarioId));
        this.carregarConferidosLocal();

        await this.processarFilaSync();
        await this.sincronizarAssinaturaSaaS();
        if (this.rotaAtivaId) {
          await this.carregarEntregasPorId(this.rotaAtivaId);
          this.carregarTelemetriaLocal();
        } else {
          await this.carregarUltimaRota();
        }
        this.carregarRadaresDoBanco();
        this.carregarPnrsDoBanco();
        setTimeout(() => this.capturarPosicaoAoVivoSilenciosa(false), 3000);
      } else {
        this.limparCacheRotasLocal();
      }

      this.escutarArquivosCompartilhados();

      document.addEventListener('visibilitychange', async () => {
        if (document.visibilityState === 'visible') {
          this.ativarWakeLock();
          this.garantirEstadoGuardaHistorico();
          if (navigator.onLine && this.usuarioLogado) {
            await this.manterSessaoViva(false);
            await this.processarFilaSync();
            const agoraVis = Date.now();
            if (this.rotaAtivaId && this.modo !== 'navegacao' && this.modo !== 'bipador' && (agoraVis - this._ultimoSyncVisibilityMs > 45000)) {
              this._ultimoSyncVisibilityMs = agoraVis;
              await this.carregarEntregasPorId(this.rotaAtivaId);
              this.carregarPnrsDoBanco();
            }
            if (this.modo !== 'navegacao') {
              this.capturarPosicaoAoVivoSilenciosa(false);
            }
          }
        }
      });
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
      localStorage.setItem('spxrotas_tema', novoTema);
      this.aplicarTemaVisual();
      if (this.mapaLeaflet && this.grupoMarcadores) {
        this.desenharPinosERotaNoMapa();
      }
    },

    salvarCacheLocalAgendado() {
      if (this._cacheSaveTimer) clearTimeout(this._cacheSaveTimer);
      this._cacheSaveTimer = setTimeout(() => {
        this.salvarCacheLocal();
      }, 300);
    },

    salvarCacheLocal() {
      if (this.usuarioId) localStorage.setItem('spxrotas_cache_owner_id', String(this.usuarioId));
      if (this.rotaAtivaId) localStorage.setItem('spxrotas_rota_ativa_id', String(this.rotaAtivaId));
      if (this.entregas && this.entregas.length > 0) localStorage.setItem('spxrotas_entregas_cache', JSON.stringify(this.entregas));
      if (this.rotaGeometria) localStorage.setItem('spxrotas_rota_geometria', this.rotaGeometria);
      if (this.coordPartidaSalva) localStorage.setItem('spxrotas_coord_partida', JSON.stringify(this.coordPartidaSalva));
      if (this.coordChegadaSalva) localStorage.setItem('spxrotas_coord_chegada', JSON.stringify(this.coordChegadaSalva));
    },
     // =========================================================================
    // MOTOR DE RADARES BLINDADO & ECONÔMICO (RAIO DE 3KM, ZERO LAG WEBGL)
    // =========================================================================
    carregarRadaresDoCacheOffline() {
      const cacheRadares = localStorage.getItem('spxrotas_radares_cache');
      if (cacheRadares) {
        try {
          const parsed = JSON.parse(cacheRadares);
          if (parsed && parsed.length > 0) {
            this.listaRadares = parsed;
          }
        } catch (e) {}
      }
    },

    async carregarRadaresDoBanco() {
      try {
        let endpoint = '/items/drivexps_radares?limit=1500';

        if (this.entregas && this.entregas.length > 0) {
          let minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
          this.entregas.forEach(p => {
            const lat = Number(p.latitude);
            const lng = Number(p.longitude);
            if (lat && !isNaN(lat)) {
              if (lat < minLat) minLat = lat;
              if (lat > maxLat) maxLat = lat;
            }
            if (lng && !isNaN(lng)) {
              if (lng < minLng) minLng = lng;
              if (lng > maxLng) maxLng = lng;
            }
          });

          const margem = 0.12;
          const latMin = (minLat - margem).toFixed(4);
          const latMax = (maxLat + margem).toFixed(4);
          const lngMin = (minLng - margem).toFixed(4);
          const lngMax = (maxLng + margem).toFixed(4);

          endpoint = `/items/drivexps_radares?filter[latitude][_gte]=${latMin}&filter[latitude][_lte]=${latMax}&filter[longitude][_gte]=${lngMin}&filter[longitude][_lte]=${lngMax}&limit=3500`;
        } else if (this.ultimaLatCarro && this.ultimaLngCarro) {
          const latMin = (this.ultimaLatCarro - 0.18).toFixed(4);
          const latMax = (this.ultimaLatCarro + 0.18).toFixed(4);
          const lngMin = (this.ultimaLngCarro - 0.18).toFixed(4);
          const lngMax = (this.ultimaLngCarro + 0.18).toFixed(4);

          endpoint = `/items/drivexps_radares?filter[latitude][_gte]=${latMin}&filter[latitude][_lte]=${latMax}&filter[longitude][_gte]=${lngMin}&filter[longitude][_lte]=${lngMax}&limit=3500`;
        }

        const res = await this.fetchDirectus(endpoint);
        if (res && res.ok) {
          const data = await res.json();
          if (data && data.data && data.data.length > 0) {
            this.listaRadares = data.data.map(r => ({
              id: r.id || r.osm_id,
              latitude: Number(r.latitude),
              longitude: Number(r.longitude),
              velocidade: Number(r.velocidade) || 60,
              tipo: r.tipo || 'fixo',
              rodovia_rua: r.rodovia_rua || 'Via Monitorada'
            }));

            localStorage.setItem('spxrotas_radares_cache', JSON.stringify(this.listaRadares));

            if (this.modo === 'navegacao' && this.mapaNavGL) {
              this._ultimoRadaresRenderLat = null;
              this.renderizarRadaresNaPistaGL(this.ultimaLatCarro, this.ultimaLngCarro);
            }
          }
        }
      } catch (e) {
        this.carregarRadaresDoCacheOffline();
      }
    },

    renderizarRadaresNaPistaGL(refLat = null, refLng = null) {
      if (!this.mapaNavGL) return;

      const cLat = refLat || this.ultimaLatCarro || this.entregaNavegacao?.latitude;
      const cLng = refLng || this.ultimaLngCarro || this.entregaNavegacao?.longitude;

      if (cLat && cLng && this._ultimoRadaresRenderLat && this._ultimoRadaresRenderLng) {
        const distDesdeUltimo = this.calcularDistancia(this._ultimoRadaresRenderLat, this._ultimoRadaresRenderLng, cLat, cLng);
        if (distDesdeUltimo < 800 && this.marcadoresRadaresGL.length > 0) {
          return;
        }
      }

      if (this.marcadoresRadaresGL && this.marcadoresRadaresGL.length > 0) {
        this.marcadoresRadaresGL.forEach(m => m.remove());
      }
      this.marcadoresRadaresGL = [];

      if (!this.listaRadares || this.listaRadares.length === 0) return;

      this._ultimoRadaresRenderLat = cLat;
      this._ultimoRadaresRenderLng = cLng;

      let candidatos = [];
      for (const r of this.listaRadares) {
        const lat = Number(r.latitude);
        const lng = Number(r.longitude);
        if (!lat || !lng || isNaN(lat) || isNaN(lng)) continue;
        if (cLat && cLng) {
          if (Math.abs(lat - cLat) > 0.028 || Math.abs(lng - cLng) > 0.028) continue;
          const d = (lat - cLat) * (lat - cLat) + (lng - cLng) * (lng - cLng);
          candidatos.push({ r, d });
        } else {
          candidatos.push({ r, d: 0 });
          if (candidatos.length >= 25) break;
        }
      }

      if (cLat && cLng) {
        candidatos.sort((a, b) => a.d - b.d);
      }

      candidatos.slice(0, 25).forEach(({ r }) => {
        const lat = Number(r.latitude);
        const lng = Number(r.longitude);

        const el = document.createElement('div');
        el.className = 'radar-pino-pista';
        el.title = `Radar ${r.velocidade || 60} km/h - ${r.rodovia_rua || 'Via'}`;
        el.innerHTML = `
          <div class="radar-pino-disco">
            <span class="radar-pino-vel">${r.velocidade || 60}</span>
          </div>
          <div class="radar-pino-haste"></div>
        `;

        const marcador = new maplibregl.Marker({
          element: el,
          anchor: 'bottom',
          rotationAlignment: 'viewport'
        })
        .setLngLat([lng, lat])
        .addTo(this.mapaNavGL);

        this.marcadoresRadaresGL.push(marcador);
      });
    },

    tocarBipeExcessoVelocidade() {
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!this.audioContextBipe && AudioContextClass) {
          this.audioContextBipe = new AudioContextClass();
        }
        if (this.audioContextBipe && this.audioContextBipe.state === 'suspended') {
          this.audioContextBipe.resume();
        }
        if (this.audioContextBipe) {
          const osc = this.audioContextBipe.createOscillator();
          const gain = this.audioContextBipe.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(880, this.audioContextBipe.currentTime);
          gain.gain.setValueAtTime(0.20, this.audioContextBipe.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.01, this.audioContextBipe.currentTime + 0.16);
          osc.connect(gain);
          gain.connect(this.audioContextBipe.destination);
          osc.start();
          osc.stop(this.audioContextBipe.currentTime + 0.17);
        }
      } catch (e) {}
    },

    calcularDistanciaPontoAteRota(pLat, pLng) {
      if (!this.coordenadasRotaAtual || this.coordenadasRotaAtual.length < 2) return 9999;
      let menorDist = Infinity;
      const rad = Math.PI / 180;
      const cosLat = Math.cos(pLat * rad);
      const mPorLng = 111320 * cosLat;
      const mPorLat = 110540;

      for (let i = 0; i < this.coordenadasRotaAtual.length - 1; i++) {
        const pA = this.coordenadasRotaAtual[i];
        const pB = this.coordenadasRotaAtual[i + 1];
        const lngA = pA[0], latA = pA[1];
        const lngB = pB[0], latB = pB[1];

        const dx = (lngB - lngA) * mPorLng;
        const dy = (latB - latA) * mPorLat;
        const L2 = dx * dx + dy * dy;
        if (L2 === 0) continue;

        const px = (pLng - lngA) * mPorLng;
        const py = (pLat - latA) * mPorLat;
        let t = (px * dx + py * dy) / L2;
        t = Math.max(0, Math.min(1, t));

        const projX = t * dx;
        const projY = t * dy;

        const distM = Math.sqrt((px - projX) * (px - projX) + (py - projY) * (py - projY));
        if (distM < menorDist) menorDist = distM;
      }
      return menorDist;
    },

    verificarRadaresProximos(lat, lng, headingCarro) {
      if (!this.listaRadares || this.listaRadares.length === 0) {
        this.radarProximoAlerta = null;
        this.radarExcessoVelocidade = false;
        if (this.intervaloBipeExcesso) { clearInterval(this.intervaloBipeExcesso); this.intervaloBipeExcesso = null; }
        return;
      }

      let radarMaisProximo = null;
      let menorDistancia = Infinity;
      const temRotaAtiva = this.coordenadasRotaAtual && this.coordenadasRotaAtual.length >= 2;

      const viaAtualCarro = (this.nomeRuaAtualCarro || this.nomeRuaPisoAtual || '').toLowerCase().trim();
      const carroEstaEmMarginalOuBairro = viaAtualCarro.includes('marginal') || viaAtualCarro.includes('rua') || viaAtualCarro.includes('avenida') || viaAtualCarro.includes('alameda');
      const carroNaoEstaNaRodovia = !viaAtualCarro.includes('rodovia') && !viaAtualCarro.includes('sp-') && !viaAtualCarro.includes('br-');

      for (const r of this.listaRadares) {
        const rLat = Number(r.latitude);
        const rLng = Number(r.longitude);

        if (Math.abs(lat - rLat) > 0.0045 || Math.abs(lng - rLng) > 0.0045) continue;

        const dist = this.calcularDistancia(lat, lng, rLat, rLng);

        if (dist <= 350 && dist < menorDistancia) {
          const viaRadar = (r.rodovia_rua || '').toLowerCase().trim();
          const radarEhDeRodoviaExpressa = viaRadar.includes('rodovia') || viaRadar.includes('sp-') || viaRadar.includes('br-') || r.velocidade >= 80;

          if (radarEhDeRodoviaExpressa && carroEstaEmMarginalOuBairro && carroNaoEstaNaRodovia) {
            continue;
          }

          if (temRotaAtiva) {
            const distRadarAteRota = this.calcularDistanciaPontoAteRota(rLat, rLng);
            if (distRadarAteRota > 35) continue;
          }

          const anguloAteRadar = this.calcularBearing(lat, lng, rLat, rLng);
          let diffAngulo = Math.abs(anguloAteRadar - headingCarro);
          if (diffAngulo > 180) diffAngulo = 360 - diffAngulo;

          if (diffAngulo <= 55 || this.velocidadeGPS <= 12) {
            menorDistancia = dist;
            radarMaisProximo = { ...r, distMetros: Math.round(dist) };
          }
        }
      }

      if (radarMaisProximo) {
        this.radarProximoAlerta = radarMaisProximo;
        this.distanciaRadarTexto = radarMaisProximo.distMetros > 1000
          ? (radarMaisProximo.distMetros / 1000).toFixed(1) + ' km'
          : radarMaisProximo.distMetros + ' m';

        const velLimite = Number(radarMaisProximo.velocidade) || 60;
        const acimaLimite = this.velocidadeGPS > velLimite;
        this.radarExcessoVelocidade = acimaLimite;

        if (this.radarVozAnunciadaId !== radarMaisProximo.id && radarMaisProximo.distMetros <= 300) {
          this.radarVozAnunciadaId = radarMaisProximo.id;
          this.falarTexto(`Atenção: Radar à frente, limite ${velLimite} por hora`);
        }

        if (acimaLimite) {
          if (!this.intervaloBipeExcesso) {
            this.tocarBipeExcessoVelocidade();
            if ('vibrate' in navigator) navigator.vibrate([80, 50, 80]);
            this.intervaloBipeExcesso = setInterval(() => {
              if (this.radarExcessoVelocidade) this.tocarBipeExcessoVelocidade();
            }, 850);
          }
        } else {
          if (this.intervaloBipeExcesso) { clearInterval(this.intervaloBipeExcesso); this.intervaloBipeExcesso = null; }
        }
      } else {
        this.radarProximoAlerta = null;
        this.radarExcessoVelocidade = false;
        this.radarVozAnunciadaId = null;
        if (this.intervaloBipeExcesso) { clearInterval(this.intervaloBipeExcesso); this.intervaloBipeExcesso = null; }
      }
    },

    // =========================================================================
    // CONTROLES DE ENTREGA INSTANTÂNEOS (OPTIMISTIC UI + ANTI-DUPLO-TOQUE)
    // =========================================================================
    reabrirEntrega(item) {
      if (!item) return;
      const statusRetorno = this.idsConferidos.has(item.id) ? 'conferido' : 'pendente';
      item.entregue_em = null;
      item.tempo_atendimento_seg = null;
      this.salvarAuditoriaEntregaLocal(this.rotaAtivaId, item.id, { entregue_em: null, tempo_atendimento_seg: null });
      this.atualizarStatus(item.id, statusRetorno, { entregue_em: null, tempo_atendimento_seg: null });
      this.entregaSelecionadaId = item.id;
      if ('vibrate' in navigator) navigator.vibrate([40, 40]);
    },

    pularEntrega(entrega) {
      if (!entrega) return;
      const agora = Date.now();
      if (this._processandoBaixa || (agora - this._ultimoClickBaixaMs < 700)) return;
      this._ultimoClickBaixaMs = agora;
      this._processandoBaixa = true;

      try {
        this.entregaSelecionadaId = null;
        this.atualizarStatus(entrega.id, 'ausente');
        if ('vibrate' in navigator) navigator.vibrate(35);
        setTimeout(() => this.capturarPosicaoAoVivoSilenciosa(false), 100);
      } finally {
        setTimeout(() => { this._processandoBaixa = false; }, 350);
      }
    },

    concluirEntrega(entrega) {
      if (!entrega) return;
      const agora = Date.now();
      if (this._processandoBaixa || (agora - this._ultimoClickBaixaMs < 700)) return;
      this._ultimoClickBaixaMs = agora;
      this._processandoBaixa = true;

      try {
        const dicRuas = this.obterRuasLimpasDaCarga(this.entregas);
        const mesmoLocal = this.naoEntregues.filter(e => this.saoMesmoEnderecoExato(e, entrega, dicRuas));

        if (mesmoLocal.length > 1) {
          const endCurto = this.limparEnderecoVisual(entrega.endereco) || 'este endereço';
          const conf = confirm(`Há ${mesmoLocal.length} pacotes neste mesmo endereço (${endCurto}). Deseja marcar TODOS como entregues?`);
          if (conf) {
            this.entregaSelecionadaId = null;
            for (const p of mesmoLocal) {
              this.registrarConclusaoComTelemetria(p, 'entregue');
            }
            if ('vibrate' in navigator) navigator.vibrate([40, 30, 40]);
            setTimeout(() => this.capturarPosicaoAoVivoSilenciosa(false), 150);
            return;
          }
        }

        this.entregaSelecionadaId = null;
        this.registrarConclusaoComTelemetria(entrega, 'entregue');
        if ('vibrate' in navigator) navigator.vibrate(40);
        setTimeout(() => this.capturarPosicaoAoVivoSilenciosa(false), 150);
      } finally {
        setTimeout(() => { this._processandoBaixa = false; }, 350);
      }
    },

    registrarConclusaoComTelemetria(entrega, status) {
      const agora = Date.now();
      this.iniciarTelemetriaSeNecessario();

      let tempoAtendimentoSec = 60;
      if (this.telemetria.momentoChegadaUltimaParada) {
        tempoAtendimentoSec = Math.max(15, Math.round((agora - this.telemetria.momentoChegadaUltimaParada) / 1000));
      }

      let tempoDeslocamentoSec = 120;
      if (this.telemetria.momentoSaidaUltimaParada) {
        const momentoChegada = this.telemetria.momentoChegadaUltimaParada || agora;
        tempoDeslocamentoSec = Math.max(20, Math.round((momentoChegada - this.telemetria.momentoSaidaUltimaParada) / 1000));
      }

      const entregueEmIso = new Date(agora).toISOString();
      entrega.tempo_atendimento_seg = tempoAtendimentoSec;
      entrega.tempo_deslocamento_seg = tempoDeslocamentoSec;
      entrega.entregue_em = entregueEmIso;

      this.telemetria.tempoAtendimentoMs += (tempoAtendimentoSec * 1000);
      this.telemetria.momentoSaidaUltimaParada = agora;
      this.telemetria.momentoChegadaUltimaParada = null;

      if (this.telemetria.inicioTimestamp) {
        this.telemetria.tempoTotalMs = Math.max(1000, agora - this.telemetria.inicioTimestamp);
      }

      const restantesAposEsta = this.entregas.filter(e => e.status !== 'entregue' && e.id !== entrega.id);
      if (restantesAposEsta.length === 0) {
        this.telemetria.fimTimestamp = agora;
      }

      this.salvarTelemetriaLocal();
      this.salvarAuditoriaEntregaLocal(this.rotaAtivaId, entrega.id, {
        entregue_em: entregueEmIso,
        tempo_atendimento_seg: tempoAtendimentoSec
      });

      this.atualizarStatus(entrega.id, status, {
        entregue_em: entregueEmIso,
        tempo_atendimento_seg: tempoAtendimentoSec
      });

      this.sincronizarTelemetriaRotaBanco(restantesAposEsta.length === 0);
    },

    atualizarStatus(id, novoStatus, dadosExtras = {}) {
      const idx = this.entregas.findIndex(e => e.id === id);
      if (idx !== -1) {
        this.entregas[idx].status = novoStatus;
        if (dadosExtras.entregue_em !== undefined) this.entregas[idx].entregue_em = dadosExtras.entregue_em;
        if (dadosExtras.tempo_atendimento_seg !== undefined) this.entregas[idx].tempo_atendimento_seg = dadosExtras.tempo_atendimento_seg;
      }

      if (novoStatus === 'conferido') {
        this.idsConferidos.add(id);
        this.salvarConferidosLocal();
      }

      this.salvarCacheLocalAgendado();
      if (this.modo === 'mapa') this.desenharPinosERotaNoMapa();

      const payloadBanco = { status: novoStatus };
      if (dadosExtras.entregue_em !== undefined) payloadBanco.entregue_em = dadosExtras.entregue_em;
      if (dadosExtras.tempo_atendimento_seg !== undefined) payloadBanco.tempo_atendimento_seg = dadosExtras.tempo_atendimento_seg;

      this.enfileirarSincronizacao('PATCH', `/items/entregas/${id}`, payloadBanco);
    },

    // =========================================================================
    // MAPA GERAL LEAFLET 2D (CONTRASTE DIURNO / NOTURNO)
    // =========================================================================
    abrirAbaMapa() {
      this.modo = 'mapa';
      setTimeout(() => { this.inicializarOuAtualizarMapa(); }, 150);
    },

    inicializarOuAtualizarMapa() {
      const container = document.getElementById('mapaContainer');
      if (!container) return;

      if (!this.mapaLeaflet) {
        this.mapaLeaflet = L.map('mapaContainer', { zoomControl: false }).setView([-24.1667, -46.7800], 13);
        L.control.zoom({ position: 'bottomright' }).addTo(this.mapaLeaflet);
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(this.mapaLeaflet);
        this.grupoMarcadores = L.featureGroup().addTo(this.mapaLeaflet);
      }

      this.mapaLeaflet.invalidateSize();
      this.desenharPinosERotaNoMapa();
    },

    decodePolyline(str, precision = 5) {
      if (!str) return [];
      let index = 0, lat = 0, lng = 0, coordinates = [], shift = 0, result = 0, byte = null, latitude_change, longitude_change, factor = Math.pow(10, precision);
      while (index < str.length) {
        byte = null; shift = 0; result = 0;
        do { byte = str.charCodeAt(index++) - 63; result |= (byte & 0x1f) << shift; shift += 5; } while (byte >= 0x20);
        latitude_change = ((result & 1) ? ~(result >> 1) : (result >> 1));
        shift = result = 0;
        do { byte = str.charCodeAt(index++) - 63; result |= (byte & 0x1f) << shift; shift += 5; } while (byte >= 0x20);
        longitude_change = ((result & 1) ? ~(result >> 1) : (result >> 1));
        lat += latitude_change; lng += longitude_change;
        coordinates.push([lat / factor, lng / factor]);
      }
      return coordinates;
    },

    desenharPinosERotaNoMapa() {
      if (!this.mapaLeaflet || !this.grupoMarcadores) return;
      this.grupoMarcadores.clearLayers();
      if (this.linhaTrajeto) { this.mapaLeaflet.removeLayer(this.linhaTrajeto); this.linhaTrajeto = null; }

      const isClaro = this.tema === 'claro';
      const corLinhaRota = isClaro ? '#1d4ed8' : '#38bdf8';
      const corPopupTexto = isClaro ? '#0f172a' : '#ffffff';
      const corPopupSub = isClaro ? '#475569' : '#94a3b8';
      const bgSacolaPopup = isClaro ? '#e2e8f0' : '#334155';
      const corSacolaPopup = isClaro ? '#0f172a' : '#ffffff';

      const pontosLinha = [];

      let posCD = null;
      if (this.coordPartidaSalva && this.coordPartidaSalva.latitude) {
        posCD = [this.coordPartidaSalva.latitude, this.coordPartidaSalva.longitude];
      } else if (this.rotaGeometria && this.rotaGeometria.length > 10) {
        const decoded = this.decodePolyline(this.rotaGeometria);
        if (decoded.length > 0) posCD = decoded[0];
      }

      if (posCD) {
        pontosLinha.push(posCD);
        const iconeCD = L.divIcon({
          className: 'custom-pin-cd',
          html: `<div style="background-color: #2563eb; color: #fff; font-size: 15px; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid #ffffff; box-shadow: 0 4px 15px rgba(37,99,235,0.75);">🏭</div>`,
          iconSize: [34, 34], iconAnchor: [17, 17]
        });
        L.marker(posCD, { icon: iconeCD }).bindPopup(`<strong>📍 PONTO DE PARTIDA</strong>`).addTo(this.grupoMarcadores);
      }

      const entregasOrdenadas = [...this.entregas].sort((a, b) => (Number(a.ordem_entrega) || 0) - (Number(b.ordem_entrega) || 0));

      entregasOrdenadas.forEach(p => {
        if (!p.latitude || !p.longitude) return;
        const coord = [p.latitude, p.longitude];
        pontosLinha.push(coord);

        let corFundo = '#ea580c';
        if (this.isPacoteConferido(p)) corFundo = '#16a34a';
        if (p.status === 'entregue') corFundo = '#dc2626';
        if (p.status === 'ausente') corFundo = '#d97706';

        const iconePacote = L.divIcon({
          className: 'custom-pin-pacote',
          html: `<div style="background-color: ${corFundo}; color: #ffffff; font-weight: 900; font-family: monospace; font-size: 11px; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid #ffffff; box-shadow: 0 4px 12px rgba(0,0,0,0.55);">#${p.ordem_entrega}</div>`,
          iconSize: [28, 28], iconAnchor: [14, 14]
        });

        const badgePnrPopup = p.alerta_pnr ? `<div style="background:#fee2e2;color:#991b1b;font-weight:900;font-size:10px;padding:3px 6px;border-radius:6px;margin-bottom:4px;">🚨 ALERTA PNR (${p.pnr_total || 1}x)</div>` : '';
        const popupContent = `
          <div style="font-family: sans-serif; min-width: 170px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
              <strong style="color: #ea580c; font-size: 14px;">Canetão #${p.ordem_entrega}</strong>
              <span style="font-size: 10px; background: ${bgSacolaPopup}; color: ${corSacolaPopup}; padding: 2px 6px; border-radius: 4px; font-weight: 700;">Sacola ${Math.ceil(p.ordem_entrega / 10)}</span>
            </div>
            ${badgePnrPopup}
            <div style="font-size: 12px; font-weight: bold; color: ${corPopupTexto}; margin-bottom: 2px;">${p.endereco}</div>
            <div style="font-size: 10px; color: ${corPopupSub}; margin-bottom: 8px;">${p.bairro} - ${p.cidade}</div>
            <a href="waze://?ll=${p.latitude},${p.longitude}&navigate=yes" style="display: block; background: #ea580c; color: #fff; text-align: center; padding: 6px; border-radius: 8px; font-weight: 900; font-size: 11px; text-decoration: none;">🚗 Abrir no Waze</a>
          </div>
        `;
        L.marker(coord, { icon: iconePacote }).bindPopup(popupContent).addTo(this.grupoMarcadores);
      });

      let posCasa = null;
      if (this.coordChegadaSalva && this.coordChegadaSalva.latitude) {
        posCasa = [this.coordChegadaSalva.latitude, this.coordChegadaSalva.longitude];
      } else if (this.rotaGeometria && this.rotaGeometria.length > 10) {
        const decoded = this.decodePolyline(this.rotaGeometria);
        if (decoded.length > 0) posCasa = decoded[decoded.length - 1];
      }

      if (posCasa) {
        pontosLinha.push(posCasa);
        const iconeCasa = L.divIcon({
          className: 'custom-pin-casa',
          html: `<div style="background-color: #2563eb; color: #fff; font-size: 15px; width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid #ffffff; box-shadow: 0 4px 15px rgba(37,99,235,0.75);">🏠</div>`,
          iconSize: [34, 34], iconAnchor: [17, 17]
        });
        L.marker(posCasa, { icon: iconeCasa }).bindPopup(`<strong>🏠 PONTO DE CHEGADA</strong>`).addTo(this.grupoMarcadores);
      }

      if (this.rotaGeometria && this.rotaGeometria.length > 5) {
        const latlngs = this.decodePolyline(this.rotaGeometria);
        this.linhaTrajeto = L.polyline(latlngs, { color: corLinhaRota, weight: 6, opacity: 0.95 }).addTo(this.mapaLeaflet);
      } else if (pontosLinha.length > 1) {
        this.linhaTrajeto = L.polyline(pontosLinha, { color: corLinhaRota, weight: 5, opacity: 0.85, dashArray: '6, 8' }).addTo(this.mapaLeaflet);
      }

      this.centralizarMapaNaCarga();
    },

    centralizarMapaNaCarga() {
      if (this.mapaLeaflet && this.grupoMarcadores && this.grupoMarcadores.getLayers().length > 0) {
        this.mapaLeaflet.fitBounds(this.grupoMarcadores.getBounds(), { padding: [40, 40] });
      }
    },

    // =========================================================================
    // NAVEGAÇÃO 3D NATIVA (MODO DIA VOYAGER / NOITE + RUA REAL VIA OSRM + PNR)
    // =========================================================================
    falarTexto(texto) {
      if (!this.vozHabilitada || !('speechSynthesis' in window)) return;
      const synth = window.speechSynthesis;
      if (synth.speaking) synth.cancel();
      const u = new SpeechSynthesisUtterance(texto);
      u.lang = 'pt-BR'; u.rate = 1.05;
      synth.speak(u);
    },

    alternarVoz() {
      this.vozHabilitada = !this.vozHabilitada;
      if (this.vozHabilitada) this.falarTexto('Avisos de voz ativados.');
      else if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    },

    textoFalaAlertaPnr(entrega) {
      if (!entrega || !entrega.alerta_pnr) return '';
      const total = Number(entrega.pnr_total) || 1;
      const comp = entrega.pnr_complementos ? ` (${entrega.pnr_complementos})` : '';
      if (total >= 2) {
        return `Atenção! Endereço com alto índice de P N R${comp}!`;
      }
      return `Atenção: este endereço possui 1 registro de P N R${comp}!`;
    },

    async atualizarNomeRuaRealOSRM(lat, lng, heading, forcar = false) {
      if (!navigator.onLine || this._buscandoRuaReal || !lat || !lng) return;
      const agora = Date.now();
      const distDesdeUlt = (this._ultimaRuaRealLat && this._ultimaRuaRealLng)
        ? this.calcularDistancia(this._ultimaRuaRealLat, this._ultimaRuaRealLng, lat, lng)
        : 999;

      if (!forcar && distDesdeUlt < 40 && (agora - this._ultimoRuaRealTs < 8000)) return;
      if (forcar && (agora - this._ultimoRuaRealTs < 3500)) return;

      this._buscandoRuaReal = true;
      this._ultimoRuaRealTs = agora;
      this._ultimaRuaRealLat = lat;
      this._ultimaRuaRealLng = lng;

      try {
        let url = `${this.OSRM_ROUTER_URL}/nearest/v1/driving/${lng},${lat}?number=1`;
        if (heading !== null && !isNaN(heading) && this.velocidadeGPS >= 4) {
          const dir = ((Math.round(heading) % 360) + 360) % 360;
          url += `&bearings=${dir},45`;
        }
        const res = await fetch(url, { signal: AbortSignal.timeout(1500) });
        if (res.ok) {
          const data = await res.json();
          const nome = data?.waypoints?.[0]?.name;
          if (nome && nome.trim() !== '') {
            this.nomeRuaAtualCarro = nome.trim();
            const p = document.getElementById('placaRuaCarro');
            if (p) p.innerText = this.nomeRuaAtualCarro;
          }
        }
      } catch (e) {
      } finally {
        this._buscandoRuaReal = false;
      }
    },

    projetarPontoNaRota(lat, lng, headingCarro) {
      if (!this.coordenadasRotaAtual || this.coordenadasRotaAtual.length < 2) {
        return { lat, lng, distRota: 0, headingSegmento: null, indiceSegmento: 0, sentidoOposto: false };
      }

      let menorDist = Infinity;
      let pontoProjetado = { lat, lng };
      let headingDoSegmento = null;
      let indiceMaisProximo = 0;

      const rad = Math.PI / 180;
      const cosLat = Math.cos(lat * rad);
      const mPorLng = 111320 * cosLat;
      const mPorLat = 110540;

      for (let i = 0; i < this.coordenadasRotaAtual.length - 1; i++) {
        const pA = this.coordenadasRotaAtual[i];
        const pB = this.coordenadasRotaAtual[i + 1];

        const lngA = pA[0], latA = pA[1];
        const lngB = pB[0], latB = pB[1];

        const dx = (lngB - lngA) * mPorLng;
        const dy = (latB - latA) * mPorLat;
        const L2 = dx * dx + dy * dy;

        if (L2 === 0) continue;

        const px = (lng - lngA) * mPorLng;
        const py = (lat - latA) * mPorLat;

        let t = (px * dx + py * dy) / L2;
        t = Math.max(0, Math.min(1, t));

        const projX = t * dx;
        const projY = t * dy;

        const distM = Math.sqrt((px - projX) * (px - projX) + (py - projY) * (py - projY));

        if (distM < menorDist) {
          menorDist = distM;
          pontoProjetado = {
            lat: latA + t * (latB - latA),
            lng: lngA + t * (lngB - lngA)
          };
          headingDoSegmento = this.calcularBearing(latA, lngA, latB, lngB);
          indiceMaisProximo = i;
        }
      }

      if (headingCarro !== null && headingDoSegmento !== null) {
        let diff = Math.abs(headingCarro - headingDoSegmento);
        if (diff > 180) diff = 360 - diff;
        if (diff > 55) {
          return {
            lat,
            lng,
            distRota: menorDist,
            headingSegmento: null,
            indiceSegmento: indiceMaisProximo,
            sentidoOposto: diff > 100
          };
        }
      }

      if (menorDist <= 20) {
        return {
          lat: pontoProjetado.lat,
          lng: pontoProjetado.lng,
          distRota: menorDist,
          headingSegmento: headingDoSegmento,
          indiceSegmento: indiceMaisProximo,
          sentidoOposto: false
        };
      }

      return { lat, lng, distRota: menorDist, headingSegmento: null, indiceSegmento: indiceMaisProximo, sentidoOposto: false };
    },

    async iniciarNavegacaoNativa(entrega) {
      if (!navigator.geolocation) { alert('GPS não suportado.'); return; }

      if (this.watchPositionId) {
        navigator.geolocation.clearWatch(this.watchPositionId);
        this.watchPositionId = null;
      }

      this.ativarWakeLock();
      if (!entrega.is_gps_livre) {
        this.iniciarTelemetriaSeNecessario();
      }
      this._ultimoTickMovimentoMs = Date.now();
      this._ultimaCamLat = null;
      this._ultimaCamLng = null;
      this._ultimaCamBearing = null;
      this._ultimoRadaresRenderLat = null;
      this._ultimoRadaresRenderLng = null;
      this._ultimaRuaRealLat = null;
      this._ultimaRuaRealLng = null;
      this._ultimoRuaRealTs = 0;

      this.entregaNavegacao = entrega;
      this.modo = 'navegacao';

      if (entrega.is_sem_destino) {
        this.nomeProximaRua = 'Modo Copiloto • Radares Ativos';
        this.nomeRuaPisoAtual = 'Monitorando Via';
        this.nomeRuaAtualCarro = 'Localizando via...';
        this.instrucaoAtual = 'Monitorando radares na pista...';
        this.distanciaProximaManobra = 'LIVRE';
        this.subInstrucaoEmSeguida = '40 Mil Radares Ativos';
      } else {
        this.nomeProximaRua = entrega ? entrega.endereco : 'Destino';
        this.nomeRuaPisoAtual = entrega?.endereco?.split(',')[0] || 'Via Atual';
        this.nomeRuaAtualCarro = this.nomeRuaPisoAtual;
        this.instrucaoAtual = entrega.is_gps_livre
          ? `Calculando rota para ${entrega.endereco}...`
          : `Iniciando rota para o Canetão #${entrega?.ordem_entrega}...`;
        this.distanciaProximaManobra = '...';
        this.subInstrucaoEmSeguida = entrega.is_gps_livre ? entrega.bairro : `Canetão #${entrega?.ordem_entrega}`;
      }

      this.iconeManobraNav = entrega.is_sem_destino ? '📡' : '⬆️';
      this.chegadaAnunciada = false;
      this.alertaRetornoFalado = false;
      this.alertaPnrProximidadeFalado = false;
      this.velocidadeGPS = 0;
      this.mapaArrastadoPeloUsuario = false;
      if (this.timeoutRecentralizar) clearTimeout(this.timeoutRecentralizar);
      this.coordenadasRotaAtual = [];
      this.contadorForaDaRota = 0;
      this.recalculandoRota = false;
      this._ultPosOffRoadRecalc = null;
      this.radarProximoAlerta = null;
      this.radarExcessoVelocidade = false;
      this.radarVozAnunciadaId = null;

      if (!entrega.is_gps_livre && entrega.is_volumoso) {
        const local = entrega.nota_local || 'veículo';
        setTimeout(() => {
          this.falarTexto(`Atenção: Canetão número ${entrega.ordem_entrega} é pacote volumoso! Guardado em: ${local}`);
        }, 1200);
      }

      setTimeout(() => { this.inicializarMapaNavGL(entrega); }, 250);
    },

    inicializarMapaNavGL(entrega) {
      const container = document.getElementById('mapaNavGL');
      if (!container) return;
      if (this.mapaNavGL) { this.mapaNavGL.remove(); this.mapaNavGL = null; }

      const isClaro = this.tema === 'claro';
      const bearingInicialSeguro = (this.ultimoHeadingEmMovimento !== null) ? this.ultimoHeadingEmMovimento : 0;
      this.headingAtual = bearingInicialSeguro;

      this.mapaNavGL = new maplibregl.Map({
        container: 'mapaNavGL',
        style: isClaro
          ? 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json'
          : 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
        center: [entrega.longitude || -46.7800, entrega.latitude || -24.1667],
        zoom: 16.8,
        pitch: 42,
        bearing: bearingInicialSeguro,
        attributionControl: false
      });

      const pausarCameraAutomatica = () => {
        this.mapaArrastadoPeloUsuario = true;
        if (this.timeoutRecentralizar) clearTimeout(this.timeoutRecentralizar);
        this.timeoutRecentralizar = setTimeout(() => {
          this.mapaArrastadoPeloUsuario = false;
        }, 8000);
      };

      this.mapaNavGL.on('dragstart', pausarCameraAutomatica);
      this.mapaNavGL.on('zoomstart', (e) => { if (e.originalEvent) pausarCameraAutomatica(); });
      this.mapaNavGL.on('rotatestart', (e) => { if (e.originalEvent) pausarCameraAutomatica(); });
      this.mapaNavGL.on('pitchstart', (e) => { if (e.originalEvent) pausarCameraAutomatica(); });
      this.mapaNavGL.on('touchstart', (e) => {
        if (e.originalEvent && e.originalEvent.touches && e.originalEvent.touches.length > 1) {
          pausarCameraAutomatica();
        }
      });

      this.mapaNavGL.on('load', () => {
        try {
          const layers = this.mapaNavGL.getStyle().layers || [];

          if (isClaro) {
            layers.forEach(l => {
              const id = l.id.toLowerCase();
              if (l.type === 'symbol' && (id.includes('label') || id.includes('name') || id.includes('street'))) {
                try {
                  this.mapaNavGL.setPaintProperty(l.id, 'text-color', '#0f172a');
                  this.mapaNavGL.setPaintProperty(l.id, 'text-halo-color', '#ffffff');
                  this.mapaNavGL.setPaintProperty(l.id, 'text-halo-width', 2.6);
                  this.mapaNavGL.setLayoutProperty(l.id, 'text-size', [
                    'interpolate', ['linear'], ['zoom'],
                    13, 12, 15, 14.5, 16.8, 16.5, 18.5, 19
                  ]);
                } catch (err) {}
              }
            });
          } else {
            if (this.mapaNavGL.getLayer('background')) {
              this.mapaNavGL.setPaintProperty('background', 'background-color', '#141c2b');
            }

            layers.forEach(l => {
              const id = l.id.toLowerCase();
              const isRoad = id.includes('road') || id.includes('highway') || id.includes('transportation') || id.includes('street');

              if (l.type === 'line' && isRoad) {
                try {
                  if (id.includes('casing')) {
                    this.mapaNavGL.setPaintProperty(l.id, 'line-color', '#182436');
                  } else {
                    this.mapaNavGL.setPaintProperty(l.id, 'line-color', '#25334a');
                  }
                } catch (err) {}
              }

              if (l.type === 'symbol' && (id.includes('label') || id.includes('name') || id.includes('street'))) {
                try {
                  this.mapaNavGL.setPaintProperty(l.id, 'text-color', '#ffffff');
                  this.mapaNavGL.setPaintProperty(l.id, 'text-halo-color', '#090d16');
                  this.mapaNavGL.setPaintProperty(l.id, 'text-halo-width', 2.5);
                  this.mapaNavGL.setLayoutProperty(l.id, 'text-size', [
                    'interpolate', ['linear'], ['zoom'],
                    13, 11, 15, 14, 16.8, 16, 18.5, 18
                  ]);
                } catch (err) {}
              }
            });
          }
        } catch (e) {}

        if (!this.mapaNavGL.getSource('rota-source')) {
          this.mapaNavGL.addSource('rota-source', {
            type: 'geojson',
            data: { type: 'Feature', geometry: { type: 'LineString', coordinates: [] } }
          });
          this.mapaNavGL.addLayer({
            id: 'rota-borda', type: 'line', source: 'rota-source',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': isClaro ? '#1e3a8a' : '#0369a1',
              'line-width': isClaro ? 13 : 12,
              'line-opacity': 0.95
            }
          });
          this.mapaNavGL.addLayer({
            id: 'rota-linha', type: 'line', source: 'rota-source',
            layout: { 'line-join': 'round', 'line-cap': 'round' },
            paint: {
              'line-color': isClaro ? '#2563eb' : '#38bdf8',
              'line-width': 8,
              'line-opacity': 1.0
            }
          });
        }

        this.renderizarRadaresNaPistaGL(entrega.latitude, entrega.longitude);
        this.iniciarGPSContinuoNavegacao();
      });
    },

    iniciarGPSContinuoNavegacao() {
      if (!this.entregaNavegacao) return;

      navigator.geolocation.getCurrentPosition(async (pos) => {
        const sLat = pos.coords.latitude;
        const sLng = pos.coords.longitude;
        this.ultimaLatCarro = sLat;
        this.ultimaLngCarro = sLng;

        if (!this.listaRadares || this.listaRadares.length === 0) {
          this.carregarRadaresDoBanco();
        }

        this.atualizarPosicaoAoVivoTelemetria(sLat, sLng, pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 0, this.headingAtual, true);
        this.renderizarRadaresNaPistaGL(sLat, sLng);
        this.atualizarMarcadorCarroGL(sLat, sLng);
        this.atualizarNomeRuaRealOSRM(sLat, sLng, this.headingAtual, true);

        const bearingPartida = (this.ultimoHeadingEmMovimento !== null) ? this.ultimoHeadingEmMovimento : this.headingAtual;
        this.headingAtual = bearingPartida;
        this._ultimaCamLat = sLat;
        this._ultimaCamLng = sLng;
        this._ultimaCamBearing = bearingPartida;
        this.centralizarNoCarroGL(sLat, sLng, bearingPartida, 0);

        if (this.entregaNavegacao.is_sem_destino) {
          this.distanciaProximaManobra = 'LIVRE';
          this.falarTexto('Modo copiloto ativado. Radares monitorados na via!');
        } else {
          await this.calcularRotaRuaARua(sLat, sLng, this.entregaNavegacao.latitude, this.entregaNavegacao.longitude, false);
        }

        this.watchPositionId = navigator.geolocation.watchPosition(
          (novaPos) => this.processarPosicaoGPS(novaPos),
          (err) => console.warn('Aviso GPS:', err),
          { enableHighAccuracy: true, maximumAge: 0, timeout: 5000 }
        );
      }, () => {
        alert('Não foi possível obter sinal de GPS.');
        this.pararNavegacao();
      }, { enableHighAccuracy: true });
    },

    atualizarLinhaNavGL(coordsLngLat) {
      if (!this.mapaNavGL) return;
      const src = this.mapaNavGL.getSource('rota-source');
      if (src) {
        src.setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: coordsLngLat } });
      }
    },

    async calcularRotaRuaARua(sLat, sLng, eLat, eLng, isRecalculo = false) {
      if (!sLat || !sLng || !eLat || !eLng) return;
      let coordsLngLat = [];
      let routeEncontrada = null;

      if (navigator.onLine) {
        const baseQuery = `overview=full&geometries=geojson&steps=true`;
        const dirParaOSRM = (this.velocidadeGPS >= 3.5 && this.headingAtual !== null && !isNaN(this.headingAtual))
          ? this.headingAtual
          : this.ultimoHeadingEmMovimento;
        const usarBearing = (isRecalculo || this.velocidadeGPS >= 3.5) && dirParaOSRM !== null && !isNaN(dirParaOSRM);
        const dirArredondada = usarBearing ? ((Math.round(dirParaOSRM) % 360) + 360) % 360 : null;
        const coneBearing = this.velocidadeGPS >= 10 ? 45 : 65;

        if (usarBearing && dirArredondada !== null) {
          try {
            const urlComBearing = `${this.OSRM_ROUTER_URL}/route/v1/driving/${sLng},${sLat};${eLng},${eLat}?${baseQuery}&bearings=${dirArredondada},${coneBearing};`;
            const resBearing = await fetch(urlComBearing, { signal: AbortSignal.timeout(2200) });
            if (resBearing.ok) {
              const dataBearing = await resBearing.json();
              if (dataBearing.routes && dataBearing.routes.length > 0) routeEncontrada = dataBearing.routes[0];
            }
          } catch (e) {}
        }

        if (!routeEncontrada) {
          try {
            const urlLocal = `${this.OSRM_ROUTER_URL}/route/v1/driving/${sLng},${sLat};${eLng},${eLat}?${baseQuery}`;
            const resLocal = await fetch(urlLocal, { signal: AbortSignal.timeout(2500) });
            if (resLocal.ok) {
              const dataLocal = await resLocal.json();
              if (dataLocal.routes && dataLocal.routes.length > 0) routeEncontrada = dataLocal.routes[0];
            }
          } catch (e) {}
        }

        if (!routeEncontrada) {
          try {
            const urlPub = `https://router.project-osrm.org/route/v1/driving/${sLng},${sLat};${eLng},${eLat}?${baseQuery}`;
            const resPub = await fetch(urlPub, { signal: AbortSignal.timeout(2500) });
            if (resPub.ok) {
              const dataPub = await resPub.json();
              if (dataPub.routes && dataPub.routes.length > 0) routeEncontrada = dataPub.routes[0];
            }
          } catch (e) {}
        }
      }

      if (!routeEncontrada && !this.entregaNavegacao?.is_gps_livre) {
        const trechoViarioOffline = this.obterTrechoViarioOffline(sLat, sLng, eLat, eLng);
        if (trechoViarioOffline && trechoViarioOffline.length >= 2) {
          coordsLngLat = trechoViarioOffline;
          const distMetros = Math.round(this.calcularDistancia(sLat, sLng, eLat, eLng) * 1.25);
          this.distanciaProximaManobra = distMetros > 1000 ? (distMetros / 1000).toFixed(1) + ' km' : distMetros + ' m';
          this.passosRota = [];
        }
      }

      if (routeEncontrada && routeEncontrada.geometry) {
        coordsLngLat = routeEncontrada.geometry.coordinates.map(c => [Number(c[0]), Number(c[1])]);
        const distMetros = Math.round(routeEncontrada.distance);
        this.distanciaProximaManobra = distMetros > 1000 ? (distMetros / 1000).toFixed(1) + ' km' : distMetros + ' m';
        this.passosRota = routeEncontrada.legs[0]?.steps || [];

        if (this.passosRota.length > 0) {
          const viaSaida = this.passosRota[0].name || this.passosRota[0].ref;
          if (viaSaida && viaSaida.trim() !== '') {
            this.nomeRuaPisoAtual = viaSaida;
            if (!this._ultimaRuaRealTs || (Date.now() - this._ultimoRuaRealTs > 5000)) {
              this.nomeRuaAtualCarro = viaSaida;
            }
          }
        }

        if (isRecalculo) {
          this.passoAtualIndex = (this.passosRota.length > 1 && this.passosRota[0]?.maneuver?.type === 'depart') ? 1 : 0;
          if (this.iconeManobraNav === '↩️') this.iconeManobraNav = '⬆️';
          this.atualizarInstrucaoUI();
        } else {
          this.passoAtualIndex = 0;
          this.avaliarManobraSaida(coordsLngLat);
          this.atualizarInstrucaoUI();
        }
      }

      if (!coordsLngLat || coordsLngLat.length === 0) {
        coordsLngLat = [[Number(sLng), Number(sLat)], [Number(eLng), Number(eLat)]];
        const distReta = Math.round(this.calcularDistancia(sLat, sLng, eLat, eLng));
        this.distanciaProximaManobra = distReta > 1000 ? (distReta / 1000).toFixed(1) + ' km' : distReta + ' m';
      }

      this.coordenadasRotaAtual = coordsLngLat;
      this.atualizarLinhaNavGL(coordsLngLat);
      this.atualizarMarcadorDestinoGL(eLat, eLng);

      if (!isRecalculo && coordsLngLat.length > 1) {
        const bearingInicialSeguro = (this.ultimoHeadingEmMovimento !== null) ? this.ultimoHeadingEmMovimento : this.headingAtual;
        if (!this.mapaArrastadoPeloUsuario) this.centralizarNoCarroGL(sLat, sLng, bearingInicialSeguro, 500);
      }
    },

    avaliarManobraSaida(coordsRota) {
      if (!coordsRota || coordsRota.length < 2 || this.alertaRetornoFalado) return;

      const bearingFrenteCarro = (this.ultimoHeadingEmMovimento !== null) ? this.ultimoHeadingEmMovimento : this.headingAtual;
      const bearingPrimeiroSegmento = this.calcularBearing(coordsRota[0][1], coordsRota[0][0], coordsRota[1][1], coordsRota[1][0]);

      let diff = Math.abs(bearingFrenteCarro - bearingPrimeiroSegmento);
      if (diff > 180) diff = 360 - diff;

      const primeiroStep = this.passosRota[0] || {};
      const nomeViaAtual = (this.nomeRuaAtualCarro || this.nomeRuaPisoAtual || '').toLowerCase().trim();
      const ehViaExpressaComCanteiro = nomeViaAtual.includes('rodovia') || nomeViaAtual.includes('sp-') || nomeViaAtual.includes('br-') || (nomeViaAtual.includes('avenida') && !nomeViaAtual.includes('rua'));
      const alvoFala = this.entregaNavegacao?.is_gps_livre
        ? (this.entregaNavegacao?.endereco || 'seu destino')
        : `o Canetão ${this.entregaNavegacao?.ordem_entrega}`;

      const avisoPnr = (!this.entregaNavegacao?.is_gps_livre && this.entregaNavegacao?.alerta_pnr)
        ? ` ${this.textoFalaAlertaPnr(this.entregaNavegacao)}`
        : '';

      if (primeiroStep.maneuver?.modifier === 'uturn' || diff > 130) {
        this.alertaRetornoFalado = true;

        if (ehViaExpressaComCanteiro) {
          this.instrucaoAtual = 'Destino no sentido oposto. Siga até o retorno oficial';
          this.iconeManobraNav = '⬆️';
          this.falarTexto(`Atenção: Destino no sentido oposto. Siga em frente até o retorno oficial para ${alvoFala}.${avisoPnr}`);
        } else {
          this.instrucaoAtual = `Faça o retorno na ${this.nomeRuaAtualCarro || 'mesma via'}`;
          this.iconeManobraNav = '↩️';
          this.falarTexto(`Atenção: Destino atrás de você. Faça o retorno na ${this.nomeRuaAtualCarro || 'mesma rua'} para ${alvoFala}.${avisoPnr}`);
        }
      } else {
        if (!this.alertaRetornoFalado) {
          let textoInicio = this.entregaNavegacao?.is_gps_livre
            ? `Iniciando navegação para ${this.entregaNavegacao?.endereco || 'seu destino'}`
            : `Iniciando rota para Canetão número ${this.entregaNavegacao?.ordem_entrega}, na ${this.entregaNavegacao?.endereco}`;
          if (!this.entregaNavegacao?.is_gps_livre && this.entregaNavegacao?.is_volumoso) {
            textoInicio += `. Pacote volumoso guardado em: ${this.entregaNavegacao.nota_local || 'veículo'}`;
          }
          textoInicio += avisoPnr;
          this.falarTexto(textoInicio);
          this.alertaRetornoFalado = true;
        }
      }
    },

    atualizarMarcadorDestinoGL(lat, lng) {
      if (!this.mapaNavGL || !lat || !lng) return;
      const numCanetao = this.entregaNavegacao ? this.entregaNavegacao.ordem_entrega : '';
      let corFundo = '#ea580c';
      if (this.entregaNavegacao?.is_gps_livre) {
        corFundo = '#0284c7';
      } else if (this.entregaNavegacao?.alerta_pnr) {
        corFundo = '#dc2626';
      } else {
        if (this.isPacoteConferido(this.entregaNavegacao)) corFundo = '#16a34a';
        if (this.entregaNavegacao?.status === 'entregue') corFundo = '#dc2626';
        if (this.entregaNavegacao?.status === 'ausente') corFundo = '#d97706';
      }

      const textoPin = this.entregaNavegacao?.is_gps_livre ? `${numCanetao}` : `#${numCanetao}`;

      if (this.marcadorDestinoGL) {
        this.marcadorDestinoGL.setLngLat([lng, lat]);
        const elPin = document.getElementById('pinDestinoNav');
        if (elPin) { elPin.style.backgroundColor = corFundo; elPin.innerText = textoPin; }
        return;
      }

      const el = document.createElement('div');
      el.innerHTML = `
        <div id="pinDestinoNav" style="background-color: ${corFundo}; color: #ffffff; font-weight: 900; font-family: monospace; font-size: 11px; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2.5px solid #ffffff; box-shadow: 0 3px 10px rgba(0,0,0,0.85); cursor: pointer;">
          ${textoPin}
        </div>
      `;
      this.marcadorDestinoGL = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([lng, lat]).addTo(this.mapaNavGL);
    },

    atualizarMarcadorCarroGL(lat, lng) {
      if (!this.mapaNavGL) return;
      if (!this.marcadorCarroGL) {
        const el = document.createElement('div');
        el.className = 'fiorino-container';
        el.innerHTML = `
          <div class="fiorino-aura"></div>
          <div class="fiorino-svg-wrapper">
            <svg width="24" height="42" viewBox="0 0 40 70" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="10" width="4" height="12" rx="2" fill="#111"/>
              <rect x="34" y="10" width="4" height="12" rx="2" fill="#111"/>
              <rect x="2" y="48" width="4" height="12" rx="2" fill="#111"/>
              <rect x="34" y="48" width="4" height="12" rx="2" fill="#111"/>
              <rect x="4" y="4" width="32" height="62" rx="6" fill="#ea580c"/>
              <rect x="10" y="60" width="20" height="3" fill="#333"/>
              <path d="M 6 18 L 34 18 L 32 26 L 8 26 Z" fill="#1e293b"/>
              <rect x="6" y="28" width="28" height="30" rx="2" fill="#c2410c"/>
              <rect x="6" y="2" width="6" height="3" rx="1" fill="#fef08a"/>
              <rect x="28" y="2" width="6" height="3" rx="1" fill="#fef08a"/>
              <rect x="6" y="65" width="5" height="3" rx="1" fill="#ef4444"/>
              <rect x="29" y="65" width="5" height="3" rx="1" fill="#ef4444"/>
            </svg>
          </div>
          <div class="fiorino-placa-rua" id="placaRuaCarro">${this.nomeRuaAtualCarro || 'Sua Posição'}</div>
        `;
        this.marcadorCarroGL = new maplibregl.Marker({ element: el, anchor: 'center', rotationAlignment: 'viewport' })
          .setLngLat([lng, lat])
          .addTo(this.mapaNavGL);
      } else {
        this.marcadorCarroGL.setLngLat([lng, lat]);
        const p = document.getElementById('placaRuaCarro');
        if (p) p.innerText = this.nomeRuaAtualCarro || 'Sua Posição';
      }
    },

    centralizarNoCarroGL(lat, lng, bearing, duracao = 800) {
      if (!this.mapaNavGL) return;

      let zoomDinamico = 16.8;
      if (this.velocidadeGPS > 75) zoomDinamico = 15.5;
      else if (this.velocidadeGPS > 35) zoomDinamico = 16.2;
      else zoomDinamico = 16.8;

      this.mapaNavGL.easeTo({
        center: [lng, lat],
        bearing: (bearing !== undefined && bearing !== null) ? bearing : this.headingAtual,
        pitch: 42,
        zoom: zoomDinamico,
        padding: { top: 250, bottom: 30, left: 0, right: 0 },
        duration: duracao,
        easing: (t) => t
      });
    },

    centralizarCarroManual() {
      this.mapaArrastadoPeloUsuario = false;
      this._ultimaCamLat = null;
      if (this.timeoutRecentralizar) clearTimeout(this.timeoutRecentralizar);
      if (this.ultimaLatCarro && this.ultimaLngCarro) {
        this._ultimaCamLat = this.ultimaLatCarro;
        this._ultimaCamLng = this.ultimaLngCarro;
        this._ultimaCamBearing = this.headingAtual;
        this.centralizarNoCarroGL(this.ultimaLatCarro, this.ultimaLngCarro, this.headingAtual, 400);
      }
    },

    async processarPosicaoGPS(pos) {
      if (!this.entregaNavegacao) return;

      const isGpsLivre = Boolean(this.entregaNavegacao.is_gps_livre);
      const isSemDestino = Boolean(this.entregaNavegacao.is_sem_destino);
      const destLat = this.entregaNavegacao.latitude;
      const destLng = this.entregaNavegacao.longitude;

      const rawLat = pos.coords.latitude;
      const rawLng = pos.coords.longitude;
      const accuracy = pos.coords.accuracy || 15;
      this.velocidadeGPS = pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 0;
      const agoraGps = Date.now();

      if (!isGpsLivre && this.ultimaLatCarro && this.ultimaLngCarro) {
        const distMov = this.calcularDistancia(this.ultimaLatCarro, this.ultimaLngCarro, rawLat, rawLng);
        if (distMov >= 3.0 && this.velocidadeGPS >= 3.0 && accuracy <= 35) {
          const deltaMs = this._ultimoTickMovimentoMs ? Math.min(15000, Math.max(500, agoraGps - this._ultimoTickMovimentoMs)) : 1000;
          this.telemetria.odometroMetros += distMov;
          this.telemetria.tempoDeslocamentoMs += deltaMs;
          if (this.telemetria.inicioTimestamp) {
            this.telemetria.tempoTotalMs = Math.max(1000, agoraGps - this.telemetria.inicioTimestamp);
          }
          this.salvarTelemetriaLocal();
        }
      }
      this._ultimoTickMovimentoMs = agoraGps;

      if (!isGpsLivre && !isSemDestino) {
        const distDestinoFinalCheck = this.calcularDistancia(rawLat, rawLng, destLat, destLng);
        if (distDestinoFinalCheck <= 35 && !this.telemetria.momentoChegadaUltimaParada) {
          this.telemetria.momentoChegadaUltimaParada = agoraGps;
          this.salvarTelemetriaLocal();
        }
      }

      let headingMovimento = null;
      if (pos.coords.heading !== null && !isNaN(pos.coords.heading) && pos.coords.heading >= 0 && this.velocidadeGPS >= this.minSpeedKmhNav) {
        headingMovimento = pos.coords.heading;
        this.ultimoHeadingEmMovimento = headingMovimento;
      } else if (this.ultimaLatCarro && this.ultimaLngCarro) {
        const distMov = this.calcularDistancia(this.ultimaLatCarro, this.ultimaLngCarro, rawLat, rawLng);
        if (distMov >= 1.8 && this.velocidadeGPS >= this.minSpeedKmhNav) {
          headingMovimento = this.calcularBearing(this.ultimaLatCarro, this.ultimaLngCarro, rawLat, rawLng);
          this.ultimoHeadingEmMovimento = headingMovimento;
        }
      }

      const snap = isSemDestino
        ? { lat: rawLat, lng: rawLng, distRota: 0, headingSegmento: null, sentidoOposto: false }
        : this.projetarPontoNaRota(rawLat, rawLng, headingMovimento);
      const lat = snap.lat;
      const lng = snap.lng;

      if (headingMovimento !== null) {
        let headingAlvo = headingMovimento;
        if (snap.headingSegmento !== null && snap.distRota <= 20) {
          let diff = Math.abs(snap.headingSegmento - headingMovimento);
          if (diff > 180) diff = 360 - diff;
          if (diff <= 35) headingAlvo = snap.headingSegmento;
        }
        this.headingAtual = this.smoothHeadingApp(this.headingAtual, headingAlvo, 0.45);
      }

      this.atualizarPosicaoAoVivoTelemetria(rawLat, rawLng, this.velocidadeGPS, this.headingAtual, false);

      // Atualiza a pílula da rua diretamente do OSRM real embaixo do pneu (1ms local)
      this.atualizarNomeRuaRealOSRM(rawLat, rawLng, this.headingAtual, isSemDestino || snap.distRota > 20);

      this.verificarRadaresProximos(lat, lng, this.headingAtual);
      this.renderizarRadaresNaPistaGL(lat, lng);
      this.atualizarMarcadorCarroGL(lat, lng);

      if (!this.mapaArrastadoPeloUsuario) {
        const distCam = (this._ultimaCamLat && this._ultimaCamLng)
          ? this.calcularDistancia(this._ultimaCamLat, this._ultimaCamLng, lat, lng)
          : 999;
        let diffCamHeading = Math.abs((this._ultimaCamBearing || 0) - this.headingAtual);
        if (diffCamHeading > 180) diffCamHeading = 360 - diffCamHeading;

        if (distCam >= 2.0 || diffCamHeading >= 4) {
          this._ultimaCamLat = lat;
          this._ultimaCamLng = lng;
          this._ultimaCamBearing = this.headingAtual;
          this.centralizarNoCarroGL(lat, lng, this.headingAtual, 850);
        }
      }

      this.ultimaLatCarro = lat;
      this.ultimaLngCarro = lng;

      if (isSemDestino) {
        this.distanciaProximaManobra = 'LIVRE';
        return;
      }

      const distDestinoFinal = this.calcularDistancia(rawLat, rawLng, destLat, destLng);
      this.distanciaProximaManobra = distDestinoFinal > 1000 ? (distDestinoFinal / 1000).toFixed(1) + ' km' : Math.round(distDestinoFinal) + ' m';

      // Alerta sonoro de PNR ao se aproximar a 65 metros do portão
      if (!isGpsLivre && distDestinoFinal <= 65 && distDestinoFinal > 25 && !this.alertaPnrProximidadeFalado && this.entregaNavegacao?.alerta_pnr) {
        this.alertaPnrProximidadeFalado = true;
        this.falarTexto(this.textoFalaAlertaPnr(this.entregaNavegacao));
        if ('vibrate' in navigator) navigator.vibrate([120, 60, 120, 60, 120]);
      }

      if (distDestinoFinal <= 25 && !this.chegadaAnunciada) {
        this.chegadaAnunciada = true;
        let falaChegada = isGpsLivre
          ? `Você chegou ao seu destino: ${this.entregaNavegacao?.endereco || ''}`
          : `Você chegou ao destino! Canetão número ${this.entregaNavegacao?.ordem_entrega || ''}, na ${this.entregaNavegacao?.endereco || ''}`;
        if (!isGpsLivre && this.entregaNavegacao?.is_volumoso) {
          falaChegada += `. Atenção: pacote volumoso guardado em: ${this.entregaNavegacao.nota_local || 'veículo'}`;
        }
        if (!isGpsLivre && this.entregaNavegacao?.alerta_pnr && !this.alertaPnrProximidadeFalado) {
          this.alertaPnrProximidadeFalado = true;
          falaChegada += `. ${this.textoFalaAlertaPnr(this.entregaNavegacao)}`;
        }
        this.falarTexto(falaChegada);
        if ('vibrate' in navigator) navigator.vibrate([100, 50, 100, 50, 100]);
      }

      const agora = Date.now();
      const foraDaLinhaForte = snap.distRota > 25;
      const foraDaLinhaLeve = snap.distRota > 18;
      const indoSentidoOposto = Boolean(snap.sentidoOposto && this.velocidadeGPS >= 10 && accuracy <= 35);

      if (foraDaLinhaForte || foraDaLinhaLeve || indoSentidoOposto) {
        this.contadorForaDaRota++;
      } else {
        this.contadorForaDaRota = 0;
        this._ultPosOffRoadRecalc = null;
      }

      const deveRecalcularPorDistancia = foraDaLinhaForte && (this.velocidadeGPS >= 3 || snap.distRota > 45);
      const deveRecalcularPorDriftOuOposto = (foraDaLinhaLeve || indoSentidoOposto) && this.contadorForaDaRota >= 2;
      const precisaoOk = accuracy <= 50;

      let liberadoOffRoad = true;
      if (this._ultPosOffRoadRecalc) {
        const distDesdeUltOffRoad = this.calcularDistancia(
          this._ultPosOffRoadRecalc.lat,
          this._ultPosOffRoadRecalc.lng,
          rawLat,
          rawLng
        );
        if (distDesdeUltOffRoad < 60) {
          liberadoOffRoad = false;
        }
      }

      if (
        precisaoOk &&
        liberadoOffRoad &&
        (deveRecalcularPorDistancia || deveRecalcularPorDriftOuOposto) &&
        !this.recalculandoRota &&
        (agora - this.ultimoRecalculoTimestamp > 1500)
      ) {
        this.recalculandoRota = true;
        this.ultimoRecalculoTimestamp = agora;
        this.contadorForaDaRota = 0;

        try {
          await this.calcularRotaRuaARua(rawLat, rawLng, destLat, destLng, true);
          this.ultimoRecalculoTimestamp = Date.now();

          const checkNovoSnap = this.projetarPontoNaRota(rawLat, rawLng, headingMovimento);
          if (checkNovoSnap.distRota > 25) {
            this._ultPosOffRoadRecalc = { lat: rawLat, lng: rawLng };
          } else {
            this._ultPosOffRoadRecalc = null;
          }
        } finally {
          this.recalculandoRota = false;
        }
      }

      // Avanço inteligente dos passos (não trava nos 14m se fizer curva aberta)
      if (this.passosRota.length > 0 && this.passoAtualIndex < this.passosRota.length) {
        const limiteBusca = Math.min(this.passosRota.length - 1, this.passoAtualIndex + 2);
        for (let k = this.passoAtualIndex; k <= limiteBusca; k++) {
          const stK = this.passosRota[k];
          const mLat = stK.maneuver.location[1];
          const mLng = stK.maneuver.location[0];
          const dK = this.calcularDistancia(lat, lng, mLat, mLng);

          if (dK < 24) {
            if (stK.name && stK.name.trim() !== '') {
              this.nomeRuaPisoAtual = stK.name;
            }
            this.passoAtualIndex = k + 1;
            this.atualizarInstrucaoUI();
            break;
          }
        }

        if (this.passoAtualIndex < this.passosRota.length) {
          const stepManobra = this.passosRota[this.passoAtualIndex];
          const manobraLat = stepManobra.maneuver.location[1];
          const manobraLng = stepManobra.maneuver.location[0];
          const distParaManobra = this.calcularDistancia(lat, lng, manobraLat, manobraLng);
          const info = this.interpretarManobraWaze(stepManobra);

          const isAltaVelocidade = this.velocidadeGPS > 60;
          const distAvisoLonge = isAltaVelocidade ? 550 : 220;
          const distAvisoPerto = isAltaVelocidade ? 160 : 65;

          if (distParaManobra <= distAvisoLonge && distParaManobra > distAvisoPerto && !stepManobra._avisoLongeFalado) {
            stepManobra._avisoLongeFalado = true;
            const distFmt = isAltaVelocidade ? '500 metros' : '200 metros';
            this.falarTexto(`A ${distFmt}, ${info.texto}`);
          }

          if (distParaManobra <= distAvisoPerto && distParaManobra > 25 && !stepManobra._avisoPertoFalado) {
            stepManobra._avisoPertoFalado = true;
            this.falarTexto(info.texto);
          }
        }
      }
    },

    atualizarInstrucaoUI() {
      if (this.passosRota.length === 0 || this.passoAtualIndex >= this.passosRota.length) return;

      const stepManobra = this.passosRota[this.passoAtualIndex];
      const info = this.interpretarManobraWaze(stepManobra);

      if (this.iconeManobraNav !== '↩️') {
        this.instrucaoAtual = info.texto;
        this.nomeProximaRua = info.rua;
        this.iconeManobraNav = info.icone;
      }

      if (this.passosRota[this.passoAtualIndex + 1]) {
        const nextInfo = this.interpretarManobraWaze(this.passosRota[this.passoAtualIndex + 1]);
        this.subInstrucaoEmSeguida = `${nextInfo.icone} ${nextInfo.texto}`;
      } else {
        this.subInstrucaoEmSeguida = '🏁 Destino final à frente';
      }
    },

    interpretarManobraWaze(step) {
      const type = step.maneuver.type;
      const modifier = step.maneuver.modifier || '';
      const rua = step.name ? `na ${step.name}` : (step.ref ? `na ${step.ref}` : 'à frente');

      let icone = '⬆️';
      let texto = `Continue ${rua}`;

      if (type === 'depart') {
        icone = '⬆️';
        texto = `Siga em frente ${rua}`;
      } else if (type === 'arrive') {
        icone = '🏁';
        texto = `Destino à frente`;
      } else if (modifier.includes('uturn')) {
        icone = '↩️';
        texto = `Faça o retorno ${rua}`;
      } else if (type === 'off ramp' || type === 'on ramp') {
        if (modifier.includes('right')) {
          icone = '↗️';
          texto = `Pegue a saída à direita para ${step.name || 'a alça'}`;
        } else if (modifier.includes('left')) {
          icone = '↖️';
          texto = `Pegue a saída à esquerda para ${step.name || 'a alça'}`;
        } else {
          icone = '↗️';
          texto = `Pegue a saída para ${step.name || 'a via lateral'}`;
        }
      } else if (type === 'fork') {
        if (modifier.includes('right')) {
          icone = '↗️';
          texto = `Mantenha-se à direita`;
        } else if (modifier.includes('left')) {
          icone = '↖️';
          texto = `Mantenha-se à esquerda`;
        } else {
          icone = '⬆️';
          texto = `Siga na bifurcação`;
        }
      } else if (type === 'turn') {
        if (modifier.includes('right')) {
          icone = modifier.includes('slight') ? '↗️' : '⤴️';
          texto = `Vire à direita ${rua}`;
        } else if (modifier.includes('left')) {
          icone = modifier.includes('slight') ? '↖️' : '⤵️';
          texto = `Vire à esquerda ${rua}`;
        } else {
          icone = '⬆️';
          texto = `Continue ${rua}`;
        }
      } else if (type === 'roundabout' || type === 'rotary') {
        icone = '🔄';
        texto = `Na rotatória, pegue a saída para ${step.name || 'sua rota'}`;
      }

      return { icone, texto, rua: step.name || step.ref || this.entregaNavegacao?.endereco || 'Rota' };
    },

    concluirEntregaPeloNav(entrega) {
      if (!entrega) return;

      if (entrega.is_gps_livre) {
        this.pararNavegacao();
        return;
      }

      this.concluirEntrega(entrega);

      this.pararNavegacao();
      this.modo = 'rua';

      const restantes = this.naoEntregues;
      if (restantes.length > 0) {
        this.falarTexto('Entregue!');
        if ('vibrate' in navigator) navigator.vibrate([60, 40, 60]);
      } else {
        this.falarTexto('Parabéns! Todos os pacotes da carga foram entregues com sucesso!');
        if ('vibrate' in navigator) navigator.vibrate([150, 80, 150, 80, 200]);
      }
    },

    calcularDistancia(lat1, lon1, lat2, lon2) {
      const R = 6371e3;
      const p1 = lat1 * Math.PI / 180;
      const p2 = lat2 * Math.PI / 180;
      const dp = (lat2 - lat1) * Math.PI / 180;
      const dl = (lon2 - lon1) * Math.PI / 180;
      const a = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    },

    calcularBearing(lat1, lon1, lat2, lon2) {
      const y = Math.sin((lon2 - lon1) * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180);
      const x = Math.cos(lat1 * Math.PI / 180) * Math.sin(lat2 * Math.PI / 180) -
                Math.sin(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.cos((lon2 - lon1) * Math.PI / 180);
      return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
    },

    smoothHeadingApp(current, target, factor) {
      let diff = target - current;
      while (diff > 180) diff -= 360;
      while (diff < -180) diff += 360;
      return current + (diff * factor);
    },

    pararNavegacao() {
      if (this.watchPositionId) {
        navigator.geolocation.clearWatch(this.watchPositionId);
        this.watchPositionId = null;
      }
      this._ultimoTickMovimentoMs = null;
      this._ultimaCamLat = null;
      this._ultimaCamLng = null;
      this._ultimaCamBearing = null;
      this._ultimoRadaresRenderLat = null;
      this._ultimoRadaresRenderLng = null;
      this._ultimaRuaRealLat = null;
      this._ultimaRuaRealLng = null;
      this._ultimoRuaRealTs = 0;
      this._ultPosOffRoadRecalc = null;

      this.modalAcoesGPS = false;
      this.modalMaoUnica = false;
      this.modalAdicionarRadar = false;
      this.modalReportarPNR = false;
      this.acaoGPSCoordSnapshot = null;

      if (!this.entregaNavegacao?.is_gps_livre) {
        this.sincronizarTelemetriaRotaBanco(true);
      } else {
        this.capturarPosicaoAoVivoSilenciosa(true);
      }

      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      if (this.timeoutRecentralizar) clearTimeout(this.timeoutRecentralizar);
      if (this.intervaloBipeExcesso) { clearInterval(this.intervaloBipeExcesso); this.intervaloBipeExcesso = null; }

      if (this.marcadoresRadaresGL && this.marcadoresRadaresGL.length > 0) {
        this.marcadoresRadaresGL.forEach(m => m.remove());
        this.marcadoresRadaresGL = [];
      }

      if (this.mapaNavGL) { this.mapaNavGL.remove(); this.mapaNavGL = null; }
      this.marcadorCarroGL = null;
      this.marcadorDestinoGL = null;
      this.coordenadasRotaAtual = [];
      this.mapaArrastadoPeloUsuario = false;
      this.radarProximoAlerta = null;
      this.radarExcessoVelocidade = false;
      this.alertaRetornoFalado = false;
      this.alertaPnrProximidadeFalado = false;
      this.entregaNavegacao = null;
      this.modo = 'rua';
    },

    // =========================================================================
    // ROTAS, HISTÓRICO E ISOLAMENTO ESTRITO POR user_created (BLINDADO)
    // =========================================================================
    async carregarUltimaRota() {
      if (!this.usuarioId) return;
      try {
        const resRota = await this.fetchDirectus(`/items/rotas?filter[user_created][_eq]=${encodeURIComponent(this.usuarioId)}&sort=-id&limit=1`);
        if (resRota && resRota.ok) {
          const dataRota = await resRota.json();
          if (dataRota.data && dataRota.data.length > 0) {
            this.rotaAtivaId = dataRota.data[0].id;
            await this.carregarEntregasPorId(this.rotaAtivaId);
            this.carregarTelemetriaLocal();
          } else {
            this.rotaAtivaId = null;
            this.entregas = [];
            this.rotaGeometria = null;
            localStorage.removeItem('spxrotas_rota_ativa_id');
            localStorage.removeItem('spxrotas_entregas_cache');
            localStorage.removeItem('spxrotas_rota_geometria');
          }
        }
      } catch (e) {
        console.warn('[SPXrotas] Operando em modo offline com a última rota local');
      }
    },

    async carregarEntregasPorId(rotaId) {
      if (!this.usuarioId || !rotaId) return;
      this.carregarConferidosLocal();

      try {
        const resR = await this.fetchDirectus(`/items/rotas/${rotaId}`);
        if (resR && resR.ok) {
          const dataR = await resR.json();
          if (dataR?.data?.user_created && String(dataR.data.user_created) !== String(this.usuarioId)) {
            this.rotaAtivaId = null;
            this.entregas = [];
            this.rotaGeometria = null;
            localStorage.removeItem('spxrotas_rota_ativa_id');
            localStorage.removeItem('spxrotas_entregas_cache');
            localStorage.removeItem('spxrotas_rota_geometria');
            await this.carregarUltimaRota();
            return;
          }

          const res = await this.fetchDirectus(`/items/entregas?filter[rota_id][_eq]=${rotaId}&filter[user_created][_eq]=${encodeURIComponent(this.usuarioId)}&sort=ordem_entrega&limit=500`);
          if (!res || !res.ok) return;
          const data = await res.json();

          if (data.data && data.data.length > 0) {
            const entregasServidor = data.data;

            let telNuvem = dataR?.data?.telemetria || null;
            if (typeof telNuvem === 'string') {
              try { telNuvem = JSON.parse(telNuvem); } catch (e) { telNuvem = null; }
            }

            const mapaStatusPendenteSync = new Map();
            const mapaOrdemPendenteSync = new Map();
            (this.syncQueue || []).forEach(q => {
              if (q.endpoint && q.endpoint.startsWith('/items/entregas/') && q.payload) {
                const idStr = q.endpoint.replace('/items/entregas/', '');
                if (q.payload.status !== undefined) {
                  mapaStatusPendenteSync.set(idStr, q.payload.status);
                }
                if (q.payload.ordem_entrega !== undefined) {
                  mapaOrdemPendenteSync.set(idStr, {
                    ordem_entrega: q.payload.ordem_entrega,
                    ordem_carregamento: q.payload.ordem_carregamento
                  });
                }
              }
            });

            const mapaVolumososLocal = new Map();
            (this.entregas || []).forEach(e => {
              if (e.is_volumoso) {
                mapaVolumososLocal.set(String(e.id), {
                  is_volumoso: true,
                  nota_local: e.nota_local,
                  nota_tipo: e.nota_tipo,
                  nota_volumoso: e.nota_volumoso
                });
              }
            });

            const conferidosNuvemSet = new Set(Array.isArray(telNuvem?.conferidos_ids) ? telNuvem.conferidos_ids : []);
            const volumososNuvem = (telNuvem?.volumosos && typeof telNuvem.volumosos === 'object') ? telNuvem.volumosos : {};

            let auditoriaLocal = {};
            try {
              auditoriaLocal = JSON.parse(localStorage.getItem(`spxrotas_auditoria_${rotaId}`) || '{}');
            } catch (e) {}

            const novosConferidos = new Set();

            entregasServidor.forEach(e => {
              const idStr = String(e.id);

              if (mapaStatusPendenteSync.has(idStr)) {
                e.status = mapaStatusPendenteSync.get(idStr);
              } else if (e.status === 'pendente' && conferidosNuvemSet.has(e.id)) {
                e.status = 'conferido';
              }

              if (e.status === 'conferido' || conferidosNuvemSet.has(e.id)) {
                novosConferidos.add(e.id);
              } else if (mapaStatusPendenteSync.has(idStr) && this.idsConferidos.has(e.id)) {
                novosConferidos.add(e.id);
              }

              if (mapaOrdemPendenteSync.has(idStr)) {
                const ord = mapaOrdemPendenteSync.get(idStr);
                e.ordem_entrega = ord.ordem_entrega;
                e.ordem_carregamento = ord.ordem_carregamento;
              }

              const audItem = auditoriaLocal[idStr];
              if (audItem) {
                if (!e.entregue_em && audItem.entregue_em) e.entregue_em = audItem.entregue_em;
                if (!e.tempo_atendimento_seg && audItem.tempo_atendimento_seg) e.tempo_atendimento_seg = audItem.tempo_atendimento_seg;
              }

              const volNuvem = volumososNuvem[idStr];
              const volLocal = mapaVolumososLocal.get(idStr);
              if (volNuvem && volNuvem.is_volumoso) {
                e.is_volumoso = true;
                e.nota_local = volNuvem.nota_local;
                e.nota_tipo = volNuvem.nota_tipo;
                e.nota_volumoso = volNuvem.nota_volumoso;
              } else if (volLocal) {
                e.is_volumoso = true;
                e.nota_local = volLocal.nota_local;
                e.nota_tipo = volLocal.nota_tipo;
                e.nota_volumoso = volLocal.nota_volumoso;
              }
            });

            const dicRuas = this.obterRuasLimpasDaCarga(entregasServidor);
            entregasServidor.forEach(e => {
              e.total_no_local = entregasServidor.filter(x => this.saoMesmoEnderecoExato(e, x, dicRuas)).length || 1;
            });

            this.aplicarAlertasPnrNaCarga(entregasServidor);

            this.idsConferidos = novosConferidos;
            this.salvarConferidosLocal();
            this.entregas = entregasServidor.sort((a, b) => (Number(a.ordem_entrega) || 0) - (Number(b.ordem_entrega) || 0));
            this.rotaGeometria = dataR?.data?.geometria || this.rotaGeometria;

            if (telNuvem && (telNuvem.odometroMetros > (this.telemetria.odometroMetros || 0) || (!this.telemetria.inicioTimestamp && telNuvem.inicioTimestamp) || telNuvem.conferidos_ids || telNuvem.volumosos)) {
              this.telemetria = { ...this.telemetria, ...telNuvem };
              this.salvarTelemetriaLocal();
            }

            this.salvarCacheLocal();
            this.carregarTelemetriaLocal();

            if (this.modo === 'mapa') {
              this.$nextTick(() => this.desenharPinosERotaNoMapa());
            }
          }
        }
      } catch (e) {
        console.warn('[SPXrotas] Sem sinal de 4G: Mantendo entregas do celular intactas!');
      }
    },

    async abrirHistorico() {
      this.modo = 'historico';
      if (!this.usuarioId) return;
      try {
        const resRota = await this.fetchDirectus(`/items/rotas?filter[user_created][_eq]=${encodeURIComponent(this.usuarioId)}&sort=-id&limit=30`);
        if (resRota && resRota.ok) {
          const dataRota = await resRota.json();
          this.rotasHistorico = dataRota.data || [];
          localStorage.setItem('spxrotas_rotas_historico_cache', JSON.stringify(this.rotasHistorico));
        }
      } catch (e) {
        console.warn('Erro ao carregar histórico:', e);
      }
    },

    async selecionarRotaHistorico(rotaId) {
      this.rotaAtivaId = rotaId;
      await this.carregarEntregasPorId(rotaId);
      this.salvarCacheLocal();
      this.carregarTelemetriaLocal();
      this.carregarConferidosLocal();
      this.modo = 'carregamento';
    },

    async apagarRota(rotaId) {
      if (!this.usuarioId || !rotaId) return;
      if (!confirm(`Deseja apagar a Rota #${rotaId} e todos os seus pacotes do banco?`)) return;
      try {
        const resCheck = await this.fetchDirectus(`/items/rotas/${rotaId}?fields=id,user_created`);
        if (resCheck && resCheck.ok) {
          const dCheck = await resCheck.json();
          if (dCheck?.data?.user_created && String(dCheck.data.user_created) !== String(this.usuarioId)) {
            alert('⚠️ Bloqueado: esta rota pertence a outro usuário e não pode ser apagada por aqui.');
            return;
          }
        }

        const resEntregas = await this.fetchDirectus(`/items/entregas?filter[rota_id][_eq]=${rotaId}&filter[user_created][_eq]=${encodeURIComponent(this.usuarioId)}&fields=id&limit=500`);
        if (resEntregas && resEntregas.ok) {
          const dataEntregas = await resEntregas.json();
          const ids = (dataEntregas.data || []).map(e => e.id);
          if (ids.length > 0) {
            await this.fetchDirectus('/items/entregas', {
              method: 'DELETE',
              body: JSON.stringify(ids)
            });
          }
        }

        await this.fetchDirectus(`/items/rotas/${rotaId}`, { method: 'DELETE' });

        this.rotasHistorico = this.rotasHistorico.filter(r => String(r.id) !== String(rotaId));
        localStorage.setItem('spxrotas_rotas_historico_cache', JSON.stringify(this.rotasHistorico));
        localStorage.removeItem(`spxrotas_conferidos_${rotaId}`);
        localStorage.removeItem(`spxrotas_telemetria_${rotaId}`);
        localStorage.removeItem(`spxrotas_auditoria_${rotaId}`);

        if (String(this.rotaAtivaId) === String(rotaId) || !this.rotaAtivaId) {
          this.rotaAtivaId = null;
          this.entregas = [];
          this.rotaGeometria = null;
          this.idsConferidos.clear();
          localStorage.removeItem('spxrotas_rota_ativa_id');
          localStorage.removeItem('spxrotas_entregas_cache');
          localStorage.removeItem('spxrotas_rota_geometria');
          await this.carregarUltimaRota();
        }

        alert(`✅ Rota #${rotaId} e seus pacotes foram 100% apagados com sucesso!`);
      } catch (e) {
        alert('Erro ao apagar rota: ' + e.message);
      }
    },

    parseLinhasShopee(linhasMatriz) {
      this.msgErro = null;
      this.codigoATExtraido = null;
      if (!linhasMatriz || linhasMatriz.length < 2) return [];

      let idxCabecalho = -1;
      for (let i = 0; i < Math.min(linhasMatriz.length, 10); i++) {
        const rowStr = (linhasMatriz[i] || []).join(' ').toLowerCase();
        if (rowStr.includes('latitude') || rowStr.includes('spx tn') || rowStr.includes('destination address') || rowStr.includes('rastreamento')) {
          idxCabecalho = i; break;
        }
      }
      if (idxCabecalho === -1) return [];

      const cabecalho = linhasMatriz[idxCabecalho].map(c => String(c || '').trim().toLowerCase());
      const acharIdx = (termos) => cabecalho.findIndex(h => termos.some(t => h === t || h.includes(t)));

      let iAtId = cabecalho.findIndex(h =>
        h === 'at id' || h === 'at_id' || h === 'at' || h === 'at code' || h === 'codigo at' || h === 'código at' || h.startsWith('at id')
      );
      if (iAtId === -1 && linhasMatriz[idxCabecalho + 1] && /^AT[A-Z0-9]{6,}$/i.test(String(linhasMatriz[idxCabecalho + 1][0] || '').trim())) {
        iAtId = 0;
      }

      const iSequence = acharIdx(['sequence', 'ordem', 'seq', 'ordem entrega']);
      const iStop = acharIdx(['stop', 'parada', 'n parada']);
      let iTN = acharIdx(['spx tn', 'tracking', 'rastreio']);
      if (iTN === -1 && cabecalho.length > 3) iTN = 3;

      const iAddr = acharIdx(['destination address', 'endereço', 'endereco', 'rua']);
      const iBairro = acharIdx(['bairro', 'neighborhood']);
      const iCity = acharIdx(['city', 'cidade']);
      const iCep = acharIdx(['zipcode', 'cep']);
      const iLat = acharIdx(['latitude', 'lat']);
      const iLng = acharIdx(['longitude', 'lng']);

      const lista = [];
      let contadorExtra = 1;

      for (let r = idxCabecalho + 1; r < linhasMatriz.length; r++) {
        const cols = linhasMatriz[r];
        if (!cols || cols.length <= Math.max(iLat, iLng)) continue;

        if (!this.codigoATExtraido && iAtId !== -1 && cols[iAtId]) {
          const valAT = String(cols[iAtId]).trim().toUpperCase();
          if (valAT && valAT !== '-') {
            this.codigoATExtraido = valAT;
          }
        }

        const rawLat = String(cols[iLat] || '').replace(',', '.').trim();
        const rawLng = String(cols[iLng] || '').replace(',', '.').trim();
        const lat = parseFloat(rawLat);
        const lng = parseFloat(rawLng);

        if (!lat || !lng || isNaN(lat) || isNaN(lng) || lat === 0) continue;

        const addr = String(cols[iAddr] || '').trim();
        const rawSeq = iSequence !== -1 ? String(cols[iSequence] || '').trim() : '';
        const rawStop = iStop !== -1 ? String(cols[iStop] || '').trim() : '';

        let seqVal = null;
        let stpVal = null;

        if (rawSeq === '-' || rawStop === '-' || rawSeq === '' || rawStop === '') {
          seqVal = -contadorExtra;
          stpVal = -contadorExtra;
          contadorExtra++;
        } else {
          seqVal = parseInt(rawSeq);
          stpVal = parseInt(rawStop);
          if (isNaN(seqVal)) seqVal = null;
          if (isNaN(stpVal)) stpVal = null;
        }

        const rawTN = (iTN !== -1 && cols[iTN]) ? String(cols[iTN]).trim() : '';
        const rastreioFinal = (rawTN && rawTN !== '-') ? rawTN : `BR${Math.floor(100000000000 + Math.random() * 900000000000)}S`;

        let numero = 'S/N';
        const numMatch = addr.match(/,\s*(\d+|S\/?N)/i);
        if (numMatch) numero = numMatch[1];

        lista.push({
          ordem_shopee: seqVal,
          parada_shopee: stpVal,
          codigo_rastreio: rastreioFinal,
          destinatario: (stpVal !== null && stpVal < 0) ? `Final ${rastreioFinal.slice(-4)}` : (stpVal ? `Parada #${stpVal}` : 'Destinatário'),
          telefone: '13999999999',
          endereco: addr,
          numero: numero,
          bairro: iBairro !== -1 && cols[iBairro] ? String(cols[iBairro]).trim() : '',
          cidade: iCity !== -1 && cols[iCity] ? String(cols[iCity]).trim() : 'Mongaguá',
          cep: iCep !== -1 && cols[iCep] ? String(cols[iCep]).trim() : '',
          latitude: lat,
          longitude: lng,
          gps_suspeito: (addr.toLowerCase().includes('s/n') || addr.toLowerCase().includes('marginal')),
          status: 'pendente'
        });
      }

      const dicRuas = this.obterRuasLimpasDaCarga(lista);
      lista.forEach(i => {
        i.total_no_local = lista.filter(x => this.saoMesmoEnderecoExato(i, x, dicRuas)).length || 1;
      });
      this.aplicarAlertasPnrNaCarga(lista);

      return lista;
    },

    processarArquivoDirecto(file) {
      this.nomeArquivo = file.name;
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const wb = XLSX.read(data, { type: 'array' });
          let res = [];
          for (const sheet of wb.SheetNames) {
            const matriz = XLSX.utils.sheet_to_json(wb.Sheets[sheet], { header: 1, defval: '' });
            res = this.parseLinhasShopee(matriz);
            if (res.length > 0) break;
          }
          this.pacotesExtraidos = res;
          if (this.pacotesExtraidos.length > 0) {
            this.resumoPartidaTexto = this.inputPartidaModal?.trim() || 'Galpão / Início';
            this.resumoChegadaTexto = this.inputChegadaModal?.trim() || 'Residência / Final';
            this.modalImportar = false;
            this.modalResumoImportacao = true;
          } else {
            alert('Nenhum pacote válido encontrado na planilha da Shopee.');
          }
        } catch (err) {
          alert('Erro ao ler planilha: ' + err.message);
        }
      };
      reader.readAsArrayBuffer(file);
    },

    processarArquivoExcel(event) {
      const f = event.target.files[0];
      if (f) this.processarArquivoDirecto(f);
    },

    async converterTextoParaCoord(texto) {
      if (!texto || texto.trim().length < 3) return null;
      const partes = texto.split(',');
      if (partes.length === 2 && !isNaN(parseFloat(partes[0])) && !isNaN(parseFloat(partes[1]))) {
        return { latitude: parseFloat(partes[0]), longitude: parseFloat(partes[1]) };
      }

      const num = this.extrairNumeroDoTexto(texto);

      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&polygon_geojson=1&addressdetails=1&q=${encodeURIComponent(texto)}&limit=1&countrycodes=br`;
        const res = await fetch(url);
        const data = await res.json();
        if (data && data.length > 0) {
          const item = data[0];
          let latFinal = parseFloat(item.lat);
          let lonFinal = parseFloat(item.lon);

          if (num && item.geojson && item.geojson.coordinates) {
            let coordsVia = [];
            if (item.geojson.type === 'LineString') {
              coordsVia = item.geojson.coordinates;
            } else if (item.geojson.type === 'MultiLineString' && item.geojson.coordinates.length > 0) {
              coordsVia = item.geojson.coordinates[0];
            }
            if (coordsVia.length >= 2) {
              const pExato = this.interpolarPontoNaViaPorNumero(coordsVia, num);
              if (pExato) {
                latFinal = pExato.lat;
                lonFinal = pExato.lon;
              }
            }
          }

          return { latitude: latFinal, longitude: lonFinal };
        }
      } catch (e) {}
      return null;
    },

    iniciarBarraProgressoOtimizacao() {
      if (this._timerProgressoOtimizacao) clearInterval(this._timerProgressoOtimizacao);
      this.progressoOtimizacao = 12;
      this.textoProgressoOtimizacao = 'Validando partida e retorno...';

      const etapas = [
        { p: 28, t: 'Aplicando Pingos Inteligentes e regras de rua...' },
        { p: 52, t: 'Consultando malha viária real no OSRM...' },
        { p: 76, t: 'Otimizando sequência sem marcha à ré...' },
        { p: 90, t: 'Gravando paradas e montando sacolas...' }
      ];
      let idxEtapa = 0;

      this._timerProgressoOtimizacao = setInterval(() => {
        if (idxEtapa < etapas.length) {
          this.progressoOtimizacao = etapas[idxEtapa].p;
          this.textoProgressoOtimizacao = etapas[idxEtapa].t;
          idxEtapa++;
        } else if (this.progressoOtimizacao < 95) {
          this.progressoOtimizacao += 1;
        }
      }, 900);
    },

    pararBarraProgressoOtimizacao(sucesso = false) {
      if (this._timerProgressoOtimizacao) {
        clearInterval(this._timerProgressoOtimizacao);
        this._timerProgressoOtimizacao = null;
      }
      if (sucesso) {
        this.progressoOtimizacao = 100;
        this.textoProgressoOtimizacao = '✅ Rota otimizada com sucesso!';
      } else {
        this.progressoOtimizacao = 0;
        this.textoProgressoOtimizacao = '';
      }
    },

    async enviarParaN8N() {
      if (!this.assinaturaValida) { this.modalAssinatura = true; return; }
      this.carregandoProcesso = true;
      this.iniciarBarraProgressoOtimizacao();

      try {
        if (!this.usuarioId) {
          const resMe = await this.fetchDirectus('/users/me');
          if (resMe && resMe.ok) {
            const ud = await resMe.json();
            if (ud?.data?.id) {
              this.usuarioId = ud.data.id;
              localStorage.setItem('directus_user_id', this.usuarioId);
            }
          }
        }

        if (!this.usuarioId) {
          alert('Sessão expirada. Faça login novamente antes de importar sua rota.');
          return;
        }

        if (this.codigoATExtraido) {
          try {
            const resDup = await this.fetchDirectus(`/items/rotas?filter[codigo_at][_eq]=${encodeURIComponent(this.codigoATExtraido)}&filter[user_created][_eq]=${encodeURIComponent(this.usuarioId)}&sort=-id&limit=1`);
            if (resDup && resDup.ok) {
              const dataDup = await resDup.json();
              if (dataDup?.data && dataDup.data.length > 0) {
                const rotaExistente = dataDup.data[0];
                this.pararBarraProgressoOtimizacao(true);
                this.modalResumoImportacao = false;
                this.pacotesExtraidos = [];
                this.nomeArquivo = '';
                this.rotaAtivaId = rotaExistente.id;
                await this.carregarEntregasPorId(rotaExistente.id);
                this.modo = 'carregamento';
                alert(`⚠️ O romaneio ${this.codigoATExtraido} já está carregado na Rota #${rotaExistente.id}!\n\nSuas conferências, ordem e entregas foram preservadas sem sobrescrever nada.\n\nPara subir este romaneio zerado novamente, apague a Rota #${rotaExistente.id} na aba Histórico primeiro.`);
                return;
              }
            }
          } catch (e) {}
        }

        let coordPartida = this.coordPartidaSalva;
        if (!coordPartida || !coordPartida.latitude) {
          coordPartida = await this.converterTextoParaCoord(this.inputPartidaModal);
        }

        let coordChegada = this.coordChegadaSalva;
        if (!coordChegada || !coordChegada.latitude) {
          if (this.inputChegadaModal && this.inputChegadaModal.toLowerCase() === this.inputPartidaModal.toLowerCase()) {
            coordChegada = coordPartida;
          } else {
            coordChegada = await this.converterTextoParaCoord(this.inputChegadaModal);
          }
        }

        this.coordPartidaSalva = coordPartida;
        this.coordChegadaSalva = coordChegada;

        const payload = {
          entregas: this.pacotesExtraidos,
          codigo_at: this.codigoATExtraido || null,
          user_id: this.usuarioId,
          motorista_nome: (this.usuarioNome || '').trim() || 'Motorista SPX',
          motorista_telefone: (this.inputTelefone || '').replace(/\D/g, '') || null,
          cd_lat: coordPartida ? coordPartida.latitude : (this.pacotesExtraidos[0]?.latitude || -24.1667),
          cd_lng: coordPartida ? coordPartida.longitude : (this.pacotesExtraidos[0]?.longitude || -46.7800),
          casa_lat: coordChegada ? coordChegada.latitude : (coordPartida ? coordPartida.latitude : -24.1739),
          casa_lng: coordChegada ? coordChegada.longitude : (coordPartida ? coordPartida.longitude : -46.7816)
        };

        const res = await fetch(this.N8N_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (res.ok) {
          const resJson = await res.json();
          if (resJson.bloqueado) {
            this.pararBarraProgressoOtimizacao(false);
            alert(resJson.mensagem || 'Assinatura necessária.');
            this.modalAssinatura = true;
            return;
          }

          if (resJson.duplicada) {
            this.pararBarraProgressoOtimizacao(true);
            this.modalResumoImportacao = false;
            this.pacotesExtraidos = [];
            this.nomeArquivo = '';
            if (resJson.rota_id) {
              this.rotaAtivaId = resJson.rota_id;
              await this.carregarEntregasPorId(resJson.rota_id);
            }
            this.modo = 'carregamento';
            alert(resJson.mensagem || `⚠️ Este romaneio já existe na Rota #${resJson.rota_id}!`);
            return;
          }

          this.pararBarraProgressoOtimizacao(true);
          this.modalResumoImportacao = false;
          this.pacotesExtraidos = [];
          this.nomeArquivo = '';
          this.codigoATExtraido = null;
          this.idsConferidos.clear();

          this.telemetria = {
            inicioTimestamp: null,
            fimTimestamp: null,
            odometroMetros: 0,
            tempoTotalMs: 0,
            tempoDeslocamentoMs: 0,
            tempoAtendimentoMs: 0,
            momentoChegadaUltimaParada: null,
            momentoSaidaUltimaParada: null,
            gps_ao_vivo: null,
            conferidos_ids: [],
            volumosos: {}
          };

          await this.sincronizarAssinaturaSaaS();

          if (resJson && resJson.rota_id) {
            this.rotaAtivaId = resJson.rota_id;
            localStorage.removeItem(`spxrotas_conferidos_${this.rotaAtivaId}`);
            await this.carregarEntregasPorId(this.rotaAtivaId);
          } else {
            await this.carregarUltimaRota();
          }

          this.salvarCacheLocal();
          this.capturarPosicaoAoVivoSilenciosa(true);
          this.modo = 'carregamento';
        } else {
          this.pararBarraProgressoOtimizacao(false);
          alert('Erro no servidor ao calcular rota (verifique se o servidor está ligado).');
        }
      } catch (e) {
        this.pararBarraProgressoOtimizacao(false);
        alert('Erro de conexão com o servidor ao calcular rota: ' + e.message);
      } finally {
        this.carregandoProcesso = false;
        setTimeout(() => {
          if (!this.carregandoProcesso) {
            this.progressoOtimizacao = 0;
            this.textoProgressoOtimizacao = '';
          }
        }, 600);
      }
    },

    // =========================================================================
    // AUTENTICAÇÃO E SAAS (BLINDADO CONTRA QUEDA DO SERVIDOR & EXPIRAÇÃO)
    // =========================================================================
    async verificarAutenticacao() {
      if (localStorage.getItem('usuario_deslogado') === 'true') {
        this.usuarioLogado = false;
        return;
      }

      const searchParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.replace('#', '?'));
      const tokenUrl = searchParams.get('access_token') || hashParams.get('access_token') || searchParams.get('token');
      const refreshUrl = searchParams.get('refresh_token') || hashParams.get('refresh_token');

      if (tokenUrl) {
        localStorage.setItem('directus_token', tokenUrl);
        this.tokenAcesso = tokenUrl;
      }
      if (refreshUrl) localStorage.setItem('directus_refresh_token', refreshUrl);

      if (window.location.search && !window.location.search.includes('arquivo_compartilhado')) {
        try {
          window.history.replaceState({ spxGuard: true }, document.title, window.location.pathname);
        } catch (e) {}
      }

      const extrair = (u) => {
        this.usuarioId = u.id;
        this.usuarioEmail = u.email || '';
        const n = [u.first_name, u.last_name].filter(Boolean).join(' ');
        this.usuarioNome = n.trim() || u.nome || u.email || '';
        localStorage.setItem('directus_user_id', this.usuarioId);
        localStorage.setItem('spxrotas_usuario_cache', JSON.stringify({
          id: this.usuarioId,
          email: this.usuarioEmail,
          nome: this.usuarioNome
        }));
        this.usuarioLogado = true;
      };

      const restaurarSessaoLocalOffline = () => {
        try {
          const cacheUser = JSON.parse(localStorage.getItem('spxrotas_usuario_cache') || 'null');
          const savedId = cacheUser?.id || localStorage.getItem('directus_user_id');
          if (savedId && (this.tokenAcesso || localStorage.getItem('directus_refresh_token') || cacheUser)) {
            this.usuarioId = savedId;
            this.usuarioEmail = cacheUser?.email || '';
            this.usuarioNome = cacheUser?.nome || 'Motorista SPX';
            this.usuarioLogado = true;
            return true;
          }
        } catch (e) {}
        return false;
      };

      if (!navigator.onLine) {
        if (restaurarSessaoLocalOffline()) return;
      }

      try {
        const res = await this.fetchDirectus('/users/me');
        if (res && res.ok) {
          const d = await res.json();
          if (d?.data?.id) {
            extrair(d.data);
            this._ultimoRefreshSessaoMs = Date.now();
            setTimeout(() => this.manterSessaoViva(true), 2000);
            return;
          }
        }

        if (res && res.status >= 500) {
          this.estaOnline = false;
          if (restaurarSessaoLocalOffline()) {
            this.mostrarToast('📡 Servidor indisponível — rodando no modo local!', 3500);
            return;
          }
        }

        if (res && (res.status === 401 || res.status === 403)) {
          this.usuarioLogado = false;
          return;
        }
      } catch (e) {
        this.estaOnline = false;
        if (restaurarSessaoLocalOffline()) {
          this.mostrarToast('📡 Sem conexão com o servidor — rodando no modo local!', 3500);
          return;
        }
      }

      this.usuarioLogado = false;
    },

    restaurarAssinaturaLocalOffline() {
      try {
        const cacheSaas = JSON.parse(localStorage.getItem('spxrotas_saas_cache') || 'null');
        if (cacheSaas) {
          this.statusAssinatura = cacheSaas.statusAssinatura || 'trial';
          this.planoAtivo = cacheSaas.planoAtivo || 'gratuito';
          this.dataExpiracao = cacheSaas.dataExpiracao || null;
          this.trialIniciado = Boolean(cacheSaas.trialIniciado);
          this.diasRestantesTrial = cacheSaas.diasRestantesTrial ?? 7;
          this.assinaturaValida = cacheSaas.assinaturaValida !== false;

          if (this.planoAtivo !== 'vitalicio' && this.dataExpiracao) {
            const diffMs = new Date(this.dataExpiracao).getTime() - Date.now();
            this.diasRestantesTrial = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
            if (diffMs <= 0) {
              this.assinaturaValida = false;
              this.statusAssinatura = 'vencido';
              this.modalAssinatura = true;
            }
          }

          if (cacheSaas.nome) this.usuarioNome = cacheSaas.nome;
          if (cacheSaas.telefone) this.inputTelefone = cacheSaas.telefone;
        }
      } catch (e) {}
    },

    async sincronizarAssinaturaSaaS() {
      if (!this.usuarioId || !this.usuarioLogado) return;

      if (!navigator.onLine) {
        this.restaurarAssinaturaLocalOffline();
        return;
      }

      try {
        const res = await this.fetchDirectus(`/items/drivexps_users?filter[user_id][_eq]=${encodeURIComponent(this.usuarioId)}`);
        if (!res || !res.ok) {
          this.restaurarAssinaturaLocalOffline();
          return;
        }

        const data = await res.json();
        const registros = data.data || [];
        let userSaas = registros[0] || null;

        if (!userSaas) {
          const novo = {
            user_id: this.usuarioId, email: this.usuarioEmail || null,
            nome: (this.usuarioNome && this.usuarioNome !== 'Motorista') ? this.usuarioNome : null,
            telefone: null, trial_expira_em: null, status_assinatura: 'trial', plano_ativo: 'gratuito'
          };
          const p = await this.fetchDirectus('/items/drivexps_users', {
            method: 'POST', body: JSON.stringify(novo)
          });
          if (p && p.ok) {
            const pd = await p.json();
            userSaas = pd.data;
          }
          this.trialIniciado = false; this.diasRestantesTrial = 7; this.assinaturaValida = true;
        } else {
          this.statusAssinatura = userSaas.status_assinatura || 'trial';
          this.planoAtivo = userSaas.plano_ativo || 'gratuito';
          this.dataExpiracao = userSaas.trial_expira_em || null;
          if (userSaas.nome && userSaas.nome !== 'Motorista') this.usuarioNome = userSaas.nome;
          if (userSaas.telefone) this.inputTelefone = userSaas.telefone;

          if (this.planoAtivo === 'vitalicio') {
            this.assinaturaValida = true;
            this.trialIniciado = true;
            this.diasRestantesTrial = 9999;
            this.statusAssinatura = 'ativo';
          } else if (!userSaas.trial_expira_em) {
            this.trialIniciado = false;
            this.diasRestantesTrial = 7;
            this.assinaturaValida = true;
            this.statusAssinatura = 'trial';
          } else {
            this.trialIniciado = true;
            const agoraMs = Date.now();
            const expMs = new Date(userSaas.trial_expira_em).getTime();
            const diffMs = expMs - agoraMs;
            const diffDias = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
            this.diasRestantesTrial = Math.max(0, diffDias);

            if (diffMs <= 0) {
              this.assinaturaValida = false;
              this.statusAssinatura = 'vencido';
              this.modalAssinatura = true;

              if (userSaas.status_assinatura !== 'vencido') {
                this.enfileirarSincronizacao('PATCH', `/items/drivexps_users/${userSaas.id}`, {
                  status_assinatura: 'vencido'
                });
              }
            } else {
              this.assinaturaValida = true;
              this.statusAssinatura = userSaas.status_assinatura || 'ativo';
            }
          }
        }

        if (this.intervaloPollingPagamento && this.assinaturaValida && this.dataExpiracao) {
          const expAtualMs = new Date(this.dataExpiracao).getTime();
          if (expAtualMs > (this.dataExpAntesDoPix || 0)) {
            this.fecharModalAssinatura();
            this.mostrarToast('✅ Pagamento PIX confirmado! Acesso liberado!', 4000);
          }
        }

        localStorage.setItem('spxrotas_saas_cache', JSON.stringify({
          statusAssinatura: this.statusAssinatura,
          planoAtivo: this.planoAtivo,
          dataExpiracao: this.dataExpiracao,
          trialIniciado: this.trialIniciado,
          diasRestantesTrial: this.diasRestantesTrial,
          assinaturaValida: this.assinaturaValida,
          nome: this.usuarioNome,
          telefone: this.inputTelefone
        }));

        localStorage.setItem('spxrotas_usuario_cache', JSON.stringify({
          id: this.usuarioId,
          email: this.usuarioEmail,
          nome: this.usuarioNome
        }));

        const nomeInvalido = !userSaas?.nome || userSaas.nome.trim().toLowerCase() === 'motorista' || userSaas.nome.length < 3;
        const telInvalido = !userSaas?.telefone || String(userSaas.telefone).replace(/\D/g, '').length < 10;
        const emailInvalido = !userSaas?.email || !userSaas.email.includes('@');

        if (this.usuarioLogado && (nomeInvalido || telInvalido || emailInvalido)) {
          this.inputNome = (!nomeInvalido) ? userSaas.nome : (this.usuarioNome || '');
          this.inputEmail = (!emailInvalido) ? userSaas.email : (this.usuarioEmail || '');
          this.inputTelefone = userSaas?.telefone || '';
          this.modalCadastroObrigatorio = true;
        } else {
          this.modalCadastroObrigatorio = false;
        }
      } catch (e) {
        this.restaurarAssinaturaLocalOffline();
      }
    },

    async salvarDadosCompletosPerfil() {
      if (!this.usuarioId) return;
      const tel = (this.inputTelefone || '').replace(/\D/g, '');
      const nome = (this.usuarioNome || '').trim();

      if (!nome || nome.length < 3) {
        alert('Digite seu nome e sobrenome completo.');
        return;
      }
      if (tel.length < 10 || tel.length > 11) {
        alert('Informe um WhatsApp válido com DDD (10 ou 11 números).');
        return;
      }

      this.salvandoPerfil = true;
      try {
        const res = await this.fetchDirectus(`/items/drivexps_users?filter[user_id][_eq]=${encodeURIComponent(this.usuarioId)}`);
        const d = await res.json();
        if (d.data && d.data[0]) {
          await this.fetchDirectus(`/items/drivexps_users/${d.data[0].id}`, {
            method: 'PATCH',
            body: JSON.stringify({ nome: nome, telefone: tel })
          });
          this.usuarioNome = nome;
          this.inputTelefone = tel;
          alert('✅ Dados salvos com sucesso no sistema!');
        }
      } catch (e) {
        alert('Erro ao salvar dados: ' + e.message);
      } finally {
        this.salvandoPerfil = false;
      }
    },

    async salvarCadastroObrigatorio() {
      const nome = (this.inputNome || '').trim();
      const tel = (this.inputTelefone || '').replace(/\D/g, '');
      const email = (this.inputEmail || '').trim().toLowerCase();

      if (!nome || nome.length < 3) {
        alert('Por favor, informe seu nome completo.');
        return;
      }
      if (tel.length < 10 || tel.length > 11) {
        alert('Informe um WhatsApp válido com DDD (10 ou 11 dígitos).');
        return;
      }
      if (!email.includes('@')) {
        alert('Informe um e-mail válido.');
        return;
      }

      this.salvandoPerfil = true;
      try {
        const res = await this.fetchDirectus(`/items/drivexps_users?filter[user_id][_eq]=${encodeURIComponent(this.usuarioId)}`);
        const d = await res.json();
        if (d.data && d.data[0]) {
          await this.fetchDirectus(`/items/drivexps_users/${d.data[0].id}`, {
            method: 'PATCH',
            body: JSON.stringify({ nome, telefone: tel, email })
          });
          this.usuarioNome = nome;
          this.usuarioEmail = email;
          this.inputTelefone = tel;
        }

        if (this.contatoEmergencia) {
          const telEmergencia = this.contatoEmergencia.replace(/\D/g, '');
          localStorage.setItem('spxrotas_contato_emergencia', telEmergencia);
        }

        localStorage.setItem('spxrotas_config_veiculo', JSON.stringify(this.configVeiculo));

        this.modalCadastroObrigatorio = false;
        alert('✅ Cadastro concluído com sucesso! Bem-vindo ao SPXrotas.');
      } catch (e) {
        alert('Erro ao salvar cadastro: ' + e.message);
      } finally {
        this.salvandoPerfil = false;
      }
    },

    async gerarPixAssinatura() {
      this.carregandoPix = true;
      this.dataExpAntesDoPix = this.dataExpiracao ? new Date(this.dataExpiracao).getTime() : 0;
      try {
        const res = await fetch('https://n8n.studiotesta.com.br/webhook/gerar-pix-drivexps', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_id: this.usuarioId, email: this.usuarioEmail, plano: this.planoEscolhido })
        });
        if (res.ok) {
          const d = await res.json();
          this.codigoPixGerado = d.pix_copia_cola;
          this.qrCodeBase64 = d.qr_code_base64 || '';
          if (!this.intervaloPollingPagamento) {
            this.intervaloPollingPagamento = setInterval(() => { this.sincronizarAssinaturaSaaS(); }, 4000);
          }
        }
      } catch (e) { alert('Erro ao gerar PIX.'); }
      finally { this.carregandoPix = false; }
    },

    fecharModalAssinatura() {
      if (this.intervaloPollingPagamento) {
        clearInterval(this.intervaloPollingPagamento);
        this.intervaloPollingPagamento = null;
      }
      this.codigoPixGerado = '';
      this.qrCodeBase64 = '';
      this.modalAssinatura = false;
    },

    copiarCodigoPix() {
      navigator.clipboard.writeText(this.codigoPixGerado);
      alert('Código PIX copiado com sucesso!');
    },

    loginGoogle() {
      localStorage.removeItem('usuario_deslogado');
      const urlLimpa = window.location.origin + window.location.pathname;
      window.location.replace(`${this.DIRECTUS_URL}/auth/login/google?redirect=${encodeURIComponent(urlLimpa)}`);
    },

    async deslogar() {
      if (this.intervaloPollingPagamento) clearInterval(this.intervaloPollingPagamento);
      if (this.intervaloGpsAoVivo) clearInterval(this.intervaloGpsAoVivo);
      if (this.intervaloKeepAliveSessao) clearInterval(this.intervaloKeepAliveSessao);
      localStorage.setItem('usuario_deslogado', 'true');
      localStorage.removeItem('directus_token');
      localStorage.removeItem('directus_user_id');
      localStorage.removeItem('directus_refresh_token');
      localStorage.removeItem('spxrotas_usuario_cache');
      localStorage.removeItem('spxrotas_saas_cache');
      localStorage.removeItem('spxrotas_cache_owner_id');
      this.limparCacheRotasLocal();
      this.tokenAcesso = null; this.usuarioId = null; this.usuarioLogado = false;
      try {
        await fetch(`${this.DIRECTUS_URL}/auth/logout`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ mode: 'session' })
        });
      } catch (e) {}
    },

    // =========================================================================
    // UTILITÁRIOS, TUTORIAL & PWA
    // =========================================================================
    abrirModalImportar() {
      if (!this.assinaturaValida) { this.modalAssinatura = true; return; }
      this.sugestoesPartida = [];
      this.sugestoesChegada = [];
      this.modalImportar = true;
    },

    abrirBusca() {
      this.buscaAberta = true;
      this.termoBusca = '';
      this.$nextTick(() => { if (this.$refs.inputBusca) this.$refs.inputBusca.focus(); });
    },

    irParaEntregaDireta(item) {
      this.entregaSelecionadaId = item.id;
      this.modo = 'rua';
    },

    capturarGPSModal() {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(pos => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          const latLng = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
          this.inputPartidaModal = `${latLng} (Local Atual GPS)`;
          this.coordPartidaSalva = { latitude: lat, longitude: lng };
          this.sugestoesPartida = [];
          this.salvarPartidaChegadaLocal();
          alert('📍 Posição do GPS gravada com precisão máxima no portão atual!');
        }, err => alert('Erro no GPS: ' + err.message));
      } else {
        alert('Geolocalização indisponível.');
      }
    },

    iniciarTutorial() { 
      this.passoTutorial = 1; 
      this.tutorialAberto = true; 
    },
    proximoPassoTutorial() { 
      if (this.passoTutorial < 8) this.passoTutorial++; 
      else this.concluirTutorial(); 
    },
    voltarPassoTutorial() { 
      if (this.passoTutorial > 1) this.passoTutorial--; 
    },
    concluirTutorial() { 
      this.tutorialAberto = false; 
      localStorage.setItem('spxrotas_tutorial_visto', 'true'); 
    },

    checarInstalacaoPWA() {
      this.isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
      const ua = window.navigator.userAgent.toLowerCase();
      this.isIOS = /iphone|ipad|ipod/.test(ua);
      this.isMobile = /android|iphone|ipad|ipod|mobile/i.test(ua);
      if (this.isStandalone) this.mostrarPopupInstalar = false;
      if (window.pwaDeferredPrompt) this.temPromptInstalacao = true;
      window.addEventListener('pwa-pronto-para-instalar', () => { this.temPromptInstalacao = true; });
    },

    async instalarPWA() {
      const p = window.pwaDeferredPrompt;
      if (!p) { alert('Abra o menu do navegador e escolha "Adicionar à tela inicial".'); return; }
      p.prompt(); await p.userChoice;
      window.pwaDeferredPrompt = null; this.mostrarPopupInstalar = false;
    },

    escutarArquivosCompartilhados() {
      if (window.location.search.includes('arquivo_compartilhado=true')) this.carregarArquivoCompartilhadoCache();
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.addEventListener('message', (e) => {
          if (e.data?.tipo === 'NOVO_ROMANEIO_COMPARTILHADO') this.carregarArquivoCompartilhadoCache();
        });
      }
    },

    async carregarArquivoCompartilhadoCache() {
      try {
        const cache = await caches.open('spxrotas-shared-files');
        const resp = await cache.match('ultimo-romaneio');
        if (resp) {
          const blob = await resp.blob();
          const name = decodeURIComponent(resp.headers.get('X-File-Name') || 'romaneio.xlsx');
          const file = new File([blob], name, { type: blob.type });
          this.processarArquivoDirecto(file);
          await cache.delete('ultimo-romaneio');
        }
      } catch (e) {}
    }
  };
}

// Compatibilidade global
window.spxRotasApp = spxRotasApp;
window.entregaApp = spxRotasApp;