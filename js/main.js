// ============================================================
// Canal Oração — Diretório Central
// js/main.js — Lógica principal
// ============================================================

'use strict';

// ══════════════════════════════════════════
// ESTADO GLOBAL
// ══════════════════════════════════════════

const STORAGE_KEY = 'canal-oracao-dir';

// Seções fixas do sistema
const SECOES_FIXAS = ['visao-geral', 'etapa-1', 'etapa-2', 'etapa-3', 'documentacao'];

let state = {
  etapas: [],       // etapas dinâmicas
  cards: {},        // { etapaId: [card, ...] }
  notas: {},        // { etapaId: { geral: '', blocos: [] } }
};

// ── Pendente de exclusão (confirmação)
let pendingDelete = { type: null, etapaId: null, id: null };

// ══════════════════════════════════════════
// PERSISTÊNCIA
// ══════════════════════════════════════════

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch(_) {}
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = Object.assign({ etapas: [], cards: {}, notas: {} }, parsed);
    }
  } catch(_) {}
}

// ══════════════════════════════════════════
// UTILIDADES
// ══════════════════════════════════════════

function uid() { return '_' + Math.random().toString(36).slice(2, 9); }

function slug(str) {
  return str.toLowerCase()
    .replace(/[áàãâä]/g,'a').replace(/[éèêë]/g,'e')
    .replace(/[íìîï]/g,'i').replace(/[óòõôö]/g,'o')
    .replace(/[úùûü]/g,'u').replace(/ç/g,'c')
    .replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}

function today() { return new Date().toISOString().slice(0,10); }

function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  clearTimeout(t._timer);
  t._timer = setTimeout(() => { t.className = 'toast'; }, 2800);
}

function copyToClipboard(text, label = 'Copiado!') {
  navigator.clipboard.writeText(text)
    .then(() => showToast(label, 'ok'))
    .catch(() => showToast('Erro ao copiar.', 'err'));
}

function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

// Fechar modais por botões com data-close
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-close]');
  if (btn) closeModal(btn.dataset.close);
});

// Fechar modal ao clicar fora
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) closeModal(overlay.id);
  });
});

// ══════════════════════════════════════════
// NAVEGAÇÃO POR ABAS
// ══════════════════════════════════════════

function goToSection(sectionId) {
  document.querySelectorAll('.nav-tab').forEach(t =>
    t.classList.toggle('active', t.dataset.section === sectionId)
  );
  document.querySelectorAll('.section').forEach(s =>
    s.classList.toggle('active', s.id === 'sec-' + sectionId)
  );
  if (sectionId === 'visao-geral') renderVisaoGeral();
}

document.getElementById('navTabs').addEventListener('click', e => {
  const tab = e.target.closest('.nav-tab');
  if (!tab) return;
  const closeBtn = e.target.closest('.tab-close');
  if (closeBtn) {
    // Fechar aba dinâmica
    const etapaId = tab.dataset.section;
    pendingDelete = { type: 'etapa', etapaId, id: null };
    document.getElementById('modalConfirmText').textContent =
      'Excluir a etapa "' + tab.textContent.trim().replace('×','').trim() + '" e todos os seus cards?';
    openModal('modalConfirm');
    return;
  }
  goToSection(tab.dataset.section);
});

// ══════════════════════════════════════════
// VISÃO GERAL
// ══════════════════════════════════════════

function renderVisaoGeral() {
  renderFlowDiagram();
  renderStats();
  renderQuickLinks();
}

function renderFlowDiagram() {
  const cont = document.getElementById('flowDiagram');
  const etapasFix = [
    { id: 'etapa-1', label: 'Extração de Conhecimento', num: '01' },
    { id: 'etapa-2', label: 'Geração da Oração',        num: '02' },
    { id: 'etapa-3', label: 'Produção do Vídeo',        num: '03' },
  ];

  const allEtapas = [...etapasFix, ...state.etapas.map((e, i) => ({
    id: e.id, label: e.nome, num: String(i + 4).padStart(2,'0')
  }))];

  cont.innerHTML = allEtapas.map((e, i) => {
    const totalCards = (state.cards[e.id] || []).length;
    const statusInfo = getEtapaStatus(e.id);
    return `
      <div class="flow-step">
        <div class="flow-step-box" onclick="goToSection('${e.id}')">
          <div class="flow-step-num">ETAPA ${e.num}</div>
          <div class="flow-step-name">${e.label}</div>
          <div class="flow-step-status">${statusInfo}</div>
        </div>
      </div>
      ${i < allEtapas.length - 1 ? '<div class="flow-arrow">→</div>' : ''}
    `;
  }).join('');
}

function getEtapaStatus(etapaId) {
  const cards = state.cards[etapaId] || [];
  if (cards.length === 0) return '<span style="color:var(--text-dim)">Sem cards</span>';
  const ativos = cards.filter(c => c.status === 'ativo').length;
  const conc   = cards.filter(c => c.status === 'concluido').length;
  if (conc === cards.length) return '<span style="color:var(--status-conc)">✅ Concluído</span>';
  if (ativos > 0) return `<span style="color:var(--status-ativo)">${cards.length} cards</span>`;
  return `<span style="color:var(--status-dev)">${cards.length} cards</span>`;
}

function renderStats() {
  const totalCards = Object.values(state.cards).reduce((a,b) => a + b.length, 0) +
    document.querySelectorAll('.card-doc').length;
  const totalEtapas = 3 + state.etapas.length;
  const totalNotas  = Object.values(state.notas).reduce((a,n) => {
    return a + (n.blocos ? n.blocos.length : 0);
  }, 0);

  document.getElementById('statsRow').innerHTML = `
    <div class="stat-card">
      <span class="stat-val">${totalEtapas}</span>
      <span class="stat-lbl">Etapas</span>
    </div>
    <div class="stat-card">
      <span class="stat-val">${totalCards}</span>
      <span class="stat-lbl">Cards</span>
    </div>
    <div class="stat-card">
      <span class="stat-val">${totalNotas}</span>
      <span class="stat-lbl">Blocos de Notas</span>
    </div>
    <div class="stat-card">
      <span class="stat-val">${state.etapas.length}</span>
      <span class="stat-lbl">Etapas Criadas</span>
    </div>
  `;
}

function renderQuickLinks() {
  const links = [
    { icon:'✦', name:'Visão Geral',        section:'visao-geral' },
    { icon:'📥', name:'Etapa 1: Extração',  section:'etapa-1' },
    { icon:'🙏', name:'Etapa 2: Oração',    section:'etapa-2' },
    { icon:'🎬', name:'Etapa 3: Produção',  section:'etapa-3' },
    { icon:'📚', name:'Documentação',       section:'documentacao' },
    ...state.etapas.map(e => ({ icon:'⚡', name: e.nome, section: e.id }))
  ];

  document.getElementById('quickLinks').innerHTML = links.map(l => `
    <div class="quick-link-card" onclick="goToSection('${l.section}')">
      <span class="quick-link-icon">${l.icon}</span>
      <span class="quick-link-name">${esc(l.name)}</span>
    </div>
  `).join('');
}

// ══════════════════════════════════════════
// ETAPAS DINÂMICAS
// ══════════════════════════════════════════

document.getElementById('btnAddEtapa').addEventListener('click', () => {
  document.getElementById('etapaNomeInput').value = '';
  openModal('modalEtapa');
  setTimeout(() => document.getElementById('etapaNomeInput').focus(), 100);
});

document.getElementById('btnCriarEtapa').addEventListener('click', criarEtapa);
document.getElementById('etapaNomeInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') criarEtapa();
});

function criarEtapa() {
  const nome = document.getElementById('etapaNomeInput').value.trim();
  if (!nome) { showToast('Digite um nome para a etapa.', 'err'); return; }

  const id = 'etapa-dyn-' + uid();
  const etapa = { id, nome };
  state.etapas.push(etapa);
  if (!state.cards[id]) state.cards[id] = [];
  if (!state.notas[id]) state.notas[id] = { geral: '', blocos: [] };

  saveState();
  renderDynamicTab(etapa);
  renderDynamicSection(etapa);
  closeModal('modalEtapa');
  goToSection(id);
  showToast('Etapa "' + nome + '" criada!', 'ok');
}

function renderDynamicTab(etapa) {
  const nav = document.getElementById('navTabs');
  const docTab = nav.querySelector('[data-section="documentacao"]');

  const tab = document.createElement('button');
  tab.className = 'nav-tab dynamic';
  tab.dataset.section = etapa.id;
  tab.innerHTML = `${esc(etapa.nome)} <span class="tab-close" title="Excluir etapa">×</span>`;
  nav.insertBefore(tab, docTab);
}

function renderDynamicSection(etapa) {
  const main = document.getElementById('mainContent');
  const docSec = document.getElementById('sec-documentacao');

  const sec = document.createElement('section');
  sec.className = 'section';
  sec.id = 'sec-' + etapa.id;
  sec.innerHTML = `
    <div class="section-header-row">
      <div>
        <h2 class="section-title">${esc(etapa.nome)}</h2>
        <p class="section-desc">Etapa criada dinamicamente</p>
      </div>
      <button class="btn-add-card" data-etapa="${etapa.id}">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
        Adicionar Card
      </button>
    </div>
    <div class="notas-area" data-etapa="${etapa.id}"></div>
    <div class="cards-grid" id="cards-${etapa.id}"></div>
  `;
  main.insertBefore(sec, docSec);

  // notas
  renderNotasArea(etapa.id);
  // cards
  renderCards(etapa.id);
}

function excluirEtapa(etapaId) {
  state.etapas = state.etapas.filter(e => e.id !== etapaId);
  delete state.cards[etapaId];
  delete state.notas[etapaId];
  saveState();

  document.querySelector(`.nav-tab[data-section="${etapaId}"]`)?.remove();
  document.getElementById('sec-' + etapaId)?.remove();
  goToSection('visao-geral');
  showToast('Etapa excluída.', 'ok');
}

// ══════════════════════════════════════════
// CARDS
// ══════════════════════════════════════════

// Delegação global para botões "Adicionar Card"
document.addEventListener('click', e => {
  const btn = e.target.closest('.btn-add-card');
  if (!btn) return;
  abrirModalCard(btn.dataset.etapa);
});

function abrirModalCard(etapaId, cardId = null) {
  document.getElementById('cardEtapa').value = etapaId;
  document.getElementById('cardId').value   = cardId || '';

  if (cardId) {
    const card = (state.cards[etapaId] || []).find(c => c.id === cardId);
    if (!card) return;
    document.getElementById('modalCardTitle').textContent = 'Editar Card';
    document.getElementById('cardTipo').value       = card.tipo || 'ferramenta';
    document.getElementById('cardTituloInput').value = card.titulo;
    document.getElementById('cardDescInput').value   = card.desc || '';
    document.getElementById('cardLinkInput').value   = card.link || '';
    document.getElementById('cardStatus').value      = card.status || 'desenvolvimento';
    document.getElementById('cardComandoInput').value = card.comando || '';
    document.getElementById('cardChaveLocal').value   = card.chaveLocal || '';
  } else {
    document.getElementById('modalCardTitle').textContent = 'Adicionar Card';
    ['cardTituloInput','cardDescInput','cardLinkInput','cardComandoInput','cardChaveLocal']
      .forEach(id => { document.getElementById(id).value = ''; });
    document.getElementById('cardTipo').value   = 'ferramenta';
    document.getElementById('cardStatus').value = 'desenvolvimento';
  }

  toggleCamposCard(document.getElementById('cardTipo').value);
  openModal('modalCard');
  setTimeout(() => document.getElementById('cardTituloInput').focus(), 100);
}

document.getElementById('cardTipo').addEventListener('change', e => {
  toggleCamposCard(e.target.value);
});

function toggleCamposCard(tipo) {
  const campoCmd = document.getElementById('campoComando');
  const campoChave = document.getElementById('campoChaveApi');
  campoChave.classList.add('hidden');

  if (tipo === 'chaveapi') {
    campoCmd.style.display = 'none';
    campoChave.classList.remove('hidden');
  } else {
    campoCmd.style.display = '';
  }
}

document.getElementById('btnSalvarCard').addEventListener('click', salvarCard);

function salvarCard() {
  const etapaId = document.getElementById('cardEtapa').value;
  const cardId  = document.getElementById('cardId').value;
  const titulo  = document.getElementById('cardTituloInput').value.trim();

  if (!titulo) { showToast('Digite um título para o card.', 'err'); return; }

  const card = {
    id:         cardId || uid(),
    tipo:       document.getElementById('cardTipo').value,
    titulo,
    desc:       document.getElementById('cardDescInput').value.trim(),
    link:       document.getElementById('cardLinkInput').value.trim(),
    status:     document.getElementById('cardStatus').value,
    comando:    document.getElementById('cardComandoInput').value.trim(),
    chaveLocal: document.getElementById('cardChaveLocal').value.trim(),
  };

  if (!state.cards[etapaId]) state.cards[etapaId] = [];

  if (cardId) {
    const idx = state.cards[etapaId].findIndex(c => c.id === cardId);
    if (idx >= 0) state.cards[etapaId][idx] = card;
  } else {
    state.cards[etapaId].push(card);
  }

  saveState();
  renderCards(etapaId);
  closeModal('modalCard');
  showToast(cardId ? 'Card atualizado!' : 'Card adicionado!', 'ok');
}

function renderCards(etapaId) {
  const cont = document.getElementById('cards-' + etapaId);
  if (!cont) return;

  const cards = state.cards[etapaId] || [];

  if (cards.length === 0) {
    cont.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📋</div>
        <div>Nenhum card ainda.<br>Clique em <strong>Adicionar Card</strong> para começar.</div>
      </div>
    `;
    return;
  }

  cont.innerHTML = '';
  cards.forEach(card => cont.appendChild(buildCardEl(etapaId, card)));
}

function buildCardEl(etapaId, card) {
  const el = document.createElement('div');
  el.className = 'card';
  el.dataset.cardId = card.id;

  const statusClass = { desenvolvimento:'status-dev', ativo:'status-ativo', concluido:'status-conc' }[card.status] || 'status-dev';
  const statusLabel = { desenvolvimento:'Em desenvolvimento', ativo:'Ativo', concluido:'Concluído' }[card.status] || '';
  const badgeClass  = 'badge-' + (card.tipo || 'ferramenta');
  const badgeLabel  = { ferramenta:'Ferramenta', instrucao:'Instrução', prompt:'Prompt',
                        planilha:'Planilha', backup:'Backup', chaveapi:'Chave API', atalho:'Atalho' }[card.tipo] || card.tipo;

  let extraHtml = '';
  if (card.tipo === 'chaveapi' && card.chaveLocal) {
    extraHtml = `<div class="card-chave-local">🔑 ${esc(card.chaveLocal)}</div>`;
  } else if (card.comando) {
    extraHtml = `
      <div class="card-comando">${esc(card.comando)}</div>
      <button class="btn-copy" data-copy="${esc(card.comando)}">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
        Copiar
      </button>
    `;
  }

  const linkHtml = card.link
    ? `<a class="card-link" href="${esc(card.link)}" target="_blank" rel="noopener">Abrir</a>`
    : '';

  el.innerHTML = `
    <div class="card-type-badge ${badgeClass}">${badgeLabel}</div>
    <h3 class="card-title">${esc(card.titulo)}</h3>
    ${card.desc ? `<p class="card-desc">${esc(card.desc)}</p>` : ''}
    ${extraHtml}
    <div class="card-footer">
      <span class="status-dot ${statusClass}"></span>
      <span class="status-label">${statusLabel}</span>
      ${linkHtml}
      <div class="card-actions">
        <button class="btn-card-action" data-action="edit" data-etapa="${etapaId}" data-id="${card.id}">Editar</button>
        <button class="btn-card-action danger" data-action="del" data-etapa="${etapaId}" data-id="${card.id}">Excluir</button>
      </div>
    </div>
  `;

  return el;
}

// Delegação: editar / excluir card + copiar
document.addEventListener('click', e => {
  // Copiar
  const copyBtn = e.target.closest('.btn-copy');
  if (copyBtn) { copyToClipboard(copyBtn.dataset.copy, 'Copiado! ✓'); return; }

  // Ações de card
  const actionBtn = e.target.closest('[data-action]');
  if (!actionBtn) return;
  const { action, etapa, id } = actionBtn.dataset;

  if (action === 'edit') {
    abrirModalCard(etapa, id);
  } else if (action === 'del') {
    pendingDelete = { type: 'card', etapaId: etapa, id };
    const card = (state.cards[etapa] || []).find(c => c.id === id);
    document.getElementById('modalConfirmText').textContent =
      `Excluir o card "${card ? card.titulo : ''}"?`;
    openModal('modalConfirm');
  }
});

// ══════════════════════════════════════════
// CONFIRMAÇÃO DE EXCLUSÃO
// ══════════════════════════════════════════

document.getElementById('btnConfirmDelete').addEventListener('click', () => {
  const { type, etapaId, id } = pendingDelete;
  closeModal('modalConfirm');

  if (type === 'card') {
    state.cards[etapaId] = (state.cards[etapaId] || []).filter(c => c.id !== id);
    saveState();
    renderCards(etapaId);
    showToast('Card excluído.', 'ok');
  } else if (type === 'etapa') {
    excluirEtapa(etapaId);
  } else if (type === 'bloco') {
    const notas = state.notas[etapaId];
    if (notas) {
      notas.blocos = (notas.blocos || []).filter(b => b.id !== id);
      saveState();
      renderNotasArea(etapaId);
    }
    showToast('Bloco excluído.', 'ok');
  }

  pendingDelete = { type: null, etapaId: null, id: null };
});

// ══════════════════════════════════════════
// NOTAS — BLOCO GERAL
// ══════════════════════════════════════════

function renderNotasArea(etapaId) {
  const area = document.querySelector(`.notas-area[data-etapa="${etapaId}"]`);
  if (!area) return;

  const nota = state.notas[etapaId] || { geral: '', blocos: [] };

  area.innerHTML = `
    <div class="nota-geral" id="notaGeral-${etapaId}">
      <div class="nota-header">
        <span class="nota-title">✦ Bloco de Notas Geral</span>
        <button class="nota-btn" id="btnMinimize-${etapaId}">−</button>
        <button class="nota-btn nota-btn-accent" data-create-bloco="${etapaId}">+ Bloco Secundário</button>
        <button class="nota-btn" data-copy-link="${etapaId}">🔗 Link</button>
        <button class="nota-btn" data-save-nota="${etapaId}">Salvar</button>
      </div>
      <textarea class="nota-textarea" id="notaTexto-${etapaId}" placeholder="Notas, links, comandos...&#10;Use [[Nome do Bloco]] para criar links rápidos para blocos secundários.">${esc(nota.geral)}</textarea>
    </div>
    <div class="blocos-secundarios" id="blocosSecundarios-${etapaId}"></div>
  `;

  renderBlocosSecundarios(etapaId);
  bindNotaEvents(etapaId);
}

function bindNotaEvents(etapaId) {
  // Minimizar
  document.getElementById(`btnMinimize-${etapaId}`)?.addEventListener('click', (e) => {
    const ta = document.getElementById(`notaTexto-${etapaId}`);
    const isMin = ta.classList.toggle('minimized');
    e.target.textContent = isMin ? '+' : '−';
  });

  // Salvar nota geral
  document.querySelector(`[data-save-nota="${etapaId}"]`)?.addEventListener('click', () => {
    const val = document.getElementById(`notaTexto-${etapaId}`)?.value || '';
    if (!state.notas[etapaId]) state.notas[etapaId] = { geral:'', blocos:[] };
    state.notas[etapaId].geral = val;
    saveState();
    showToast('Nota salva!', 'ok');
  });

  // Copiar link âncora
  document.querySelector(`[data-copy-link="${etapaId}"]`)?.addEventListener('click', () => {
    copyToClipboard(location.href.split('#')[0] + '#nota-' + etapaId, 'Link copiado!');
  });

  // Criar bloco secundário
  document.querySelector(`[data-create-bloco="${etapaId}"]`)?.addEventListener('click', () => {
    abrirModalBloco(etapaId);
  });
}

// ══════════════════════════════════════════
// BLOCOS SECUNDÁRIOS
// ══════════════════════════════════════════

function renderBlocosSecundarios(etapaId) {
  const cont = document.getElementById(`blocosSecundarios-${etapaId}`);
  if (!cont) return;
  const blocos = (state.notas[etapaId] || {}).blocos || [];
  cont.innerHTML = '';
  blocos.forEach(bloco => cont.appendChild(buildBlocoEl(etapaId, bloco)));
}

function buildBlocoEl(etapaId, bloco) {
  const el = document.createElement('div');
  el.className = 'bloco-sec';
  el.id = bloco.id;
  el.innerHTML = `
    <div class="bloco-sec-header">
      <span class="bloco-sec-name">◈ ${esc(bloco.nome)}</span>
      <span class="bloco-sec-link">${bloco.link}</span>
      <button class="nota-btn" data-copy-bloco-link="${bloco.link}">🔗</button>
      <button class="nota-btn" data-open-bloco="${etapaId}" data-bloco-id="${bloco.id}">Editar</button>
      <button class="nota-btn danger" style="color:var(--danger);border-color:rgba(224,92,92,0.3)"
        data-del-bloco="${etapaId}" data-bloco-id="${bloco.id}">✕</button>
    </div>
    <textarea class="bloco-sec-textarea" data-bloco-ta="${bloco.id}"
      placeholder="Conteúdo...">${esc(bloco.conteudo)}</textarea>
    <div class="bloco-sec-footer">
      <button class="nota-btn" data-save-bloco="${etapaId}" data-bloco-id="${bloco.id}">Salvar</button>
      <button class="btn-copy" data-copy="${esc(bloco.conteudo)}">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2v1"/></svg>
        Copiar
      </button>
      <span class="bloco-date">${bloco.data || ''}</span>
    </div>
  `;

  // Bind eventos inline
  el.querySelector(`[data-copy-bloco-link]`)?.addEventListener('click', () => {
    copyToClipboard(location.href.split('#')[0] + bloco.link, 'Link copiado!');
  });

  el.querySelector(`[data-open-bloco]`)?.addEventListener('click', () => {
    abrirModalBloco(etapaId, bloco.id);
  });

  el.querySelector(`[data-del-bloco]`)?.addEventListener('click', () => {
    pendingDelete = { type: 'bloco', etapaId, id: bloco.id };
    document.getElementById('modalConfirmText').textContent = `Excluir o bloco "${bloco.nome}"?`;
    openModal('modalConfirm');
  });

  el.querySelector(`[data-save-bloco]`)?.addEventListener('click', () => {
    const val = el.querySelector(`[data-bloco-ta="${bloco.id}"]`)?.value || '';
    const notas = state.notas[etapaId];
    if (notas) {
      const b = notas.blocos.find(x => x.id === bloco.id);
      if (b) { b.conteudo = val; b.data = today(); }
      saveState();
      showToast('Bloco salvo!', 'ok');
    }
  });

  // Atualizar botão copiar quando textarea muda
  const ta = el.querySelector(`[data-bloco-ta="${bloco.id}"]`);
  const cpBtn = el.querySelector('.btn-copy');
  ta?.addEventListener('input', () => { if(cpBtn) cpBtn.dataset.copy = ta.value; });

  return el;
}

// ── Modal: criar/editar bloco secundário ──

function abrirModalBloco(etapaId, blocoId = null) {
  document.getElementById('blocoEtapaCtx').value = etapaId;
  document.getElementById('blocoIdCtx').value    = blocoId || '';
  document.getElementById('blocoDataRow').classList.add('hidden');

  if (blocoId) {
    const bloco = ((state.notas[etapaId] || {}).blocos || []).find(b => b.id === blocoId);
    if (!bloco) return;
    document.getElementById('modalBlocoTitle').textContent  = 'Editar Bloco';
    document.getElementById('blocoNomeInput').value         = bloco.nome;
    document.getElementById('blocoConteudoInput').value     = bloco.conteudo;
    if (bloco.data) {
      document.getElementById('blocoDataRow').classList.remove('hidden');
      document.getElementById('blocoDataDisplay').textContent = bloco.data;
    }
  } else {
    document.getElementById('modalBlocoTitle').textContent = 'Novo Bloco Secundário';
    document.getElementById('blocoNomeInput').value        = '';
    document.getElementById('blocoConteudoInput').value   = '';
  }

  openModal('modalBloco');
  setTimeout(() => document.getElementById('blocoNomeInput').focus(), 100);
}

document.getElementById('btnSalvarBloco').addEventListener('click', salvarBloco);

function salvarBloco() {
  const etapaId = document.getElementById('blocoEtapaCtx').value;
  const blocoId = document.getElementById('blocoIdCtx').value;
  const nome    = document.getElementById('blocoNomeInput').value.trim();
  const conteudo= document.getElementById('blocoConteudoInput').value;

  if (!nome) { showToast('Digite um nome para o bloco.', 'err'); return; }

  if (!state.notas[etapaId]) state.notas[etapaId] = { geral:'', blocos:[] };
  const notas = state.notas[etapaId];

  if (blocoId) {
    const b = notas.blocos.find(x => x.id === blocoId);
    if (b) { b.nome = nome; b.conteudo = conteudo; b.data = today(); }
  } else {
    const id   = 'bloco-' + slug(nome) + '-' + uid().slice(0,4);
    const link = '#' + id;
    notas.blocos.push({ id, nome, conteudo, link, data: today() });

    // Inserir [[Nome]] no bloco geral
    const ta = document.getElementById(`notaTexto-${etapaId}`);
    if (ta) {
      const tag = ` [[${nome}]]`;
      const pos = ta.selectionStart || ta.value.length;
      ta.value = ta.value.slice(0, pos) + tag + ta.value.slice(pos);
      notas.geral = ta.value;
    }
  }

  saveState();
  renderBlocosSecundarios(etapaId);
  closeModal('modalBloco');
  showToast(blocoId ? 'Bloco atualizado!' : 'Bloco criado!', 'ok');
}

// Copiar conteúdo do bloco no modal
document.getElementById('btnCopyBlocoContent').addEventListener('click', () => {
  const val = document.getElementById('blocoConteudoInput').value;
  copyToClipboard(val, 'Conteúdo copiado!');
});

// ══════════════════════════════════════════
// EXPORTAR DADOS
// ══════════════════════════════════════════

document.getElementById('btnExport').addEventListener('click', () => {
  const json   = JSON.stringify(state, null, 2);
  const blob   = new Blob([json], { type: 'application/json' });
  const url    = URL.createObjectURL(blob);
  const a      = document.createElement('a');
  a.href       = url;
  a.download   = 'canal-oracao-backup-' + today() + '.json';
  a.click();
  URL.revokeObjectURL(url);
  showToast('Backup exportado!', 'ok');
});

// ══════════════════════════════════════════
// HELPER: escape HTML
// ══════════════════════════════════════════

function esc(str) {
  return String(str || '')
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ══════════════════════════════════════════
// INICIALIZAÇÃO
// ══════════════════════════════════════════

function init() {
  loadState();

  // Inicializar notas das etapas fixas
  ['etapa-1','etapa-2','etapa-3'].forEach(id => {
    if (!state.cards[id]) state.cards[id] = [];
    if (!state.notas[id]) state.notas[id] = { geral:'', blocos:[] };
    renderNotasArea(id);
    renderCards(id);
  });

  // Restaurar etapas dinâmicas
  state.etapas.forEach(etapa => {
    renderDynamicTab(etapa);
    renderDynamicSection(etapa);
  });

  // Pré-carregar cards de exemplo (apenas se vazio)
  preloadExemplos();

  // Visão geral
  renderVisaoGeral();

  // Aba inicial
  goToSection('visao-geral');
}

function preloadExemplos() {
  const e1 = state.cards['etapa-1'];
  if (e1.length === 0) {
    e1.push(
      { id: uid(), tipo:'ferramenta', titulo:'yt-dlp', desc:'Ferramenta para download de vídeos e áudios do YouTube.', link:'https://github.com/yt-dlp/yt-dlp', status:'ativo', comando:'yt-dlp --write-subs -f "bestvideo[height<=720]+bestaudio" URL', chaveLocal:'' },
      { id: uid(), tipo:'atalho', titulo:'Extrair Legenda', desc:'Comando para extrair somente a legenda do vídeo.', link:'', status:'ativo', comando:'yt-dlp --skip-download --write-auto-sub --sub-lang pt URL', chaveLocal:'' }
    );
    saveState();
  }

  const e2 = state.cards['etapa-2'];
  if (e2.length === 0) {
    e2.push(
      { id: uid(), tipo:'prompt', titulo:'Prompt de Oração', desc:'Prompt base para geração de orações a partir de transcrições.', link:'', status:'ativo', comando:'Com base no texto a seguir, crie uma oração...', chaveLocal:'' },
      { id: uid(), tipo:'chaveapi', titulo:'API Anthropic (Claude)', desc:'Chave usada para acessar o Claude na geração de textos.', link:'https://console.anthropic.com', status:'ativo', comando:'', chaveLocal:'Arquivo .env na raiz do projeto editor-oracao-claude' }
    );
    saveState();
  }

  const e3 = state.cards['etapa-3'];
  if (e3.length === 0) {
    e3.push(
      { id: uid(), tipo:'ferramenta', titulo:'ffmpeg (Termux)', desc:'Processamento de vídeo final no Android via Termux.', link:'https://ffmpeg.org', status:'ativo', comando:'ffmpeg -i input.mp4 -ss 0 -t 5 output.mp4', chaveLocal:'' },
      { id: uid(), tipo:'planilha', titulo:'Planilha Matriz Pixabay', desc:'Planilha com todos os vídeos do Pixabay catalogados.', link:'', status:'ativo', comando:'', chaveLocal:'' }
    );
    saveState();
  }
}

// ── Iniciar
init();
