(function () {
  "use strict";

  const STORAGE_KEY = "prometheus.localEncryptedVault.v1";
  const PBKDF2_ITERATIONS = 310000;
  let activeKey = null;
  let records = null;
  let generation = 0;

  function getCrypto() {
    if (!window.crypto?.subtle || !window.crypto.getRandomValues) {
      throw new Error("التشفير الآمن غير متاح في هذا المتصفح. افتح الموقع عبر HTTPS أو localhost.");
    }
    return window.crypto;
  }

  function toBase64(bytes) {
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return window.btoa(binary);
  }

  function fromBase64(value) {
    const binary = window.atob(value);
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
  }

  function randomBytes(length) {
    const bytes = new Uint8Array(length);
    getCrypto().getRandomValues(bytes);
    return bytes;
  }

  async function deriveKey(password, salt) {
    const cryptoApi = getCrypto();
    const material = await cryptoApi.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveKey"]
    );
    return cryptoApi.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
      material,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  async function encrypt(value, key, salt) {
    const iv = randomBytes(12);
    const plaintext = new TextEncoder().encode(JSON.stringify(value));
    const ciphertext = await getCrypto().subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
    return {
      version: 1,
      kdf: "PBKDF2-SHA-256",
      iterations: PBKDF2_ITERATIONS,
      salt: toBase64(salt),
      iv: toBase64(iv),
      ciphertext: toBase64(new Uint8Array(ciphertext))
    };
  }

  async function decrypt(envelope, key) {
    const plaintext = await getCrypto().subtle.decrypt(
      { name: "AES-GCM", iv: fromBase64(envelope.iv) },
      key,
      fromBase64(envelope.ciphertext)
    );
    const parsed = JSON.parse(new TextDecoder().decode(plaintext));
    if (!Array.isArray(parsed) || !parsed.every((record) =>
      record && typeof record.id === "string" &&
      typeof record.provider === "string" &&
      typeof record.label === "string" &&
      typeof record.secret === "string"
    )) {
      throw new Error("بيانات الخزنة غير صالحة.");
    }
    return parsed;
  }

  function readEnvelope() {
    const value = window.localStorage.getItem(STORAGE_KEY);
    if (!value) return null;
    const envelope = JSON.parse(value);
    if (envelope?.version !== 1 || typeof envelope.salt !== "string" ||
        typeof envelope.iv !== "string" || typeof envelope.ciphertext !== "string") {
      throw new Error("تعذرت قراءة تنسيق الخزنة المحفوظ.");
    }
    return envelope;
  }

  async function saveRecords(nextRecords) {
    if (!activeKey || !records) throw new Error("افتح الخزنة أولاً.");
    const operationGeneration = generation;
    const envelope = await encrypt(nextRecords, activeKey, fromBase64(readEnvelope().salt));
    if (generation !== operationGeneration || !activeKey) {
      throw new Error("أُوقفت العملية وقُفلت الخزنة.");
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    records = nextRecords;
  }

  window.PrometheusVault = Object.freeze({
    isConfigured() {
      return window.localStorage.getItem(STORAGE_KEY) !== null;
    },

    isUnlocked() {
      return activeKey !== null && records !== null;
    },

    async unlock(password) {
      if (typeof password !== "string" || password.length < 12) {
        throw new Error("استخدم كلمة رئيسية من ١٢ حرفاً على الأقل.");
      }
      const operationGeneration = generation;
      const envelope = readEnvelope();
      if (!envelope) {
        const salt = randomBytes(16);
        const key = await deriveKey(password, salt);
        const emptyEnvelope = await encrypt([], key, salt);
        if (generation !== operationGeneration) {
          throw new Error("أُوقفت العملية قبل فتح الخزنة.");
        }
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(emptyEnvelope));
        activeKey = key;
        records = [];
        return { initialized: true };
      }
      if (envelope.kdf !== "PBKDF2-SHA-256" || envelope.iterations !== PBKDF2_ITERATIONS) {
        throw new Error("إعدادات تشفير الخزنة غير مدعومة.");
      }
      const key = await deriveKey(password, fromBase64(envelope.salt));
      const unlockedRecords = await decrypt(envelope, key);
      if (generation !== operationGeneration) {
        throw new Error("أُوقفت العملية قبل فتح الخزنة.");
      }
      activeKey = key;
      records = unlockedRecords;
      return { initialized: false };
    },

    list() {
      if (!this.isUnlocked()) throw new Error("الخزنة مقفلة.");
      return records.map(({ id, provider, label, createdAt }) => ({ id, provider, label, createdAt }));
    },

    async add({ provider, label, secret }) {
      if (!this.isUnlocked()) throw new Error("الخزنة مقفلة.");
      if (typeof provider !== "string" || !provider.trim() ||
          typeof label !== "string" || !label.trim() ||
          typeof secret !== "string" || !secret.trim()) {
        throw new Error("أدخل المزوّد والاسم وقيمة المفتاح.");
      }
      const nextRecords = records.concat({
        id: window.crypto.randomUUID(),
        provider: provider.trim(),
        label: label.trim(),
        secret,
        createdAt: new Date().toISOString()
      });
      await saveRecords(nextRecords);
    },

    getSecret(id) {
      if (!this.isUnlocked()) throw new Error("افتح الخزنة أولاً.");
      const credential = records.find((record) => record.id === id);
      if (!credential) throw new Error("المفتاح المحدد غير موجود في الخزنة.");
      return {
        provider: credential.provider,
        label: credential.label,
        secret: credential.secret
      };
    },

    async remove(id) {
      if (!this.isUnlocked()) throw new Error("الخزنة مقفلة.");
      await saveRecords(records.filter((record) => record.id !== id));
    },

    lock() {
      generation += 1;
      activeKey = null;
      records = null;
    }
  });
})();
