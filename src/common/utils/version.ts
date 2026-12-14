const TOOL_VERSION_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

/**
 * Returns true when a value is a valid semantic version that can be used to select a
 * registry release. The check is intentionally strict because the version is used to
 * build a download URL and must never contain path separators or other URL syntax.
 */
export function isValidToolVersion(version: string): boolean {
    return typeof version === "string" && TOOL_VERSION_PATTERN.test(version);
}

/**
 * Derive the download URL for another release of a tool by replacing the current
 * version in its registry-provided download URL. Registry packages are laid out as
 * `<tool-id>-<version>/<tool-id>-<version>.tar.gz`, so the current URL contains the
 * version in both the folder and the filename. Returns undefined when the URL cannot
 * be versioned safely (for example a `latest` download URL).
 */
export function buildVersionedDownloadUrl(currentUrl: string, currentVersion: string, targetVersion: string): string | undefined {
    if (!currentUrl || !currentVersion || !targetVersion || !isValidToolVersion(targetVersion)) {
        return undefined;
    }

    if (currentVersion === targetVersion) {
        return currentUrl;
    }

    try {
        const parsed = new URL(currentUrl);
        if (!parsed.pathname.includes(currentVersion)) {
            return undefined;
        }
        // Only version the path so signed query strings (for example Azure SAS tokens)
        // are preserved byte-for-byte.
        parsed.pathname = parsed.pathname.split(currentVersion).join(targetVersion);
        return parsed.toString();
    } catch {
        if (!currentUrl.includes(currentVersion)) {
            return undefined;
        }
        return currentUrl.split(currentVersion).join(targetVersion);
    }
}

export function compareVersions(v1: string, v2: string): number {
    const parseVersion = (version: string) => {
        const [numericPart, preRelease] = version.split("-");
        const numeric = numericPart.split(".").map((part) => parseInt(part, 10) || 0);
        return { numeric, preRelease: preRelease || null };
    };

    const parsed1 = parseVersion(v1);
    const parsed2 = parseVersion(v2);

    const maxLength = Math.max(parsed1.numeric.length, parsed2.numeric.length);
    for (let i = 0; i < maxLength; i++) {
        const p1 = parsed1.numeric[i] || 0;
        const p2 = parsed2.numeric[i] || 0;
        if (p1 < p2) return -1;
        if (p1 > p2) return 1;
    }

    if (parsed1.preRelease === null && parsed2.preRelease !== null) return 1;
    if (parsed1.preRelease !== null && parsed2.preRelease === null) return -1;
    if (parsed1.preRelease !== null && parsed2.preRelease !== null) {
        if (parsed1.preRelease < parsed2.preRelease) return -1;
        if (parsed1.preRelease > parsed2.preRelease) return 1;
    }

    return 0;
}
