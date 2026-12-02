// 🔐 Proteção — sessão máxima de 4 horas
const token = localStorage.getItem('token')
if (!token) window.location.href = 'login.html'
else {
    try {
        const payload = JSON.parse(atob(token.split('.')[1]))
        const now = Math.floor(Date.now() / 1000)
        if ((payload.exp && now >= payload.exp) || (payload.iat && now - payload.iat > 4 * 60 * 60)) {
            localStorage.removeItem('token')
    localStorage.removeItem('tokenExp')
            localStorage.removeItem('tokenExp')
            window.location.href = 'login.html'
        }
    } catch { /* token opaco: deixa a API validar via 401 */ }
}

// ── TEMA CLARO/ESCURO ──────────────────────────────
function initTema() {
    const savedTheme = localStorage.getItem('theme') || 'dark'
    setTheme(savedTheme)
}

function setTheme(theme) {
    if (theme === 'light') {
        document.body.classList.add('theme-light')
        document.documentElement.setAttribute('data-theme', 'avanzi-light')
        document.getElementById('icon-sol').classList.add('hidden')
        document.getElementById('icon-lua').classList.remove('hidden')
        document.getElementById('bg-decoration').style.display = 'none'
    } else {
        document.body.classList.remove('theme-light')
        document.documentElement.setAttribute('data-theme', 'avanzi-dark')
        document.getElementById('icon-sol').classList.remove('hidden')
        document.getElementById('icon-lua').classList.add('hidden')
        document.getElementById('bg-decoration').style.display = 'block'
    }
    localStorage.setItem('theme', theme)
}

function toggleTheme() {
    const isLight = document.body.classList.contains('theme-light')
    setTheme(isLight ? 'dark' : 'light')
}

document.getElementById('btn-theme-toggle')?.addEventListener('click', toggleTheme)

// ── SIDEBAR TOGGLE (mobile) ──────────────────────────
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar')
    const overlay = document.getElementById('sidebar-overlay')
    const isOpen = sidebar.classList.contains('open-mobile')
    if (isOpen) {
        sidebar.classList.remove('open-mobile')
        overlay.classList.remove('active')
    } else {
        sidebar.classList.add('open-mobile')
        overlay.classList.add('active')
    }
}

function closeSidebar() {
    document.querySelector('.sidebar').classList.remove('open-mobile')
    document.getElementById('sidebar-overlay').classList.remove('active')
}

document.getElementById('btn-sidebar-toggle')?.addEventListener('click', toggleSidebar)
document.getElementById('btn-sidebar-close')?.addEventListener('click', toggleSidebar)
document.getElementById('sidebar-overlay')?.addEventListener('click', closeSidebar)

// Close sidebar on navigation (mobile)
function closeSidebarOnNav() {
    if (window.innerWidth <= 1024) closeSidebar()
}

// Wrap click handlers to close sidebar after navigation
const navButtons = document.querySelectorAll('.sidebar-btn, .submenu-btn, .submenu3-btn')
navButtons.forEach(btn => {
    btn.addEventListener('click', closeSidebarOnNav)
})

// Handle resize: close sidebar when going back to desktop
let resizeTimer
window.addEventListener('resize', () => {
    clearTimeout(resizeTimer)
    resizeTimer = setTimeout(() => {
        if (window.innerWidth > 1024) closeSidebar()
    }, 200)
})

function parseJwt(t) {
    try { return JSON.parse(atob(t.split('.')[1])) } catch { return null }
}
const payload = parseJwt(token)
const usuarioLogado = payload?.usuario ?? ''

// getUsuario já definido em shared.js (carregado antes dos page scripts)

// ── UTILITÁRIOS GLOBAIS ────────────────────────────────
// Mantém a tela atual após Ctrl+R/F5 (só nesta guia, via sessionStorage).
const CHAVE_PAGINA_ATIVA = 'erp-pagina-ativa'
function salvarPaginaAtiva(chave, extra) {
    try {
        sessionStorage.setItem(CHAVE_PAGINA_ATIVA, chave)
        if (extra) sessionStorage.setItem(CHAVE_PAGINA_ATIVA + '-extra', extra)
        else sessionStorage.removeItem(CHAVE_PAGINA_ATIVA + '-extra')
    } catch { /* sessionStorage pode estar indisponível */ }
}
function paginaAtivaSalva() {
    try {
        return {
            chave: sessionStorage.getItem(CHAVE_PAGINA_ATIVA),
            extra: sessionStorage.getItem(CHAVE_PAGINA_ATIVA + '-extra')
        }
    } catch { return { chave: null, extra: null } }
}

function setActive(id) {
    salvarPaginaAtiva(id)
    document.querySelectorAll('.sidebar-btn').forEach(b => b.classList.remove('active'))
    document.querySelectorAll('.submenu-btn').forEach(b => b.classList.remove('active'))
    document.querySelectorAll('.submenu3-btn').forEach(b => b.classList.remove('active'))
    const el = document.getElementById(id)
    if (el) {
        el.classList.add('active')
        // Se for submenu-btn, abre o submenu pai
        if (el.classList.contains('submenu-btn') || el.classList.contains('submenu3-btn')) {
            const submenu = el.closest('.submenu')
            if (submenu) submenu.classList.add('open')
        }
    }
}

function setConteudo(html, titulo) {
    const el = document.getElementById('conteudo')
    document.getElementById('page-title').textContent = titulo
    el.classList.remove('fade-in')
    void el.offsetWidth
    el.classList.add('fade-in')
    el.innerHTML = html
}

function printFolha(htmlContent, extraCss) {
    // Imprime num iframe escondido da propria pagina. window.open nao era
    // confiavel: o "Imprimir tudo" chamava dentro de setTimeout, o popup perdia
    // a \"acao do usuario\" e o navegador bloqueava (nenhuma guia abria).
    const iframe = document.createElement('iframe')
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;'
    document.body.appendChild(iframe)

    // As placas usam background-image (CSS), que NAO aparece em imgDoc.images —
    // por isso o print antigo disparava com a arte ainda carregando (banner
    // sumia) ou antes da rasterizacao do iframe oculto (textos sumiam), conforme
    // cache/rede no momento do clique. Aqui listamos os url(...) do HTML e
    // pre-carregamos todos antes de imprimir.
    const urlsFundo = []
    const reUrl = /url\(\s*['"]?([^'")]+)['"]?\s*\)/g
    let m
    while ((m = reUrl.exec(htmlContent))) {
        const u = m[1].trim()
        if (/^data:/i.test(u)) continue
        try { urlsFundo.push(new URL(u, location.href).href) } catch (e) { /* URL invalida, ignora */ }
    }
    const preloads = [...new Set(urlsFundo)].map(u => new Promise(res => {
        const img = new Image()
        img.onload = img.onerror = () => res()
        img.src = u
    }))

    const doc = iframe.contentDocument
    doc.open()
    doc.write(`<!DOCTYPE html><html><head><meta charset="UTF-8">
        <style>
            @page { size: A4 landscape; margin: 0; }
            * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            body { margin: 0; padding: 0; background: #fff; font-family: 'Segoe UI', sans-serif; }
            ${extraCss || ''}
        </style>
    </head><body>${htmlContent}</body></html>`)
    doc.close()

    let imprimiu = false
    const imprimir = () => {
        if (imprimiu) return
        imprimiu = true
        iframe.contentWindow.focus()
        iframe.contentWindow.print()
        // deixa o iframe vivo ate o dialogo fechar, depois descarta
        setTimeout(() => iframe.remove(), 120000)
    }

    // espera fontes e <img> carregarem (ate 5s) e as imagens de fundo (ate 4s),
    // depois da uma folga para o navegador rasterizar o iframe oculto.
    const encerrar = async () => {
        const t0 = Date.now()
        const esperaDom = () => new Promise(res => {
            const verifica = () => {
                const imgDoc = iframe.contentDocument
                const imgs = Array.from(imgDoc.images)
                let fontsOk = true
                try { fontsOk = !imgDoc.fonts || imgDoc.fonts.status !== 'loading' } catch (e) { /* ignora */ }
                if ((imgs.every(img => img.complete) && fontsOk) || Date.now() - t0 > 5000) res()
                else setTimeout(verifica, 120)
            }
            verifica()
        })
        await esperaDom()
        await Promise.race([Promise.all(preloads), new Promise(res => setTimeout(res, 4000))])
        await new Promise(res => setTimeout(res, 350))
        imprimir()
    }
    encerrar()
}

function authHeaders() {
    return { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
}

function fecharModaisMedia() {
    const ids = ['modal-busca-media', 'modal-import-media', 'log-erros-media', 'modal-busca-grande', 'modal-import-grande', 'log-erros-grande', 'modal-busca-pequena', 'modal-import-pequena', 'log-erros-pequena', 'modal-busca-media-pack', 'modal-import-media-pack', 'log-erros-media-pack']
    for (const id of ids) {
        const el = document.getElementById(id)
        if (el) el.style.display = 'none'
    }
}

// ── FECHAR MODAIS ─────────────────────────────────────
for (const [btn, modal] of [['fechar-busca-media', 'modal-busca-media'], ['fechar-import-media', 'modal-import-media'], ['fechar-busca-grande', 'modal-busca-grande'], ['fechar-import-grande', 'modal-import-grande'], ['fechar-busca-pequena', 'modal-busca-pequena'], ['fechar-import-pequena', 'modal-import-pequena']]) {
    const b = document.getElementById(btn)
    if (b) b.addEventListener('click', () => { document.getElementById(modal).style.display = 'none' })
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        fecharModaisMedia()
        document.getElementById('contextMenu').style.display = 'none'
        if (popupBuscaAberto) fecharPopupBuscaGlobal()
    }
})

if (isAdmin()) document.getElementById('btn-admin').style.display = 'flex'

// ── FUNÇÕES GLOBAIS DE PLACAS ─────────────────────────
window._ultimasPlacasGeradas = []

async function registrarLogPlacas(placas) {
    if (!placas || !placas.length) return
    try {
        const res  = await fetch(API+'/log-placas', {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify(placas)
        })
        const data = await res.json()
        if (data.ids) {
            window._ultimasPlacasGeradas.push(...data.ids)
            console.log('[PLACAS] IDs acumulados:', window._ultimasPlacasGeradas)
        }
    } catch (e) {
        console.warn('Erro ao registrar log de placas:', e)
    }
}

function registrarImpressaoPlacas() {
    const ids = [...(window._ultimasPlacasGeradas || [])]
    // Sempre mostra o popup ao imprimir (modal no tema do app)
    setTimeout(async () => {
        const sim = await window.avisoConfirmacao('Confirme para registrar as placas como impressas no relatório.', {
            titulo: 'A impressão foi concluída?',
            tipo: 'pergunta',
            okText: 'Sim, foi impressa',
            cancelText: 'Não'
        })
        if (!sim) return
        try {
            let idsParaMarcar = ids
            // Fallback: if no accumulated IDs, auto-log current plaques
            if (!idsParaMarcar.length && window._placasAtuais && window._placasAtuais.length) {
                const logPlacas = window._placasAtuais.map(p => ({
                    descricao: p.descricao || '',
                    codigo: p.codigo || null,
                    ean: p.ean || null,
                    preco: p.preco || 0,
                    tipo_placa: p.tipo_placa || 'pequena'
                }))
                const res = await fetch(API+'/log-placas', {
                    method: 'POST',
                    headers: authHeaders(),
                    body: JSON.stringify(logPlacas)
                })
                const data = await res.json()
                if (data.ids && data.ids.length) idsParaMarcar = data.ids
            }
            if (idsParaMarcar.length) {
                await fetch(API+'/log-placas/imprimir', {
                    method: 'POST',
                    headers: authHeaders(),
                    body: JSON.stringify({ ids: idsParaMarcar })
                })
            }
            window._ultimasPlacasGeradas = []
            console.log('[PLACAS] Marcadas como impressas:', idsParaMarcar)
        } catch (e) {
            console.warn('Erro ao registrar impressão:', e)
        }
    }, 500)
}

// ── SUBMENU IMAGENS ───────────────────────────────────
const btnImagensMenu = document.getElementById('btn-imagens-menu')
const submenuImagens = document.getElementById('submenu-imagens')

if (btnImagensMenu && submenuImagens) {
    btnImagensMenu.addEventListener('click', () => {
        const aberto = submenuImagens.classList.contains('open')
        submenuImagens.classList.toggle('open', !aberto)
        btnImagensMenu.classList.toggle('open', !aberto)
    })
}

function abrirSubmenuImagens() {
    if (submenuImagens && btnImagensMenu) {
        submenuImagens.classList.add('open')
        btnImagensMenu.classList.add('open')
    }
}

// ── SUBMENU MARKETING ────────────────────────────────────
const btnMarketingMenu = document.getElementById('btn-marketing-menu')
const submenuMarketing  = document.getElementById('submenu-marketing')

if (btnMarketingMenu && submenuMarketing) {
    btnMarketingMenu.addEventListener('click', () => {
        const aberto = submenuMarketing.classList.contains('open')
        submenuMarketing.classList.toggle('open', !aberto)
        btnMarketingMenu.classList.toggle('open', !aberto)
    })
}

function abrirSubmenuMarketing() {
    if (submenuMarketing && btnMarketingMenu) {
        submenuMarketing.classList.add('open')
        btnMarketingMenu.classList.add('open')
    }
}

// ── SUBMENU PLACAS ────────────────────────────────────
const btnPlacasMenu = document.getElementById('btn-placas-menu')
const submenuPlacas = document.getElementById('submenu-placas')

btnPlacasMenu.addEventListener('click', () => {
    const aberto = submenuPlacas.classList.contains('open')
    submenuPlacas.classList.toggle('open', !aberto)
    btnPlacasMenu.classList.toggle('open', !aberto)
    if (!aberto) setTimeout(() => btnPlacasMenu.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
})

// Abre o submenu automaticamente se uma sub-aba de placas estiver ativa
// ── SUB-SUBMENU MODELOS ───────────────────────────────
document.getElementById('btn-modelos-menu').addEventListener('click', () => {
    const submenu = document.getElementById('submenu-modelos')
    const btnMenu = document.getElementById('btn-modelos-menu')
    const aberto  = submenu.classList.contains('open')
    submenu.classList.toggle('open', !aberto)
    btnMenu.classList.toggle('open2', !aberto)
})

function abrirSubmenuPlacas() {
    submenuPlacas.classList.add('open')
    btnPlacasMenu.classList.add('open')
}

// ── ROTEAMENTO ────────────────────────────────────────
document.getElementById('btn-inicio').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    submenuImagens.classList.remove('open')
    btnImagensMenu.classList.remove('open')
    carregarInicio()
})


document.getElementById('btn-placas-media').addEventListener('click', () => {
    abrirSubmenuPlacas()
    document.getElementById('submenu-modelos').classList.add('open')
    document.getElementById('btn-modelos-menu').classList.add('open2')
    carregarPlacasMedia()
})

document.getElementById('btn-placas-media-pack').addEventListener('click', () => {
    abrirSubmenuPlacas()
    document.getElementById('submenu-modelos').classList.add('open')
    document.getElementById('btn-modelos-menu').classList.add('open2')
    carregarPlacasMediaPack()
})

document.getElementById('btn-placas-pequena').addEventListener('click', () => {
    abrirSubmenuPlacas()
    document.getElementById('submenu-modelos').classList.add('open')
    document.getElementById('btn-modelos-menu').classList.add('open2')
    carregarPlacasPequena()
})

document.getElementById('btn-placas-grande').addEventListener('click', () => {
    abrirSubmenuPlacas()
    document.getElementById('submenu-modelos').classList.add('open')
    document.getElementById('btn-modelos-menu').classList.add('open2')
    carregarPlacasGrande()
})

document.getElementById('btn-arte-semanal')?.addEventListener('click', () => {
    if (submenuPlacas) { submenuPlacas.classList.remove('open') }
    if (btnPlacasMenu) { btnPlacasMenu.classList.remove('open') }
    if (submenuImagens) { submenuImagens.classList.remove('open') }
    if (btnImagensMenu) { btnImagensMenu.classList.remove('open') }
    if (typeof abrirSubmenuMarketing === 'function') abrirSubmenuMarketing()
    carregarArteSemanal()
})

document.getElementById('btn-cardapio').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    abrirSubmenuMarketing()
    carregarCardapio()
})

document.getElementById('btn-terca-pizza').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    abrirSubmenuMarketing()
    carregarTercaPizza()
})

document.getElementById('btn-automacoes').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    submenuImagens.classList.remove('open')
    btnImagensMenu.classList.remove('open')
    carregarAutomacoes()
})

document.getElementById('btn-atalhos').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    submenuImagens.classList.remove('open')
    btnImagensMenu.classList.remove('open')
    carregarAtalhos()
})

document.getElementById('btn-formatos').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    submenuImagens.classList.remove('open')
    btnImagensMenu.classList.remove('open')
    carregarFormatos()
})

document.getElementById('btn-capitalize').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    submenuImagens.classList.remove('open')
    btnImagensMenu.classList.remove('open')
    carregarCapitalize()
})

document.getElementById('btn-importar').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    submenuImagens.classList.remove('open')
    btnImagensMenu.classList.remove('open')
    carregarImportar()
})

document.getElementById('btn-textos').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    submenuImagens.classList.remove('open')
    btnImagensMenu.classList.remove('open')
    carregarTextos()
})

document.getElementById('btn-criar-texto').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    submenuImagens.classList.remove('open')
    btnImagensMenu.classList.remove('open')
    carregarCriarTexto()
})

document.getElementById('btn-listas').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    submenuImagens.classList.remove('open')
    btnImagensMenu.classList.remove('open')
    carregarListas()
})

document.getElementById('btn-centro-imagens')?.addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    submenuImagens.classList.remove('open')
    btnImagensMenu.classList.remove('open')
    carregarCentroImagens()
})

document.getElementById('btn-imagens').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    abrirSubmenuImagens()
    carregarImagens()
})

document.getElementById('btn-verificar-imagens').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    abrirSubmenuImagens()
    carregarVerificarImagens()
})

document.getElementById('btn-conversor-webp').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    abrirSubmenuImagens()
    carregarConversorWebp()
})

document.getElementById('btn-baixar-site').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    abrirSubmenuImagens()
    carregarBaixarSite()
})

document.getElementById('btn-remover-fundo').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    abrirSubmenuImagens()
    carregarRemoverFundo()
})

document.getElementById('btn-imagens-site').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    abrirSubmenuImagens()
    carregarImagensSite()
})

document.getElementById('btn-busca-rapida').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    submenuImagens.classList.remove('open')
    btnImagensMenu.classList.remove('open')
    carregarBuscaRapida()
})

document.getElementById('btn-precificacao')?.addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    submenuImagens.classList.remove('open')
    btnImagensMenu.classList.remove('open')
    carregarPrecificacao()
})

document.getElementById('btn-marcas-massa')?.addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    submenuImagens.classList.remove('open')
    btnImagensMenu.classList.remove('open')
    if (typeof carregarMarcasMassa === 'function') carregarMarcasMassa()
})

document.getElementById('btn-importar-cardapio').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    submenuImagens.classList.remove('open')
    btnImagensMenu.classList.remove('open')
    carregarImportarCardapio()
})



document.getElementById('btn-qrcode').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    submenuImagens.classList.remove('open')
    btnImagensMenu.classList.remove('open')
    carregarQrcode()
})

document.getElementById('btn-feriados').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    submenuImagens.classList.remove('open')
    btnImagensMenu.classList.remove('open')
    carregarFeriados()
})


document.getElementById('btn-auditoria')?.addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    submenuImagens.classList.remove('open')
    btnImagensMenu.classList.remove('open')
    carregarAuditoria()
})

document.getElementById('btn-admin').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    carregarAdmin()
})

document.getElementById('btn-database').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    carregarDatabase()
})

document.getElementById('btn-novidades').addEventListener('click', () => {
    submenuPlacas.classList.remove('open')
    btnPlacasMenu.classList.remove('open')
    carregarNovidades()
})

document.getElementById('btn-logout-popover')?.addEventListener('click', async () => {
    // Registra a saída na trilha de auditoria antes de limpar a sessão
    try {
        await fetch(API + '/logout', {
            method: 'POST',
            headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        })
    } catch (e) { /* offline: segue o logout mesmo assim */ }

    localStorage.removeItem('token')
    localStorage.removeItem('tokenExp')
    localStorage.removeItem('usuarioNome')
    localStorage.removeItem('usuario')
    localStorage.removeItem('usuarioCargo')
    try {
        sessionStorage.removeItem(CHAVE_PAGINA_ATIVA)
        sessionStorage.removeItem(CHAVE_PAGINA_ATIVA + '-extra')
    } catch { /* ignora */ }
    window.location.href = 'login.html'
})

// ── PERMISSIONS ─────────────────────────────────────
aplicarPermissoesMenu()

// ── MENU CONTEXTO (excluir/duplicar placa) ────────────
function executarContexto(fn) {
    const abaAtiva = document.querySelector('.submenu-btn.active, .submenu3-btn.active')?.id
    if (abaAtiva === 'btn-placas-media') fn('Media')
    else if (abaAtiva === 'btn-placas-media-pack') fn('MediaPack')
    else if (abaAtiva === 'btn-placas-pequena') fn('Pequena')
    else if (abaAtiva === 'btn-placas-grande') fn('Grande')
    else fn('')
    document.getElementById('contextMenu').style.display = 'none'
}
document.getElementById('ctx-excluir').onclick = () => executarContexto(suf => {
    const fn = suf ? window['onExcluirPlaca' + suf] : window.onExcluirPlaca
    if (fn) fn()
})
document.getElementById('ctx-duplicar').onclick = () => executarContexto(suf => {
    const fn = suf ? window['onDuplicarPlaca' + suf] : window.onDuplicarPlaca
    if (fn) fn()
})
// Salva a predefinição de texto da placa selecionada
document.getElementById('ctx-salvar-predef').onclick = () => executarContexto(suf => {
    const fn = suf ? window['onSalvarPredef' + suf] : window.onSalvarPredef
    if (fn) fn()
})
// Define a predefinição da placa como padrão das novas placas
document.getElementById('ctx-padrao-novas').onclick = () => executarContexto(suf => {
    const fn = suf ? window['onSalvarPredefPadrao' + suf] : window.onSalvarPredefPadrao
    if (fn) fn()
})

document.addEventListener('click', (e) => {
    if (!e.target.closest('.placa') && !e.target.closest('.placa-media') && !e.target.closest('.placa-pequena')) {
        document.getElementById('contextMenu').style.display = 'none'
    }
    if (popupBuscaAberto && !e.target.closest('.modal-box')) {
        fecharPopupBuscaGlobal()
    }
})

document.getElementById('btn-global-search')?.addEventListener('click', () => {
    abrirPopupBuscaGlobal()
})

// Fechar modais ao clicar no overlay
document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
            overlay.style.display = 'none'
        }
    })
})


// ══════════════════════════════════════════════════════════
// USUÁRIO LOGADO — avatar, nome, cargo e painel de conta
// ══════════════════════════════════════════════════════════
const CARGOS = {
    administrador: 'Administrador',
    gerente: 'Gerente',
    atendente: 'Atendente'
}

/** Iniciais (até 2 letras) a partir do nome completo */
function iniciaisDoUsuario(nome) {
    const partes = String(nome || '').trim().split(/\s+/).filter(Boolean)
    if (!partes.length) return '?'
    if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
    return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase()
}

/** Aplica o usuário logado em todos os pontos da interface */
function renderUsuarioLogado() {
    const nome = localStorage.getItem('usuarioNome') || getUsuario() || 'Usuário'
    const login = getUsuario()
    const cargo = getCargo()

    const iniciais = iniciaisDoUsuario(nome)
    const rotuloCargo = CARGOS[cargo] || cargo

    // avatares
    ;['user-avatar', 'user-avatar-header', 'user-avatar-popover'].forEach(id => {
        const el = document.getElementById(id)
        if (el) el.textContent = iniciais
    })

    // nome e cargo no rodapé da sidebar
    const nomeEl = document.getElementById('nomeUsuario')
    if (nomeEl) nomeEl.textContent = nome
    const cargoEl = document.getElementById('cargoUsuario')
    if (cargoEl) cargoEl.textContent = rotuloCargo

    // nome e cargo no cabeçalho
    const nomeHeader = document.getElementById('nomeUsuarioHeader')
    if (nomeHeader) nomeHeader.textContent = nome
    const cargoHeader = document.getElementById('cargoUsuarioHeader')
    if (cargoHeader) cargoHeader.textContent = rotuloCargo

    // botão do cabeçalho visível
    const btnHeader = document.getElementById('btn-minha-conta-header')
    if (btnHeader) btnHeader.style.display = 'inline-flex'
    const infoHeader = document.getElementById('user-info-header')
    if (infoHeader) infoHeader.style.display = 'block'

    // painel de conta
    const painelNome = document.getElementById('popover-nome')
    if (painelNome) painelNome.textContent = nome
    const painelUsuario = document.getElementById('popover-usuario')
    if (painelUsuario) painelUsuario.textContent = '@' + login
    const painelCargo = document.getElementById('popover-cargo')
    if (painelCargo) painelCargo.textContent = rotuloCargo

    const permissoes = contarPermissoes()
    const painelPerm = document.getElementById('popover-permissoes')
    if (painelPerm) painelPerm.textContent = permissoes
}

// ── RESTAURA A TELA ATIVA APÓS F5/CTRL+R ──────────────
const MAPA_PAGINAS = {
    'btn-inicio': 'carregarInicio',
    'btn-placas-media': 'carregarPlacasMedia',
    'btn-placas-media-pack': 'carregarPlacasMediaPack',
    'btn-placas-pequena': 'carregarPlacasPequena',
    'btn-placas-grande': 'carregarPlacasGrande',
    'btn-arte-semanal': 'carregarArteSemanal',
    'btn-cardapio': 'carregarCardapio',
    'btn-terca-pizza': 'carregarTercaPizza',
    'btn-automacoes': 'carregarAutomacoes',
    'btn-atalhos': 'carregarAtalhos',
    'btn-formatos': 'carregarFormatos',
    'btn-capitalize': 'carregarCapitalize',
    'btn-importar': 'carregarImportar',
    'btn-textos': 'carregarTextos',
    'btn-criar-texto': 'carregarCriarTexto',
    'btn-listas': 'carregarListas',
    'btn-centro-imagens': 'carregarCentroImagens',
    'btn-imagens': 'carregarImagens',
    'btn-verificar-imagens': 'carregarVerificarImagens',
    'btn-conversor-webp': 'carregarConversorWebp',
    'btn-baixar-site': 'carregarBaixarSite',
    'btn-remover-fundo': 'carregarRemoverFundo',
    'btn-imagens-site': 'carregarImagensSite',
    'btn-busca-rapida': 'carregarBuscaRapida',
    'btn-precificacao': 'carregarPrecificacao',
    'btn-marcas-massa': 'carregarMarcasMassa',
    'btn-importar-cardapio': 'carregarImportarCardapio',
    'btn-qrcode': 'carregarQrcode',
    'btn-feriados': 'carregarFeriados',
    'btn-auditoria': 'carregarAuditoria',
    'btn-admin': 'carregarAdmin',
    'btn-database': 'carregarDatabase',
    'btn-novidades': 'carregarNovidades'
}

function restaurarPaginaAtiva() {
    const { chave, extra } = paginaAtivaSalva()

    // Detalhe de auditoria: reabre o mesmo evento salvo antes do refresh.
    if (chave === 'detalhe-evento' && extra && typeof window.abrirDetalheEvento === 'function') {
        window.abrirDetalheEvento(extra)
        return true
    }

    const nomeFuncao = MAPA_PAGINAS[chave]
    if (!nomeFuncao || typeof window[nomeFuncao] !== 'function') return false

    if (['btn-placas-media', 'btn-placas-media-pack', 'btn-placas-pequena', 'btn-placas-grande'].includes(chave)) {
        abrirSubmenuPlacas()
        document.getElementById('submenu-modelos')?.classList.add('open')
        document.getElementById('btn-modelos-menu')?.classList.add('open2')
    }
    if (['btn-imagens', 'btn-verificar-imagens', 'btn-conversor-webp', 'btn-baixar-site', 'btn-remover-fundo', 'btn-imagens-site'].includes(chave)) {
        abrirSubmenuImagens()
    }
    if (['btn-arte-semanal', 'btn-cardapio', 'btn-terca-pizza'].includes(chave) && typeof abrirSubmenuMarketing === 'function') {
        abrirSubmenuMarketing()
    }

    window[nomeFuncao]()
    return true
}

// ── INÍCIO ────────────────────────────────────────────
initTema()
document.getElementById('data-atual').textContent = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
})
renderUsuarioLogado()
if (!restaurarPaginaAtiva()) carregarInicio()


/** Quantas páginas o usuário atual pode acessar */
function contarPermissoes() {
    if (!window.PERMISSOES) return '—'
    const total = Object.keys(window.PERMISSOES).length
    const permitidas = Object.keys(window.PERMISSOES)
        .filter(p => window.podeAcessar(p)).length
    return `${permitidas} de ${total} áreas`
}

/** Abre/fecha o painel do usuário */
function alternarPainelUsuario(alvo, jaPosicionado) {
    const painel = document.getElementById('painel-usuario')
    if (!painel) return

    const aberto = painel.style.display !== 'none'
    if (aberto) {
        painel.style.display = 'none'
        return
    }

    // posição: abaixo do botão do header, acima do botão da sidebar
    if (!jaPosicionado && alvo) {
        const r = alvo.getBoundingClientRect()
        const emBaixo = r.left < window.innerWidth / 2
        painel.style.left = emBaixo ? `${r.left}px` : 'auto'
        painel.style.right = emBaixo ? 'auto' : `${window.innerWidth - r.right}px`
        painel.style.top = `${r.bottom + 8}px`
    }
    painel.style.display = 'block'

    // busca o último acesso no servidor
    const ultimo = document.getElementById('popover-ultimo')
    if (ultimo) ultimo.textContent = 'carregando…'
    fetch(API + '/usuarios/minha-conta', { headers: authHeaders() })
        .then(r => r.ok ? r.json() : null)
        .then(d => {
            if (!ultimo) return
            if (!d || !d.ultimo_login) { ultimo.textContent = 'agora'; return }
            const dt = new Date(String(d.ultimo_login).replace(' ', 'T'))
            ultimo.textContent = isNaN(dt.getTime())
                ? String(d.ultimo_login)
                : dt.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })
        })
        .catch(() => { if (ultimo) ultimo.textContent = '—' })
}

// listener do botão de conta no cabeçalho (a sidebar não tem usuário/logout)
document.getElementById('btn-minha-conta-header')?.addEventListener('click', (e) => {
    e.stopPropagation()
    alternarPainelUsuario(e.currentTarget)
})

// fecha o painel ao clicar fora
document.addEventListener('click', (e) => {
    const painel = document.getElementById('painel-usuario')
    if (!painel || painel.style.display === 'none') return
    if (!painel.contains(e.target) && !e.target.closest('#btn-minha-conta-header')) {
        painel.style.display = 'none'
    }
})

// ── POPUP BUSCA RÁPIDA GLOBAL (Ctrl+Tab) ───────────
let popupBuscaAberto = false
let bancoBuscaGlobal = []
let timerBuscaGlobal = null

function escaparHtmlBusca(valor) {
    return String(valor == null ? '' : valor).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]))
}

document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 'Tab') {
        e.preventDefault()
        // Ignora repetição e não limpa o que o usuário já digitou se o popup
        // já estiver aberto (Ctrl+Tab segurado era percebido como "bug").
        if (!e.repeat) abrirPopupBuscaGlobal()
        return
    }
    if (e.key === 'Escape' && popupBuscaAberto) {
        fecharPopupBuscaGlobal()
    }
})

function abrirPopupBuscaGlobal() {
    if (popupBuscaAberto) {
        const inputAberto = document.getElementById('input-busca-global')
        inputAberto.focus()
        inputAberto.select()
        return
    }
    popupBuscaAberto = true
    document.getElementById('popupBuscaGlobal').style.display = 'flex'
    document.getElementById('input-busca-global').value = ''
    document.getElementById('resultado-busca-global').innerHTML = '<div class="text-center text-gray-400 py-10 text-sm">Digite para buscar...</div>'
    document.getElementById('input-busca-global').focus()
    carregarBancoBusca()
}

function fecharPopupBuscaGlobal() {
    popupBuscaAberto = false
    clearTimeout(timerBuscaGlobal)
    document.getElementById('popupBuscaGlobal').style.display = 'none'
}

async function carregarBancoBusca() {
    // No longer needed — uses server-side search via /produtos/busca
}

document.getElementById('input-busca-global').addEventListener('input', (e) => {
    clearTimeout(timerBuscaGlobal)
    timerBuscaGlobal = setTimeout(() => executarBuscaGlobal(e.target.value.trim()), 200)
})

document.getElementById('input-busca-global').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        clearTimeout(timerBuscaGlobal)
        executarBuscaGlobal(e.target.value.trim(), true)
    }
})

async function executarBuscaGlobal(termo, selecionarPrimeiro = false) {
    const container = document.getElementById('resultado-busca-global')
    if (!termo || termo.length < 2) {
        container.innerHTML = '<div class="text-center text-white/30 py-12 text-sm">Digite pelo menos 2 caracteres...</div>'
        return
    }

    container.innerHTML = '<div class="text-center text-white/30 py-12 text-sm">Buscando...</div>'

    try {
        const res = await fetch(API+`/produtos/busca?q=${encodeURIComponent(termo)}`, { headers: authHeaders() })
        const resultados = await res.json()

        if (!resultados.length) {
            container.innerHTML = '<div class="text-center text-white/30 py-12 text-sm">Nenhum resultado encontrado</div>'
            return
        }

        container.innerHTML = resultados.map((p, i) => `
            <div class="item-busca-global${selecionarPrimeiro && i === 0 ? ' selecionado' : ''}"
                data-codigo="${escaparHtmlBusca(p.codigo)}"
                data-desc="${escaparHtmlBusca(p.descricao)}"
                data-ean="${escaparHtmlBusca(p.ean || '')}"
                data-preco="${escaparHtmlBusca(p.preco_venda || '')}">
                <div class="flex-1 min-w-0">
                    <div class="br-desc">${escaparHtmlBusca(p.descricao)}</div>
                    <div class="br-meta">${escaparHtmlBusca(p.codigo)} • ${escaparHtmlBusca(p.ean || 'sem EAN')}</div>
                </div>
                <div class="br-preco">R$ ${parseFloat(p.preco_venda || 0).toFixed(2).replace('.', ',')}</div>
            </div>
        `).join('')

    container.querySelectorAll('.item-busca-global').forEach(item => {
        item.onclick = () => {
            const codigo = item.getAttribute('data-codigo')
            const desc = item.getAttribute('data-desc')
            const preco = item.getAttribute('data-preco')
            fecharPopupBuscaGlobal()
            // Vai para página de placas e preenche
            abrirSubmenuPlacas()
            document.getElementById('submenu-modelos').classList.add('open')
            document.getElementById('btn-modelos-menu').classList.add('open2')
            carregarPlacasPequena()
            setTimeout(() => {
                document.getElementById('ean-input-pequena').value = codigo
                document.getElementById('preco-input-pequena').value = preco
                document.getElementById('preco-input-pequena').focus()
            }, 150)
        }
    })
    } catch {
        container.innerHTML = '<div class="text-center text-white/30 py-12 text-sm">Erro na busca</div>'
    }
}