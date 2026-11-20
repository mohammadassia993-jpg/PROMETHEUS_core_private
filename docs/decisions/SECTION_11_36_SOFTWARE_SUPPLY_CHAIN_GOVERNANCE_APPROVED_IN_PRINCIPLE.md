# Decision — Section 11.36: Software Supply Chain Governance, Dependency Integrity & Component Security

- Status: Approved in principle under the user's general design-approval rule; explicitly remains open to review and refinement during the comprehensive architectural review.
- Approval scope: Architectural/design approval only. This does not authorize implementation, deployment, spending, or operational changes.
- Source section: `docs/source/SECTION_11_36_SOFTWARE_SUPPLY_CHAIN_DEPENDENCY_INTEGRITY_COMPONENT_SECURITY.md`
- Source commit: `5b649d28b113a2aefea7ecc38f103face2508722`
- Core decision: Every external software component, dependency, update and build tool entering PROMETHEUS must be governed, traceable, verifiable, reviewable and safely replaceable.
- Required architectural coverage: central component registry; provenance and integrity verification; vulnerability and nested-dependency analysis; SBOM generation; license governance; risk-based component approval; controlled updates and rollback; supply-chain attack defenses; trusted internal component storage; build provenance and reproducibility; compromised-component response; bounded exceptions; integrations and mandatory tests.
- Review note: The design is preliminarily approved, not frozen; it may be refined during the comprehensive architecture review.
