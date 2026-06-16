import { DestroyRef, Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslateService } from '@ngx-translate/core';
import {
    getKeyboardShortcutGroups,
    isKeyboardShortcutHelpTrigger,
    isTypingInInput,
} from '@iptvnator/portal/shared/util';
import { RuntimeCapabilitiesService } from '@iptvnator/services';

declare const window: Window & {
    electron?: {
        clearMpvCache?: () => Promise<{ deletedFiles: number }>;
        toggleMpvStats?: () => Promise<void>;
    };
};
import {
    WorkspaceKeyboardShortcutsDialogComponent,
    WorkspaceKeyboardShortcutsDialogData,
} from './workspace-keyboard-shortcuts-dialog.component';

@Injectable()
export class WorkspaceKeyboardShortcutsService {
    private readonly dialog = inject(MatDialog);
    private readonly destroyRef = inject(DestroyRef);
    private readonly runtime = inject(RuntimeCapabilitiesService);
    private readonly snackBar = inject(MatSnackBar);
    private readonly translate = inject(TranslateService);
    private readonly onDocumentKeydown = (event: KeyboardEvent): void =>
        this.handleKeydown(event);

    private dialogRef: MatDialogRef<
        WorkspaceKeyboardShortcutsDialogComponent,
        unknown
    > | null = null;

    constructor() {
        if (typeof document !== 'undefined') {
            document.addEventListener('keydown', this.onDocumentKeydown);
            this.destroyRef.onDestroy(() => {
                document.removeEventListener('keydown', this.onDocumentKeydown);
            });
        }
    }

    openShortcutsDialog(): void {
        if (this.dialogRef) {
            return;
        }

        const platform = this.getShortcutPlatform();
        const dialogRef = this.dialog.open<
            WorkspaceKeyboardShortcutsDialogComponent,
            WorkspaceKeyboardShortcutsDialogData
        >(WorkspaceKeyboardShortcutsDialogComponent, {
            width: 'min(960px, 94vw)',
            maxWidth: '94vw',
            panelClass: 'workspace-shortcuts-overlay',
            autoFocus: false,
            data: {
                groups: getKeyboardShortcutGroups({
                    isMac: platform === 'mac',
                    isElectron: this.runtime.isElectron,
                }),
                platformIcon:
                    platform === 'mac' ? 'laptop_mac' : 'desktop_windows',
                platformLabelKey:
                    platform === 'mac'
                        ? 'WORKSPACE.SHORTCUTS.PLATFORM.MAC'
                        : 'WORKSPACE.SHORTCUTS.PLATFORM.OTHER',
            },
        });

        this.dialogRef = dialogRef;
        dialogRef
            .afterClosed()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.dialogRef = null;
            });
    }

    private handleKeydown(event: KeyboardEvent): void {
        if (isTypingInInput(event)) {
            return;
        }

        // Ctrl+Shift+R → clear MPV stream cache
        if (
            (event.ctrlKey || event.metaKey) &&
            event.shiftKey &&
            (event.key === 'R' || event.key === 'r')
        ) {
            event.preventDefault();
            void this.clearMpvCache();
            return;
        }

        // Ctrl+Shift+I → toggle MPV built-in stats overlay
        if (
            (event.ctrlKey || event.metaKey) &&
            event.shiftKey &&
            (event.key === 'I' || event.key === 'i')
        ) {
            event.preventDefault();
            void this.toggleMpvStats();
            return;
        }

        if (!isKeyboardShortcutHelpTrigger(event)) {
            return;
        }

        event.preventDefault();
        this.openShortcutsDialog();
    }

    private async clearMpvCache(): Promise<void> {
        if (!window.electron?.clearMpvCache) {
            return;
        }
        try {
            const result = await window.electron.clearMpvCache();
            this.snackBar.open(
                this.translate.instant('SETTINGS.CLEAR_MPV_CACHE_DONE', {
                    count: result.deletedFiles,
                }),
                undefined,
                { duration: 2500 }
            );
        } catch {
            this.snackBar.open(
                this.translate.instant('SETTINGS.CLEAR_MPV_CACHE_FAILED'),
                undefined,
                { duration: 2500 }
            );
        }
    }

    private async toggleMpvStats(): Promise<void> {
        if (!window.electron?.toggleMpvStats) {
            return;
        }
        try {
            await window.electron.toggleMpvStats();
        } catch {
            // Silent — overlay toggle is non-critical
        }
    }

    private getShortcutPlatform(): 'mac' | 'other' {
        if (typeof navigator === 'undefined') {
            return 'other';
        }

        const navigatorWithUserAgentData = navigator as Navigator & {
            userAgentData?: { platform?: string };
        };
        const platform =
            navigatorWithUserAgentData.userAgentData?.platform ||
            navigator.userAgent;

        return /Mac|iPhone|iPad|iPod/i.test(platform) ? 'mac' : 'other';
    }

}
