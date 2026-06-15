import { ipcMain } from 'electron';
import { normalizeExternalPlayerArguments } from '@iptvnator/shared/interfaces';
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
