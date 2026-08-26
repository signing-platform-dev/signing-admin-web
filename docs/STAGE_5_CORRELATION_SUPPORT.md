# Stage 5 — Admin correlation and support codes

## Purpose

The Admin Portal now participates in the Stage 5 request-correlation contract used by the Cloud API.

Every Admin -> Cloud API request creates an `X-Correlation-ID` before it is sent. This includes login, authenticated JSON API requests and protected PDF downloads.

When the Cloud returns its final `X-Correlation-ID`, an API failure retains that exact value as `ApiRequestError.correlationId` and appends it to the ordinary error message as:

`Support code: <correlation-id>`

That gives an operator a short diagnostic reference without requiring the user to disclose credentials, document content, form answers or signature material.

## Data-minimization boundary

The correlation value is a random opaque identifier. It does not encode:

- username;
- tenant name/slug;
- job/submission/document identifier;
- password or token;
- form data;
- PDF content; or
- signature/evidence content.

The Admin client does not write API request/response bodies or auth tokens to a new telemetry sink in this slice.

## Support procedure

For an Admin Portal failure:

1. record the visible `Support code` and approximate UTC time;
2. do not ask the operator to send the JWT, password, PDF, signature or raw request body;
3. search the Cloud structured logs for exact `CorrelationId`;
4. use authenticated domain records only after the request has been located; and
5. treat the support code as diagnostic metadata, not as authentication or authorization proof.

## Dependency

This branch is stacked on the Stage 7 Admin foundation. Cloud support-code echo and structured logging are supplied by the corresponding Stage 5C Cloud branch. Formal Stage 5 cross-component acceptance remains open until Android, Windows/agent, callbacks and the external log/SIEM path are also correlated and tested end to end.
