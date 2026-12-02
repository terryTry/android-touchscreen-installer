import { describe, expect, it, vi } from 'vitest'
import { ipcMain, type BrowserWindow, type IpcMainInvokeEvent } from 'electron'
import { registerIpcHandlers } from './ipc'
import { IPC_CHANNELS } from '../shared/ipc'
import type { AppController } from './controller'
import type { TerminalSession } from './terminal-session'

vi.mock('electron', () => ({
  ipcMain: { handle: vi.fn(), removeHandler: vi.fn() },
  clipboard: {},
  dialog: {}
}))

describe('安装请求 IPC', () => {
  it('透传兼容安装与降级选项，拒绝非法安装方式', async () => {
    const executeCommand = vi.fn()
    const window = { webContents: { mainFrame: {} } } as BrowserWindow
    const controller = { executeCommand, subscribe: () => () => {} } as unknown as AppController
    const dispose = registerIpcHandlers(window, controller, {} as TerminalSession)
    const handler = vi.mocked(ipcMain.handle).mock.calls.find(([channel]) => channel === IPC_CHANNELS.executeCommand)![1]
    const event = { sender: window.webContents, senderFrame: window.webContents.mainFrame } as IpcMainInvokeEvent
    try {
      for (const commandId of ['app.install', 'app.replace']) {
        const request = { commandId, installMode: 'shell', allowDowngrade: false }
        await handler(event, request)
        expect(executeCommand).toHaveBeenLastCalledWith(request)
      }
      await expect(handler(event, { commandId: 'app.install', installMode: 'invalid' })).rejects.toThrow()
      expect(executeCommand).toHaveBeenCalledTimes(2)
    } finally {
      dispose()
    }
  })
})
