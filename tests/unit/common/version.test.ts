import { buildVersionedDownloadUrl, isValidToolVersion } from "../../../src/common/utils/version";

describe("tool version helpers", () => {
    it.each(["1.0.0", "2.3.4-beta.1", "1.0.0+build.5", "10.20.30-rc.1+build.9"])("accepts semantic version %s", (version) => {
        expect(isValidToolVersion(version)).toBe(true);
    });

    it.each(["", "1.0", "v1.0.0", "01.2.3", "../1.0.0", "1.0.0/../../other", "1.0.0 beta"])("rejects unsafe or malformed version %s", (version) => {
        expect(isValidToolVersion(version)).toBe(false);
    });

    it("builds a GitHub release download URL for an older version", () => {
        const currentUrl = "https://github.com/PowerPlatformToolBox/pptb-web/releases/download/my-tool-1.0.4/my-tool-1.0.4.tar.gz";

        expect(buildVersionedDownloadUrl(currentUrl, "1.0.4", "1.0.2")).toBe("https://github.com/PowerPlatformToolBox/pptb-web/releases/download/my-tool-1.0.2/my-tool-1.0.2.tar.gz");
    });

    it("builds an Azure Blob package URL for an older version", () => {
        const currentUrl = "https://storage.example/tools/packages/my-tool-1.0.4/my-tool-1.0.4.tar.gz";

        expect(buildVersionedDownloadUrl(currentUrl, "1.0.4", "1.0.0")).toBe("https://storage.example/tools/packages/my-tool-1.0.0/my-tool-1.0.0.tar.gz");
    });

    it("does not rewrite version-like text in a signed query string", () => {
        const currentUrl = "https://storage.example/tools/packages/my-tool-1.0.4/my-tool-1.0.4.tar.gz?sv=1.0.4&sig=abc1.0.4";

        expect(buildVersionedDownloadUrl(currentUrl, "1.0.4", "1.0.2")).toBe("https://storage.example/tools/packages/my-tool-1.0.2/my-tool-1.0.2.tar.gz?sv=1.0.4&sig=abc1.0.4");
    });

    it("preserves the current URL when the requested version is current", () => {
        const currentUrl = "https://storage.example/tools/packages/my-tool-1.0.4/my-tool-1.0.4.tar.gz";

        expect(buildVersionedDownloadUrl(currentUrl, "1.0.4", "1.0.4")).toBe(currentUrl);
    });

    it("returns undefined when the version is not present in the current URL", () => {
        const currentUrl = "https://storage.example/tools/packages/latest/my-tool.tar.gz";

        expect(buildVersionedDownloadUrl(currentUrl, "1.0.4", "1.0.2")).toBeUndefined();
    });

    it("returns undefined for an invalid target version", () => {
        const currentUrl = "https://storage.example/tools/packages/my-tool-1.0.4/my-tool-1.0.4.tar.gz";

        expect(buildVersionedDownloadUrl(currentUrl, "1.0.4", "../1.0.2")).toBeUndefined();
    });
});
