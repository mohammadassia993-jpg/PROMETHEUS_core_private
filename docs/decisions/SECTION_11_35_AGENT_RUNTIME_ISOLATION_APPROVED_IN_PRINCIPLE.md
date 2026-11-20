# Decision — Section 11.35: Agent Runtime Isolation, Execution Containment & Environment Security

- Status: Approved in principle under the user's general design-approval rule.
- Approval scope: Architectural/design approval only. This does not authorize implementation, deployment, spending, permission changes, or operational execution.
- Source section: `docs/source/SECTION_11_35_AGENT_RUNTIME_ISOLATION_EXECUTION_CONTAINMENT_ENVIRONMENT_SECURITY.md`
- Source commit: `01bf44dca433f2d5743ee07fe545cf1bb212d946`
- Core decision: Each agent must operate within explicit, monitored runtime boundaries proportionate to its task, risk, and permissions. Isolation must contain faults and compromises, prevent unauthorized access and privilege escalation, and preserve the ability to recover without unnecessarily affecting healthy agents or projects.
- Required architectural coverage: multi-level agent/task/project/environment isolation; controlled files, processes, networking and resource budgets; temporary and persistent environments; independent enforcement of isolation controls; incident containment and evidence preservation; validated transfer of outputs between environments; outage handling and lifecycle governance; separation of test and production environments; infrastructure-neutral isolation options; mandatory adversarial and recovery tests.
- Governance: Changes to isolation controls require independent authorization and auditability. An agent must not weaken or administer the controls that constrain its own execution.
