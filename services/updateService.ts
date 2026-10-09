/**
 * Update Service — checks GitHub for new app releases.
 *
 * The app stores the SHA of the latest commit it was built with in
 * localStorage. On every app start, it fetches the latest commit SHA
 * from the GitHub API and compares. If they differ, the user is shown
 * an "Update Available" banner with a button to download the new APK
 * from the latest GitHub Release.
 *
 * All network calls are wrapped in try/catch and timeout-guarded so
 * the app remains usable even when offline.
 */

const REPO_OWNER = 'ahmed1p7';
const REPO_NAME = 'restaurant1';
const STORAGE_KEY = 'yaqoot_last_commit_sha';
const STORAGE_VERSION_KEY = 'yaqoot_last_version_tag';

// Use a HEAD-only fetch with a short timeout to avoid blocking the UI.
const API_TIMEOUT_MS = 8000;

export interface UpdateInfo {
    hasUpdate: boolean;
    currentSha: string | null;
    latestSha: string | null;
    latestVersionTag: string | null;
    downloadUrl: string | null;
    releaseNotes: string | null;
    releaseUrl: string | null;
}

/**
 * Fetch with timeout — wraps fetch in a Promise.race against an AbortController.
 */
async function fetchWithTimeout(url: string, timeoutMs: number): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetch(url, {
            signal: controller.signal,
            headers: { 'Accept': 'application/vnd.github+json' },
        });
        return response;
    } finally {
        clearTimeout(timeoutId);
    }
}

/**
 * Get the SHA stored locally (last seen at app start).
 */
export function getStoredCommitSha(): string | null {
    try {
        return localStorage.getItem(STORAGE_KEY);
    } catch {
        return null;
    }
}

/**
 * Get the version tag stored locally.
 */
export function getStoredVersionTag(): string | null {
    try {
        return localStorage.getItem(STORAGE_VERSION_KEY);
    } catch {
        return null;
    }
}

/**
 * Fetch the latest commit SHA from GitHub's commits API.
 * Returns null on failure (offline, rate-limited, etc).
 */
async function fetchLatestCommitSha(): Promise<string | null> {
    try {
        const response = await fetchWithTimeout(
            `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/commits/main`,
            API_TIMEOUT_MS
        );
        if (!response.ok) return null;
        const data = await response.json();
        return data?.sha?.slice(0, 12) || null;
    } catch {
        return null;
    }
}

/**
 * Fetch the latest GitHub Release (tag, assets, body).
 * Returns null on failure.
 */
async function fetchLatestRelease(): Promise<{
    tag: string | null;
    downloadUrl: string | null;
    body: string | null;
    htmlUrl: string | null;
} | null> {
    try {
        const response = await fetchWithTimeout(
            `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/releases/latest`,
            API_TIMEOUT_MS
        );
        if (!response.ok) return null;
        const data = await response.json();
        // Look for an APK asset.
        const apkAsset = data?.assets?.find((a: any) =>
            typeof a?.name === 'string' && a.name.toLowerCase().endsWith('.apk')
        );
        return {
            tag: data?.tag_name || null,
            downloadUrl: apkAsset?.browser_download_url || data?.html_url || null,
            body: data?.body || null,
            htmlUrl: data?.html_url || null,
        };
    } catch {
        return null;
    }
}

/**
 * Persist the latest SHA back to localStorage so it's used as the
 * "current" version on the next app start.
 */
export function markAsCurrent(sha: string, versionTag: string | null): void {
    try {
        localStorage.setItem(STORAGE_KEY, sha);
        if (versionTag) {
            localStorage.setItem(STORAGE_VERSION_KEY, versionTag);
        }
    } catch {
        // ignore
    }
}

/**
 * Check whether an update is available.
 *
 * On first run (no stored SHA), we just record the latest SHA without
 * showing an "update available" banner — otherwise every fresh install
 * would look like it needs an update.
 */
export async function checkForUpdate(): Promise<UpdateInfo> {
    const currentSha = getStoredCommitSha();
    const latestSha = await fetchLatestCommitSha();
    const release = await fetchLatestRelease();
    const latestVersionTag = release?.tag || null;

    // First run: store the current SHA but don't notify the user.
    if (!currentSha && latestSha) {
        markAsCurrent(latestSha, latestVersionTag);
        return {
            hasUpdate: false,
            currentSha: latestSha,
            latestSha,
            latestVersionTag,
            downloadUrl: release?.downloadUrl || null,
            releaseNotes: release?.body || null,
            releaseUrl: release?.htmlUrl || null,
        };
    }

    const hasUpdate = !!latestSha && !!currentSha && latestSha !== currentSha;

    return {
        hasUpdate,
        currentSha,
        latestSha,
        latestVersionTag,
        downloadUrl: release?.downloadUrl || null,
        releaseNotes: release?.body || null,
        releaseUrl: release?.htmlUrl || null,
    };
}

/**
 * Open the APK download URL in a new tab. On Android, this will trigger
 * the browser to download the file.
 */
export function downloadUpdate(url: string): void {
    window.open(url, '_blank', 'noopener,noreferrer');
}
