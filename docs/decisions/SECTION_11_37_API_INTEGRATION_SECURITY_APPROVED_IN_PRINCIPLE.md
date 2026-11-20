# Decision — Section 11.37: API & Integration Security Governance

- Status: Approved in principle under the user's general design-approval rule; open to review and refinement during the comprehensive architectural review.
- Approval scope: Architectural/design approval only. This does not authorize implementation, deployment, spending, or operational changes.
- Source section: `docs/source/SECTION_11_37_API_INTEGRATION_SECURITY_GOVERNANCE.md`
- Source commit: `a73394fb5cf861f487dc5da5b25c96a99d721462`
- Core decision: Every internal or external interface and integration channel must have a verifiable identity, defined scope and purpose, controlled data exchange, monitoring, and a means of restriction or shutdown.
- Required architectural coverage: central interface registry; risk-appropriate API gateway without a single point of failure; peer identity and authorization; request/response validation; replay and duplicate-request protection; rate and resource controls; webhook authenticity; data minimization and transport protection; external-provider assessment and replaceability; version compatibility; anomaly monitoring; resilient failure handling; outbound connection governance; incident response; role separation; integrations and recurring security tests.
- Governance: Production integrations require documented ownership, authorization and testing. Agents may not independently create or expand production connectivity beyond their granted authority.
