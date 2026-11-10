# Authentication schema migration — review only

`20261107_auth_contact_and_audit.sql` is a manual MySQL migration proposal. It has **not** been run against the configured database. Do not apply it until the live schema and existing rows have been reviewed and a current backup is verified.

The migration adds account profile contacts and verification flags, one-time challenge storage, and account audit events. Existing accounts receive `NULL` contacts and unverified flags, so this migration does not invent contact details. Administrators must add unique email and phone values through account/profile management before those accounts can use recovery.

Before application, verify the existing table/column names and types against the actual schema. Check case/whitespace-normalized username duplicates before adding its unique index, for example:

```sql
SELECT LOWER(TRIM(username)) AS normalized_username, COUNT(*) AS row_count
FROM `user`
GROUP BY LOWER(TRIM(username))
HAVING COUNT(*) > 1;
```

If a partially applied migration exists, compare each object in `information_schema` and prepare a reviewed adjustment; do not rerun the script blindly. Email and phone columns are newly added by this script, so their initial values are null. If contacts have already been manually populated, check duplicates after trimming/lowercasing email and canonicalizing phone numbers.

The script intentionally has no automatic rollback: dropping its tables or contact columns would destroy verification, audit, and profile data. A rollback would require a deliberate restore plan.

## Provider configuration

Configure these as backend process environment variables; never commit their values:

- `BREVO_API_KEY`
- `BREVO_SENDER_EMAIL` (a sender authorized in Brevo)
- `BREVO_SENDER_NAME` (optional; defaults to Funeral Collection System)
- `HUBTEL_SMS_CLIENT_ID`
- `HUBTEL_SMS_CLIENT_SECRET`
- `HUBTEL_SMS_SENDER_ID` (approved by Hubtel)

The Hubtel SMS integration uses its POST endpoint with Basic authentication so credentials are not placed in request URLs. Confirm an approved sender ID and test both Ghana networks in the provider sandbox before enabling live delivery.

The main Spring configuration now uses Hibernate `validate`, so it will not silently create these schema objects on startup. Apply a reviewed migration first; the test profile continues to use isolated H2 `create-drop`.
