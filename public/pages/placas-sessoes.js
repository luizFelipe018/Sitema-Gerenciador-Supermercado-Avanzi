/* ═══════════════════════════════════════════════════════════════
   SESSÕES SALVAS DAS PLACAS
   Salva listas nomeadas por usuário + tipo de placa em localStorage.
   A lista atual NÃO é apagada ao salvar; só é substituída se o usuário
   escolher "Carregar" uma sessão e confirmar.
   ═══════════════════════════════════════════════════════════════ */

window._sessoesPlacas = window._sessoesPlacas || {}

function coreSessaoChave(tipo) {
    return 'placas-sessoes-v1:' + coreUsuarioId() + ':' + tipo
}

function coreSessaoLer(tipo) {
    try {
        const raw = localStorage.getItem(coreSessaoChave(tipo))
        const lista = JSON.parse(raw || '[]')
        return Array.isArray(lista) ? lista.filter(s => s && s.id && Array.isArray(s.placas)) : []
    } catch (e) {
        return []
    }
}

function coreSessaoGravar(tipo, sessoes) {
    try { localStorage.setItem(coreSessaoChave(tipo), JSON.stringify(sessoes)) }
    catch (e) { console.warn('Não foi possível salvar sessões de placas:', e) }
}

function coreSessaoClonarPlacas(placas) {
    return (placas || [])
        .filter(p => p)
        .map(p => JSON.parse(JSON.stringify(p)))
}

function coreSessaoId() {
    return 's-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8)
}

function coreSessaoEsc(valor) {
    return String(valor == null ? '' : valor).replace(/[<>&"']/g, (c) => ({
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]))
}

function coreSessaoNomePadrao(tipo) {
    const n = coreSessaoLer(tipo).length + 1
    return 'Sessão ' + n
}

function coreSessaoSalvarLista(tipo, nome, placas, sessaoId) {
    const sessoes = coreSessaoLer(tipo)
    const id = sessaoId || coreSessaoId()
    const agora = new Date().toISOString()
    const nomeFinal = String(nome || coreSessaoNomePadrao(tipo)).trim() || coreSessaoNomePadrao(tipo)
    const nova = {
        id,
        tipo,
        nome: nomeFinal,
        placas: coreSessaoClonarPlacas(placas),
        criado_em: sessaoId ? undefined : agora,
        atualizado_em: agora
    }

    const idx = sessoes.findIndex(s => s.id === id)
    if (idx >= 0) {
        nova.criado_em = sessoes[idx].criado_em || nova.atualizado_em
        sessoes[idx] = nova
    } else {
        nova.criado_em = agora
        sessoes.push(nova)
    }

    coreSessaoGravar(tipo, sessoes)
    return id
}

function coreSessaoAdicionarPlaca(tipo, sessaoId, placa) {
    if (!placa) return null
    const sessoes = coreSessaoLer(tipo)
    let sessao = sessoes.find(s => s.id === sessaoId)
    if (!sessao) return null

    const clone = JSON.parse(JSON.stringify(placa))
    if (!clone.id_unico) clone.id_unico = Date.now() + Math.random()

    const pid = clone.id_unico
    const idx = sessao.placas.findIndex(p => p && p.id_unico === pid)
    if (idx >= 0) sessao.placas[idx] = clone
    else sessao.placas.push(clone)

    sessao.atualizado_em = new Date().toISOString()
    coreSessaoGravar(tipo, sessoes)
    return sessao.id
}

function coreSessaoCarregar(tipo, sessaoId) {
    return coreSessaoLer(tipo).find(s => s.id === sessaoId) || null
}

function coreSessaoExcluir(tipo, sessaoId) {
    coreSessaoGravar(tipo, coreSessaoLer(tipo).filter(s => s.id !== sessaoId))
}

function coreSessaoRenomear(tipo, sessaoId, nome) {
    const sessoes = coreSessaoLer(tipo)
    const sessao = sessoes.find(s => s.id === sessaoId)
    if (!sessao) return
    sessao.nome = String(nome || sessao.nome).trim() || sessao.nome
    sessao.atualizado_em = new Date().toISOString()
    coreSessaoGravar(tipo, sessoes)
}

function coreSessaoSelecionada(tipo) {
    const sel = document.getElementById('sessao-select-' + tipo)
    return sel ? sel.value : ''
}

function coreSessaoInjetarCSS() {
    if (document.getElementById('placas-sessoes-style')) return
    const style = document.createElement('style')
    style.id = 'placas-sessoes-style'
    style.textContent = `
        .placa-sessoes-bar {
            display:flex; flex-wrap:wrap; align-items:center; gap:8px;
            margin:0 auto 14px; padding:10px 12px;
            border:1px solid var(--border); border-radius:var(--r-lg);
            background:var(--surface-1); color:var(--text-2);
            max-width:1200px; box-sizing:border-box;
        }
        .placa-sessoes-bar .placa-sessoes-label {
            font-size:11px; font-weight:800; text-transform:uppercase;
            letter-spacing:.06em; color:var(--text-3); white-space:nowrap;
        }
        .placa-sessoes-select {
            flex:1 1 220px; min-width:180px; max-width:360px;
            height:34px; padding:0 10px;
            border:1px solid var(--border); border-radius:var(--r-sm);
            background:var(--surface-2); color:var(--text-1);
            font-size:12.5px; box-sizing:border-box;
        }
        .placa-sessoes-btn {
            height:32px; padding:0 10px;
            border:1px solid var(--border); border-radius:var(--r-sm);
            background:var(--surface-2); color:var(--text-1);
            font-size:11.5px; font-weight:700; cursor:pointer; white-space:nowrap;
            transition:background var(--dur) var(--ease), border-color var(--dur) var(--ease);
        }
        .placa-sessoes-btn:hover { background:var(--surface-3); border-color:var(--border-strong); }
        .placa-sessoes-btn.primario { background:var(--brand); border-color:var(--brand); color:#fff; }
        .placa-sessoes-btn.primario:hover { filter:brightness(1.08); }
        .placa-sessoes-btn.perigo { color:var(--danger); border-color:var(--danger-soft); background:var(--danger-soft); }
        .placa-sessoes-info { font-size:11px; color:var(--text-3); margin-left:auto; white-space:nowrap; }

        .placa-sessao-btn {
            position:absolute; top:5px; right:5px; z-index:1000;
            width:28px; height:24px; padding:0;
            display:inline-flex; align-items:center; justify-content:center;
            border:1px solid rgba(0,0,0,0.22); border-radius:7px;
            background:rgba(255,255,255,0.94); color:#111;
            font-size:12px; line-height:1; cursor:pointer; opacity:.82;
            box-shadow:0 1px 4px rgba(0,0,0,.18);
            transition:opacity .12s ease, transform .12s ease;
        }
        .placa-sessao-btn:hover { opacity:1; transform:translateY(-1px); }
        .placa-sessao-btn:active { transform:translateY(0); }

        @media print {
            .placa-sessoes-bar, .placa-sessao-btn { display:none !important; }
        }
        @media (max-width: 700px) {
            .placa-sessoes-info { margin-left:0; width:100%; }
            .placa-sessoes-select { max-width:none; }
        }
    `
    document.head.appendChild(style)
}

function coreRenderizarSessoes(tipo) {
    const bar = document.getElementById('sessoes-' + tipo)
    if (!bar) return
    const sessoes = coreSessaoLer(tipo)
    const selecionadaAntes = coreSessaoSelecionada(tipo)
    const selecionada = sessoes.some(s => s.id === selecionadaAntes) ? selecionadaAntes : ''

    const opcoes = ['<option value="">— Escolha uma sessão salva —</option>']
        .concat(sessoes.map(s =>
            `<option value="${coreSessaoEsc(s.id)}" ${s.id === selecionada ? 'selected' : ''}>${coreSessaoEsc(s.nome)} (${s.placas.length})</option>`
        )).join('')

    bar.innerHTML = `
        <span class="placa-sessoes-label">Sessões salvas</span>
        <select id="sessao-select-${tipo}" class="placa-sessoes-select" aria-label="Qual lista você quer">${opcoes}</select>
        <button type="button" class="placa-sessoes-btn primario" data-acao="carregar">Carregar</button>
        <button type="button" class="placa-sessoes-btn" data-acao="salvar-lista">Salvar lista atual</button>
        <button type="button" class="placa-sessoes-btn" data-acao="renomear">Renomear</button>
        <button type="button" class="placa-sessoes-btn perigo" data-acao="excluir">Excluir lista</button>
        <span class="placa-sessoes-info">A lista atual não é apagada ao salvar</span>
    `

    bar.querySelector('[data-acao="carregar"]').onclick = () => coreSessaoCarregarSelecionada(tipo)
    bar.querySelector('[data-acao="salvar-lista"]').onclick = () => coreSessaoSalvarListaAtual(tipo)
    bar.querySelector('[data-acao="renomear"]').onclick = () => coreSessaoRenomearSelecionada(tipo)
    bar.querySelector('[data-acao="excluir"]').onclick = () => coreSessaoExcluirSelecionada(tipo)
}

function coreIniciarSessoes(opts) {
    if (!opts || !opts.tipo || !opts.containerId) return
    const tipo = opts.tipo
    window._sessoesPlacas[tipo] = opts
    coreSessaoInjetarCSS()

    const container = document.getElementById(opts.containerId)
    if (!container) return

    const barId = 'sessoes-' + tipo
    let bar = document.getElementById(barId)
    if (!bar) {
        bar = document.createElement('div')
        bar.id = barId
        bar.className = 'placa-sessoes-bar'
        container.parentNode.insertBefore(bar, container)
    }
    coreRenderizarSessoes(tipo)
}

function coreAdicionarBotaoSessao(div, placa, tipo) {
    if (!div || !placa || !tipo) return
    if (div.querySelector('.placa-sessao-btn')) return

    // Garante que o botão não desloca a arte impressa e fica sempre clicável.
    if (!div.style.position) div.style.position = 'relative'

    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'placa-sessao-btn'
    btn.title = 'Salvar esta placa na sessão'
    btn.setAttribute('aria-label', 'Salvar esta placa na sessão')
    btn.textContent = '💾'
    btn.onclick = async (e) => {
        e.preventDefault()
        e.stopPropagation()
        await coreSessaoAdicionarPlacaSelecionada(tipo, placa)
    }
    div.appendChild(btn)
}

async function coreSessaoAdicionarPlacaSelecionada(tipo, placa) {
    let sessaoId = coreSessaoSelecionada(tipo)

    if (!sessaoId) {
        // Cria uma sessão nova e deixa selecionada; a lista atual não é tocada.
        sessaoId = coreSessaoSalvarLista(tipo, coreSessaoNomePadrao(tipo), [], null)
    }

    const id = coreSessaoAdicionarPlaca(tipo, sessaoId, placa)
    coreRenderizarSessoes(tipo)
    const sel = document.getElementById('sessao-select-' + tipo)
    if (sel && id) sel.value = id
    if (id) toast('Placa salva na sessão', 'ok')
    else toast('Não foi possível salvar a placa na sessão', 'erro')

    // Também garante que ajustes recentes da lista atual estejam persistidos.
    const opts = window._sessoesPlacas[tipo]
    if (opts && typeof opts.salvarRenderizar === 'function') {
        try { await opts.salvarRenderizar() } catch (e) { /* sessão já foi salva localmente */ }
    }
}

async function coreSessaoSalvarListaAtual(tipo) {
    const opts = window._sessoesPlacas[tipo]
    if (opts && typeof opts.salvarRenderizar === 'function') {
        try { await opts.salvarRenderizar() } catch (e) { /* continua com a cópia em memória */ }
    }
    const atual = opts && typeof opts.obterPlacas === 'function' ? opts.obterPlacas() : []
    if (!atual.length) { toast('Não há placas na lista atual para salvar', 'aviso'); return }

    const selecionada = coreSessaoSelecionada(tipo)
    const sessaoAtual = selecionada ? coreSessaoCarregar(tipo, selecionada) : null
    const sugestao = sessaoAtual ? sessaoAtual.nome : coreSessaoNomePadrao(tipo)
    const nome = await avisoPrompt('Nome da sessão salva:', {
        titulo: 'Salvar lista atual',
        valorInicial: sugestao,
        placeholder: 'Ex: Ofertas de segunda',
        okText: 'Salvar'
    })
    if (nome === null) return

    const id = coreSessaoSalvarLista(tipo, nome, atual, selecionada || null)
    coreRenderizarSessoes(tipo)
    const sel = document.getElementById('sessao-select-' + tipo)
    if (sel) sel.value = id
    toast('Lista salva na sessão', 'ok')
}

async function coreSessaoCarregarSelecionada(tipo) {
    const id = coreSessaoSelecionada(tipo)
    if (!id) { toast('Escolha uma sessão salva', 'aviso'); return }
    const sessao = coreSessaoCarregar(tipo, id)
    if (!sessao) { toast('Sessão não encontrada', 'erro'); return }

    const opts = window._sessoesPlacas[tipo]
    if (!opts) return

    const atual = typeof opts.obterPlacas === 'function' ? opts.obterPlacas() : []
    if (atual.length) {
        const ok = await avisoConfirmacao(
            `Carregar a sessão "${sessao.nome}" vai substituir a lista atual por ${sessao.placas.length} placa(s). Uma cópia da lista atual será salva em "Antes de carregar", e a sessão salva não será apagada.`,
            { titulo: 'Carregar sessão salva?', tipo: 'aviso', okText: 'Carregar', cancelText: 'Cancelar' }
        )
        if (!ok) return
    }

    const novas = coreSessaoClonarPlacas(sessao.placas)
    // Não perde a lista atual: guarda uma cópia recuperável antes de substituir.
    if (atual.length) coreSessaoSalvarLista(tipo, 'Antes de carregar', atual, '__before_load__')
    if (typeof opts.definirPlacas === 'function') opts.definirPlacas(novas)
    if (typeof opts.salvarRenderizar === 'function') await opts.salvarRenderizar()
    toast(`Sessão "${sessao.nome}" carregada`, 'ok')
}

async function coreSessaoRenomearSelecionada(tipo) {
    const id = coreSessaoSelecionada(tipo)
    if (!id) { toast('Escolha uma sessão salva', 'aviso'); return }
    const sessao = coreSessaoCarregar(tipo, id)
    if (!sessao) return
    const nome = await avisoPrompt('Novo nome da sessão:', {
        titulo: 'Renomear sessão',
        valorInicial: sessao.nome,
        okText: 'Renomear'
    })
    if (nome === null || !nome.trim()) return
    coreSessaoRenomear(tipo, id, nome.trim())
    coreRenderizarSessoes(tipo)
    const sel = document.getElementById('sessao-select-' + tipo)
    if (sel) sel.value = id
    toast('Sessão renomeada', 'ok')
}

async function coreSessaoExcluirSelecionada(tipo) {
    const id = coreSessaoSelecionada(tipo)
    if (!id) { toast('Escolha uma sessão salva', 'aviso'); return }
    const sessao = coreSessaoCarregar(tipo, id)
    if (!sessao) return
    const ok = await avisoConfirmacao(
        `Excluir a sessão salva "${sessao.nome}"? As placas da lista atual não serão apagadas.`,
        { titulo: 'Excluir sessão salva?', tipo: 'aviso', okText: 'Excluir', cancelText: 'Cancelar' }
    )
    if (!ok) return
    coreSessaoExcluir(tipo, id)
    coreRenderizarSessoes(tipo)
    toast('Sessão salva excluída', 'ok')
}
