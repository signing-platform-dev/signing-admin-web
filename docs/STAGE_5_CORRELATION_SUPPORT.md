# Stage 5 — Admin correlation and support codes

## Purpose

The Admin Portal participates in the Stage 5 request-correlation contract used by the Cloud API.

Every Admin -> Cloud API request creates an `X-Correlation-ID` before it is sent. This includes login, authenticated JSON API requests, approved-PDF downloads and protected submission-PDF downloads.

When the Cloud returns its final `X-Correlation-ID`, an API failure retains that exact value as `ApiRequestError.correlationId` and appends it to the ordinary error message as:

`Support code: <correlation-id>`

That gives an operator a short diagnostic reference without requiring the user to disclose credentials, document content, form answers or signature material.

## Data-minimization boundary

The correlation value is a random opaque identifier. It does not encode username, tenant name/slug, job/submission/document identifiers, passwords, tokens, form data, PDF content or signature/evidence content.

The Admin client does not write API request/response bodies or auth tokens to a new telemetry sink in this slice.

## Support procedure

For an Admin Portal failure:

1. record the visible `Support code` and approximate UTC time;
2. do not ask the operator to send the JWT, password, PDF, signature or raw request body;
3. search the Cloud structured logs for exact `CorrelationId`;
4. use authenticated domain records only after the request has been located; and
5. treat the support code as diagnostic metadata, not as authentication or authorization proof.

## Acceptance boundary

This repository change provides client-side propagation and safe support-code presentation. Formal Stage 5 still requires the corresponding Cloud correlation runtime, the other in-scope clients, operational routing/SIEM evidence and independent acceptance. No production deployment is implied by this document.
