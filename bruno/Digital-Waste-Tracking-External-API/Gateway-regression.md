# Gateway regression examples

Use local shared Compose with Beta-3 enabled or the shared Test environment with approved OAuth credentials and apiCode in Secrets. These requests create synthetic records. Keep secrets and generated IDs out of Git.

- **Beta-3 → Gateway POST** covers DWTC-354. Run positive requests 1–5 in order within five minutes. The delivery step requires a single delivery ID. Collection and linked receipt responses must echo the correct parent ID. Successful Beta-3 records start at revision 1. Use the negative folder for API-code and timestamp checks.
- **NIEA receiver permits** covers DWTC-342. Run positive then negative. Each format is exercised on Phase 1, Beta-2 and Beta-3. The three accepted formats are followed by unknown suffix, short digit and trailing version cases. Check the error refers to the receiver authorisation number.

These are gateway requests. For direct service reads, corrections and cancellations, open the [Movement API collection](../Digital-Waste-Tracking-Movement-API/README.md).
