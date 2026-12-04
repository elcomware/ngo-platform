# CMS lane task

Read AGENTS.md and contracts.md. Implement real Payload CMS collections/globals/block schemas and fine-grained access in the files owned by this lane. Required features: authentication, role grants, protected owner, draft publishing, publication permission hook, public media only, audit events, strict input validators, good admin grouping/descriptions. Do not scaffold fake donor/HR data models. Tests must meaningfully exercise permission policy and escalation rejection. Root will run database integration checks too.

Use pure permission helpers for unit testing plus request-bound asynchronous grant resolution. No trust in client-supplied role population. Root creates bootstrap with overrideAccess:true; prevent public first-user endpoint takeover by denying user create without existing owner and confirm Payload bypass behaviour in integration. Hooks must not recurse through audit-log. Allow authorised owner seeding through context flag only from Local API; public data cannot set request context.

Deliver exports collections, globals, contentBlocks from src/cms/index.ts. Write docs/engineering/cms-report.md when finished, including exact APIs/contracts and test results. No git commits/pushes; root coordinates shared files and release. No subagents.

