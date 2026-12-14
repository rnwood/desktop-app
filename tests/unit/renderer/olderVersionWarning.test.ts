import { resolveOlderVersionIssuesUrl } from "../../../src/renderer/modules/olderVersionWarning";

describe("older version warning", () => {
    it("uses the tool's GitHub issues page when the repository is valid", () => {
        expect(resolveOlderVersionIssuesUrl("https://github.com/contoso/contoso-tool")).toBe("https://github.com/contoso/contoso-tool/issues");
    });

    it.each([undefined, "", "not-a-url", "https://example.com/contoso/tool"])("falls back to the desktop app bug form for %p", (repository) => {
        expect(resolveOlderVersionIssuesUrl(repository)).toBe("https://github.com/PowerPlatformToolBox/desktop-app/issues/new?template=issue-form-bug.yml");
    });
});
