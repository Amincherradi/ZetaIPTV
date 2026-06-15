import { Conf } from 'electron-conf/main';
import { getElectronConfigDirectory } from '@iptvnator/shared/database';

export const WINDOW_BOUNDS = 'WINDOW_BOUNDS';
export const MPV_PLAYER_PATH = 'MPV_PLAYER_PATH';
export const MPV_PLAYER_ARGUMENTS = 'MPV_PLAYER_ARGUMENTS';
export const VLC_PLAYER_PATH = 'VLC_PLAYER_PATH';
export const VLC_PLAYER_ARGUMENTS = 'VLC_PLAYER_ARGUMENTS';
export const MPV_REUSE_INSTANCE = 'MPV_REUSE_INSTANCE';
export const VLC_REUSE_INSTANCE = 'VLC_REUSE_INSTANCE';
export const MPV_HW_DECODE = 'MPV_HW_DECODE';
export const MPV_INTERPOLATION = 'MPV_INTERPOLATION';
export const MPV_DEBAND = 'MPV_DEBAND';
export const MPV_UPSCALE = 'MPV_UPSCALE';
export const MPV_SHARPEN = 'MPV_SHARPEN';
export const MPV_CACHE_SIZE = 'MPV_CACHE_SIZE';
export const MPV_BRIGHTNESS = 'MPV_BRIGHTNESS';
export const MPV_CONTRAST = 'MPV_CONTRAST';
export const MPV_SATURATION = 'MPV_SATURATION';
export const MPV_AI_UPSCALE = 'MPV_AI_UPSCALE';

export type StoreType = {
    [WINDOW_BOUNDS]: Electron.Rectangle;
    [MPV_PLAYER_PATH]: string;
    [MPV_PLAYER_ARGUMENTS]: string;
    [VLC_PLAYER_PATH]: string;
    [VLC_PLAYER_ARGUMENTS]: string;
    [MPV_REUSE_INSTANCE]: boolean;
    [VLC_REUSE_INSTANCE]: boolean;
    [MPV_HW_DECODE]: boolean;
    [MPV_INTERPOLATION]: boolean;
    [MPV_DEBAND]: boolean;
    [MPV_UPSCALE]: string;
    [MPV_SHARPEN]: number;
    [MPV_CACHE_SIZE]: number;
    [MPV_BRIGHTNESS]: number;
    [MPV_CONTRAST]: number;
    [MPV_SATURATION]: number;
    [MPV_AI_UPSCALE]: string;
};

// Export singleton store instance
const electronConfigDirectory = getElectronConfigDirectory();
const storeOptions = electronConfigDirectory
    ? { dir: electronConfigDirectory }
    : {};

export const store = new Conf<StoreType>(storeOptions);
