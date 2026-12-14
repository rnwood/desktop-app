import { logError } from "../../common/logger";
import { buildToolIssuesUrl } from "../../common/utils/toolReview";
import { getModalStyles } from "../modals/sharedStyles";
import {
    closeBrowserWindowModal,
    offBrowserWindowModalClosed,
    offBrowserWindowModalMessage,
    onBrowserWindowModalClosed,
    onBrowserWindowModalMessage,
    showBrowserWindowModal,
} from "./browserWindowModals";

const OLDER_VERSION_WARNING_MODAL_ID = "older-version-warning";
const OLDER_VERSION_WARNING_CHANNELS = {
    confirm: "older-version-warning:confirm",
    cancel: "older-version-warning:cancel",
    openIssues: "older-version-warning:open-issues",
} as const;

const DESKTOP_APP_ISSUES_URL = "https://github.com/PowerPlatformToolBox/desktop-app/issues/new?template=issue-form-bug.yml";

export interface OlderVersionWarningContext {
    toolName: string;
    requestedVersion: string;
    latestVersion: string;
    repository?: string;
}

function escapeHtml(text: string): string {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

/**
 * Resolve where users should report a bug that made them switch back to an older
 * release. Prefer the tool's own GitHub issues page, falling back to the desktop
 * app's bug report form when the tool has no usable repository URL.
 */
export function resolveOlderVersionIssuesUrl(repository?: string): string {
    return buildToolIssuesUrl(repository) ?? DESKTOP_APP_ISSUES_URL;
}

/**
 * Show the warning dialog used before installing a release older than the current
 * marketplace release. Resolves true only when the user explicitly continues.
 */
export function confirmOlderVersionInstall(context: OlderVersionWarningContext): Promise<boolean> {
    const isDarkTheme = document.body.classList.contains("dark-theme");
    const issuesUrl = resolveOlderVersionIssuesUrl(context.repository);
    const safeToolName = escapeHtml(context.toolName);
    const safeRequestedVersion = escapeHtml(context.requestedVersion);
    const safeLatestVersion = escapeHtml(context.latestVersion);
    const safeIssuesUrl = escapeHtml(issuesUrl);

    const html = `${getModalStyles(isDarkTheme)}
<div class="modal-panel">
    <div class="modal-header">
        <div>
            <p class="modal-eyebrow">Older version</p>
            <h3>Install ${safeToolName} v${safeRequestedVersion}?</h3>
        </div>
        <button id="older-version-warning-close" class="icon-button" type="button" aria-label="Close">&times;</button>
    </div>
    <div class="modal-body">
        <p>The latest available version is <strong>v${safeLatestVersion}</strong>. You are about to install <strong>v${safeRequestedVersion}</strong>.</p>
        <div class="modal-warning" style="display:block">
            Older versions may contain security vulnerabilities, bugs, or compatibility issues that have been fixed in the latest release. Only continue if you understand the risk.
        </div>
        <p>If you are switching back because of a bug in a newer release, please report it so it can be fixed:</p>
        <p><a id="older-version-warning-issues" href="${safeIssuesUrl}" style="color:${isDarkTheme ? "#6cb8f6" : "#0e639c"};word-break:break-all">${safeIssuesUrl}</a></p>
    </div>
    <div class="modal-footer">
        <button id="older-version-warning-cancel" class="fluent-button fluent-button-secondary" type="button">Cancel</button>
        <button id="older-version-warning-confirm" class="fluent-button fluent-button-primary" type="button">Install older version</button>
    </div>
</div>
<script>
(() => {
    const send = (channel) => window.modalBridge.send(channel, {});
    document.getElementById("older-version-warning-close").addEventListener("click", () => {
        send("${OLDER_VERSION_WARNING_CHANNELS.cancel}");
        window.modalBridge.close();
    });
    document.getElementById("older-version-warning-cancel").addEventListener("click", () => {
        send("${OLDER_VERSION_WARNING_CHANNELS.cancel}");
        window.modalBridge.close();
    });
    document.getElementById("older-version-warning-confirm").addEventListener("click", () => {
        send("${OLDER_VERSION_WARNING_CHANNELS.confirm}");
    });
    document.getElementById("older-version-warning-issues").addEventListener("click", (event) => {
        event.preventDefault();
        send("${OLDER_VERSION_WARNING_CHANNELS.openIssues}");
    });
})();
</script>`;

    return new Promise<boolean>((resolve) => {
        let settled = false;
        const cleanup = (): void => {
            offBrowserWindowModalMessage(onMessage);
            offBrowserWindowModalClosed(onClosed);
        };
        const finish = (result: boolean): void => {
            if (settled) return;
            settled = true;
            cleanup();
            resolve(result);
        };
        const onMessage = (payload: { channel: string; data?: unknown }): void => {
            if (!payload) return;
            if (payload.channel === OLDER_VERSION_WARNING_CHANNELS.confirm) {
                finish(true);
                void closeBrowserWindowModal().catch((error) => logError("Failed to close the older version warning", error));
            } else if (payload.channel === OLDER_VERSION_WARNING_CHANNELS.cancel) {
                finish(false);
            } else if (payload.channel === OLDER_VERSION_WARNING_CHANNELS.openIssues) {
                window.toolboxAPI.openExternal(issuesUrl).catch((error) => logError("Failed to open the tool issues page", error));
            }
        };
        const onClosed = (): void => finish(false);

        onBrowserWindowModalMessage(onMessage);
        onBrowserWindowModalClosed(onClosed);
        showBrowserWindowModal({
            id: OLDER_VERSION_WARNING_MODAL_ID,
            width: 560,
            height: 440,
            html,
        }).catch((error) => {
            logError("Failed to show the older version warning", error);
            finish(false);
        });
    });
}
