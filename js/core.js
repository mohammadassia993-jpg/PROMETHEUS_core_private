(function () {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const mediaItems = [];
  let killSwitchActive = false;
  let activeTaskController = null;
  let noticeTimer;

  const elements = {
    killSwitch: $("#kill-switch"),
    killSwitchLabel: $("#kill-switch-label"),
    governanceStatus: $("#governance-status"),
    taskGovernanceStatus: $("#task-governance-status"),
    promptForm: $("#prompt-form"),
    promptInput: $("#prompt-input"),
    credentialSelect: $("#uie-credential"),
    externalConsent: $("#external-consent"),
    saveMemory: $("#save-memory"),
    uieStatus: $("#uie-status"),
    conversationLog: $("#conversation-log"),
    textItemForm: $("#text-item-form"),
    textItemInput: $("#text-item-input"),
    fileInput: $("#file-input"),
    uploadZone: $("#upload-zone"),
    mediaList: $("#media-list"),
    mediaCount: $("#media-count"),
    shareItems: $("#share-items"),
    copyItems: $("#copy-items"),
    deleteSelected: $("#delete-selected"),
    deleteAll: $("#delete-all"),
    appNotice: $("#app-notice"),
    vaultUnlockForm: $("#vault-unlock-form"),
    masterPassword: $("#master-password"),
    vaultMessage: $("#vault-message"),
    vaultBadge: $("#vault-badge"),
    vaultContent: $("#vault-content"),
    credentialForm: $("#credential-form"),
    credentialProvider: $("#credential-provider"),
    credentialLabel: $("#credential-label"),
    credentialSecret: $("#credential-secret"),
    credentialList: $("#credential-list"),
    vaultLock: $("#vault-lock"),
    pwaStatus: $("#pwa-status"),
    pumsSearch: $("#pums-search"),
    pumsList: $("#pums-list"),
    pumsCount: $("#pums-count")
  };

  try {
    killSwitchActive = window.localStorage.getItem("prometheus.governance.killSwitch.v1") === "on";
  } catch {
    notify("تعذر قراءة حالة الحوكمة المحفوظة في هذا المتصفح.", true);
  }

  function notify(message, isError = false) {
    window.clearTimeout(noticeTimer);
    elements.appNotice.textContent = message;
    elements.appNotice.classList.toggle("is-error", isError);
    elements.appNotice.hidden = false;
    noticeTimer = window.setTimeout(() => { elements.appNotice.hidden = true; }, 4200);
  }

  function setVaultMessage(message, isError = false) {
    elements.vaultMessage.textContent = message;
    elements.vaultMessage.style.color = isError ? "#ff969a" : "";
  }

  function setKillSwitch(active, persist = true) {
    killSwitchActive = active;
    if (active) activeTaskController?.abort();
    document.body.classList.toggle("is-killed", active);
    elements.killSwitch.setAttribute("aria-pressed", String(active));
    elements.killSwitch.classList.toggle("button-danger", !active);
    elements.killSwitch.classList.toggle("button-primary", active);
    elements.killSwitchLabel.textContent = active ? "إعادة تفعيل الواجهة" : "تفعيل الإيقاف الفوري";
    elements.governanceStatus.textContent = active ? "الإيقاف الفوري مفعّل" : "العمليات مفعّلة";
    elements.governanceStatus.classList.toggle("is-stopped", active);

    document.querySelectorAll("main button, main input, main textarea, main select").forEach((control) => {
      if (control === elements.killSwitch) return;
      control.disabled = active;
    });

    if (active) {
      window.PrometheusVault.lock();
      renderVaultLocked();
      notify("تم إيقاف التفاعل داخل الواجهة وقفل الخزنة.");
    } else {
      renderVaultState();
      notify("أُعيد تفعيل التفاعل داخل الواجهة.");
    }
    if (persist) {
      try {
        window.localStorage.setItem("prometheus.governance.killSwitch.v1", active ? "on" : "off");
      } catch {
        notify("تم تغيير حالة الإيقاف لهذه الجلسة، لكن تعذر حفظها على هذا الجهاز.", true);
      }
    }
    navigator.serviceWorker?.controller?.postMessage({ type: active ? "KILL_SWITCH" : "RESUME" });
  }

  function appendMessage(label, text) {
    const article = document.createElement("article");
    article.className = "chat-message";
    const body = document.createElement("div");
    const title = document.createElement("span");
    const message = document.createElement("p");
    title.className = "message-label";
    title.textContent = label;
    message.textContent = text;
    body.append(title, message);
    article.append(body);
    elements.conversationLog.append(article);
    elements.conversationLog.scrollTop = elements.conversationLog.scrollHeight;
  }

  function formatBytes(size) {
    if (size < 1024) return `${size} بايت`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} كيلوبايت`;
    return `${(size / (1024 * 1024)).toFixed(1)} ميغابايت`;
  }

  function addTextItem(text) {
    const file = new File([text], `ملاحظة-${new Date().toLocaleTimeString("ar")}.txt`, {
      type: "text/plain;charset=utf-8",
      lastModified: Date.now()
    });
    mediaItems.push({ id: window.crypto.randomUUID(), file, textContent: text });
    renderMedia();
  }

  function addFiles(files) {
    for (const file of files) {
      mediaItems.push({ id: window.crypto.randomUUID(), file, textContent: null, objectUrl: null });
    }
    renderMedia();
    if (files.length) notify(`أُضيف ${files.length} من الملفات إلى مكتبة هذه الجلسة.`);
  }

  function renderMedia() {
    elements.mediaList.replaceChildren();
    elements.mediaCount.textContent = `${mediaItems.length.toLocaleString("ar")} عناصر`;
    if (!mediaItems.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      const icon = document.createElement("span");
      const text = document.createElement("p");
      const hint = document.createElement("small");
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = "▱";
      text.textContent = "مكتبتك فارغة حالياً";
      hint.textContent = "أضف نصاً أو اختر ملفات لتظهر هنا";
      empty.append(icon, text, hint);
      elements.mediaList.append(empty);
      return;
    }

    for (const item of mediaItems) {
      const row = document.createElement("article");
      row.className = "media-item";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "media-select";
      checkbox.dataset.itemId = item.id;
      checkbox.setAttribute("aria-label", `تحديد ${item.file.name}`);
      const body = document.createElement("div");
      body.className = "media-item-body";
      const title = document.createElement("span");
      title.className = "media-item-title";
      title.title = item.file.name;
      title.textContent = item.file.name;
      const meta = document.createElement("small");
      meta.className = "media-meta";
      meta.textContent = `${item.file.type || "ملف"} · ${formatBytes(item.file.size)}`;
      body.append(title, meta);

      if (item.file.type.startsWith("image/") || item.file.type.startsWith("video/")) {
        item.objectUrl ||= URL.createObjectURL(item.file);
        const preview = document.createElement(item.file.type.startsWith("video/") ? "video" : "img");
        preview.className = "media-preview";
        preview.src = item.objectUrl;
        if (preview instanceof HTMLVideoElement) {
          preview.controls = true;
          preview.preload = "metadata";
        } else {
          preview.alt = `معاينة ${item.file.name}`;
        }
        body.append(preview);
      } else if (item.textContent !== null) {
        const preview = document.createElement("pre");
        preview.className = "text-preview";
        preview.textContent = item.textContent.slice(0, 700);
        body.append(preview);
      }
      row.append(checkbox, body);
      elements.mediaList.append(row);
    }
  }

  function selectedItems() {
    const ids = new Set(Array.from(elements.mediaList.querySelectorAll(".media-select:checked"), (input) => input.dataset.itemId));
    return mediaItems.filter((item) => ids.has(item.id));
  }

  async function itemText(item) {
    if (item.textContent !== null) return item.textContent;
    if (item.file.type.startsWith("text/") || /\.(txt|md|json|csv|log)$/i.test(item.file.name)) {
      return item.file.text();
    }
    return "";
  }

  async function buildShareText(items) {
    const parts = [];
    for (const item of items) {
      const text = await itemText(item);
      parts.push(text ? `— ${item.file.name}\n${text}` : `— ${item.file.name} (${formatBytes(item.file.size)})`);
    }
    return `مشاركة من PROMETHEUS\n\n${parts.join("\n\n")}`;
  }

  async function copyAll() {
    if (!mediaItems.length) {
      notify("لا توجد عناصر لنسخها.", true);
      return;
    }
    const text = await buildShareText(mediaItems);
    await navigator.clipboard.writeText(text);
    notify("نُسخت العناصر النصية وأسماء الملفات إلى الحافظة.");
  }

  async function shareSelected() {
    const items = selectedItems();
    if (!items.length) {
      notify("حدّد عنصراً واحداً على الأقل للمشاركة.", true);
      return;
    }
    const files = items.map((item) => item.file);
    if (navigator.share && navigator.canShare?.({ files })) {
      await navigator.share({ title: "مشاركة من PROMETHEUS", files });
      return;
    }
    const text = await buildShareText(items);
    if (navigator.share) {
      await navigator.share({ title: "مشاركة من PROMETHEUS", text });
    } else {
      await navigator.clipboard.writeText(text);
      notify("المشاركة المباشرة غير متاحة؛ نُسخ محتوى العناصر إلى الحافظة.");
    }
  }

  function removeItems(items) {
    const removing = new Set(items.map((item) => item.id));
    for (const item of items) {
      if (item.objectUrl) URL.revokeObjectURL(item.objectUrl);
    }
    for (let index = mediaItems.length - 1; index >= 0; index -= 1) {
      if (removing.has(mediaItems[index].id)) mediaItems.splice(index, 1);
    }
    renderMedia();
  }

  function renderVaultLocked() {
    elements.vaultContent.hidden = true;
    elements.vaultBadge.textContent = "مقفلة";
    elements.vaultBadge.classList.remove("is-open");
    elements.credentialList.replaceChildren();
    elements.masterPassword.value = "";
    updateCredentialOptions();
  }

  function updateCredentialOptions() {
    const previousValue = elements.credentialSelect.value;
    elements.credentialSelect.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = window.PrometheusVault.isUnlocked()
      ? "اختر مفتاح OpenAI أو Gemini"
      : "افتح الخزنة لاختيار مفتاح";
    elements.credentialSelect.append(placeholder);
    if (!window.PrometheusVault.isUnlocked()) return;

    for (const credential of window.PrometheusVault.list()) {
      if (!["OpenAI", "Gemini"].includes(credential.provider)) continue;
      const option = document.createElement("option");
      option.value = credential.id;
      option.textContent = `${credential.provider} · ${credential.label}`;
      elements.credentialSelect.append(option);
    }
    if (Array.from(elements.credentialSelect.options).some((option) => option.value === previousValue)) {
      elements.credentialSelect.value = previousValue;
    }
  }

  function renderCredentialList() {
    elements.credentialList.replaceChildren();
    for (const credential of window.PrometheusVault.list()) {
      const card = document.createElement("article");
      card.className = "credential-card";
      const details = document.createElement("div");
      const label = document.createElement("strong");
      const provider = document.createElement("small");
      label.textContent = credential.label;
      provider.textContent = `${credential.provider} · مشفّر`;
      details.append(label, provider);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "button button-quiet danger-text";
      remove.dataset.removeCredential = credential.id;
      remove.textContent = "حذف";
      remove.setAttribute("aria-label", `حذف ${credential.label}`);
      card.append(details, remove);
      elements.credentialList.append(card);
    }
    if (!elements.credentialList.childElementCount) {
      const empty = document.createElement("p");
      empty.className = "field-hint";
      empty.textContent = "لا توجد مفاتيح محفوظة.";
      elements.credentialList.append(empty);
    }
    updateCredentialOptions();
  }

  function renderVaultState() {
    const unlocked = window.PrometheusVault.isUnlocked();
    elements.vaultContent.hidden = !unlocked;
    elements.vaultBadge.textContent = unlocked ? "مفتوحة" : "مقفلة";
    elements.vaultBadge.classList.toggle("is-open", unlocked);
    if (unlocked) renderCredentialList();
    else updateCredentialOptions();
  }

  function setTaskRunning(running) {
    Array.from(elements.promptForm.elements).forEach((control) => {
      control.disabled = running || killSwitchActive;
    });
    elements.uieStatus.textContent = running
      ? "المهمة جارية عبر المزوّد المحدد؛ أوقفها بزر الإيقاف الفوري."
      : "لن يبدأ أي اتصال خارجي دون موافقتك لهذه المهمة.";
    elements.taskGovernanceStatus.textContent = running
      ? "مهمة خارجية قيد التشغيل"
      : "لا توجد مهمة خارجية قيد التشغيل";
  }

  function renderPums() {
    const allRecords = window.PrometheusPums.list();
    const query = elements.pumsSearch.value.trim();
    const records = query ? window.PrometheusPums.search(query, 40) : allRecords;
    elements.pumsCount.textContent = `${allRecords.length.toLocaleString("ar")} سجلات`;
    elements.pumsList.replaceChildren();
    if (!records.length) {
      const empty = document.createElement("p");
      empty.className = "field-hint";
      empty.textContent = query ? "لا توجد نتائج مطابقة." : "لم تُحفظ مهام بعد.";
      elements.pumsList.append(empty);
      return;
    }

    for (const record of records) {
      const row = document.createElement("article");
      row.className = "pums-record";
      const body = document.createElement("div");
      body.className = "pums-record-body";
      const title = document.createElement("strong");
      const meta = document.createElement("small");
      const summary = document.createElement("p");
      title.textContent = record.prompt;
      meta.textContent = `${new Date(record.createdAt).toLocaleString("ar")} · ${record.status}${record.credentialLabel ? ` · ${record.credentialLabel}` : ""}`;
      const lastOutput = record.outputs[record.outputs.length - 1];
      summary.textContent = lastOutput ? `${lastOutput.agent}: ${lastOutput.text.slice(0, 280)}` : "لا توجد مخرجات مكتملة.";
      body.append(title, meta, summary);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "button button-quiet danger-text";
      remove.dataset.deleteMemory = record.id;
      remove.textContent = "حذف";
      remove.setAttribute("aria-label", `حذف سجل ${record.prompt.slice(0, 60)}`);
      row.append(body, remove);
      elements.pumsList.append(row);
    }
  }

  elements.killSwitch.addEventListener("click", () => setKillSwitch(!killSwitchActive));
  elements.promptForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const prompt = elements.promptInput.value.trim();
    if (!prompt) return;
    if (!elements.externalConsent.checked) {
      appendMessage("توجيهك", prompt);
      appendMessage("وضع محلي", "لم تُرسل المهمة إلى أي مزوّد. فعّل الموافقة لكل مهمة لبدء تنسيق الأدوار السبعة.");
      elements.promptInput.value = "";
      return;
    }
    const saveMemory = elements.saveMemory.checked;
    elements.externalConsent.checked = false;
    elements.saveMemory.checked = false;
    if (!window.PrometheusVault.isUnlocked()) {
      notify("افتح الخزنة أولاً لاستخدام مفتاح المزوّد.", true);
      return;
    }
    const credential = window.PrometheusVault.list().find(({ id }) => id === elements.credentialSelect.value);
    if (!credential) {
      notify("اختر مفتاح OpenAI أو Gemini صالحاً من الخزنة.", true);
      return;
    }

    appendMessage("توجيهك", prompt);
    elements.promptInput.value = "";
    const controller = new AbortController();
    activeTaskController = controller;
    setTaskRunning(true);
    try {
      const memoryRecords = window.PrometheusPums.search(prompt, 3);
      const memory = memoryRecords.map((record) => {
        const priorOutputs = record.outputs.map((output) => `${output.agent}: ${output.text}`).join("\n");
        return `مهمة سابقة: ${record.prompt}\n${priorOutputs}`;
      }).join("\n\n").slice(0, 5000);
      const result = await window.PrometheusMAOS.run({
        prompt,
        credentialId: credential.id,
        memory,
        signal: controller.signal,
        onProgress: ({ task }) => {
          elements.uieStatus.textContent = `جارٍ تنفيذ دور: ${task.title}`;
        }
      });
      for (const output of result.outputs) appendMessage(output.agent, output.text);
      if (result.status !== "completed") {
        const failedTask = result.tasks.find((task) => task.status === "failed");
        appendMessage("حالة المهمة", failedTask
          ? `توقفت عند ${failedTask.title}: ${failedTask.error}`
          : "أُوقفت المهمة قبل اكتمال جميع الأدوار.");
      }
      if (saveMemory) {
        window.PrometheusPums.save({
          id: result.id,
          prompt,
          status: result.status,
          createdAt: result.createdAt,
          credentialLabel: `${credential.provider} · ${credential.label}`,
          outputs: result.outputs
        });
        renderPums();
      }
      notify(result.status === "completed" ? "اكتملت الأدوار السبعة." : "لم تكتمل جميع الأدوار؛ راجع الحالة والمخرجات الجزئية.", result.status !== "completed");
    } catch (error) {
      notify(error.message || "تعذر تشغيل المهمة.", true);
    } finally {
      activeTaskController = null;
      setTaskRunning(false);
    }
  });

  elements.textItemForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = elements.textItemInput.value.trim();
    if (!text) return;
    addTextItem(text);
    elements.textItemInput.value = "";
    notify("أُضيف النص إلى مكتبة الجلسة.");
  });
  elements.fileInput.addEventListener("change", () => {
    addFiles(Array.from(elements.fileInput.files || []));
    elements.fileInput.value = "";
  });
  for (const eventName of ["dragenter", "dragover"]) {
    elements.uploadZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      elements.uploadZone.classList.add("is-dragging");
    });
  }
  for (const eventName of ["dragleave", "drop"]) {
    elements.uploadZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      elements.uploadZone.classList.remove("is-dragging");
    });
  }
  elements.uploadZone.addEventListener("drop", (event) => addFiles(Array.from(event.dataTransfer?.files || [])));
  elements.shareItems.addEventListener("click", () => shareSelected().catch((error) => notify(error.message || "تعذرت مشاركة العناصر.", true)));
  elements.copyItems.addEventListener("click", () => copyAll().catch((error) => notify(error.message || "تعذر النسخ إلى الحافظة.", true)));
  elements.deleteSelected.addEventListener("click", () => {
    const items = selectedItems();
    if (!items.length) return notify("حدّد العناصر التي تريد حذفها.", true);
    removeItems(items);
    notify(`حُذف ${items.length} من العناصر المحددة.`);
  });
  elements.deleteAll.addEventListener("click", () => {
    if (!mediaItems.length) return notify("المكتبة فارغة بالفعل.");
    if (!window.confirm("سيُحذف كل محتوى مكتبة هذه الجلسة. هل تريد المتابعة؟")) return;
    removeItems(mediaItems.slice());
    notify("حُذفت جميع عناصر مكتبة الجلسة.");
  });

  elements.vaultUnlockForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const password = elements.masterPassword.value;
    try {
      const result = await window.PrometheusVault.unlock(password);
      if (killSwitchActive) {
        window.PrometheusVault.lock();
        return;
      }
      elements.masterPassword.value = "";
      renderVaultState();
      setVaultMessage(result.initialized ? "أُنشئت الخزنة المشفّرة. احتفظ بكلمتك الرئيسية؛ لا يمكن استعادتها." : "فُتحت الخزنة بنجاح.");
    } catch (error) {
      setVaultMessage(error.message || "تعذر فتح الخزنة.", true);
    }
  });
  elements.credentialForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    try {
      await window.PrometheusVault.add({
        provider: elements.credentialProvider.value,
        label: elements.credentialLabel.value.trim(),
        secret: elements.credentialSecret.value
      });
      elements.credentialLabel.value = "";
      elements.credentialSecret.value = "";
      renderCredentialList();
      setVaultMessage("حُفظ المفتاح مشفّراً على هذا الجهاز.");
    } catch (error) {
      setVaultMessage(error.message || "تعذر حفظ المفتاح.", true);
    }
  });
  elements.credentialList.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-remove-credential]");
    if (!button) return;
    try {
      if (activeTaskController && button.dataset.removeCredential === elements.credentialSelect.value) {
        activeTaskController.abort();
      }
      await window.PrometheusVault.remove(button.dataset.removeCredential);
      renderCredentialList();
      setVaultMessage("حُذف المفتاح من الخزنة.");
    } catch (error) {
      setVaultMessage(error.message || "تعذر حذف المفتاح.", true);
    }
  });
  elements.pumsSearch.addEventListener("input", () => {
    try {
      renderPums();
    } catch (error) {
      notify(error.message || "تعذرت قراءة ذاكرة PUMS.", true);
    }
  });
  elements.pumsList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-delete-memory]");
    if (!button) return;
    try {
      window.PrometheusPums.remove(button.dataset.deleteMemory);
      renderPums();
      notify("حُذف سجل الذاكرة المحلية.");
    } catch (error) {
      notify(error.message || "تعذر حذف سجل الذاكرة.", true);
    }
  });
  elements.vaultLock.addEventListener("click", () => {
    activeTaskController?.abort();
    window.PrometheusVault.lock();
    renderVaultLocked();
    setVaultMessage("قُفلت الخزنة وأُزيل مفتاح فك التشفير من الذاكرة.");
  });

  document.addEventListener("click", (event) => {
    if (killSwitchActive && !elements.killSwitch.contains(event.target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  document.addEventListener("submit", (event) => {
    if (killSwitchActive) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  if (killSwitchActive) setKillSwitch(true, false);
  else renderVaultLocked();
  try {
    renderPums();
  } catch (error) {
    notify(error.message || "تعذرت قراءة ذاكرة PUMS.", true);
  }
  try {
    setVaultMessage(
      window.PrometheusVault.isConfigured()
        ? "الخزنة مُهيأة. أدخل كلمتك الرئيسية لفتحها."
        : "الخزنة غير مهيأة. أنشئ كلمة رئيسية قوية واحفظها بأمان."
    );
  } catch (error) {
    setVaultMessage(error.message || "تعذر الوصول إلى التخزين المحلي.", true);
  }

  if ("serviceWorker" in navigator && window.isSecureContext) {
    navigator.serviceWorker.register(new URL("./sw.js", window.location.href))
      .then(() => { elements.pwaStatus.textContent = "جاهز للاستخدام دون اتصال"; })
      .catch(() => { elements.pwaStatus.textContent = "تعذر تفعيل وضع عدم الاتصال"; });
  } else {
    elements.pwaStatus.textContent = "التثبيت دون اتصال متاح عبر HTTPS";
  }
})();
