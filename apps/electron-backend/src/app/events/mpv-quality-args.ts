import path from 'path';
import { app } from 'electron';
import { MpvUpscale } from '@iptvnator/shared/interfaces';
import {
    MPV_AI_UPSCALE,
    MPV_BRIGHTNESS,
    MPV_CACHE_SIZE,
    MPV_CONTRAST,
    MPV_DEBAND,
    MPV_HW_DECODE,
    MPV_INTERPOLATION,
    MPV_SATURATION,
    MPV_SHARPEN,
    MPV_UPSCALE,
    store,
} from '../services/store.service';

export type AiUpscalePreset = 'off' | 'mode-a' | 'mode-b' | 'mode-c' | 'fast' | '8k';

function getShadersDirectory(): string {
    const base = app.isPackaged ? process.resourcesPath : process.cwd();
    return path.join(base, 'vendor', 'mpv', 'shaders');
}

function buildAnime4kShaderChain(preset: AiUpscalePreset): string[] {
    if (preset === 'off') return [];

    const dir = getShadersDirectory();
    const sep = process.platform === 'win32' ? ';' : ':';

    // Mode A: best for live action / sports (recommended default)
    // Mode B: good for general content with restoration
    // Mode C: good for very clean sources
    // Fast:   lightweight, low GPU usage
    const chains: Record<Exclude<AiUpscalePreset, 'off'>, string[]> = {
        'mode-a': [
            'Anime4K_Clamp_Highlights.glsl',
            'Anime4K_Restore_CNN_VL.glsl',
            'Anime4K_Upscale_CNN_x2_VL.glsl',
            'Anime4K_AutoDownscalePre_x2.glsl',
            'Anime4K_AutoDownscalePre_x4.glsl',
            'Anime4K_Upscale_CNN_x2_M.glsl',
        ],
        'mode-b': [
            'Anime4K_Clamp_Highlights.glsl',
            'Anime4K_Restore_CNN_Soft_VL.glsl',
            'Anime4K_Upscale_CNN_x2_VL.glsl',
            'Anime4K_AutoDownscalePre_x2.glsl',
            'Anime4K_AutoDownscalePre_x4.glsl',
            'Anime4K_Upscale_CNN_x2_M.glsl',
        ],
        'mode-c': [
            'Anime4K_Clamp_Highlights.glsl',
            'Anime4K_Upscale_Denoise_CNN_x2_VL.glsl',
            'Anime4K_AutoDownscalePre_x2.glsl',
            'Anime4K_AutoDownscalePre_x4.glsl',
            'Anime4K_Upscale_CNN_x2_M.glsl',
        ],
        fast: [
            'Anime4K_Clamp_Highlights.glsl',
            'Anime4K_Restore_CNN_S.glsl',
            'Anime4K_Upscale_CNN_x2_S.glsl',
        ],
        // 8K target: chained x2 upscales — 1080p → 4K → 8K with restore between passes.
        // Very GPU-heavy; downsamples back to display resolution (looks like supersampling).
        '8k': [
            'Anime4K_Clamp_Highlights.glsl',
            'Anime4K_Restore_CNN_VL.glsl',
            'Anime4K_Upscale_CNN_x2_VL.glsl',
            'Anime4K_Restore_CNN_M.glsl',
            'Anime4K_Upscale_CNN_x2_M.glsl',
        ],
    };

    const files = chains[preset].map((f) => path.join(dir, f));
    return [`--glsl-shaders=${files.join(sep)}`];
}

export function buildMpvQualityArgs(): string[] {
    const args: string[] = [];

    // Balanced live streaming — bigger buffer + tolerate brief blips + auto-reconnect
    args.push(
        '--cache=yes',
        '--cache-pause=yes',
        '--cache-pause-wait=3',
        '--cache-pause-initial=yes',
        '--video-sync=audio',
        '--demuxer-lavf-o-append=reconnect=1',
        '--demuxer-lavf-o-append=reconnect_streamed=1',
        '--demuxer-lavf-o-append=reconnect_on_network_error=1',
        '--demuxer-lavf-o-append=reconnect_on_http_error=4xx,5xx',
        '--demuxer-lavf-o-append=reconnect_delay_max=5'
    );

    const hwDecode = store.get(MPV_HW_DECODE, true);
    args.push(hwDecode ? '--hwdec=d3d11va-copy' : '--hwdec=no');

    const upscale = store.get(MPV_UPSCALE, 'ewa_lanczossharp') as MpvUpscale;
    if (upscale === 'lanczos') {
        args.push('--scale=lanczos', '--cscale=lanczos');
    } else if (upscale === 'ewa_lanczossharp') {
        args.push(
            '--scale=ewa_lanczossharp',
            '--cscale=ewa_lanczossharp',
            '--dscale=mitchell',
            '--scale-antiring=0.7',
            '--cscale-antiring=0.7'
        );
    }

    if (store.get(MPV_INTERPOLATION, false)) {
        args.push(
            '--interpolation=yes',
            '--video-sync=display-resample',
            '--tscale=oversample'
        );
    }

    if (store.get(MPV_DEBAND, true)) {
        args.push(
            '--deband=yes',
            '--deband-iterations=2',
            '--deband-threshold=35',
            '--deband-range=20'
        );
    }

    const sharpen = store.get(MPV_SHARPEN, 25);
    if (sharpen > 0) {
        args.push(`--sharpen=${(sharpen / 100).toFixed(2)}`);
    }

    const cacheSize = store.get(MPV_CACHE_SIZE, 32);
    args.push(
        `--demuxer-max-bytes=${Math.max(cacheSize, 8)}MiB`,
        '--demuxer-readahead-secs=8',
        '--cache-secs=10'
    );


    const brightness = store.get(MPV_BRIGHTNESS, 0);
    if (brightness !== 0) {
        args.push(`--brightness=${brightness}`);
    }

    const contrast = store.get(MPV_CONTRAST, 0);
    if (contrast !== 0) {
        args.push(`--contrast=${contrast}`);
    }

    const saturation = store.get(MPV_SATURATION, 0);
    if (saturation !== 0) {
        args.push(`--saturation=${saturation}`);
    }

    const aiUpscale = store.get(MPV_AI_UPSCALE, 'mode-a') as AiUpscalePreset;
    for (const shaderArg of buildAnime4kShaderChain(aiUpscale)) {
        args.push(shaderArg);
    }

    return args;
}
