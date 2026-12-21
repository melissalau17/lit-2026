# Session 16 — OAuth, JWT and Secure Application

This is an incremental exercise kit for the **existing** Session 15 `portfolio-service` and Session 14 `market-data-service` projects. It is not a new standalone Quarkus project.

| Exercise | Goal | Files / changes |
| --- | --- | --- |
| 16.1 | JWT authentication | User entity, roles, registration, login, bcrypt password checks, lockout, 15-minute JWTs, /api/me, path policies and local RSA keys |
| 16.2 | Role-based and ownership checks | Trading endpoints, portfolio seed, audit records, admin bootstrap, user-role management, regression test |
| 16.3 | OAuth 2.0 client credentials | Keycloak Dev Services for market-data-service, OIDC bearer verification, portfolio-service OIDC client and automatic bearer filter |

## Prerequisites

- Your original projects must already compile and run from Sessions 13–15.
- Java and the Maven wrapper (`./mvnw`), Python 3, OpenSSL, Git and Docker Desktop.
- Ports: portfolio-service **8081**, market-data-service **8082**, Keycloak **8180**.
- For local tests, the course uses its disposable MySQL Dev Services database. Do not apply these dev configurations to production or a real trading account.
- The existing Session 13 seed configuration must load `src/main/resources/data.sql` in dev and test mode. Preserve the original Holding rows, sequence update, GraphQL and REST-client config.

The installer adds direct Maven dependencies without changing the Quarkus BOM/version, preserves existing files, appends missing configuration and seed entries, and patches only the needed annotations. It stops if a new Java file already exists with different content or a property conflicts. If that happens, compare the existing file with the supplied example instead of deleting your existing work.

The three exercise subfolders contain source files. The two files in 16.3 are full reference examples; the installer edits the existing classes only to add their imports and annotations.

## Before starting

Download and extract `session16.zip` into Downloads. From your existing project in a terminal:

```bash
cd /path/to/portfolio-service
git status
docker info
python3 --version
java -version
```

Commit or back up your existing work before applying changes. The commands below assume the extracted folder is `~/Downloads/session16`. If your folder differs, update that path. The project path is always your own existing repository, not the extracted folder.

## 16.1 — JWT authentication

From your existing portfolio-service project:

```bash
python3 ~/Downloads/session16/install.py 16.1 --portfolio "$PWD" --dry-run
python3 ~/Downloads/session16/install.py 16.1 --portfolio "$PWD"
./mvnw quarkus:dev
```

Leave the dev server running. In a second Terminal:

```bash
python3 ~/Downloads/session16/verify.py 16.1
```

The verifier makes real requests against localhost, does not print a bearer token, and checks:

| Scenario | Expected HTTP |
| --- | ---: |
| Register trader1 (fresh database) | 201 |
| Duplicate registration | 409 |
| Weak password | 400 (WEAK_PASSWORD) |
| Login with valid credentials | 200 |
| GET /api/me without JWT | 401 |
| GET /api/me with JWT | 200 |
| Invalid bearer token | 401 |
| Five wrong passwords | 401 each |
| Correct password during lockout | 401 |

The lockout check deliberately registers a **separate disposable account** so that trader1 stays available for Exercise 16.2. On reruns, existing trader1 may return 409. The installer generates a local RSA key pair only if both keys are absent, adds PEM filenames to .gitignore, and refuses if it detects a tracked key. Never stage private signing keys.

You can also test individual calls with curl, using the course's example local-only credentials:

```bash
curl -i http://localhost:8081/api/me

TOKEN=$(curl -fsS -X POST http://localhost:8081/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"trader1","password":"S3cure!pass"}' \
  | python3 -c 'import sys,json; print(json.load(sys.stdin)["accessToken"])')

curl -i -H "Authorization: Bearer $TOKEN" http://localhost:8081/api/me
unset TOKEN
```

A 200 response from /api/me demonstrates that the JWT is actually verified by the application. The JWT payload is signed, not encrypted; never put secret information in it.

## 16.2 — Trading endpoints and role-based access

Stop portfolio-service with Ctrl+C. In its project directory:

```bash
python3 ~/Downloads/session16/install.py 16.2 --portfolio "$PWD"
./mvnw test
./mvnw quarkus:dev
```

Run the next command in another Terminal while portfolio-service is running, using a fresh disposable database with 50 AAPL shares in the growth portfolio:

```bash
python3 ~/Downloads/session16/verify.py 16.2
```

Expected results:

- trader1 reads portfolio 1: 200.
- Anonymous request: 401.
- Another trader accesses trader1's portfolio: 403.
- trader1 accesses risk metrics or user management: 403.
- Admin creates risk1 with RISK_OFFICER: 201 (409 if risk1 already exists).
- risk1 reads risk metrics: 200 and is denied trade execution (403).
- trader1 executes the course's **simulated** BUY order: 200; growth AAPL shares increase from 50 to 60.

The verifier intentionally does not execute the BUY if the initial quantity is not 50. For example, a previous run may have already changed the holdings. Do not repeat BUY blindly. Recreate only your disposable course dev database if necessary. The QuarkusTest suite checks the three course cases (200, 403, 401), and the installer annotates the three older test classes if present. Tests using @TestSecurity simulate an authenticated identity; they do not prove JWT signature verification. The real-login checks in 16.1 complement them.

In case of admin startup issues, export a strong password before starting in dev mode, and use the same environment variable for the verifier. The supplied default is the course's dev-only example; do not use it outside the local exercise.

## 16.3 — OAuth 2.0 client credentials

Stop any already-running instances of both services. From portfolio-service, assuming market-data-service is its sibling:

```bash
python3 ~/Downloads/session16/install.py 16.3 \
  --portfolio "$PWD" \
  --market ../market-data-service
```

If market-data-service is elsewhere, supply its actual absolute path. Start the **market-data-service first**, in one Terminal:

```bash
cd /path/to/market-data-service
./mvnw quarkus:dev
```

Wait for the application on port 8082 and the Keycloak Dev Services container on port 8180. Open http://localhost:8082/q/dev-ui and look for the Keycloak Dev Services extension. Verify the realm `quarkus` and the course client `quarkus-app`.

In a second Terminal:

```bash
cd /path/to/portfolio-service
./mvnw quarkus:dev
```

In a third Terminal:

```bash
python3 ~/Downloads/session16/verify.py 16.3
```

Expected results:

| Scenario | HTTP |
| --- | ---: |
| Unauthenticated prices API | 401 |
| Keycloak client-credentials token grant | 200 |
| Prices API with Keycloak service token | 200 |
| Prices API with portfolio-service JWT | 401 |
| Unauthenticated portfolio valuation | 401 |
| Portfolio valuation with user JWT and internal service token | 200 |

There are **two different tokens**:

1. User token: issued by portfolio-service and validated with SmallRye JWT when accessing the portfolio API.
2. Service token: issued by Keycloak and attached to MarketDataClient requests by the OIDC client filter. Market-data-service verifies that token using OIDC.

Do not install the incoming `quarkus-oidc` authentication extension in portfolio-service alongside SmallRye JWT. The OIDC **client** and REST-client filter can coexist there. Run Exercise 16.3 in dev mode, not the old production Compose setup. OIDC client credentials default to the course's local Keycloak example only in dev; production credentials must be supplied by environment. In test mode the OIDC client is disabled to keep the existing mocked REST-client test independent of Keycloak.

## Troubleshooting

| Symptom | First check |
| --- | --- |
| Cannot reach port 8081 or 8082 | Start the correct dev server; check its startup log and port |
| MySQL / Keycloak container failure | Docker Desktop must be running; run `docker info` |
| SQL says Portfolio table/seed missing | Confirm ORM schema is recreated in disposable dev/test and data.sql is actually loaded |
| 401 after restarting | Register/login again; dev reload can recreate database; tokens expire after 15 minutes |
| 403 with a signed token | Verify role and portfolio ownership, not token format |
| 401 / 500 during service-to-service call | Start market-data-service/Keycloak first and verify the token endpoint |
| Installer reports conflict | Review the specific file/property; share its contents for a targeted merge |
| Maven compilation error | Share the first actual compiler error and Quarkus version, not only BUILD FAILURE |

## Validation and limitations

The kit reuses the lesson's class names and API contracts, and strengthens the example's login logic by checking accountEnabled and resetting expired lockouts. All provided Java files were syntax-checked; the installer was tested on a disposable Maven-project fixture, including local RSA key generation and repeated dry runs. A full Quarkus dependency-aware build and live MySQL/Keycloak HTTP test could not be run in the preparation environment. Run the provided commands on your own projects for real evidence.

This is an educational example, not production-ready trading security. The original holding and valuation endpoints use the course's authenticated path policy; the detailed ownership checks are on the new trading endpoints. The trade configuration is in memory and resets on restart, and user tokens retain their claims until expiration. A real service needs transaction-safe concurrency and audit handling, authorization on every object-level endpoint, credential/rate-limit controls, TLS, token audience and revocation controls, and secure production configuration. No real trades or investment operations are performed.

## Commit after verification

Review `git status` and `git diff` inside each repository. Stage only intended Java, configuration, SQL, test and Maven changes. Never stage JWT keys, locally generated files, credentials or live tokens.

## References

- Quarkus JWT RBAC: https://quarkus.io/guides/security-jwt/
- Quarkus JWT signing: https://quarkus.io/guides/security-jwt-build/
- Quarkus OIDC client and filters: https://quarkus.io/guides/security-openid-connect-client-reference/
- Quarkus OIDC bearer authentication: https://quarkus.io/guides/security-oidc-bearer-token-authentication-concept/
