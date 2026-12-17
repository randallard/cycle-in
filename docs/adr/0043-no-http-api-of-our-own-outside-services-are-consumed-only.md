# ADR-0043: No HTTP API of our own; outside services are only consumed
- Status: Accepted
- Date: 2026-12-16
- Deciders: Ryan

## Context
[ADR-1019](1019-http-apis-lint-against-a-vendored-api-standards-ruleset.md) asks every project whether it
exposes or consumes an HTTP API. Until Epic M (2026-12-13), cycle-in did neither. Now it calls two kinds of
outside service from the browser:
- **Openverse's search API** (`src/shell/openverse.ts`), anonymously, so no key sits in the public site.
- **Any image link a person pastes** (`src/shell/images.ts`), fetched with no credentials and no referrer.

Both are other people's interfaces. The 2026-12-16 compliance review flagged that no ADR recorded this.

## Decision
cycle-in **serves no HTTP API**, so there's no `openapi.yaml`, and CI's `api-lint` job skips itself. The outside
services are **consumed only**. Their responses are untrusted input: the core parses them
(`src/core/photosearch.ts`), the shell turns every failure into words for the person, and nothing is sent
with credentials.

## Consequences
- If we keep a copy of Openverse's specification for reference, it goes in `openapi/vendor/`, outside what
  `api-lint` reads (project-conventions, "HTTP APIs").
- **Promotion condition:** if cycle-in ever serves an API (a sync server, say), the contract comes first, under
  ADR-1019.
