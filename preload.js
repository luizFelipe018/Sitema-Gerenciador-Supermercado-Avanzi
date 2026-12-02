const { contextBridge, ipcRenderer } = require('electron')

/**
 * Ponte mínima entre a interface e o processo principal.
 * Por enquanto expõe apenas o seletor nativo de executáveis do Centro de
 * Automações — a execução em si continua no servidor, por ID cadastrado.
 */
contextBridge.exposeInMainWorld('erpDesktop', {
    selecionarExecutavel: () => ipcRenderer.invoke('erp:selecionar-executavel')
})
