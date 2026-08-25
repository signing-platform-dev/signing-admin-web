# Security policy

## Supported scope

Only the current `main` branch and explicitly recorded production release are supported. Feature branches, demonstrations, development builds, and local test deployments are not production releases.

## Reporting a security issue

Do not open a public issue or include credentials, customer/patient data, signatures, documents, tokens, database contents, or exploit details in a public channel. Contact the repository administrators through a private organization channel or a private GitHub security advisory and provide:

- affected repository, commit and environment;
- concise impact and reproduction using synthetic data;
- affected identity, tenant, data or evidence boundary;
- logs or screenshots only after secrets and sensitive data are removed;
- any immediate containment already performed.

If a credential may be exposed, revoke or rotate it before relying on source-history cleanup. Preserve incident evidence and do not test against real tenants beyond the minimum proof needed to stop the risk.

## Response expectations

Critical reports involving unauthorized access, cross-tenant disclosure, signature/evidence corruption, destructive privilege, exposed production credentials, or unrecoverable data loss are P0 release blockers. The owner must record containment, affected scope, decision, regression test, remediation and residual risk.

## Safe research boundary

Do not access, modify, export or retain real customer, patient, financial, biometric, signature or document data. Do not degrade production availability. Stop after demonstrating the minimum safe proof and report privately.
