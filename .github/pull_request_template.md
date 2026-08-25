## Change record

- Audit finding / change ID:
- Risk class: A / B / C / D
- Owner:
- Affected users, roles and tenants:
- Data, evidence or schema impact:

## What changed

Describe one coherent objective and why it is the smallest safe change.

## Verification

- [ ] Required CI passes on the exact commit.
- [ ] New security/reliability behavior has a regression test.
- [ ] Tenant and role denial paths were tested where applicable.
- [ ] No secret, database, production data, signature, document, log dump or build output is included.
- [ ] Loading, empty, error, success, retry and rollback behavior is addressed where applicable.
- [ ] Class C/D: temporary isolated Release Candidate evidence is attached.
- [ ] Android/Windows hardware change: physical Wacom evidence is attached.
- [ ] Migration/data change: backup, restoration and rollback were exercised.
- [ ] Accessibility/UI change: keyboard, focus, contrast, scaling and relevant device sizes were checked.

## Release and rollback

- Release artifact / commit SHA:
- Feature flag or canary plan:
- Backup/checkpoint:
- Rollback trigger and procedure:
- Observation window and owner:

## Approvals

- [ ] Independent code owner review.
- [ ] Class D: second approver and recorded reason/change reference.
- [ ] No production deployment is performed by this pull request.
