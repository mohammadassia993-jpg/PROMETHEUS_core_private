# Decision — Section 11.33: Agent Identity Assurance, Integrity & Anti-Impersonation

- Decision status: Approved in principle, according to the general design-approval rule.
- Date recorded: 2026-11-20.
- Source section: `docs/source/SECTION_11_33_AGENT_IDENTITY_ASSURANCE_INTEGRITY_ANTI_IMPERSONATION.md`
- Source commit: `c46e795e3248b1b01e7f2720ca321c07a0fda71e`

## Decision

The user-designated Section 11.33 is recorded as approved in principle at the architectural/design level. This does not authorize implementation, deployment, spending, publication, or sensitive operational changes without separate explicit approval.

## Approved scope

Unique digital identity for each agent; controlled identity issuance and authenticity verification; identity integrity; separation of identity from authorization; delegation-chain verification; authenticity and integrity of messages and results; release/runtime integrity checks; credential and secret controls; anti-impersonation detection; identity lifecycle and compromise response; separation of agent, model, tool, user and central-orchestrator identities; protected audit records; risk-based verification; mandatory tests; integrations and future extensibility.

## Governing principle

An identity is not trusted merely because it is claimed; verified identity does not itself grant permissions; and a result is not accepted merely because it is attributed to a known agent. Trust may be suspended or revoked when credible evidence of tampering or compromise appears.
