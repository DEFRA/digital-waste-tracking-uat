# Digital Waste Tracking Movement API

This Bruno collection calls `waste-movement-api` directly. The **Movement** folder sets up a record for testing. Under **Collection**, each action has a folder for successful requests and a folder for rejected requests. The requests cover the validation and access scenarios for [DWTC-357](https://eaflood.atlassian.net/browse/DWTC-357).

## Run locally

1. Start `waste-movement-api` and `waste-tracking-id-backend` using [shared Compose](../../shared-compose/README.md). Use a Movement API image that exposes the beta-3 Collection routes, such as `0.20.0`. From the repository root in a shell, run the command below. The Movement API is exposed on port `3007`.
2. Open this directory as a collection in Bruno and select **1) local-environment**. It uses the disposable Compose credential and synthetic organisation and client fixtures.
3. Follow the request order below to run the full lifecycle.

```sh
WASTE_MOVEMENT_API_VERSION=0.20.0 docker compose -f shared-compose/compose.yml up -d --wait waste-tracking-id-backend waste-movement-api
```

## Run manually in CDP

1. Select Dev, Test, Perf-test or Ext-test. Confirm the deployed Movement API includes the beta-3 Collection routes.
2. Add the selected environment's CDP Developer API key under `cdp-api-key` and the approved Movement API Basic Auth password under `SERVICE_AUTH_PASSWORD` in its **Secrets** tab. The username is `waste-movement-external-api`.
3. Fill in `organisationId`, `clientId` and `clientName` with approved fixtures for that environment. Set `otherOrganisationId` to a second approved organisation for **Get Collection - Other Organisation** and `unissuedMovementId` to a known unissued ID for **Get Collection - Unknown Movement ID**.
4. Follow the request order below in Bruno.

CDP Developer API keys are intended for [manual testing](https://github.com/DEFRA/cdp-documentation/blob/main/how-to/developer-api-key.md). Keep real values in Bruno's Secrets tab.

## Request order

Send **Health** first to verify reachability. **Movement → Create Movement** verifies service authentication and stores a fresh Movement ID. Repeat it whenever you switch environments or want a fresh record.

The lifecycle crosses action folders to verify changes to that record. For a manual run, use the paths below in order. For a local CLI run, use this command from the collection directory.

```sh
bru run --env '1) local-environment' --bail \
  'Health.bru' \
  'Movement/Create Movement.bru' \
  'Collection/Create Collection/Collection Not Created/Create Collection - Missing Carrier.bru' \
  'Collection/Retrieve Collection/Collection Not Retrieved/Get Collection - Not Recorded.bru' \
  'Collection/Create Collection/Collection Created Successfully/Create Collection.bru' \
  'Collection/Retrieve Collection/Collection Retrieved Successfully/Get Collection.bru' \
  'Collection/Update Collection/Collection Not Updated/Update Collection - Missing x-reason.bru' \
  'Collection/Update Collection/Collection Not Updated/Update Collection - Invalid Details.bru' \
  'Collection/Retrieve Collection/Collection Retrieved Successfully/Get Collection After Rejected Updates.bru' \
  'Collection/Update Collection/Collection Updated Successfully/Update Collection.bru' \
  'Collection/Retrieve Collection/Collection Retrieved Successfully/Get Collection After Update.bru' \
  'Collection/Retrieve Collection/Collection Not Retrieved/Get Collection - Other Organisation.bru' \
  'Collection/Retrieve Collection/Collection Not Retrieved/Get Collection - Unknown Movement ID.bru' \
  'Collection/Cancel Collection/Collection Not Cancelled/Cancel Collection - Missing x-reason.bru' \
  'Collection/Cancel Collection/Collection Not Cancelled/Cancel Collection - Invalid x-reason.bru' \
  'Collection/Retrieve Collection/Collection Retrieved Successfully/Get Collection After Rejected Cancellations.bru' \
  'Collection/Cancel Collection/Collection Cancelled Successfully/Cancel Collection.bru' \
  'Collection/Retrieve Collection/Collection Not Retrieved/Get Collection - Cancelled.bru' \
  'Collection/Update Collection/Collection Not Updated/Update Collection - Cancelled.bru' \
  'Collection/Cancel Collection/Collection Not Cancelled/Cancel Collection - Again.bru' \
  'Collection/Create Collection/Collection Created Successfully/Create Collection - Replacement.bru' \
  'Collection/Retrieve Collection/Collection Retrieved Successfully/Get Collection - Replacement.bru'
```

## Event lifecycle

Run this sequence against a disposable local Movement API (0.34.0 or later) with the existing local environment. It creates synthetic records and cancels some of them. Use one environment and organisation throughout. Restart at 01 after a failure or environment change.

```sh
bru run -r 'Event lifecycle' --env '1) local-environment' --bail
```

| Folder     | What to show                                                                                                                                                                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Positive   | Create and correct a movement, collection and receipts. Compare write IDs, revision and timestamps to GET. Retrieve a non-hazardous delivery.                                                                                               |
| Negative   | Reject a correction without a reason and hide another organisation's delivery.                                                                                                                                                              |
| Regression | Confirm the rejected correction left the collection unchanged. Contrast a hazardous code with a reason for no code (25–26). Cancel a movement and record its hazardous delivery (27–30). Check linked records survive cancellation (31–37). |

These requests exercise DWTC-357, 449, 451, 452, 436 and Movement API PR #57 through HTTP. Use synthetic free text throughout. A caller in another organisation can see the reason for a missing consignment note code.
