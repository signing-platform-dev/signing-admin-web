# Stage 1 signing-job transition dependency

This admin change reconciles the generic signing-job status UI with Cloud
Server PR #28 at exact head
`6bb633dd40c77894fcc56a7ca8c49e7fc5d7ff09`.

## Contract

- Generic administrators cannot mark a job `Completed`. Completion requires
  canonical dynamic-form submission evidence or signed-PDF evidence from the
  assigned agent.
- `Pending` may move to `InProgress`, `Failed`, or `Cancelled`.
- `InProgress` may move to `Failed` or `Cancelled`.
- `Completed`, `Failed`, and `Cancelled` are immutable terminal states.
- `Failed` requires a non-empty reason.
- The generic status request contains only `status` and `failureReason`; it
  cannot submit signed-document evidence.
- HTTP 409 is authoritative. The page refreshes the canonical job and does not
  retry a different terminal value.

If a terminal job must be retried, an operator must start a separate,
traceable attempt using the appropriate existing Dynamic Form or ERP/PDF
creation workflow. This change does not invent a clone, reopen, or retry API.

## Verification

Use synthetic/local data only:

```bash
npm ci
npm test
npm run lint
npm run build
```

Before promotion, test this admin head with Cloud Server exact head
`6bb633dd40c77894fcc56a7ca8c49e7fc5d7ff09` and confirm 409 refresh behavior,
tenant identity, role enforcement, terminal immutability, and the appropriate
new-attempt workflow for both Dynamic Form and ERP/PDF jobs.

## Delivery and rollback

- Admin base and rollback SHA:
  `c8ccc5b359e09b4684b12ef8d432ffc0f8f64c9a`.
- Rollback is an admin application-code rollback only.
- No API, database, migration, deployment, production, or staging change is
  part of this pull request.
