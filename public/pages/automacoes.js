/* ═══════════════════════════════════════════════════════════════
   CENTRO DE AUTOMAÇÕES — blocos para abrir executáveis com um clique.
   Os registros usam a tabela `atalhos` com tipo = "automacao", mantendo
   a página Atalhos intacta e sem misturar os dois fluxos.
   ═══════════════════════════════════════════════════════════════ */

let autoCache = []
let autoEditandoId = null
let autoBuscaTimer = null

const AUTO_ICONES = ['🤖', '⚙️', '📊', '📦', '🧾', '🖨️', '📥', '🔧', '🌐', '🧮', '🖥️', '🚀']

function autoEsc(valor) {
    return String(valor == null ? '' : valor).replace(/[<>&"']/g, (c) => ({
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;',
        '"': '&quot;',
        "'": '&#39;'
    }[c]))
}

function autoInjetarEstilos() {
    if (document.getElementById('automacoes-style')) return
    const style = document.createElement('style')
    style.id = 'automacoes-style'
    style.textContent = `
        #conteudo .auto-toolbar { margin-bottom: 20px; }
        #conteudo .auto-busca { position: relative; flex: 1 1 260px; min-width: 220px; max-width: 440px; }
        #conteudo .auto-busca svg {
            position: absolute; left: 12px; top: 50%; transform: translateY(-50%);
            color: var(--text-3); pointer-events: none;
        }
        #conteudo .auto-busca .ds-input { padding-left: 34px; }
        #conteudo .auto-contador {
            font-size: 11.5px; font-weight: 600; color: var(--text-3);
            white-space: nowrap;
        }

        #conteudo .auto-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
            gap: 16px;
        }
        #conteudo .auto-card {
            display: flex; flex-direction: column; gap: 14px;
            min-width: 0; padding: 18px;
            background: var(--surface-1);
            border: 1px solid var(--border);
            border-radius: var(--r-lg);
            transition: border-color var(--dur) var(--ease), transform var(--dur) var(--ease), box-shadow var(--dur) var(--ease);
        }
        #conteudo .auto-card:hover {
            border-color: var(--brand-soft-2);
            transform: translateY(-2px);
            box-shadow: var(--shadow-md);
        }
        #conteudo .auto-card-top { display: flex; align-items: flex-start; gap: 12px; min-width: 0; }
        #conteudo .auto-icone {
            width: 46px; height: 46px; flex: 0 0 auto;
            display: flex; align-items: center; justify-content: center;
            border-radius: 13px; background: var(--brand-soft);
            border: 1px solid var(--brand-soft-2);
            font-size: 22px; line-height: 1;
        }
        #conteudo .auto-card-info { min-width: 0; padding-top: 2px; }
        #conteudo .auto-nome {
            margin: 0; font-size: 14px; font-weight: 700;
            color: var(--text-1); letter-spacing: -0.01em;
            overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        }
        #conteudo .auto-desc {
            margin: 4px 0 0; font-size: 11.5px; line-height: 1.4;
            color: var(--text-3);
            display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
            overflow: hidden;
        }
        #conteudo .auto-caminho {
            display: flex; align-items: center; gap: 7px; min-width: 0;
            padding: 7px 9px; border-radius: var(--r-sm);
            background: var(--surface-2); border: 1px solid var(--border-soft);
            color: var(--text-3); font-size: 10.5px;
            font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        }
        #conteudo .auto-caminho svg { flex: 0 0 auto; color: var(--text-3); }
        #conteudo .auto-caminho span {
            min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        }
        #conteudo .auto-card-foot { display: flex; align-items: center; gap: 7px; margin-top: auto; }
        #conteudo .auto-card-foot .auto-btn-executar { flex: 1; }
        #conteudo .auto-loading {
            padding: 42px 20px; text-align: center;
            color: var(--text-3); font-size: 13px;
        }
        #conteudo .auto-empty-card { padding: 10px; }
        #conteudo .auto-empty-card .ds-empty { padding: 34px 20px; }

        #auto-modal .auto-label {
            font-size: 10px; font-weight: 700; letter-spacing: .06em;
            text-transform: uppercase; color: var(--text-3);
        }
        #auto-modal .auto-opcional { color: var(--text-3); font-weight: 400; text-transform: none; letter-spacing: 0; }
        #auto-modal .auto-path-row { display: flex; align-items: center; gap: 8px; }
        #auto-modal .auto-path-row .ds-input { flex: 1; min-width: 0; }
        #auto-modal .auto-mono {
            font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
            font-size: 12px;
        }
        #auto-modal .auto-icones { display: flex; flex-wrap: wrap; gap: 6px; }
        #auto-modal .auto-icone-opcao {
            width: 38px; height: 38px; display: inline-flex; align-items: center; justify-content: center;
            border: 1px solid var(--border); border-radius: var(--r-sm);
            background: var(--surface-2); color: var(--text-1);
            font-size: 18px; line-height: 1; cursor: pointer;
            transition: all var(--dur) var(--ease);
        }
        #auto-modal .auto-icone-opcao:hover { border-color: var(--border-strong); background: var(--surface-3); }
        #auto-modal .auto-icone-opcao.ativo {
            border-color: var(--brand); background: var(--brand-soft);
            box-shadow: 0 0 0 3px var(--brand-soft);
        }
        #auto-modal .auto-msg { min-height: 18px; margin: 0; font-size: 12px; color: var(--text-3); }
        #auto-modal .auto-modal-foot-spacer { flex: 1; }

        @media (max-width: 640px) {
            #conteudo .auto-busca { max-width: none; }
            #conteudo .auto-grid { grid-template-columns: 1fr; }
            #auto-modal .auto-path-row { flex-direction: column; align-items: stretch; }
        }
    `
    document.head.appendChild(style)
}

function carregarAutomacoes() {
    setActive('btn-automacoes')
    autoInjetarEstilos()
    autoFecharModal()

    setConteudo(`
        <div class="auto-page fade-in">
            <div class="ds-page-head">
                <div>
                    <div class="ds-page-eyebrow">
                        <svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
                        Produtividade
                    </div>
                    <h1 class="ds-page-title">Centro de Automações</h1>
                    <p class="ds-page-sub">Anexe executáveis e abra seus programas com um clique, sem procurar na máquina.</p>
                </div>
                <button id="auto-btn-nova" class="ds-btn ds-btn-primary" type="button">
                    <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    Nova automação
                </button>
            </div>

            <div class="ds-toolbar auto-toolbar">
                <div class="auto-busca">
                    <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                    <input id="auto-busca" class="ds-input" type="text" placeholder="Buscar por nome, descrição ou caminho..." autocomplete="off">
                </div>
                <div class="ds-toolbar-spacer"></div>
                <span id="auto-contador" class="auto-contador">0 blocos</span>
            </div>

            <div id="auto-grid" class="auto-grid"></div>
        </div>
    `, 'Centro de Automações')

    document.getElementById('auto-btn-nova').onclick = () => autoAbrirModal()
    const busca = document.getElementById('auto-busca')
    busca.oninput = () => {
        clearTimeout(autoBuscaTimer)
        autoBuscaTimer = setTimeout(autoBuscar, 220)
    }
    busca.onkeydown = (e) => { if (e.key === 'Enter') autoBuscar() }

    autoInstalarFechamentoAoNavegar()
    autoBuscar()
}

function autoInstalarFechamentoAoNavegar() {
    if (window.__autoNavCloseInstalado) return
    window.__autoNavCloseInstalado = true
    document.addEventListener('click', (e) => {
        if (e.target.closest('.sidebar-btn, .submenu-btn, .submenu3-btn') && document.getElementById('auto-modal')) {
            autoFecharModal()
        }
    }, true)
}

async function autoBuscar() {
    const grid = document.getElementById('auto-grid')
    if (!grid) return
    const q = (document.getElementById('auto-busca')?.value || '').trim()

    grid.innerHTML = '<div class="auto-loading">Carregando automações...</div>'

    try {
        const params = new URLSearchParams({ tipo: 'automacao' })
        if (q) params.set('q', q)
        const res = await fetch(API + '/atalhos?' + params.toString(), { headers: authHeaders() })
        if (!res.ok) throw new Error('Falha ao carregar automações')
        const data = await res.json()
        autoCache = (Array.isArray(data) ? data : []).filter(a => a.tipo === 'automacao')
        autoRenderizar(q)
    } catch (e) {
        autoCache = []
        grid.innerHTML = '<div class="auto-loading" style="color:var(--danger)">Não foi possível carregar as automações. Verifique a conexão com o servidor.</div>'
        autoAtualizarContador()
    }
}

function autoRenderizar(q) {
    const grid = document.getElementById('auto-grid')
    if (!grid) return

    if (!autoCache.length) {
        grid.innerHTML = autoEstadoVazioHTML(q)
        const btn = grid.querySelector('#auto-btn-nova-vazio')
        if (btn) btn.onclick = () => autoAbrirModal()
        autoAtualizarContador()
        return
    }

    grid.innerHTML = autoCache.map(autoCardHTML).join('')

    grid.querySelectorAll('.auto-btn-executar').forEach(btn => {
        btn.onclick = () => autoExecutar(parseInt(btn.dataset.id, 10), btn)
    })
    grid.querySelectorAll('.auto-btn-editar').forEach(btn => {
        btn.onclick = () => {
            const item = autoCache.find(a => Number(a.id) === parseInt(btn.dataset.id, 10))
            if (item) autoAbrirModal(item)
        }
    })
    grid.querySelectorAll('.auto-btn-excluir').forEach(btn => {
        btn.onclick = () => autoExcluir(parseInt(btn.dataset.id, 10))
    })

    autoAtualizarContador()
}

function autoAtualizarContador() {
    const el = document.getElementById('auto-contador')
    if (!el) return
    el.textContent = autoCache.length === 1 ? '1 bloco' : `${autoCache.length} blocos`
}

function autoEstadoVazioHTML(q) {
    const busca = q ? `Nenhuma automação encontrada para “${q}”.` : 'Nenhuma automação anexada ainda.'
    const dica = q
        ? 'Tente outro nome, descrição ou parte do caminho.'
        : 'Anexe um executável para criar um bloco e abrir o programa sem procurar na máquina.'
    return `
        <div class="ds-card auto-empty-card" style="grid-column:1/-1">
            <div class="ds-empty">
                <svg width="36" height="36" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8.01" y2="16"/><line x1="16" y1="16" x2="16.01" y2="16"/></svg>
                <div class="ds-empty-title">${autoEsc(busca)}</div>
                <p class="ds-empty-text">${autoEsc(dica)}</p>
                ${q ? '' : '<button id="auto-btn-nova-vazio" class="ds-btn ds-btn-primary" type="button">Anexar executável</button>'}
            </div>
        </div>`
}

function autoCardHTML(a) {
    const id = Number(a.id)
    const nome = autoEsc(a.nome)
    const caminho = autoEsc(a.caminho)
    const icone = autoEsc(a.icone || '🤖')
    const descricao = a.descricao
        ? `<p class="auto-desc" title="${autoEsc(a.descricao)}">${autoEsc(a.descricao)}</p>`
        : ''

    return `
        <article class="auto-card" data-id="${id}">
            <div class="auto-card-top">
                <div class="auto-icone" aria-hidden="true">${icone}</div>
                <div class="auto-card-info">
                    <h3 class="auto-nome" title="${nome}">${nome}</h3>
                    ${descricao}
                </div>
            </div>
            <div class="auto-caminho" title="${caminho}">
                <svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M4 17l6-6-6-6"/><path d="M12 19h8"/></svg>
                <span>${caminho}</span>
            </div>
            <div class="auto-card-foot">
                <button class="ds-btn ds-btn-primary ds-btn-sm auto-btn-executar" type="button" data-id="${id}">
                    <svg width="13" height="13" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                    Executar
                </button>
                <button class="ds-btn ds-btn-sm auto-btn-editar" type="button" data-id="${id}" title="Editar automação" aria-label="Editar automação">
                    <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button class="ds-btn ds-btn-sm ds-btn-danger auto-btn-excluir" type="button" data-id="${id}" title="Excluir automação" aria-label="Excluir automação">
                    <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                </button>
            </div>
        </article>`
}

function autoAbrirModal(item) {
    autoFecharModal()

    const editando = !!item
    autoEditandoId = editando ? Number(item.id) : null

    const overlay = document.createElement('div')
    overlay.id = 'auto-modal'
    overlay.className = 'ds-modal-overlay'
    overlay.setAttribute('aria-hidden', 'false')
    overlay.innerHTML = `
        <div class="ds-modal" style="width:min(560px, 96vw)" role="dialog" aria-modal="true" aria-labelledby="auto-modal-titulo">
            <div class="ds-modal-head">
                <h3 id="auto-modal-titulo">${editando ? 'Editar automação' : 'Nova automação'}</h3>
                <button id="auto-modal-fechar" class="ds-icon-btn" type="button" title="Fechar" aria-label="Fechar">
                    <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>
                </button>
            </div>
            <div class="ds-modal-body">
                <div class="ds-field">
                    <label class="auto-label" for="auto-nome">Nome do bloco</label>
                    <input id="auto-nome" class="ds-input" type="text" maxlength="150" placeholder="Ex: Importador de planilhas" value="${autoEsc(item?.nome || '')}">
                </div>
                <div class="ds-field">
                    <label class="auto-label" for="auto-caminho">Executável</label>
                    <div class="auto-path-row">
                        <input id="auto-caminho" class="ds-input auto-mono" type="text" maxlength="1000" placeholder="C:\\Programas\\automacao.exe" value="${autoEsc(item?.caminho || '')}">
                        <button id="auto-btn-selecionar" class="ds-btn" type="button">
                            <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                            Selecionar
                        </button>
                    </div>
                    <p class="ds-field-hint">Anexe o arquivo .exe (ou .bat, .cmd, .ps1, .lnk) ou cole o caminho completo.</p>
                </div>
                <div class="ds-field">
                    <label class="auto-label" for="auto-descricao">Descrição <span class="auto-opcional">(opcional)</span></label>
                    <input id="auto-descricao" class="ds-input" type="text" maxlength="300" placeholder="Ex: Gera a planilha de ofertas da semana" value="${autoEsc(item?.descricao || '')}">
                </div>
                <div class="ds-field">
                    <span class="auto-label">Ícone</span>
                    <div class="auto-icones">
                        ${AUTO_ICONES.map(ic => `<button type="button" class="auto-icone-opcao" data-icone="${autoEsc(ic)}">${autoEsc(ic)}</button>`).join('')}
                    </div>
                    <input id="auto-icone" type="hidden" value="${autoEsc(item?.icone || '🤖')}">
                </div>
                <p id="auto-form-msg" class="auto-msg"></p>
            </div>
            <div class="ds-modal-foot">
                <div class="auto-modal-foot-spacer"></div>
                <button id="auto-btn-cancelar" class="ds-btn" type="button">Cancelar</button>
                <button id="auto-btn-salvar" class="ds-btn ds-btn-primary" type="button">
                    <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                    ${editando ? 'Salvar alterações' : 'Anexar bloco'}
                </button>
            </div>
        </div>`

    document.body.appendChild(overlay)

    overlay.querySelector('#auto-modal-fechar').onclick = autoFecharModal
    overlay.querySelector('#auto-btn-cancelar').onclick = autoFecharModal
    overlay.querySelector('#auto-btn-salvar').onclick = autoSalvar
    overlay.querySelector('#auto-btn-selecionar').onclick = autoSelecionarExecutavel
    overlay.querySelectorAll('.auto-icone-opcao').forEach(btn => {
        btn.onclick = () => autoSelecionarIcone(btn.dataset.icone)
    })
    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) autoFecharModal() })
    document.addEventListener('keydown', autoEscModal, true)

    autoSelecionarIcone(item?.icone || '🤖')
    setTimeout(() => document.getElementById('auto-nome')?.focus(), 30)
}

function autoFecharModal() {
    const modal = document.getElementById('auto-modal')
    if (modal) modal.remove()
    autoEditandoId = null
    document.removeEventListener('keydown', autoEscModal, true)
}

function autoEscModal(e) {
    if (e.key !== 'Escape' || !document.getElementById('auto-modal')) return
    e.preventDefault()
    e.stopPropagation()
    autoFecharModal()
}

function autoSelecionarIcone(icone) {
    const hidden = document.getElementById('auto-icone')
    if (hidden) hidden.value = icone || '🤖'
    document.querySelectorAll('#auto-modal .auto-icone-opcao').forEach(btn => {
        btn.classList.toggle('ativo', btn.dataset.icone === icone)
    })
}

async function autoSelecionarExecutavel() {
    const input = document.getElementById('auto-caminho')
    const desktop = window.erpDesktop
    if (!desktop || typeof desktop.selecionarExecutavel !== 'function') {
        toast('O seletor de arquivos está disponível no aplicativo do ERP no PC. Você ainda pode colar o caminho.', 'info')
        input?.focus()
        return
    }

    try {
        const caminho = await desktop.selecionarExecutavel()
        if (!caminho) return
        input.value = caminho

        const nome = document.getElementById('auto-nome')
        if (nome && !nome.value.trim()) {
            const arquivo = caminho.split(/[\\/]/).pop() || ''
            nome.value = arquivo.replace(/\.[^.]+$/, '')
        }
    } catch {
        toast('Não foi possível abrir o seletor de executáveis.', 'erro')
    }
}

async function autoSalvar() {
    const editando = autoEditandoId
    const nome = document.getElementById('auto-nome')?.value.trim() || ''
    let caminho = document.getElementById('auto-caminho')?.value.trim() || ''
    const descricao = document.getElementById('auto-descricao')?.value.trim() || ''
    const icone = document.getElementById('auto-icone')?.value || '🤖'
    const msg = document.getElementById('auto-form-msg')
    const btn = document.getElementById('auto-btn-salvar')

    caminho = caminho.replace(/^"(.*)"$/, '$1').trim()

    if (!nome) {
        if (msg) { msg.style.color = 'var(--danger)'; msg.textContent = 'Informe um nome para o bloco.' }
        document.getElementById('auto-nome')?.focus()
        return
    }
    if (!caminho) {
        if (msg) { msg.style.color = 'var(--danger)'; msg.textContent = 'Selecione ou informe o executável.' }
        document.getElementById('auto-caminho')?.focus()
        return
    }

    if (msg) { msg.style.color = 'var(--text-3)'; msg.textContent = 'Salvando...' }
    if (btn) btn.disabled = true

    try {
        const url = API + (editando ? `/atalhos/${editando}` : '/atalhos')
        const res = await fetch(url, {
            method: editando ? 'PUT' : 'POST',
            headers: authHeaders(),
            body: JSON.stringify({
                nome,
                categoria: 'Automações',
                caminho,
                tipo: 'automacao',
                icone,
                descricao
            })
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || 'Não foi possível salvar a automação')

        autoFecharModal()
        toast(editando ? 'Automação atualizada' : 'Bloco de automação anexado', 'ok')
        autoBuscar()
    } catch (e) {
        if (msg) { msg.style.color = 'var(--danger)'; msg.textContent = e.message || 'Erro ao salvar a automação.' }
        if (btn) btn.disabled = false
    }
}

async function autoExecutar(id, btn) {
    const original = btn.innerHTML
    btn.disabled = true
    btn.innerHTML = 'Abrindo...'

    try {
        const res = await fetch(API + `/automacoes/${id}/executar`, {
            method: 'POST',
            headers: authHeaders()
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || 'Não foi possível executar a automação')
        toast('Automação iniciada', 'ok')
    } catch (e) {
        toast(e.message || 'Erro ao executar a automação', 'erro')
    } finally {
        btn.disabled = false
        btn.innerHTML = original
    }
}

async function autoExcluir(id) {
    const item = autoCache.find(a => Number(a.id) === Number(id))
    const nome = item?.nome || 'esta automação'
    const confirmou = await avisoConfirmacao(
        `Excluir o bloco "${nome}"? O executável não será apagado do computador.`,
        { titulo: 'Excluir automação?', tipo: 'aviso', okText: 'Excluir', cancelText: 'Cancelar' }
    )
    if (!confirmou) return

    try {
        const res = await fetch(API + `/atalhos/${id}`, { method: 'DELETE', headers: authHeaders() })
        if (!res.ok) throw new Error('Erro ao excluir a automação')
        toast('Bloco de automação removido', 'ok')
        autoBuscar()
    } catch (e) {
        toast(e.message || 'Erro ao excluir a automação', 'erro')
    }
}
