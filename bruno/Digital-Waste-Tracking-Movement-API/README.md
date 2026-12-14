# Digital Waste Tracking Movement API

This Bruno collection calls `waste-movement-api` directly. The **Movement** folder sets up a record for testing. The **Collection** folder covers recording, reading, correcting and cancelling a Collection, including the validation and access scenarios for [DWTC-357](https://eaflood.atlassian.net/browse/DWTC-357).

## Run locally

1. Start `waste-movement-api` and `waste-tracking-id-backend` using [shared Compose](../../shared-compose/README.md). Use a Movement API image that exposes the beta-3 Collection routes, such as `0.20.0`. From the repository root in a shell, run the command below. The Movement API is exposed on port `3007`.
2. Open this directory as a collection in Bruno and select **1) local-environment**. It uses the disposable Compose credential and synthetic organisation and client fixtures.
3. Run the requests in collection order as described below.

```sh
WASTE_MOVEMENT_API_VERSION=0.20.0 docker compose -f shared-compose/compose.yml up -d --wait waste-tracking-id-backend waste-movement-api
```

Run the local collection from this directory with Bruno CLI.

```sh
bru run Health.bru Movement Collection --env '1) local-environment' --bail
```

## Run manually in CDP Test

1. Select **3) test-environment**. Confirm the deployed Movement API includes the beta-3 Collection routes.
2. Add a **Test** CDP Developer API key under `cdp-api-key` and the approved Movement API Basic Auth password under `SERVICE_AUTH_PASSWORD` in the selected environment's **Secrets** tab. The username is `waste-movement-external-api`.
3. Fill in `organisationId`, `clientId` and `clientName` with approved Test fixtures. Set `otherOrganisationId` to a second approved organisation for **Get Collection - Other Organisation** and `unissuedMovementId` to a known unissued ID for **Get Collection - Unknown Movement ID**.
4. Run the requests in collection order as described below.

CDP Developer API keys are intended for [manual testing](https://github.com/DEFRA/cdp-documentation/blob/main/how-to/developer-api-key.md). Keep real values in Bruno's Secrets tab.

## Request order

1. Send **Health** and expect `200`.
2. Send **Movement → Create Movement**. It verifies service authentication and stores a fresh Movement ID. Repeat this step whenever you switch environments or want a fresh record.
3. Run the requests in **Collection** from top to bottom. Requests share the Movement ID and check the Collection before and after it is updated, cancelled and replaced.
