# Dependency decisions

The baseline pins Payload and its first-party packages together at 3.94.2, Next.js at 16.5.0, React at 19.3.1, TypeScript at 6.0.3, and Node at 24.22.3. The installed `@payloadcms/next` peer range includes Next >=16.4.5 <17. The lockfile is the installation authority.

The initial production dependency audit identified transitive advisories. Targeted overrides keep the CMS packages together while resolving these affected packages:

| Dependency | Pin | Reason |
| --- | --- | --- |
| DOMPurify | 3.5.1 | The upstream advisory identifies 3.5.0 as the first patched version for GHSA-hrxw-jjj6-2g2j. |
| Happy DOM | 21.0.4 | The upstream advisory identifies 21.0.4 as patched for GHSA-834v-8h66-3h79. This overrides the older version pulled by Lexical headless and test tooling. |
| esbuild under `@esbuild-kit/core-utils` | 0.25.12 | The upstream development-server advisory affects <=0.24.2; 0.25.0 and later are patched. This dependency enters via the database migration tooling. |

Sources checked 4 December 2026:

- https://github.com/advisories/GHSA-hrxw-jjj6-2g2j
- https://github.com/advisories/GHSA-834v-8h66-3h79
- https://github.com/evanw/esbuild/security/advisories/GHSA-67mh-4wv8-2f99

Overrides are compatibility obligations, not permanent substitutions for upstream upgrades. Review them when upgrading Payload/Lexical/Drizzle, remove each when the parent dependency resolves a patched version, and rerun migrations, rich-text publishing, unit tests, integration tests, the production build and the dependency audit. See STATUS for the observed results. An audit result is a point-in-time registry check, not proof that software has no vulnerabilities.
