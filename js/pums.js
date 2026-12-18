(function () {
  "use strict";

  const STORAGE_KEY = "prometheus.localPums.v1";
  const MAX_RECORDS = 20;
  const MAX_PROMPT_LENGTH = 5000;
  const MAX_OUTPUT_LENGTH = 3000;

  function readRecords() {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    let records;
    try {
      records = JSON.parse(raw);
    } catch {
      throw new Error("تعذرت قراءة ذاكرة PUMS المحلية؛ لم يتم تعديل بياناتها.");
    }
    if (!Array.isArray(records) || !records.every((record) =>
      record && typeof record.id === "string" &&
      typeof record.prompt === "string" &&
      typeof record.status === "string" &&
      typeof record.createdAt === "string" &&
      Array.isArray(record.outputs) &&
      record.outputs.every((output) =>
        output && typeof output.agent === "string" && typeof output.text === "string"
      )
    )) {
      throw new Error("تنسيق ذاكرة PUMS المحلية غير صالح.");
    }
    return records;
  }

  function normalizeRecord(record) {
    if (!record || typeof record.prompt !== "string" || !record.prompt.trim()) {
      throw new Error("لا يمكن حفظ سجل ذاكرة فارغ.");
    }
    return {
      id: record.id || window.crypto.randomUUID(),
      prompt: record.prompt.slice(0, MAX_PROMPT_LENGTH),
      status: typeof record.status === "string" ? record.status : "unknown",
      createdAt: record.createdAt || new Date().toISOString(),
      credentialLabel: typeof record.credentialLabel === "string" ? record.credentialLabel.slice(0, 100) : "",
      outputs: (Array.isArray(record.outputs) ? record.outputs : []).slice(0, 7).map((output) => ({
        agent: String(output.agent || "وكيل").slice(0, 80),
        text: String(output.text || "").slice(0, MAX_OUTPUT_LENGTH)
      }))
    };
  }

  function publicRecord(record) {
    return {
      ...record,
      outputs: record.outputs.map((output) => ({ ...output }))
    };
  }

  window.PrometheusPums = Object.freeze({
    list() {
      return readRecords().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(publicRecord);
    },

    search(query, limit = 3) {
      const terms = String(query || "").toLocaleLowerCase("ar").split(/\s+/).filter((term) => term.length > 1);
      if (!terms.length) return [];
      return readRecords()
        .map((record) => {
          const searchable = `${record.prompt} ${record.outputs.map((output) => output.text).join(" ")}`
            .toLocaleLowerCase("ar");
          const score = terms.reduce((total, term) => total + (searchable.includes(term) ? 1 : 0), 0);
          return { record, score };
        })
        .filter(({ score }) => score > 0)
        .sort((a, b) => b.score - a.score || b.record.createdAt.localeCompare(a.record.createdAt))
        .slice(0, Math.max(0, limit))
        .map(({ record }) => publicRecord(record));
    },

    save(record) {
      const normalized = normalizeRecord(record);
      const records = readRecords().filter((item) => item.id !== normalized.id);
      records.unshift(normalized);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records.slice(0, MAX_RECORDS)));
      return publicRecord(normalized);
    },

    remove(id) {
      const records = readRecords();
      const remaining = records.filter((record) => record.id !== id);
      if (remaining.length === records.length) return false;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
      return true;
    }
  });
})();
