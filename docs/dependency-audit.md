# Dependency audit

Checked on 2026-12-28 with `npm audit`, on the committed lockfiles.

| Application | Production dependencies | All dependencies     |
| ----------- | ----------------------- | -------------------- |
| Frontend    | 0                       | 0                    |
| Backend     | 0                       | 19 moderate, no high |

The production columns come from `npm audit --omit=dev`.

## Fixed

The backend had 4 high entries, caused by two packages of the Prisma CLI. `overrides` in `backend/package.json` install patched versions within the same major version:

| Package  | Before | Now    | Advisory                                                                                            |
| -------- | ------ | ------ | --------------------------------------------------------------------------------------------------- |
| `effect` | 3.20.0 | 3.22.6 | [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw), ReDoS                     |
| `mysql2` | 3.24.4 | 3.27.0 | [GHSA-f763-mv98-7rv9](https://github.com/advisories/GHSA-f763-mv98-7rv9), SQL injection in one mode |
| `glob`   | 13.0.6 | 13.0.7 | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4), traversal after a timeout |

Prisma 7.10.1 pins the older versions, so these overrides must be removed or checked again when Prisma is upgraded. Client generation, migrations, the seed and all tests were run with them.

## Remaining

All 19 entries are development tools. Two packages cause them, and the other 17 are Jest and Nest CLI packages that depend on those two.

| Package     | Installed      | Used by                             | Advisories                                                                                                                                         | Fixed in |
| ----------- | -------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `glob`      | 13.0.7, 10.5.0 | `@nestjs/cli`, Jest, `test-exclude` | [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c), [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) | 14.0.6   |
| `minimatch` | 10.2.6, 9.0.9  | `glob`, `test-exclude`              | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | 11.0.8   |

**Impact.** The advisories describe slow or wrong matching of untrusted patterns. Here every pattern comes from this repository, and the tools run only on development machines, in CI and in the build stage of the Docker image. None of them receive data from a request.

**Why they stay.** The fixes exist only in new major versions, and `minimatch` 11 removes parts of its API. The tools do not declare support for those versions. `npm audit` suggests NestJS CLI 12, which this project does not use, and Jest 30.4.2, an older version that still leaves 15 entries. `npm audit fix --force` is not used.

**When to check again.** After any release of Jest 30 or NestJS CLI 11.

## Production images

| Image     | Prisma CLI | Development tools | Role                                        |
| --------- | ---------- | ----------------- | ------------------------------------------- |
| `api`     | No         | No                | Serves requests                             |
| `web`     | No         | No                | nginx with static files, no Node.js         |
| `migrate` | Yes        | No                | Applies migrations and the seed, then exits |

`npm ci --omit=dev` alone would keep the Prisma CLI, because `@prisma/client` lists it as an optional peer dependency. The `api` image therefore also omits optional and peer packages.
