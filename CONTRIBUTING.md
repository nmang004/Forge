# Contributing to Forge

Thank you for your interest in contributing to Forge! This guide covers the development setup and contribution workflow.

## Getting Started

### Prerequisites

- **Node.js 20.9+** (runtime and build)
- **npm 10+** (package management)
- **[Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/)** for Worker deployment
- A **Cloudflare account** (free tier works)
- A **Vercel account** (for Blob storage)

### Repository Structure

Forge is a Turborepo monorepo with three packages:

```
Forge/
├── packages/
│   ├── engine/       # Shared TypeScript library (classification, templates, validation)
│   ├── web/          # Next.js 16 frontend + API routes
│   └── worker/       # Cloudflare Worker (HTMLRewriter extraction)
├── docs/             # Architecture spec, technical design, diagrams
├── turbo.json        # Turborepo task configuration
└── package.json      # Root workspace config
```

### Cloning and Setup

```bash
git clone https://github.com/nmang004/Forge.git
cd Forge
npm install
```

### Environment

```bash
cp .env.example packages/web/.env.local
# Fill in the required values (see README for details)
```

## Building

```bash
# Build all packages
npx turbo build

# Build a specific package
npx turbo build --filter=@forge/engine

# Clean and rebuild
npx turbo build --force
```

## Development

```bash
# Run all packages in dev mode
npx turbo dev

# Run only the web app (localhost:3000)
npx turbo dev --filter=@forge/web

# Run only the worker (localhost:8787)
npx turbo dev --filter=@forge/worker
```

## Testing

```bash
# Run all tests (412 tests across 3 packages)
npx turbo test

# Run tests for a specific package
npx turbo test --filter=@forge/engine

# Run with watch mode during development
cd packages/engine && npx vitest

# Type checking
npx turbo typecheck
```

Tests use **Vitest**. Place test files alongside source code in `__tests__/` directories.

## Code Style

### TypeScript

- **Strict mode** across all packages — zero `any` types
- **Explicit return types** on exported functions
- **Null checks** via the type system, not runtime assertions

### Conventions

- **`getField()`** for confidence-gated field access in templates
- **`stripNulls()`** to clean JSON-LD output — never leave null fields
- **`formatPhoneE164()`** for all telephone formatting
- **`makeField(value, source)`** in Worker handlers for ExtractedField creation
- **Package-private by default** — only export what consumers need from `index.ts`

### Naming

- Template functions: `build<Type>Schema()` (e.g., `buildOrganizationSchema`)
- Worker handlers: `<Name>Handler` class (e.g., `MetaTagHandler`)
- Assembly rules: `assemble<Vertical>Page()` (e.g., `assembleHomeServicesPage`)
- Test files: `<module>.test.ts` in `__tests__/` directories

## Commit Guidelines

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(engine): add BlogPosting schema template
fix(worker): handle missing og:image gracefully
docs: update schema types table in README
test(engine): add phone formatter edge cases
chore: bump vitest to 3.1.0
```

### Rules

1. **Add specific files by name** — never use `git add -A` or `git add .`
2. **Write meaningful messages** — focus on "why" not "what"
3. **One logical change per commit** — don't mix features with refactors
4. **Scope by package** — use `(engine)`, `(web)`, or `(worker)` prefixes

## Branch Strategy

| Branch | Purpose |
|--------|---------|
| `main` | Stable releases |
| `feat/<name>` | Feature branches (branch from `main`) |
| `fix/<name>` | Bug fix branches |

### Workflow

1. Fork the repository
2. Branch from `main`: `git checkout -b feat/my-feature`
3. Make changes, commit with conventional commit messages
4. Ensure all tests pass: `npx turbo test`
5. Ensure typecheck passes: `npx turbo typecheck`
6. Push and open a PR against `main`

## Reporting Issues

- **Bug reports:** Open a [GitHub Issue](https://github.com/nmang004/Forge/issues/new) with steps to reproduce
- **Feature requests:** Open a [GitHub Issue](https://github.com/nmang004/Forge/issues/new) describing the use case

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
