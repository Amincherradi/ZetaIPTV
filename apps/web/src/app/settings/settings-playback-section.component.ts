import { CommonModule } from '@angular/common';
import { Component, input, output, signal, ViewEncapsulation } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSliderModule } from '@angular/material/slider';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { StreamFormat, VideoPlayer } from '@iptvnator/shared/interfaces';
import { SettingsPlayerOption } from './settings.models';

declare const window: Window & { electron?: { clearMpvCache?: () => Promise<{ deletedFiles: number }> } };

@Component({
    selector: 'app-settings-playback-section',
    imports: [
        CommonModule,
        MatButtonModule,
        MatCheckboxModule,
        MatFormFieldModule,
        MatIconModule,
        MatInputModule,
        MatSelectModule,
        MatSliderModule,
        ReactiveFormsModule,
        TranslateModule,
    ],
    templateUrl: './settings-playback-section.component.html',
    encapsulation: ViewEncapsulation.None,
    styles: [':host { display: contents; }'],
})
export class SettingsPlaybackSectionComponent {
    readonly upscaleOptions = [
        { value: 'bilinear', labelKey: 'SETTINGS.MPV_UPSCALE_BILINEAR' },
        { value: 'lanczos', labelKey: 'SETTINGS.MPV_UPSCALE_LANCZOS' },
        { value: 'ewa_lanczossharp', labelKey: 'SETTINGS.MPV_UPSCALE_EWA_LANCZOS' },
    ];

    readonly aiUpscaleOptions = [
        { value: 'off', labelKey: 'SETTINGS.MPV_AI_UPSCALE_OFF' },
        { value: 'fast', labelKey: 'SETTINGS.MPV_AI_UPSCALE_FAST' },
        { value: 'mode-a', labelKey: 'SETTINGS.MPV_AI_UPSCALE_MODE_A' },
        { value: 'mode-b', labelKey: 'SETTINGS.MPV_AI_UPSCALE_MODE_B' },
        { value: 'mode-c', labelKey: 'SETTINGS.MPV_AI_UPSCALE_MODE_C' },
        { value: '8k', labelKey: 'SETTINGS.MPV_AI_UPSCALE_8K' },
    ];

    readonly mpvPlayerArgumentsPlaceholder = [
        '--ontop',
        '--autofit=640x360',
        '--geometry=+80+80',
    ].join('\n');
    readonly vlcPlayerArgumentsPlaceholder = [
        '--video-on-top',
        '--width=640',
        '--height=360',
    ].join('\n');

    readonly form = input.required<FormGroup>();
    readonly activeSection = input.required<string>();
    readonly players = input.required<SettingsPlayerOption[]>();
    readonly streamFormatEnum = input.required<typeof StreamFormat>();
    readonly isDesktop = input(false);
    readonly supportsManagedExternalPlayers = input(false);
    readonly supportsExternalPlayerPathSettings = input(false);
    readonly selectRecordingFolder = output<void>();

    isExternalPlayerSelected(): boolean {
        const player = this.form().value.player;
        return player === VideoPlayer.MPV || player === VideoPlayer.VLC;
    }

    readonly clearingCache = signal(false);

    constructor(
        private readonly snackBar: MatSnackBar,
        private readonly translate: TranslateService
    ) {}

    async onClearMpvCache(): Promise<void> {
        if (this.clearingCache() || !window.electron?.clearMpvCache) {
            return;
        }
        this.clearingCache.set(true);
        try {
            const result = await window.electron.clearMpvCache();
            const msg = this.translate.instant('SETTINGS.CLEAR_MPV_CACHE_DONE', {
                count: result.deletedFiles,
            });
            this.snackBar.open(msg, undefined, { duration: 3000 });
        } catch (err) {
            console.error('Failed to clear MPV cache:', err);
            this.snackBar.open(
                this.translate.instant('SETTINGS.CLEAR_MPV_CACHE_FAILED'),
                undefined,
                { duration: 3000 }
            );
        } finally {
            this.clearingCache.set(false);
        }
    }
}
