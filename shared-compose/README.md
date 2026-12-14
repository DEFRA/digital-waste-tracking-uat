# Shared compose stack

The full stack the waste movement services' integration tests run against: the
external API, backend, movement API, tracking ID backend, organisation backend
and client sync, plus Mongo, Floci (Cognito, SNS and SQS), a fake of CDP's
credentials API, LocalStack and ZAP.

It lives here so the service repos don't each keep a copy of it. A change to the
shared parts (another service's config, the Mongo seeding, the Floci user pool)
is made once, in this folder.

This is separate from this repo's own `compose.yml` and `docker/` folder, which
are for running the test suite itself.

## Using it from a service repo

A service repo's compose file includes this one, along with an override file
that changes its own service to build from the repo's code. Every other service
runs from its published image.

```yaml
# compose.yml
include:
  - path:
      - ${SHARED_COMPOSE:-https://github.com/DEFRA/digital-waste-tracking-uat.git#main:shared-compose/compose.yml}
      - compose.override-shared.yml
```

```yaml
# compose.override-shared.yml
services:
  dwt-client-sync:
    # A local name, so the build doesn't replace your pulled published image
    image: dwt-client-sync:local
    build:
      # Paths here resolve against the shared file's folder, so build from
      # where compose is run: the repo's root
      context: ${PWD}
      target: production
```

The override has to be in the `include` list, not under `services:` in the
including file: older Compose versions, such as v2.38 on GitHub's runners,
reject redefining an included service.

Anything else under the service's name (such as a new environment variable) is
merged over the shared definition, so config for the repo's own service can
change in the same PR as its code. If other repos need it too, add it to
`compose.yml` here as well.

Its PR workflow then calls the shared integration test job:

```yaml
integration-tests:
  name: Run Integration Tests
  uses: DEFRA/digital-waste-tracking-uat/.github/workflows/integration-tests.yml@main
  with:
    compose-file: compose.yml
    test-script: test:uat:client-sync # optional, defaults to the full suite
```

## Running it locally

`docker compose up` in the service repo works as usual. Compose fetches this file
from GitHub on each run, so it needs network access.

- To tweak the stack just for yourself, add a `compose.override.yml` to the
  service repo. Compose loads it automatically and it can override any service.
- To change this file, point `SHARED_COMPOSE` at your local checkout and edit it
  there:

  ```sh
  SHARED_COMPOSE=../digital-waste-tracking-uat/shared-compose/compose.yml docker compose up
  ```

## Credentials

Every credential in `compose.yml` is a made-up value for this throwaway stack,
so none of them are secrets. Each password must match the `ACCESS_CRED_*` that
accepts it (base64 of `<service>=<password>`), and the values
`.github/workflows/integration-tests.yml` passes to the tests.

The admin UI (digital-waste-tracking-admin-ui) isn't part of the stack, but the
organisation backend and client sync accept it, so it can run against them. It
logs in as `digital-waste-tracking-admin-ui` with the password `local-admin-ui`
(the organisation backend only checks the password, but client sync checks both).

## The CDP credentials API

`fake-cdp/server.js` stands in for CDP's credentials API, which client sync
calls to list, create, rotate, purge and delete Cognito clients. It follows
[CDP's documented behaviour](https://github.com/DEFRA/cdp-documentation/blob/main/how-to/managing_cognito_credentials.md)
and, like CDP, keeps the clients in Cognito: Floci's user pool, the one the
external API trusts. So a secret it returns can be used to sign in. Client
sync reads the clients' names from that pool directly, as it does from
Cognito on CDP.

- It starts with five clients for `waste-movement-external-api`, seeded by
  `floci/start.d`, including the test clients `Test_Client_1` and
  `Test_Client_2` (secret `local`). Clients it creates get their own ids and
  secrets. Client sync syncs once when it starts, so it stores the seeded
  clients' secret ids and dates too.
- Floci keeps the pool on the `floci-data` volume, so clients a test creates
  survive a restart until they're deleted. `docker compose down -v` starts
  afresh.
- `Skipped_By_Cdp` is skipped on create as if it already exists, and
  `Refused_By_Cdp` is refused with a 403.
- It doesn't check request signatures.

Its tests run with `npm run test:fake-cdp`. They start their own Floci, so they need Docker.

## Movement events

`floci/start.d/create-movement-events.sh` creates waste-movement-backend's
`waste_movement_backend_events` topic, with the insights service's
`dwt_insights_service_movements` queue subscribed to it, named as on CDP. The
names follow DWT ADR 6, but with underscores, as CDP doesn't accept hyphens. It
uses CDP's defaults: raw message delivery, so the queue gets the message exactly
as published, and a `-deadletter` queue that takes a message after 3 failed
receives.

- Floci keeps them on the `floci-data` volume, messages included, so a message
  left on a queue is still there after a restart. `docker compose down -v`
  starts afresh.
- Floci gives queue URLs on the Cognito hostname, because of `FLOCI_BASE_URL`.
  So give services the queue's URL on Floci (such as
  `http://floci:4566/000000000000/dwt_insights_service_movements`) and Floci as
  their AWS endpoint, rather than having them look the URL up.

From your machine, Floci is at `http://localhost:3006`. Any credentials will do,
for example:

```sh
AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test aws sqs receive-message \
  --endpoint-url http://localhost:3006 --region eu-west-2 \
  --queue-url http://localhost:3006/000000000000/dwt_insights_service_movements
```

## Test organisations

Whenever the Mongo container starts, it loads the 13 waste organisations ("DWT admin test - 1" to "13", registered in 2024) that the admin tool's report tests expect. `load-test-organisations.js` downloads QA's seed script from [digital-waste-tracking-fe-uat](https://github.com/DEFRA/digital-waste-tracking-fe-uat/blob/main/test/utils/test-data-organisations.js) and runs it, so there's only one copy. It replaces any organisation named "DWT admin test…". If the script can't be downloaded or fails, Mongo logs a warning and the stack starts without them, or with only some of them. GitHub caches the file for a few minutes, so a change to it can take that long to show.

## Trying out a change

PRs that change this folder or the shared workflow run the full suite against
it (`.github/workflows/check-shared-compose.yml`). To try a change from a
service repo before it's merged, point the include at your branch
(`#<branch>:shared-compose/compose.yml`) and call the workflow with
`@<branch>` and `uat-ref: <branch>`.
