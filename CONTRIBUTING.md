# Contributing

This repository is part of a signing platform intended for high-trust bank and hospital workflows. Correctness, tenant separation, evidence integrity and recoverability take priority over delivery speed or visual polish.

## Required change path

1. Start from the current `main` SHA on a focused branch.
2. Link the audit finding/change record and state the user, tenant, data, evidence and deployment impact.
3. Keep one coherent risk objective per pull request.
4. Add a regression test for every security or reliability fix.
5. Run required CI and document any physical, migration, recovery, accessibility or manual evidence.
6. Obtain independent review before merge. Class D changes require a second approver.
7. Deploy only through an approved manual release using the exact reviewed commit and a recorded rollback.

The shared staging platform is not used during the current remediation program. This does not authorize first-time testing in production. Class C/D changes require a temporary isolated Release Candidate environment with separate credentials/data, synthetic test data and destruction after validation.

## Risk classes

- **A:** documentation, copy or non-functional styling.
- **B:** ordinary behavior without identity, tenant, data, schema or evidence effects.
- **C:** authentication, authorization, tenant context, API contract, state, offline sync, file, callback, hardware or integration behavior.
- **D:** database migrations, encryption/keys, signature evidence, destructive/platform operations or recovery.

## Non-negotiable rules

- Never commit a secret, database, production document, customer/patient record, signature, biometric artifact, token, log dump or build output.
- Never edit `main` or a production host directly.
- Never make a published form/evidence record silently mutable.
- Never use client-supplied identity, role, tenant or workflow state as authoritative.
- Never combine a high-risk migration with unrelated feature or visual work.
- Stop on tenant leakage, evidence corruption, unexplained data loss, failed rollback or uncontrolled privilege.

## Repository verification

Run locked dependency install, lint, production build, same-origin/API contract checks, frontend tests, accessibility/visual checks, and temporary Release Candidate validation for every Class C change.
