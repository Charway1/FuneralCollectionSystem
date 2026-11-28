# Authentication schema migration — review only

`20261107_auth_contact_and_audit.sql` is a manual MySQL migration proposal. It has **not** been run against the configured database. Do not apply it until the live schema and existing rows have been reviewed and a current backup is verified.

`20261127_contribution_payment_status.sql` is also a manual migration proposal and has **not** been run. It adds payment status and refunded amount columns to contribution records. The default marks existing rows `SUCCESSFUL` with no refund, preserving the existing dashboard total for historical records. Review the actual table and column definitions before applying it; do not run it twice or apply it if either new column already exists without first reviewing the schema.

`20261128_payment_attempt_foundation.sql` was applied to `funeral_collection_system` on 2026-11-28 after the user confirmed a current verified backup. Post-migration verification confirmed both tables and their required columns, and the existing contribution row count remained 18. It adds separate payment-attempt and payment-audit tables. The migration deliberately does not add a foreign key to `contribution`; the live column type and existing constraints must be reviewed before deciding whether a database-level foreign key is safe. No payment provider was enabled by this migration.

New member-submitted contributions start as `INITIATED`; only administrators can assign or change a payment status. Refund amounts must be greater than zero and less than the contribution amount for `PARTIALLY_REFUNDED`, equal the contribution amount for `REFUNDED`, and zero for all other statuses. Dashboard contribution totals include `SUCCESSFUL` records and the remaining net amount of `PARTIALLY_REFUNDED` records.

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
