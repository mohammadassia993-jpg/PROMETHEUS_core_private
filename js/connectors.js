(function (global) {
  "use strict";

  const GITHUB_API = "https://api.github.com";
  const GOOGLE_API = "https://www.googleapis.com";
  const MAX_FILE_BYTES = 262144;
  const MAX_LINK_BYTES = 524288;

  function requireVault(vault, id, provider) {
    if (!vault || typeof vault.getSecret !== "function" || typeof id !== "string" || !id) {
      throw new Error("An unlocked encrypted vault credential is required.");
    }
    const credential = vault.getSecret(id);
    if (!credential || String(credential.provider).toLowerCase() !== provider ||
        typeof credential.secret !== "string" || !credential.secret.trim()) {
      throw new Error("The selected vault credential is not a valid " + provider + " credential.");
    }
    return credential.secret.trim();
  }

  function safeRepositoryPath(path) {
    if (typeof path !== "string" || !path || path.startsWith("/") ||
        path.split("/").some((part) => !part || part === "." || part === "..")) {
      throw new Error("Repository path is invalid.");
    }
    return path.split("/").map(encodeURIComponent).join("/");
  }

  function encodeBase64(value) {
    const bytes = new TextEncoder().encode(value);
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 0x8000) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
    }
    return global.btoa(binary);
  }

  function decodeBase64(value) {
    const binary = global.atob(value.replace(/\s/g, ""));
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }

  function createGitHubConnector(options) {
    const settings = options || {};
    if (!/^[A-Za-z0-9-]+$/.test(settings.owner || "") ||
        !/^[A-Za-z0-9_.-]+$/.test(settings.repo || "") ||
        typeof settings.vaultCredentialId !== "string" ||
        typeof settings.requestHumanApproval !== "function") {
      throw new Error("Owner, repository, vault credential, and human approval handler are required.");
    }
    const branch = settings.branch || "main";
    const fetchImpl = settings.fetch || global.fetch.bind(global);
    const vault = settings.vault || global.PrometheusVault;
    const repoRoot = GITHUB_API + "/repos/" + encodeURIComponent(settings.owner) + "/" + encodeURIComponent(settings.repo);

    async function request(url, init) {
      const token = requireVault(vault, settings.vaultCredentialId, "github");
      const response = await fetchImpl(url, {
        ...init,
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: "Bearer " + token,
          "X-GitHub-Api-Version": "2022-11-28",
          ...(init && init.headers ? init.headers : {})
        },
        credentials: "omit",
        referrerPolicy: "no-referrer"
      });
      return response;
    }

    return Object.freeze({
      async readFile(path, ref) {
        const encodedPath = safeRepositoryPath(path);
        const selectedRef = typeof ref === "string" && ref ? ref : branch;
        const url = repoRoot + "/contents/" + encodedPath + "?ref=" + encodeURIComponent(selectedRef);
        const response = await request(url, { method: "GET" });
        if (!response.ok) throw new Error("GitHub read failed with HTTP " + response.status + ".");
        const file = await response.json();
        if (file.type !== "file" || typeof file.content !== "string" || file.encoding !== "base64") {
          throw new Error("GitHub did not return a supported text file.");
        }
        const content = decodeBase64(file.content);
        if (new TextEncoder().encode(content).byteLength > MAX_FILE_BYTES) {
          throw new Error("GitHub file exceeds the 256 KiB read limit.");
        }
        return Object.freeze({ path: file.path, sha: file.sha, content });
      },

      async uploadNewFile(path, content, commitMessage) {
        const encodedPath = safeRepositoryPath(path);
        if (!(path.startsWith("js/") || path.startsWith("skills/"))) {
          throw new Error("Uploads are limited to new files under js/ or skills/.");
        }
        if (!/^feat\/[A-Za-z0-9._/-]+$/.test(branch) || branch.includes("..")) {
          throw new Error("Uploads require a non-main feature branch.");
        }
        if (typeof content !== "string" || !content.trim() ||
            new TextEncoder().encode(content).byteLength > MAX_FILE_BYTES) {
          throw new Error("Upload content must be non-empty text no larger than 256 KiB.");
        }
        const url = repoRoot + "/contents/" + encodedPath;
        const existing = await request(url + "?ref=" + encodeURIComponent(branch), { method: "GET" });
        if (existing.ok) throw new Error("Refusing to overwrite an existing repository file.");
        if (existing.status !== 404) throw new Error("GitHub existence check failed with HTTP " + existing.status + ".");

        const approval = await settings.requestHumanApproval(Object.freeze({
          action: "create-file",
          owner: settings.owner,
          repo: settings.repo,
          branch,
          path,
          content
        }));
        if (!approval || approval.approved !== true ||
            typeof approval.reviewer !== "string" || !approval.reviewer.trim()) {
          throw new Error("Human approval for the GitHub upload was not granted.");
        }

        const response = await request(url, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: typeof commitMessage === "string" && commitMessage.trim()
              ? commitMessage.trim().slice(0, 120)
              : "Add approved file " + path,
            content: encodeBase64(content),
            branch
          })
        });
        if (!response.ok) throw new Error("GitHub upload failed with HTTP " + response.status + ".");
        const result = await response.json();
        return Object.freeze({ path: result.content.path, sha: result.content.sha, reviewer: approval.reviewer.trim() });
      }
    });
  }

  function isPrivateHost(hostname) {
    const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") ||
        host === "::1" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80:")) return true;
    const pieces = host.split(".");
    if (pieces.length === 4 && pieces.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)) {
      const octets = pieces.map(Number);
      return octets[0] === 0 || octets[0] === 10 || octets[0] === 127 ||
        (octets[0] === 169 && octets[1] === 254) ||
        (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) ||
        (octets[0] === 192 && octets[1] === 168) || octets[0] >= 224;
    }
    return /^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host);
  }

  function extractText(source, contentType) {
    if (/html/i.test(contentType)) {
      if (typeof global.DOMParser !== "function") throw new Error("HTML parsing is unavailable in this environment.");
      const document = new global.DOMParser().parseFromString(source, "text/html");
      document.querySelectorAll("script,style,noscript,template,svg,iframe,object,form").forEach((node) => node.remove());
      return {
        title: (document.title || "").slice(0, 500),
        text: (document.body ? document.body.textContent : "").replace(/\s+/g, " ").trim()
      };
    }
    return { title: "", text: source.trim() };
  }

  async function processExternalLink(input, options) {
    const settings = options || {};
    if (typeof settings.deliverToAgent !== "function") {
      throw new Error("A host-provided agent delivery handler is required.");
    }
    let url;
    try {
      url = new URL(input);
    } catch (error) {
      throw new Error("A valid HTTPS link is required.");
    }
    if (url.protocol !== "https:" || url.username || url.password || isPrivateHost(url.hostname)) {
      throw new Error("Only public HTTPS links without embedded credentials are allowed.");
    }
    const fetchImpl = settings.fetch || global.fetch.bind(global);
    const response = await fetchImpl(url.href, {
      method: "GET",
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      headers: { Accept: "text/html, text/plain, application/json, application/xhtml+xml" }
    });
    if (!response.ok) throw new Error("External link fetch failed with HTTP " + response.status + ".");
    const contentType = response.headers.get("content-type") || "";
    if (!/^(text\/html|application\/xhtml\+xml|text\/plain|application\/json)(\s*;|$)/i.test(contentType)) {
      throw new Error("External link returned an unsupported content type.");
    }
    const declaredLength = Number(response.headers.get("content-length"));
    if (Number.isFinite(declaredLength) && declaredLength > MAX_LINK_BYTES) {
      throw new Error("External content exceeds the 512 KiB limit.");
    }
    const source = await response.text();
    if (new TextEncoder().encode(source).byteLength > MAX_LINK_BYTES) {
      throw new Error("External content exceeds the 512 KiB limit.");
    }
    const extracted = extractText(source, contentType);
    const payload = Object.freeze({
      sourceUrl: url.href,
      title: extracted.title,
      text: extracted.text.slice(0, 100000),
      contentType,
      trusted: false
    });
    await settings.deliverToAgent(payload);
    return payload;
  }

  function createGoogleApiAdapter(options) {
    const settings = options || {};
    if (typeof settings.vaultCredentialId !== "string" || !settings.vaultCredentialId) {
      throw new Error("A Google API credential from the encrypted vault is required.");
    }
    const vault = settings.vault || global.PrometheusVault;
    const fetchImpl = settings.fetch || global.fetch.bind(global);
    return Object.freeze({
      async get(path, query) {
        if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//") ||
            path.split("/").some((part) => part === "..")) {
          throw new Error("Google API path is invalid.");
        }
        const url = new URL(path, GOOGLE_API);
        if (url.origin !== GOOGLE_API) throw new Error("Google API requests must remain on the configured origin.");
        if (query && typeof query === "object") {
          Object.entries(query).forEach(([key, value]) => url.searchParams.set(key, String(value)));
        }
        const token = requireVault(vault, settings.vaultCredentialId, "google");
        const response = await fetchImpl(url.href, {
          method: "GET",
          credentials: "omit",
          referrerPolicy: "no-referrer",
          headers: { Accept: "application/json", Authorization: "Bearer " + token }
        });
        if (!response.ok) throw new Error("Google API request failed with HTTP " + response.status + ".");
        const body = await response.text();
        if (new TextEncoder().encode(body).byteLength > MAX_LINK_BYTES) {
          throw new Error("Google API response exceeds the 512 KiB limit.");
        }
        return JSON.parse(body);
      }
    });
  }

  global.PrometheusConnectors = Object.freeze({
    createGitHubConnector,
    processExternalLink,
    createGoogleApiAdapter
  });
})(window);
