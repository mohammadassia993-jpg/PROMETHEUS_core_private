(function () {
  "use strict";

  const AGENTS = Object.freeze([
    {
      id: "deep-search",
      name: "البحث العميق",
      instruction: "اجمع ما يمكن استنتاجه من الطلب والسياق المحلي فقط. لا تدّعِ تصفح الويب أو التحقق من مصادر غير مقدمة. ميّز الحقائق عن الفرضيات والفجوات."
    },
    {
      id: "deep-thinking",
      name: "التفكير العميق",
      instruction: "حلّل المشكلة من زوايا مستقلة، وحدد الافتراضات والقيود والمخاطر والتعارضات. لا تختلق أدلة."
    },
    {
      id: "planning",
      name: "التخطيط",
      instruction: "حوّل النتائج السابقة إلى خطة قصيرة مرتبة، مع اعتماديات ومعيار قبول واضح لكل خطوة."
    },
    {
      id: "analysis",
      name: "التحليل",
      instruction: "اختبر اتساق الخطة والادعاءات السابقة، وحدد المعلومات الناقصة ونقاط عدم اليقين."
    },
    {
      id: "coding",
      name: "البرمجة",
      instruction: "اقترح تغييرات برمجية أو أمثلة عند الحاجة، واذكر الملفات أو الاختبارات المطلوبة. لا تزعم أنك عدّلت ملفات."
    },
    {
      id: "execution",
      name: "التنفيذ",
      instruction: "اكتب خطوات تنفيذ قابلة للمراجعة فقط. لا تشغّل أدوات أو شيفرة أو إجراءات خارجية."
    },
    {
      id: "review",
      name: "المراجعة",
      instruction: "راجع مخرجات الوكلاء السابقة بحثاً عن أخطاء وفجوات ومخاطر. قدّم خلاصة موثوقة وحدد ما يحتاج موافقة بشرية."
    }
  ]);
  const MAX_CONTEXT_LENGTH = 9000;

  function makeTask(agent, index) {
    return {
      id: `${index + 1}-${agent.id}`,
      owner: agent.id,
      title: agent.name,
      dependencies: index ? [`${index}-${AGENTS[index - 1].id}`] : [],
      acceptanceCriteria: "تسليم نتيجة موجزة قابلة للمراجعة دون ادعاء تنفيذ أو تحقق غير حاصل.",
      status: "queued",
      output: ""
    };
  }

  function buildContext(task, outputs, memory) {
    const sections = [];
    if (memory) sections.push(`ذاكرة محلية ذات صلة:\n${memory}`);
    for (const output of outputs) {
      sections.push(`${output.agent}:\n${output.text}`);
    }
    const context = sections.join("\n\n");
    return context.length > MAX_CONTEXT_LENGTH ? context.slice(-MAX_CONTEXT_LENGTH) : context;
  }

  window.PrometheusMAOS = Object.freeze({
    agents: AGENTS.map(({ id, name }) => ({ id, name })),

    async run({ prompt, credentialId, memory = "", signal, onProgress = () => {} }) {
      if (typeof prompt !== "string" || !prompt.trim()) throw new Error("أدخل توجيهاً صالحاً.");
      const taskId = window.crypto.randomUUID();
      const tasks = AGENTS.map(makeTask);
      const outputs = [];
      let status = "completed";

      for (let index = 0; index < AGENTS.length; index += 1) {
        const agent = AGENTS[index];
        const task = tasks[index];
        if (signal?.aborted) {
          task.status = "cancelled";
          status = "cancelled";
          break;
        }
        task.status = "in_progress";
        onProgress({ taskId, task: { ...task }, index, total: AGENTS.length });
        try {
          task.output = await window.PrometheusUIE.complete({
            credentialId,
            role: agent.instruction,
            task: prompt,
            context: buildContext(task, outputs, memory),
            signal
          });
          task.status = "completed";
          outputs.push({ agent: agent.name, text: task.output });
        } catch (error) {
          task.status = signal?.aborted ? "cancelled" : "failed";
          task.error = error.message || "تعذر إكمال المهمة.";
          status = task.status;
          break;
        }
        onProgress({ taskId, task: { ...task }, index, total: AGENTS.length });
      }

      for (const task of tasks) {
        if (task.status === "queued") task.status = status === "cancelled" ? "cancelled" : "blocked";
      }
      return { id: taskId, status, tasks, outputs, createdAt: new Date().toISOString() };
    }
  });
})();
