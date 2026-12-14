# Installing a specific tool version from the registry

![The Version picker and version-aware Install button in the tool detail view](install-specific-version.png)

The marketplace install flow can install a release other than the current registry
release. This is useful for pinning a known-good version or rolling back after a
regression, without leaving the built-in marketplace or a private marketplace.

## User experience

1. Open a tool in **Marketplace** before it is installed.
2. A **Version** picker appears next to **Install**.
3. Pick a listed release, or choose **Other version…** and enter a semantic version
   such as `1.2.3`.
4. Select **Install**. The button reflects the chosen release (for example
   `Install v1.2.3`).

![Older version warning](install-specific-version-warning.png)

If the selected release is older than the current registry release, a warning
explains the risk of outdated versions (including security vulnerabilities fixed
in newer releases) and links to the tool's issue tracker so users can report a
bug that caused them to switch back.

Only registry installs support version pinning. Quick install from a marketplace
card and automatic updates continue to install the current registry release.

## Where versions come from

The list is assembled from a canonical release history, de-duplicated and sorted
newest first:

1. **Built-in marketplace:** the desktop app reads the retained `tool_releases`
   history from Supabase. Both the Supabase path and the Azure Blob fallback are
   expected to expose the same retained releases. The Azure `registry.json` is
   pruned to the same retention policy.
2. **Private marketplaces:** releases are entries with the same tool `id`. The
   newest version is shown as the current marketplace release; the others are
   selectable during installation. No additional registry fields are required.
3. **npm metadata** is only a fallback when the canonical release history is
   unavailable or unreadable. The registry tool's `packagename` is queried against
   the existing npm registry endpoint, limited to versions no newer than the
   current registry release.

If no source lists an older release (for example a private package or an offline
network), **Other version…** can still be used when the marketplace publishes
versioned download URLs.

## Release history limitations

- Supabase currently retains **ten releases per tool**: the current release plus
  the nine most recently published others. The Azure fallback manifest is pruned to
  the same policy.
- Historical versions are **not backfilled**. Only releases that are present in the
  retained history from this point forward appear in the picker. Versions that
  predate the release-history source, or were already pruned, will not reappear.
- If the app cannot read `tool_releases` with its anonymous credentials, it falls
  back to npm discovery. That fallback may show a different list from the Azure
  fallback, so the Supabase project must expose the required read-only release
  fields (or a view) to the app.
- A version that is no longer listed can still be installed manually if its
  download URL can be derived and the package is still hosted.

## How the download URL is resolved

For a release published as its own registry entry, the app uses that entry's own
`downloadUrl`.

For any other version, the app replaces the current version in the current release
download URL. This works with the layouts used by the built-in marketplace and
GitHub Releases:

```text
https://storage.example/tools/packages/my-tool-1.0.4/my-tool-1.0.4.tar.gz
                                        ↓ 1.0.2
https://storage.example/tools/packages/my-tool-1.0.2/my-tool-1.0.2.tar.gz
```

If the current URL does not contain the current version (for example a `latest`
alias), a version cannot be derived and the install is rejected with a clear error.
A marketplace source can publish that release as its own registry entry instead.

## Registry entries

Private marketplaces and the Azure Blob fallback registry can list releases without
changing the registry schema: repeat the existing tool entry, using the same `id`
and a different `version`/`downloadUrl`.

```json
{
    "tools": [
        {
            "id": "my-tool",
            "name": "My Tool",
            "description": "Example tool hosted in Azure Blob",
            "version": "2.0.0",
            "downloadUrl": "https://storage.example/packages/my-tool-2.0.0/my-tool-2.0.0.tar.gz"
        },
        {
            "id": "my-tool",
            "name": "My Tool",
            "description": "Example tool hosted in Azure Blob",
            "version": "1.1.0",
            "downloadUrl": "https://storage.example/packages/my-tool-1.1.0/my-tool-1.1.0.tar.gz",
            "publishedAt": "2025-11-01T00:00:00Z"
        },
        {
            "id": "my-tool",
            "name": "My Tool",
            "description": "Example tool hosted in Azure Blob",
            "version": "1.0.0",
            "downloadUrl": "https://storage.example/packages/my-tool-1.0.0/my-tool-1.0.0.tar.gz",
            "size": 42000,
            "minAPI": "1.2.0"
        }
    ]
}
```

Each entry supports the existing fields `version`, `downloadUrl`, `publishedAt`,
`checksum`, `size` and `minAPI`. Relative `downloadUrl` values are resolved against
the registry source URL (or the configured Azure Blob base URL), the same way as the
current release URL. The newest semantic version becomes the current marketplace
release.

## Safety checks

- Versions must be valid semantic versions. Values containing path separators or URL
  syntax are rejected before they can influence a download URL.
- The downloaded package's `package.json` must report exactly the requested version.
  A registry or CDN that redirects to the latest package is rejected instead of
  silently installing a different release.
- Installation still uses the existing staging, backup and rollback flow, so a failed
  download or extraction leaves the previous installation intact.
