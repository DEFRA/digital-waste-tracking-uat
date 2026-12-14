# Digital Waste Tracking Movement API

This Bruno collection calls `waste-movement-api` directly. It covers the beta-3 Collection lifecycle for [DWTC-357](https://eaflood.atlassian.net/browse/DWTC-357), including correction and cancellation while public gateway routes are pending.

## Run locally

1. Start `waste-movement-api` and `waste-tracking-id-backend` using [shared Compose](../../shared-compose/README.md). Use a Movement API image that exposes the beta-3 Collection routes, such as `0.20.0`. From the repository root in a shell, run the command below. The Movement API is exposed on port `3007`.
2. Open this directory as a collection in Bruno and select **1) local-environment**. It uses the disposable Compose credential and synthetic organisation and client fixtures.
3. Send **Health** and expect `200`, then run **Collection lifecycle** in numbered order.

```sh
WASTE_MOVEMENT_API_VERSION=0.20.0 docker compose -f shared-compose/compose.yml up -d --wait waste-tracking-id-backend waste-movement-api
```

Run the local lifecycle from this collection directory with Bruno CLI.

```sh
bru run 'Collection lifecycle' --env '1) local-environment' --bail
```

## Run manually in CDP Test

1. Select **2) test-environment**. Confirm the deployed Movement API includes the beta-3 Collection routes.
2. Add a **Test** CDP Developer API key under `cdp-api-key` and the approved Movement API Basic Auth password under `SERVICE_AUTH_PASSWORD` in the selected environment's **Secrets** tab. The username is `waste-movement-external-api`.
3. Fill in `organisationId`, `clientId` and `clientName` with approved Test fixtures. Use a second approved organisation in `otherOrganisationId` for request 10 and a known unissued Test Movement ID in `unissuedMovementId` for request 11.
4. Send **Health** and expect `200`. Send **01 - Create a demo Movement** to verify application authentication and start the journey. It creates a fresh synthetic record and saves its Movement ID for the remaining requests.
5. Continue in numbered order for the full run, or follow the shorter walk-through below.

CDP Developer API keys are intended for [manual testing](https://github.com/DEFRA/cdp-documentation/blob/main/how-to/developer-api-key.md). Keep real values in Bruno's Secrets tab.

## Walk-through

Send **01 → 03 → 04 → 08 → 09 → 15 → 16 → 17 → 18 → 19 → 20**. Start at **01** whenever you switch environments or repeat the journey.

| Requests   | Expected result                                                                |
| ---------- | ------------------------------------------------------------------------------ |
| 01, 03, 04 | Create a Movement, record the Collection and read back its contents.           |
| 08, 09     | Correct the Collection with a reason and verify the new contents and revision. |
| 15–18      | Cancel with `204`. Subsequent GET, PUT and repeat DELETE return `404`.         |
| 19, 20     | Record a replacement Collection and read it back.                              |

The remaining requests cover visibility for another organisation, an unknown Movement ID, an unrecorded Collection, and invalid updates and cancellations.
