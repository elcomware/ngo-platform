# Phase 0 integration contracts

These are shared contracts for independent implementation lanes. Prefer generated Payload types once integration generates them; frontend DTOs deliberately expose only public fields.

## Ownership

- CMS lane: src/cms/**, src/platform/permissions.ts, tests/unit/access.test.ts. Export collections, globals, contentBlocks from src/cms/index.ts. Do not modify root config or frontend.
- Frontend lane: src/components/**, src/app/(frontend)/**, public/brand/**, public/images/**. Consume the public data contract below. Do not modify CMS, root config, package manifest or src/lib/site.ts.
- Docs/ops lane: docs/roadmap/**, docs/guides/**, docs/architecture/**, .github/**, Dockerfile, compose.yaml, .dockerignore. Root owns the other plan/status files and package manifest.
- Root: package/config/routes outside frontend, src/platform/theme.ts and links.ts, src/lib/site.ts, scripts, seed, migrations, integration/e2e, media generation integration, release.

## CMS

Collections: users, roles, media, pages, programmes, stories, events, resources, team, partners, enquiries, audit-log.
Globals: organisation, branding, navigation, platform-settings.
All published content has title, slug, summary, image (media relationship), body (Lexical rich text), _status (draft/published). Events add startsAt, endsAt, location. Resources add document (media relationship), resourceType. Programmes add category. Team uses title as person's display name and roleTitle. Partners use title as organisation name and website.
Pages have title, slug, summary, layout (blocks), seo {title,description,image}. Draft versions and published-only reads required. Media fields: alt, caption, credit, sourceType (original/generated/licensed), sourceReference, mimeType; only safe website MIME types and explicit size limits. SVG upload is excluded; tracked trusted SVG assets live in public/brand.
Users: name, email/password (Payload auth), owner boolean (protected), roles relationship many. First owner through bootstrap script only with overrideAccess:true. Additional owner creation only existing owner. Prevent deleting/demoting the final owner; prevent changing own grants. Roles: name, slug, permissions hasMany select of explicit permission strings. Resolve stored grants each request. Auth access on enquiries and audit-log. Audit events contain action, collection, documentId, actor, timestamp, no copied private values.
Organisation: name, shortName, tagline, mission, contactEmail, phone, address, logo (media), footerText, donationUrl, demoMode true by default.
Branding: preset forest/ocean/earth; primaryColor/accentColor/backgroundColor/textColor optional hex; headingFont editorial/sans; radius square/soft/round; density comfortable/compact; contentWidth standard/wide; headerLayout split/centered; colorMode light/dark. Root resolves these fields to CSS variables with safe defaults. Use validation helpers from src/platform/theme.ts when available, otherwise create local hex validators and tell root.
Navigation: headerLinks [{label,href}], footerLinks [{label,href}], primaryLabel, primaryHref. Validate all hrefs with src/platform/links.ts safeHref (no javascript/data URLs).
Platform-settings: enabledModules hasMany select programmes/stories/events/resources/team. Planned operational modules are described in the registry/docs, never enabled as working features.

## Blocks (layout)

- hero: eyebrow, heading, body (plain textarea), image, variant split/banner/minimal, primaryLabel/primaryHref, secondaryLabel/secondaryHref.
- richText: heading, content (Lexical).
- featureGrid: eyebrow, heading, body, columns (two/three), items [{title,description,icon,href}]. icon is allowlisted: heart/book/leaf/users/hand/sparkles.
- imageText: eyebrow, heading, body, image, imagePosition left/right, linkLabel/linkHref.
- stats: heading, items [{value,label,context}].
- callToAction: heading, body, linkLabel/linkHref, tone primary/soft.
- faq: heading, items [{question,answer}].
- logoCloud: heading, items [{name,logo,href}].
- contentFeed: eyebrow, heading, collection programmes/stories/events/resources, limit 3/6.
- contactForm: heading, body, kind contact/volunteer/newsletter.

## Public data interface (root implements src/lib/site.ts)

export async function getSite(): Promise<SiteContext>;
export async function getPage(slug:string): Promise<PageRecord|null>;
export async function getContent(collection:PublicCollection,slug?:string): Promise<ContentRecord[]>;

Types exported from src/lib/site.ts: PublicCollection = 'programmes'|'stories'|'events'|'resources'|'team'|'partners'; MediaRecord {id?:number;url:string;alt?:string;width?:number;height?:number;}; ContentRecord {id:number;title:string;slug:string;summary?:string;body?:any;image?:MediaRecord|null;startsAt?:string;endsAt?:string;location?:string;category?:string;document?:MediaRecord|null;resourceType?:string;roleTitle?:string;website?:string;}; PageRecord {id:number;title:string;slug:string;summary?:string;layout:any[];seo?:{title?:string;description?:string;image?:MediaRecord|null}};
SiteContext {organisation:{name:string;shortName?:string;tagline:string;mission:string;contactEmail:string;phone?:string;address?:string;logo?:MediaRecord|null;footerText?:string;donationUrl?:string;demoMode:boolean},branding:ThemeSettings,navigation:{headerLinks:{label:string;href:string}[];footerLinks:{label:string;href:string}[];primaryLabel:string;primaryHref:string},enabledModules:string[]};

Use src/platform/theme.ts exports resolveTheme(settings), themeStyle(settings), ThemeSettings. themeStyle returns React-compatible CSS custom properties. Public content block implementation may use a narrow local Block type rather than any. Fonts are local @fontsource/dm-sans and @fontsource/fraunces. Icons lucide-react. Generated photos will be written under public/images; fallback to original vector artwork until present. Demo identity Common Ground. User must see clearly that example impact/partners are demo content.

## Forms

POST /api/contact accepts JSON {name,email,message,kind,consent,website}. website is honeypot. kind contact/volunteer/newsletter. consent must true. Public writes to Payload enquiries directly must be denied; root endpoint validates sizes/email, origin and rate limits then uses internal creation. No email transmission in Phase 0.

