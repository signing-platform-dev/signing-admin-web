# Safe delivery during remediation

The shared admin-web staging deployment is dormant and must not be used during remediation. The legacy workflow is manual and requires `USE_SHARED_STAGING` only as an accidental-run guard.

Production promotion remains intentionally blocked by its previous staging-success requirement until a temporary isolated Release Candidate gate is implemented and reviewed. Do not bypass that control.

Class C changes require the exact reviewed SHA to be built and tested with synthetic data in a temporary isolated environment, followed by manual approval, backup/checkpoint where applicable, canary release, smoke tests, observation and rollback/expand decision.
