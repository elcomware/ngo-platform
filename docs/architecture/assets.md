# Asset provenance and replacement

The Common Ground identity and content are fictional demonstration material. No real organisation, beneficiary, donor, partner endorsement or measured impact is represented.

| Asset | Origin | Replacement |
| --- | --- | --- |
| `public/images/community-hero.webp` | AI-generated for this project on 4 December 2026: an illustrative scene of diverse adult neighbours tending a community garden. Converted from the generated PNG to WebP without altering the scene. | Upload an organisation-owned image to Media and select it in the hero block. |
| `public/images/community-learning.webp` | AI-generated for this project on 4 December 2026: an illustrative intergenerational learning table in a community library. Converted to WebP. | Select a cleared organisation image in the image-and-text block or story. |
| `public/brand/field-mark.svg` and `field-lines.svg` | Original vector paths created for this project. No scripts, third-party logos or external references. | Upload the public organisation logo or replace the source artwork when defining a new product identity. |
| Card line illustrations | Original SVG path compositions in `src/components/content-cards.tsx`. | Uploaded content images take precedence; the fallback artwork inherits configured colours. |
| Admin mark | Original SVG paths in `src/admin/Workspace.tsx`. | Source-level platform identity; the dashboard organisation name comes from settings. |
| `public/resources/community-activity-worksheet.pdf` | Original one-page worksheet written and rendered for the fictional demonstration. | Upload an approved public PDF and choose it in Resources. |
| Interface icons | Lucide React package; its licence and attribution remain in the dependency distribution. | Select from the supported block icon choices. New icon options require a source change. |
| Fraunces and DM Sans | Self-hosted Fontsource packages; font licence files accompany their installed distributions. | Choose editorial or sans typography in Branding. Adding a new font requires a reviewed source change and licence check. |

Seeded generated images have `sourceType: generated`, explanatory credit, caption and provenance in Media. The site labels the organisation as fictional. Sample partner labels never use real partner logos. Do not reuse sample stories or statistics as claims about a client. Turn off demo mode only after replacing and reviewing all demonstration content.

The Media collection is for public website files. Private donor, volunteer, personnel and grant attachments must use a separate future private-storage boundary; placing a file in this collection makes it publicly accessible.
