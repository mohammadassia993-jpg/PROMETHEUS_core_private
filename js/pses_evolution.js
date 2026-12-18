(function (global) {
  "use strict";

  const MAX_PROPOSALS = 50;
  const MAX_CONTENT_BYTES = 65536;

  function create(options) {
    const settings = options || {};
    if (typeof settings.requestHumanApproval !== "function" ||
        typeof settings.authorizeOwner !== "function") {
      throw new Error("Human approval and owner authorization handlers are required.");
    }

    const proposals = new Map();
    let stopped = false;
    let generation = 0;
    let activeController = null;

    function requireRunning() {
      if (stopped) throw new Error("Evolution is stopped.");
    }

    async function requireOwner(action) {
      if (await settings.authorizeOwner({ action }) !== true) {
        throw new Error("Owner authorization was not granted.");
      }
    }

    function snapshot(proposal) {
      return Object.freeze({
        id: proposal.id,
        kind: proposal.kind,
        name: proposal.name,
        summary: proposal.summary,
        content: proposal.content,
        status: proposal.status,
        createdAt: proposal.createdAt,
        approvedBy: proposal.approvedBy || null,
        approvedAt: proposal.approvedAt || null
      });
    }

    return Object.freeze({
      propose(input) {
        requireRunning();
        if (!input || !["skill", "module"].includes(input.kind) ||
            typeof input.name !== "string" || !input.name.trim() ||
            typeof input.summary !== "string" || !input.summary.trim() ||
            typeof input.content !== "string" || !input.content.trim()) {
          throw new Error("A skill/module name, summary, and content are required.");
        }
        if (new TextEncoder().encode(input.content).byteLength > MAX_CONTENT_BYTES) {
          throw new Error("Proposal exceeds the 64 KiB content limit.");
        }
        if (proposals.size >= MAX_PROPOSALS) {
          throw new Error("The proposal limit has been reached; remove reviewed proposals first.");
        }
        const proposal = {
          id: global.crypto.randomUUID(),
          kind: input.kind,
          name: input.name.trim(),
          summary: input.summary.trim(),
          content: input.content,
          status: "proposed",
          createdAt: new Date().toISOString()
        };
        proposals.set(proposal.id, proposal);
        return snapshot(proposal);
      },

      async approve(id) {
        requireRunning();
        const proposal = proposals.get(id);
        if (!proposal || proposal.status !== "proposed") {
          throw new Error("Only an existing, unreviewed proposal can be approved.");
        }
        const operationGeneration = generation;
        const decision = await settings.requestHumanApproval(snapshot(proposal));
        if (stopped || generation !== operationGeneration) {
          throw new Error("Approval was cancelled because evolution was stopped.");
        }
        if (!decision || decision.approved !== true ||
            typeof decision.reviewer !== "string" || !decision.reviewer.trim()) {
          throw new Error("Human approval was not granted.");
        }
        proposal.status = "approved";
        proposal.approvedBy = decision.reviewer.trim();
        proposal.approvedAt = new Date().toISOString();
        return snapshot(proposal);
      },

      async activate(id, applyApprovedChange) {
        requireRunning();
        if (typeof applyApprovedChange !== "function") {
          throw new Error("A host-provided activation handler is required.");
        }
        const proposal = proposals.get(id);
        if (!proposal || proposal.status !== "approved") {
          throw new Error("Only an explicitly approved proposal can be activated.");
        }
        await requireOwner("activate-proposal");
        requireRunning();
        proposal.status = "activating";
        const controller = new AbortController();
        activeController = controller;
        const operationGeneration = generation;
        try {
          await applyApprovedChange({ proposal: snapshot(proposal), signal: controller.signal });
          if (stopped || generation !== operationGeneration || controller.signal.aborted) {
            throw new Error("Activation was cancelled because evolution was stopped.");
          }
          proposal.status = "active";
          return snapshot(proposal);
        } catch (error) {
          if (proposal.status === "activating") proposal.status = "approved";
          throw error;
        } finally {
          if (activeController === controller) activeController = null;
        }
      },

      async remove(id) {
        await requireOwner("remove-proposal");
        if (!proposals.has(id)) throw new Error("Proposal not found.");
        proposals.delete(id);
        return true;
      },

      async clear() {
        await requireOwner("clear-proposals");
        proposals.clear();
        return true;
      },

      stop() {
        stopped = true;
        generation += 1;
        if (activeController) activeController.abort();
        return true;
      },

      async resume() {
        await requireOwner("resume-evolution");
        stopped = false;
        return true;
      },

      isStopped() {
        return stopped;
      },

      list() {
        return Array.from(proposals.values(), snapshot);
      },

      get(id) {
        const proposal = proposals.get(id);
        return proposal ? snapshot(proposal) : null;
      }
    });
  }

  global.PrometheusEvolution = Object.freeze({ create });
})(window);
