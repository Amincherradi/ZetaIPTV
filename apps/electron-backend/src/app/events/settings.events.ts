import { ipcMain, app } from 'electron';
import { existsSync, readdirSync, unlinkSync, statSync } from 'fs';
import path from 'path';
import dns from 'dns';
import net from 'net';
import { normalizeExternalPlayerArguments } from '@iptvnator/shared/interfaces';
import { shutdownMpvSession, toggleMpvStatsOverlay } from './mpv-session.service';
import {
    MPV_AI_UPSCALE,
    MPV_BRIGHTNESS,
    MPV_CACHE_SIZE,
    MPV_CONTRAST,
    MPV_DEBAND,
    MPV_HW_DECODE,
    MPV_INTERPOLATION,
    MPV_PLAYER_ARGUMENTS,
    MPV_REUSE_INSTANCE,
    MPV_SATURATION,
    MPV_SHARPEN,
    MPV_UPSCALE,
    store,
    VLC_PLAYER_ARGUMENTS,
    VLC_REUSE_INSTANCE,
} from '../services/store.service';
import { httpServer } from '../server/http-server';

export default class SettingsEvents {
    static bootstrapSettingsEvents(): Electron.IpcMain {
        return ipcMain;
    }
}

ipcMain.handle('SETTINGS_UPDATE', (_event, arg) => {
    console.log('Received SETTINGS_UPDATE with data:', arg);

    if (arg.mpvPlayerArguments !== undefined) {
        store.set(
            MPV_PLAYER_ARGUMENTS,
            normalizeExternalPlayerArguments(arg.mpvPlayerArguments)
        );
    }

    if (arg.vlcPlayerArguments !== undefined) {
        store.set(
            VLC_PLAYER_ARGUMENTS,
            normalizeExternalPlayerArguments(arg.vlcPlayerArguments)
        );
    }

    // Only set values that are defined
    if (arg.mpvReuseInstance !== undefined) {
        store.set(MPV_REUSE_INSTANCE, arg.mpvReuseInstance);
    }

    if (arg.vlcReuseInstance !== undefined) {
        store.set(VLC_REUSE_INSTANCE, arg.vlcReuseInstance);
    }

    if (arg.mpvHwDecode !== undefined) store.set(MPV_HW_DECODE, arg.mpvHwDecode);
    if (arg.mpvInterpolation !== undefined) store.set(MPV_INTERPOLATION, arg.mpvInterpolation);
    if (arg.mpvDeband !== undefined) store.set(MPV_DEBAND, arg.mpvDeband);
    if (arg.mpvUpscale !== undefined) store.set(MPV_UPSCALE, arg.mpvUpscale);
    if (arg.mpvSharpen !== undefined) store.set(MPV_SHARPEN, arg.mpvSharpen);
    if (arg.mpvCacheSize !== undefined) store.set(MPV_CACHE_SIZE, arg.mpvCacheSize);
    if (arg.mpvBrightness !== undefined) store.set(MPV_BRIGHTNESS, arg.mpvBrightness);
    if (arg.mpvContrast !== undefined) store.set(MPV_CONTRAST, arg.mpvContrast);
    if (arg.mpvSaturation !== undefined) store.set(MPV_SATURATION, arg.mpvSaturation);
    if (arg.mpvAiUpscale !== undefined) store.set(MPV_AI_UPSCALE, arg.mpvAiUpscale);

    // Handle remote control settings
    if (
        arg.remoteControl !== undefined ||
        arg.remoteControlPort !== undefined
    ) {
        const enabled = arg.remoteControl ?? store.get('remoteControl', false);
        const port =
            arg.remoteControlPort ?? store.get('remoteControlPort', 8765);

        // Save to store
        if (arg.remoteControl !== undefined) {
            store.set('remoteControl', enabled);
        }
        if (arg.remoteControlPort !== undefined) {
            store.set('remoteControlPort', port);
        }

        // Update HTTP server
        httpServer.updateSettings(enabled, port);
    }
});

ipcMain.handle('CLEAR_MPV_CACHE', () => {
    // Kill the persisted MPV instance so the next channel start has an empty buffer
    shutdownMpvSession();

    // Delete on-disk shader cache so MPV recompiles fresh
    const baseDir = app.isPackaged ? process.resourcesPath : process.cwd();
    const cacheDir = path.join(
        baseDir,
        'vendor',
        'mpv',
        'win32-x64',
        'portable_config',
        'cache'
    );

    let deletedFiles = 0;
    if (existsSync(cacheDir)) {
        for (const entry of readdirSync(cacheDir)) {
            const entryPath = path.join(cacheDir, entry);
            try {
                if (statSync(entryPath).isFile()) {
                    unlinkSync(entryPath);
                    deletedFiles += 1;
                }
            } catch {
                // Ignore individual file errors — some cache entries may be locked
            }
        }
    }

    return { deletedFiles };
});

ipcMain.handle('TOGGLE_MPV_STATS', async () => {
    await toggleMpvStatsOverlay();
});

ipcMain.handle('PREWARM_HOSTS', async (_event, urls: string[]) => {
    if (!Array.isArray(urls) || urls.length === 0) {
        return { warmed: 0 };
    }

    // Extract unique host:port pairs from the URL list
    const targets = new Map<string, { host: string; port: number }>();
    for (const url of urls) {
        try {
            const parsed = new URL(url);
            const port =
                parsed.port !== ''
                    ? Number(parsed.port)
                    : parsed.protocol === 'https:'
                      ? 443
                      : 80;
            targets.set(`${parsed.hostname}:${port}`, {
                host: parsed.hostname,
                port,
            });
        } catch {
            // Ignore malformed entries
        }
    }

    let warmed = 0;
    await Promise.all(
        Array.from(targets.values()).map(
            ({ host, port }) =>
                new Promise<void>((resolve) => {
                    dns.lookup(host, (lookupErr, address) => {
                        if (lookupErr || !address) {
                            resolve();
                            return;
                        }
                        // Quick TCP handshake then close — primes the OS-level
                        // socket cache and the provider's per-IP TLS cache.
                        const socket = net.connect({
                            host: address,
                            port,
                            timeout: 1500,
                        });
                        const done = () => {
                            socket.destroy();
                            resolve();
                        };
                        socket.once('connect', () => {
                            warmed += 1;
                            done();
                        });
                        socket.once('timeout', done);
                        socket.once('error', () => resolve());
                    });
                })
        )
    );

    return { warmed };
});
