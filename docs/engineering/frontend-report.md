# Phase 0 public website implementation

## Public experience

The public App Router group in `src/app/(frontend)` contains the website shell, home, configurable pages, collection listings and detail routes. About, contact, privacy and accessibility take their titles and content from published CMS pages at their respective slugs. Lists accept shareable `q` and `category` URL parameters. Empty collections and empty searches have distinct messages. Disabled modules disappear from navigation and related feeds, and direct requests for their listings and details return the missing-page view.

The home hero pairs a photo with an editorial heading and CMS-controlled actions. Local Fraunces and DM Sans provide the typefaces. Branding tokens control the palette, typeface, corner treatment, section spacing, content width and header layout. The header, footer, identity and contact details use organisation and navigation settings. A configured donation URL can appear as an external link. The footer labels the fictional demonstration, and example statistics and partner lists receive a local disclosure.

The public renderer supports all ten CMS blocks, including all three hero variants, two feature-grid layouts, either image position, both call-to-action tones and all three contact form purposes. Editors can publish a document download, an external partner website or an event date and location on the relevant detail page. Lexical content renders semantic elements, basic inline formatting, lists, quotations, images and validated links. Unknown rich-text nodes retain their readable children where possible.

The contact, volunteer and newsletter-interest forms post to the shared enquiry endpoint with consent and a honeypot. Native fields handle basic validation. The form retains input on a failed request and distinguishes a rate limit from a server or network failure. The success message acknowledges receipt of an enquiry or request.

The public layout provides a skip link, disclosure-based mobile navigation with keyboard and Escape handling, reduced-motion styles, visible focus, an authenticated draft-mode exit link, page-specific metadata and a configurable empty-home fallback. It includes missing, loading and retry states.

## Assets

`public/brand/field-mark.svg` and `public/brand/field-lines.svg` are original project vector artwork. The three card line illustrations in `src/components/content-cards.tsx` are also original. They supply a deliberate visual treatment when content has no uploaded image. Interface icons come from the installed Lucide React package. The hero prefers its configured CMS image. The seeded generated garden photo can also appear as a fallback on a demonstration home page. The root integration lane manages that image and its provenance.

## Verification

- Strict TypeScript passed for the public components and routes against a disposable implementation of the documented DTOs. Command in the isolated check directory: `node node_modules/typescript/bin/tsc --project tsconfig.frontend.json --noEmit --incremental false`.
- A disposable Next.js copy using synthetic records ran in headless Chromium 158. The fixture harness command was `node ui-check.mjs`. At 1440 × 960, the homepage displayed its configured heading and loaded the 1536-pixel-wide garden image. The keyboard skip link focused the main content, and the FAQ disclosure opened.
- At 320 × 750, the document had no horizontal overflow. Enter expanded the mobile navigation, and Escape closed it and returned focus to the toggle. The same session exercised query-string filtering, a one-result detail link, a zero-result search, an empty event listing and a missing CMS page.
- Mocked HTTP 429 and HTTP 200 responses exercised the form's rate-limit message, retained inputs and success acknowledgement. The fixture run reported no browser page errors. Server persistence, permissions and rate-limit enforcement belong to the integration checks.
- The frontend files passed Prettier's check using `--no-semi --single-quote --trailing-comma all`. The two original external SVG assets use no script or external references.
- The public browser fixture used the real CSS, fonts, runtime theme resolver, photo and components, with synthetic data. It was separate from the production checkout. Integrated PostgreSQL/Payload publishing, preview authorisation, production build and managed preview inspection are covered by the root lane. This lane did not run a screen reader, cross-browser suite, 200% zoom or live dark-mode switching. The optional donation footer link received the scoped typecheck after the fixture run.
