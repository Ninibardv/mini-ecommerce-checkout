# Dependency audit

Recorded on 2026-12-28 from `npm audit`. The final stage must recheck each entry: dependency path, available fix and real production exposure.

- Frontend: 0 vulnerabilities.
- Backend: 23 affected packages (4 high, 19 moderate), caused by the four packages below. The rest are packages that depend on them.

| Package     | Severity | Installed      | Dependency path                     | Advisories                                                                                                                                         | In `--omit=dev` |
| ----------- | -------- | -------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `effect`    | High     | 3.20.0         | `prisma` > `@prisma/config`         | [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw) (ReDoS)                                                                   | Yes             |
| `mysql2`    | High     | 3.24.4         | `prisma`                            | [GHSA-f763-mv98-7rv9](https://github.com/advisories/GHSA-f763-mv98-7rv9) (SQL injection in one MySQL mode)                                         | Yes             |
| `glob`      | Moderate | 13.0.6, 10.5.0 | `@nestjs/cli`; `jest` and `ts-jest` | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4), [GHSA-qxr8-q827-836c](https://github.com/advisories/GHSA-qxr8-q827-836c) | No              |
| `minimatch` | Moderate | 10.2.6, 9.0.9  | `glob`; `test-exclude`              | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) | No              |

## Possible impact

- `effect` and `mysql2` come with the Prisma CLI. The API does not import the CLI and uses PostgreSQL, so requests from users should not reach this code. The CLI runs only for client generation and migrations, with input from this repository.
- `glob` and `minimatch` come with the Nest CLI and Jest. They run only on development machines and in CI, with patterns from this repository.
- This is a preliminary assessment. The final stage must confirm it against the production image.

## Notes

- npm only offers major upgrades (`prisma@8`, `@nestjs/cli@12`). They are not applied: `npm audit fix --force` is not allowed in this project.
- `prisma` is a development dependency here, but `--omit=dev` still reports it because `@prisma/client` declares it as a peer dependency.
- The application does not import the Prisma CLI at runtime. It is needed only to generate the client and run migrations.

## To do in the final stages

- Keep the Prisma CLI out of the production runtime image and run migrations from a separate image stage.
- Check whether patched versions within the current major versions, or npm `overrides`, resolve the entries.
