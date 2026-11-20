# Decision — Section 11.38: Secrets, Credentials & Cryptographic Key Management

- Status: Approved in principle under the user's general design-approval rule; open to review and refinement during the comprehensive architectural review.
- Approval scope: Architectural/design approval only. This does not authorize implementation, deployment, spending, or operational changes.
- Source section: `docs/source/SECTION_11_38_SECRETS_CREDENTIALS_CRYPTOGRAPHIC_KEY_MANAGEMENT.md`
- Source commit: `2567ceeae60a8a61f0bfee48c6bd1c6e9b663854`
- Core decision: Secrets and cryptographic materials are critical security assets. Access must be minimal, identity-bound, purpose-limited, time-bounded where possible, auditable, revocable, and recoverable without exposing secret values.
- Required architectural coverage: centralized provider-neutral secret storage; prohibition of plaintext secrets in code, repositories, ordinary configuration, logs, prompts and general memory; classification and lifecycle management; key hierarchy and separation of keys from protected data; least-privilege and short-lived access; project/customer/environment isolation; AI-context secret protection; rotation, revocation and incident response; certificate and signing-key governance; password hashing; protected backup and recovery; separation of duties and multi-party approval for critical operations; cryptographic agility; immutable-by-ordinary-operations audit records; recurring security tests; risk-based autonomy levels and integrations.
- Governance: Critical key operations and exceptional trust-root changes require stronger independent controls and explicit human approval. Autonomous agents may not elevate their own access.
