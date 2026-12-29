import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";

// Dependency-free static distribution validator for OpenCode Chief Engineer.
// Minimum supported Node.js runtime: Node.js >= 18 (verified on Node.js v24).

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultRoot = path.resolve(__dirname, "..");

export const RELEASE_MANIFEST = Object.freeze([
  ".gitattributes",
  ".gitignore",
  "AGENTS.md",
  "LICENSE",
  "README.md",
  "README.zh-CN.md",
  "opencode.example.jsonc",
  "agents/red-team.md",
  "commands/arch.md",
  "commands/progress.md",
  "commands/save-progress.md",
  "scripts/check-config.mjs",
]);

const SYNTHETIC_IGNORED_PATHS = Object.freeze([
  "opencode.jsonc",
  "opencode.json",
  "service.json",
  "auth.json",
  ".env",
  ".env.example",
  ".env.local",
  "private.key",
  "private.pem",
  "example.bak",
  "example.log",
  "PROGRESS-example.md",
  "archive/example/001.md",
  "commands/unapproved.md",
  "agents/unapproved.md",
  "scripts/unapproved.mjs",
  "plugins/unapproved.js",
  "node_modules/example/index.js",
]);

const ALLOWED_PUBLIC_URLS = new Set([
  "https://opencode.ai/config.json",
  "https://opensource.org/license/mit",
  "https://github.com/d29817/opencode-chief-engineer",
  "https://github.com/d29817/opencode-chief-engineer/issues",
  "https://github.com/d29817/opencode-chief-engineer/releases",
]);

const ALLOWED_GLOBAL_SHELL_ALLOWS = new Set([
  "ls",
  "ls *",
  "dir",
  "dir *",
  "git status",
  "git status *",
  "git diff",
  "git log",
  "git branch",
]);

const ALLOWED_ENV_EXAMPLES = new Set([
  "*.env.example",
  "**/.env.example",
  "**/*.env.example",
]);

const REQUIRED_SUBAGENT_CREDENTIAL_DENIES = Object.freeze([
  ".aws/**",
  "**/.aws/**",
  ".kube/**",
  "**/.kube/**",
  ".npmrc",
  "**/.npmrc",
  ".netrc",
  "**/.netrc",
  "~/.local/share/opencode/opencode.db",
  "*opencode.db*",
  "auth.json",
  "*/auth.json",
  "service.json",
  "*/service.json",
  "credentials",
  "*/credentials",
  "*credentials.json",
  "*credentials.yaml",
  "*credentials.yml",
  "*credentials.env*",
]);

const FORBIDDEN_BROAD_SUBAGENT_READ_DENIES = Object.freeze([
  "*auth.json",
  "*service.json",
  "*credentials*",
  "**/*credentials*",
]);

const OS_JUNK_FILES = new Set([".DS_Store", "Thumbs.db", "desktop.ini"]);

const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

function isInsideRoot(realRoot, targetPath) {
  const rel = path.relative(realRoot, targetPath);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

function unquoteYamlScalar(raw) {
  const s = raw.trim();
  if (s.length >= 2 && ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'")))) {
    return s.slice(1, -1);
  }
  return s;
}

function assertNonEmptyQuotedDescription(raw, label) {
  assert(typeof raw === "string", `${label}: missing description`);
  const trimmed = raw.trim();
  const isDouble = /^"[^"\r\n]*"$/.test(trimmed);
  const isSingle = /^'[^'\r\n]*'$/.test(trimmed);
  assert(isDouble || isSingle, `${label}: description must be a single-line quoted string`);
  assert(unquoteYamlScalar(trimmed).trim().length > 0, `${label}: description must not be empty or whitespace-only`);
}

export function extractFrontmatter(src) {
  if (typeof src !== "string") return null;
  const norm = src.replace(/\r\n/g, "\n");
  if (norm.includes("\r")) return null;
  const m = norm.match(/^---\n([\s\S]*?)\n---\n/);
  return m && m[1].trim() ? m[1] : null;
}

export function extractBody(src) {
  if (typeof src !== "string") return null;
  const norm = src.replace(/\r\n/g, "\n");
  if (norm.includes("\r")) return null;
  const m = norm.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m || !m[1].trim()) return null;
  return m[2];
}

export function assertCommandFrontmatter(file, fm) {
  assert(fm !== null, `${file}: missing or malformed frontmatter`);
  const lines = fm.split("\n").filter(l => l.trim().length > 0);
  const seen = new Map();
  for (const line of lines) {
    const kv = line.match(/^([a-z_]+):\s*(.+)$/);
    assert(kv !== null, `${file}: invalid frontmatter entry`);
    assert(!seen.has(kv[1]), `${file}: duplicate frontmatter key '${kv[1]}'`);
    seen.set(kv[1], kv[2].trim());
  }
  assert(!seen.has("model"), `${file}: model pinning is not allowed`);
  assert(
    seen.size === 3 && seen.has("description") && seen.has("agent") && seen.has("subagent"),
    `${file}: unexpected or missing frontmatter keys`
  );
  assertNonEmptyQuotedDescription(seen.get("description"), file);
  assert(seen.get("agent") === "plan", `${file}: agent must be 'plan'`);
  assert(seen.get("subagent") === "false", `${file}: subagent must be false`);
}

export function parseRedTeamFrontmatter(fm) {
  assert(fm !== null, "agents/red-team.md: missing or malformed frontmatter");
  const lines = fm.split("\n");
  const topKeys = new Map();
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    if (line === "permissions:") {
      assert(!topKeys.has("permissions"), "agents/red-team.md: duplicate permissions block");
      const rules = [];
      i++;
      while (i < lines.length) {
        if (!lines[i].trim()) {
          i++;
          continue;
        }
        const mAct = lines[i].match(/^\s{2}-\s+action:\s*(.+)$/);
        assert(mAct !== null, "agents/red-team.md: malformed permission action line");
        const mRes = (lines[i + 1] || "").match(/^\s{4}resource:\s*(.+)$/);
        const mEff = (lines[i + 2] || "").match(/^\s{4}effect:\s*(allow|ask|deny)$/);
        assert(mRes !== null && mEff !== null, "agents/red-team.md: incomplete permission rule");
        rules.push({
          action: unquoteYamlScalar(mAct[1]),
          resource: unquoteYamlScalar(mRes[1]),
          effect: mEff[1],
        });
        i += 3;
      }
      topKeys.set("permissions", rules);
      break;
    }
    const kv = line.match(/^([a-z_]+):\s*(.+)$/);
    assert(kv !== null, "agents/red-team.md: invalid frontmatter line");
    assert(!topKeys.has(kv[1]), `agents/red-team.md: duplicate key '${kv[1]}'`);
    topKeys.set(kv[1], kv[2].trim());
    i++;
  }
  assert(!topKeys.has("model"), "agents/red-team.md: model pinning is not allowed");
  assert(topKeys.size === 4, "agents/red-team.md: unexpected or missing frontmatter keys");
  assertNonEmptyQuotedDescription(topKeys.get("description"), "agents/red-team.md");
  assert(
    topKeys.get("mode") === "subagent" &&
      topKeys.get("steps") === "15" &&
      Array.isArray(topKeys.get("permissions")),
    "agents/red-team.md: frontmatter metadata invalid"
  );
  return topKeys.get("permissions");
}

function assertNoWildcardActionNonDeny(rules, label) {
  const bad = rules.find(r => r.action === "*" && r.effect !== "deny");
  assert(!bad, `${label}: non-deny wildcard action rule forbidden (*:${bad?.resource}:${bad?.effect})`);
}

export function assertRedTeamFrontmatter(fm) {
  const rules = parseRedTeamFrontmatter(fm);
  assert(rules.length > 0, "agents/red-team.md: empty permissions list");
  assertNoWildcardActionNonDeny(rules, "agents/red-team.md");
  assert(
    rules[0].action === "*" && rules[0].resource === "*" && rules[0].effect === "deny",
    "agents/red-team.md: first rule must be deny-all (*:*:deny)"
  );
  const readWildcardIdx = rules.findIndex(
    (r, idx) => idx > 0 && r.action === "read" && r.resource === "*" && r.effect === "allow"
  );
  assert(readWildcardIdx !== -1, "agents/red-team.md: missing explicit read:*:allow after deny-all");
  const nonDeny = rules.filter(r => r.effect !== "deny");
  assert(
    nonDeny.length > 0 && nonDeny.every(r => r.action === "read"),
    "agents/red-team.md: non-read capability allowed or asked"
  );
  const firstReadDeny = rules.findIndex(r => r.action === "read" && r.effect === "deny");
  assert(firstReadDeny > readWildcardIdx, "agents/red-team.md: sensitive read denies must follow read:*:allow");
  for (let i = firstReadDeny; i < rules.length; i++) {
    if (rules[i].effect !== "deny") {
      assert(
        rules[i].action === "read" && ALLOWED_ENV_EXAMPLES.has(rules[i].resource) && rules[i].effect === "allow",
        `agents/red-team.md: unexpected reopening rule (${rules[i].action}:${rules[i].resource}:${rules[i].effect})`
      );
    }
  }
  const requiredEnvDenies = [".env", ".env.*", "*.env", "*.env.*", "**/.env", "**/.env.*"];
  let lastEnvDenyIdx = -1;
  for (const pat of requiredEnvDenies) {
    const idx = rules.findIndex(r => r.action === "read" && r.resource === pat && r.effect === "deny");
    assert(idx !== -1, `agents/red-team.md: missing sensitive read deny '${pat}'`);
    if (idx > lastEnvDenyIdx) lastEnvDenyIdx = idx;
  }
  for (const ex of ALLOWED_ENV_EXAMPLES) {
    const idx = rules.findIndex(r => r.action === "read" && r.resource === ex && r.effect === "allow");
    assert(idx > lastEnvDenyIdx, `agents/red-team.md: missing '${ex}' allow after .env denies`);
  }
  for (const pat of [
    "*.pem",
    "*.key",
    "*id_rsa*",
    "*id_ed25519*",
    "*id_ecdsa*",
    "~/.config/opencode/auth.json",
    "~/.config/opencode/service.json",
    "~/.local/share/opencode/auth.json",
    ...REQUIRED_SUBAGENT_CREDENTIAL_DENIES,
  ]) {
    assert(
      rules.some(r => r.action === "read" && r.resource === pat && r.effect === "deny"),
      `agents/red-team.md: missing sensitive read deny '${pat}'`
    );
  }
  for (const broad of FORBIDDEN_BROAD_SUBAGENT_READ_DENIES) {
    assert(
      !rules.some(r => r.action === "read" && r.resource === broad && r.effect === "deny"),
      `agents/red-team.md: overly broad read deny '${broad}' risks false-blocking ordinary code`
    );
  }
  return rules;
}

export function parseJsonc(rawSrc) {
  assert(typeof rawSrc === "string", "JSONC input must be a string");
  const src = rawSrc.startsWith("\uFEFF") ? rawSrc.slice(1) : rawSrc;
  let s = "", i = 0, inStr = false, esc = false;
  while (i < src.length) {
    const c = src[i], n = src[i + 1];
    if (inStr) {
      s += c;
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      i++;
    } else if (c === '"') {
      inStr = true;
      s += c;
      i++;
    } else if (c === "/" && n === "/") {
      i += 2;
      while (i < src.length && src[i] !== "\n") i++;
    } else if (c === "/" && n === "*") {
      i += 2;
      s += " ";
      while (i + 1 < src.length && !(src[i] === "*" && src[i + 1] === "/")) {
        if (src[i] === "\n") s += "\n";
        i++;
      }
      assert(i + 1 < src.length && src[i] === "*" && src[i + 1] === "/", "Unclosed block comment in JSONC");
      i += 2;
    } else {
      s += c;
      i++;
    }
  }
  assert(!inStr, "Unclosed string literal in JSONC");
  let out = "";
  inStr = false;
  esc = false;
  for (i = 0; i < s.length; i++) {
    const c = s[i];
    if (inStr) {
      out += c;
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') {
      inStr = true;
      out += c;
      continue;
    }
    if (c === ",") {
      let j = i + 1;
      while (j < s.length && /\s/.test(s[j])) j++;
      if (s[j] === "}" || s[j] === "]") {
        let p = out.length - 1;
        while (p >= 0 && /\s/.test(out[p])) p--;
        const prev = p >= 0 ? out[p] : "";
        if (prev && prev !== "[" && prev !== "{" && prev !== ",") {
          continue;
        }
      }
    }
    out += c;
  }
  return JSON.parse(out);
}

function collectRegularInventory(rootDir, realRoot) {
  const found = [];
  function walk(relDir) {
    const absDir = relDir ? path.join(rootDir, relDir) : rootDir;
    const stDir = fs.lstatSync(absDir);
    assert(!stDir.isSymbolicLink() && stDir.isDirectory(), `Invalid or symlinked directory: ${relDir || "."}`);
    const resolvedDir = fs.realpathSync(absDir);
    assert(isInsideRoot(realRoot, resolvedDir), `Directory escapes distribution root: ${relDir || "."}`);
    for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
      if (!relDir && entry.name === ".git") continue;
      const relPath = relDir ? `${relDir}/${entry.name}` : entry.name;
      const absPath = path.join(rootDir, relPath);
      const st = fs.lstatSync(absPath);
      assert(!st.isSymbolicLink(), `Symlink or reparse point rejected in release tree: ${relPath}`);
      const resolved = fs.realpathSync(absPath);
      assert(isInsideRoot(realRoot, resolved), `Path escapes distribution root: ${relPath}`);
      if (st.isDirectory()) {
        walk(relPath);
      } else if (st.isFile()) {
        found.push(relPath);
      } else {
        throw new Error(`Unsupported filesystem entry in release tree: ${relPath}`);
      }
    }
  }
  walk("");
  return found.sort();
}

function assertValidPermissionRuleArray(arr, label) {
  assert(Array.isArray(arr) && arr.length > 0, `${label}: expected non-empty permissions array`);
  for (const r of arr) {
    assert(
      r &&
        typeof r === "object" &&
        !Array.isArray(r) &&
        Object.keys(r).length === 3 &&
        typeof r.action === "string" &&
        r.action.length > 0 &&
        typeof r.resource === "string" &&
        r.resource.length > 0 &&
        ["allow", "ask", "deny"].includes(r.effect),
      `${label}: invalid V2 permission rule shape`
    );
  }
}

export function runValidation(root = defaultRoot, logger = console, overrides = null) {
  let failed = false;
  const hasOverride = rel => Boolean(overrides && Object.prototype.hasOwnProperty.call(overrides, rel));
  const readRawBuffer = rel => {
    if (hasOverride(rel)) {
      const val = overrides[rel];
      return Buffer.isBuffer(val) || val instanceof Uint8Array ? Buffer.from(val) : Buffer.from(String(val), "utf8");
    }
    return fs.readFileSync(path.join(root, rel));
  };
  const readUtf8 = rel => (hasOverride(rel) ? readRawBuffer(rel).toString("utf8") : fs.readFileSync(path.join(root, rel), "utf8"));
  const expectedSorted = [...RELEASE_MANIFEST].sort();

  function check(name, fn) {
    try {
      const note = fn();
      logger.log(`PASS [${name}]${note ? " - " + note : ""}`);
    } catch (err) {
      failed = true;
      logger.error(`FAIL [${name}] - ${err.message}`);
    }
  }

  function skip(name, reason) {
    logger.log(`SKIP [${name}] - ${reason}`);
  }

  let cfg;
  let diskInventory = [];

  check("1. Portable Configuration & Release Structure", () => {
    assert(fs.existsSync(root), "Distribution root does not exist");
    const rootLstat = fs.lstatSync(root);
    assert(!rootLstat.isSymbolicLink() && rootLstat.isDirectory(), "Distribution root must be a real directory");
    const realRoot = fs.realpathSync(root);

    assert(!fs.existsSync(path.join(root, "opencode.jsonc")), "Active opencode.jsonc must not exist in public release");
    assert(!fs.existsSync(path.join(root, "opencode.json")), "Active opencode.json must not exist in public release");

    for (const rel of RELEASE_MANIFEST) {
      const abs = path.join(root, rel);
      assert(fs.existsSync(abs), `Missing required release file: ${rel}`);
      const st = fs.lstatSync(abs);
      assert(!st.isSymbolicLink() && st.isFile(), `Release entry must be a regular non-symlink file: ${rel}`);
      assert(isInsideRoot(realRoot, fs.realpathSync(abs)), `Release file escapes root: ${rel}`);
    }

    diskInventory = collectRegularInventory(root, realRoot);
    for (const f of diskInventory) {
      if (!RELEASE_MANIFEST.includes(f)) {
        const hint = OS_JUNK_FILES.has(path.basename(f))
          ? " (OS metadata file detected; validate in a freshly extracted folder or remove OS-generated hidden files)"
          : "";
        throw new Error(`Unexpected file in release directory: ${f}${hint}`);
      }
    }
    assert(
      JSON.stringify(diskInventory) === JSON.stringify(expectedSorted),
      `Expected ${RELEASE_MANIFEST.length} release files, found ${diskInventory.length}`
    );

    cfg = parseJsonc(readUtf8("opencode.example.jsonc"));
    assert(cfg && typeof cfg === "object" && !Array.isArray(cfg), "opencode.example.jsonc root must be an object");
    assert(cfg.$schema === "https://opencode.ai/config.json", "Official OpenCode $schema URL missing or invalid");
    assert(cfg.share === "disabled", "Expected share: 'disabled' privacy default");

    const forbiddenTopKeys = [
      "policies",
      "providers",
      "provider",
      "model",
      "small_model",
      "apiKey",
      "auth",
      "websearch",
      "compaction",
      "experimental",
      "mcp",
      "plugin",
      "plugins",
      "permission",
      "agent",
    ];
    for (const k of forbiddenTopKeys) {
      assert(!(k in cfg), `Disallowed, dropped, or legacy V1 key in opencode.example.jsonc: '${k}'`);
    }
    const allowedTopKeys = new Set(["$schema", "share", "permissions", "agents"]);
    for (const k of Object.keys(cfg)) {
      assert(allowedTopKeys.has(k), `Unexpected top-level key in opencode.example.jsonc: '${k}'`);
    }

    assertValidPermissionRuleArray(cfg.permissions, "permissions");
    assert(cfg.agents && typeof cfg.agents === "object" && !Array.isArray(cfg.agents), "Expected V2 agents object");
    const agentNames = Object.keys(cfg.agents).sort();
    assert(JSON.stringify(agentNames) === '["explore","plan"]', `Unexpected agents in template: ${agentNames.join(", ")}`);
    for (const [name, agentCfg] of Object.entries(cfg.agents)) {
      assert(agentCfg && typeof agentCfg === "object", `Invalid agent block: ${name}`);
      assert(!("model" in agentCfg) && !("provider" in agentCfg), `Agent '${name}' must not pin model or provider`);
    }

    return `${RELEASE_MANIFEST.length}/${RELEASE_MANIFEST.length} files present; V2 template fields & project constraints checked`;
  });

  check("2. Commands & Agent Frontmatter", () => {
    const shellInterpRe = /!`[^`]*`|^!\S|\$\(/m;
    for (const cmd of ["commands/arch.md", "commands/save-progress.md"]) {
      const txt = readUtf8(cmd);
      assertCommandFrontmatter(cmd, extractFrontmatter(txt));
      const body = extractBody(txt);
      assert(body !== null && body.trim().length > 0, `${cmd}: empty markdown body after frontmatter`);
      assert((body.match(/\$ARGUMENTS/g) || []).length === 1, `${cmd}: body must contain exactly one $ARGUMENTS placeholder`);
      assert(!/\$[1-9]\b/.test(body), `${cmd}: body must not use positional placeholders`);
      assert(!shellInterpRe.test(txt), `${cmd}: must not contain executable shell interpolation`);
    }

    const progressTxt = readUtf8("commands/progress.md");
    assertCommandFrontmatter("commands/progress.md", extractFrontmatter(progressTxt));
    const progressBody = extractBody(progressTxt);
    assert(progressBody !== null && progressBody.trim().length > 0, "commands/progress.md: empty markdown body after frontmatter");
    assert(!/\$ARGUMENTS\b|\$[1-9]\b/.test(progressTxt), "commands/progress.md must take zero argument placeholders");
    assert(!shellInterpRe.test(progressTxt), "commands/progress.md must not contain executable shell interpolation");

    const redTeamTxt = readUtf8("agents/red-team.md");
    const redTeamBody = extractBody(redTeamTxt);
    assert(redTeamBody !== null && redTeamBody.trim().length > 0, "agents/red-team.md: empty markdown body after frontmatter");
    for (const field of ["VERDICT", "FINDINGS", "GAPS", "NEXT"]) {
      assert(new RegExp(`^${field}:`, "m").test(redTeamBody), `agents/red-team.md: missing required output field '${field}:'`);
    }

    const mdFiles = ["commands/arch.md", "commands/progress.md", "commands/save-progress.md", "agents/red-team.md"];
    for (const f of mdFiles) {
      const lf = readUtf8(f).replace(/\r\n/g, "\n");
      const crlf = lf.replace(/\n/g, "\r\n");
      const fmLf = extractFrontmatter(lf);
      const fmCrlf = extractFrontmatter(crlf);
      assert(fmLf !== null && fmLf === fmCrlf, `${f}: LF/CRLF frontmatter extraction mismatch`);
      if (f === "agents/red-team.md") assertRedTeamFrontmatter(fmCrlf);
      else assertCommandFrontmatter(f, fmCrlf);
    }

    const badFrontmatterSamples = [
      "# No frontmatter\nBody\n",
      "---\r\ndescription: \"unclosed\"\r\nagent: plan\r\n",
      "---\r\n   \r\n---\r\nBody\r\n",
      "prefix\r\n---\r\ndescription: \"x\"\r\nagent: plan\r\nsubagent: false\r\n---\r\nBody\r\n",
      "---\ndescription: \"x\"\ragent: plan\nsubagent: false\n---\nBody\n",
    ];
    for (const bad of badFrontmatterSamples) {
      assert(extractFrontmatter(bad) === null, "Malformed or missing frontmatter sample falsely accepted");
    }

    const badCommandFmSamples = [
      'description: ""\nagent: plan\nsubagent: false',
      'description: "   "\nagent: plan\nsubagent: false',
      'description: "valid"\nagent: build\nsubagent: false',
      'description: "valid"\nagent: plan\nsubagent: true',
      'description: "valid"\nagent: plan\nsubagent: false\nmodel: pinned-model',
      'description: "valid"\nagent: plan\nagent: build\nsubagent: false',
    ];
    for (const badCmd of badCommandFmSamples) {
      let rejected = false;
      try {
        assertCommandFrontmatter("synthetic-cmd.md", badCmd);
      } catch {
        rejected = true;
      }
      assert(rejected, "Invalid command frontmatter sample falsely accepted");
    }

    return `LF/CRLF frontmatter & non-empty bodies checked (${mdFiles.length} files) + malformed/invalid samples rejected`;
  });

  check("3. Static Permission Declarations (static rule audit, not runtime engine)", () => {
    assert(cfg, "Parsed configuration unavailable");
    const gp = cfg.permissions;
    const hasRule = (arr, a, r, e) => arr.some(x => x.action === a && x.resource === r && x.effect === e);

    assertNoWildcardActionNonDeny(gp, "Global permissions");
    assert(!gp.some(x => x.action === "list"), "Global permissions must not contain deprecated/unsupported 'list' action");

    // Global webfetch & websearch ask rules without later reopening to allow
    const webfetchAskIdx = gp.findIndex(x => x.action === "webfetch" && x.resource === "*" && x.effect === "ask");
    assert(webfetchAskIdx !== -1, "Global permissions missing webfetch:*:ask");
    assert(
      !gp.slice(webfetchAskIdx + 1).some(x => x.action === "webfetch" && x.effect === "allow"),
      "Global webfetch:*:ask reopened by a later webfetch allow rule"
    );

    const websearchAskIdx = gp.findIndex(x => x.action === "websearch" && x.resource === "*" && x.effect === "ask");
    assert(websearchAskIdx !== -1, "Global permissions missing websearch:*:ask");
    assert(
      !gp.slice(websearchAskIdx + 1).some(x => x.action === "websearch" && x.effect === "allow"),
      "Global websearch:*:ask reopened by a later websearch allow rule"
    );

    // Global execute (Code Mode) and 2.6.7 standalone session/worktree/automation hard denies
    // without later reopening to allow or ask
    const requiredGlobalToolDenies = [
      "execute",
      "opencode_session_*",
      "opencode_worktree_*",
      "automation_*",
    ];
    const matchesDeniedToolAction = (candidate, pattern) =>
      candidate === pattern || (pattern.endsWith("_*") && candidate.startsWith(pattern.slice(0, -1)));
    for (const deniedAct of requiredGlobalToolDenies) {
      const denyIdx = gp.findIndex(x => x.action === deniedAct && x.resource === "*" && x.effect === "deny");
      assert(denyIdx !== -1, `Global permissions missing ${deniedAct}:*:deny`);
      assert(
        !gp.slice(denyIdx + 1).some(x => matchesDeniedToolAction(x.action, deniedAct) && x.effect !== "deny"),
        `Global ${deniedAct}:*:deny reopened by a later allow/ask rule`
      );
    }

    // Global external_directory baseline and sensitive directory denies
    const extAskIdx = gp.findIndex(x => x.action === "external_directory" && x.resource === "*" && x.effect === "ask");
    assert(extAskIdx !== -1, "Global permissions missing external_directory:*:ask");
    assert(!gp.some(x => x.action === "external_directory" && x.effect === "allow"), "Global permissions must not allow external_directory unconditionally");
    const extDenies = gp.filter((x, idx) => idx > extAskIdx && x.action === "external_directory" && x.effect === "deny");
    assert(extDenies.length > 0, "Global permissions missing sensitive external_directory deny rules");
    for (const extDeny of [
      "*.secrets*",
      "*.ssh*",
      "*.aws*",
      "*.kube*",
      "*Chrome*User Data*",
      "*Edge*User Data*",
      "*Firefox*Profiles*",
    ]) {
      const dIdx = gp.findIndex(x => x.action === "external_directory" && x.resource === extDeny && x.effect === "deny");
      assert(dIdx > extAskIdx, `Global permissions missing sensitive external_directory deny '${extDeny}' after external_directory:*:ask`);
    }

    // Global shell allowlist + redirection & Env: ask + catastrophic denies
    const shellAskIdx = gp.findIndex(x => x.action === "shell" && x.resource === "*" && x.effect === "ask");
    assert(shellAskIdx !== -1, "Global permissions missing conservative shell:*:ask baseline");

    let lastShellAllowIdx = -1;
    for (let idx = 0; idx < gp.length; idx++) {
      const r = gp[idx];
      if (r.action === "shell" && r.effect === "allow") {
        assert(idx > shellAskIdx, `Global shell allow '${r.resource}' must follow shell:*:ask`);
        assert(
          ALLOWED_GLOBAL_SHELL_ALLOWS.has(r.resource),
          `Global permissions contain unapproved shell allow rule '${r.resource}'`
        );
        lastShellAllowIdx = idx;
      }
    }
    for (const reqShellAllow of ALLOWED_GLOBAL_SHELL_ALLOWS) {
      assert(hasRule(gp, "shell", reqShellAllow, "allow"), `Global permissions missing required read-only shell allow '${reqShellAllow}'`);
    }

    const redirAskIdx = gp.findIndex(x => x.action === "shell" && x.resource === "*>*" && x.effect === "ask");
    assert(redirAskIdx > lastShellAllowIdx, "Global permissions missing shell '*>*' ask rule after all read-only shell allows");
    const colonAskIdx = gp.findIndex(x => x.action === "shell" && x.resource === "*:*" && x.effect === "ask");
    assert(colonAskIdx > lastShellAllowIdx, "Global permissions missing shell '*:*' ask rule after all read-only shell allows");
    const lastShellGuardAskIdx = Math.max(redirAskIdx, colonAskIdx);
    assert(
      !gp.slice(Math.min(redirAskIdx, colonAskIdx) + 1).some(x => x.action === "shell" && x.effect === "allow"),
      "Global shell '*>*' / '*:*' ask rules must not be followed by later shell allow rules"
    );

    for (const catDeny of [
      "format *",
      "diskpart*",
      "rm -rf /",
      "rm -rf /?",
      "rm -rf / *",
      "rm -rf ~",
      "rm -rf ~/",
      "rm -rf ~/?",
      "rm -rf ~ *",
      "rm -rf ~/ *",
      "*Remove-Item* C:\\",
      "*Remove-Item* C:\\ *",
      "*Remove-Item* C:\\?",
      "*rd /s /q C:\\",
      "*rd /s /q C:\\ *",
      "*rd /s /q C:\\?",
      "*rmdir /s /q C:\\",
      "*rmdir /s /q C:\\ *",
      "*rmdir /s /q C:\\?",
      "*del /f /s /q C:\\",
      "*del /f /s /q C:\\ *",
      "*del /f /s /q C:\\?",
    ]) {
      const idx = gp.findIndex(x => x.action === "shell" && x.resource === catDeny && x.effect === "deny");
      assert(idx > lastShellGuardAskIdx, `Global permissions missing catastrophic shell deny '${catDeny}' after shell allow/ask rules`);
      assert(
        !gp.slice(idx + 1).some(x => x.action === "shell" && x.effect !== "deny"),
        `Catastrophic shell deny '${catDeny}' must not be followed by later shell allow/ask rules`
      );
    }

    // Global sensitive read & edit protections (ambiguous filenames ask, explicit paths deny, .env.example allow)
    const readAllowIdx = gp.findIndex(x => x.action === "read" && x.resource === "*" && x.effect === "allow");
    const firstReadDenyIdx = gp.findIndex(x => x.action === "read" && x.effect === "deny");
    assert(readAllowIdx !== -1 && firstReadDenyIdx > readAllowIdx, "Global read:*:allow must precede sensitive read denies");
    for (const amb of ["*auth.json", "*service.json", "*credentials*"]) {
      const rAskIdx = gp.findIndex(x => x.action === "read" && x.resource === amb && x.effect === "ask");
      assert(rAskIdx > readAllowIdx && rAskIdx < firstReadDenyIdx, `Global read '${amb}' must be ask before explicit denies`);
    }
    for (let i = firstReadDenyIdx; i < gp.length; i++) {
      if (gp[i].action === "read" && gp[i].effect !== "deny") {
        assert(
          ALLOWED_ENV_EXAMPLES.has(gp[i].resource) && gp[i].effect === "allow",
          `Unexpected global read rule after sensitive denies: ${gp[i].resource}:${gp[i].effect}`
        );
      }
    }

    const firstEditDenyIdx = gp.findIndex(x => x.action === "edit" && x.effect === "deny");
    assert(firstEditDenyIdx !== -1, "Global sensitive edit denies missing");
    for (const amb of ["*auth.json", "*service.json", "*credentials*"]) {
      const eAskIdx = gp.findIndex(x => x.action === "edit" && x.resource === amb && x.effect === "ask");
      assert(eAskIdx !== -1 && eAskIdx < firstEditDenyIdx, `Global edit '${amb}' must be ask before explicit denies`);
    }
    const requiredWorktreeEditDenies = [
      "~/.local/share/opencode/worktree/**",
      "**/opencode/worktree/**",
    ];
    for (const wtPat of requiredWorktreeEditDenies) {
      const wtDenyIdx = gp.findIndex(x => x.action === "edit" && x.resource === wtPat && x.effect === "deny");
      assert(wtDenyIdx !== -1, `Global permissions missing worktree edit deny '${wtPat}'`);
      const reopened = gp.slice(wtDenyIdx + 1).find(x => (x.action === "edit" || x.action === "*") && x.effect !== "deny");
      assert(
        !reopened,
        `Global worktree edit deny '${wtPat}' reopened by a later edit rule (${reopened?.action}:${reopened?.resource}:${reopened?.effect})`
      );
    }
    for (let i = firstEditDenyIdx; i < gp.length; i++) {
      if (gp[i].action === "edit" && gp[i].effect !== "deny") {
        assert(
          ALLOWED_ENV_EXAMPLES.has(gp[i].resource) && gp[i].effect === "allow",
          `Unexpected global edit rule after sensitive denies: ${gp[i].resource}:${gp[i].effect}`
        );
      }
    }

    const requiredSensitivePaths = [
      ".env",
      ".env.*",
      "*.env",
      "*.env.*",
      "**/.env",
      "**/.env.*",
      "*.pem",
      "*.key",
      "*id_rsa*",
      "*id_ed25519*",
      "*id_ecdsa*",
      "*.kdbx",
      "**/*.kdbx",
      ".secrets/**",
      "~/.secrets/**",
      "**/.secrets/**",
      ".ssh/**",
      "~/.ssh/**",
      "**/.ssh/**",
      ".aws/**",
      "~/.aws/**",
      "**/.aws/**",
      ".kube/**",
      "~/.kube/**",
      "**/.kube/**",
      ".npmrc",
      "~/.npmrc",
      "**/.npmrc",
      ".netrc",
      "~/.netrc",
      "**/.netrc",
      "~/.config/opencode/auth.json",
      "~/.config/opencode/service.json",
      "~/.local/share/opencode/auth.json",
      "~/.local/share/opencode/opencode.db",
      "*opencode.db*",
      "*Chrome*User Data*",
      "*Edge*User Data*",
      "*Firefox*Profiles*",
      "*Google/Chrome/*",
      "*google-chrome*",
      "*mozilla/firefox*",
    ];
    for (const pat of requiredSensitivePaths) {
      assert(hasRule(gp, "read", pat, "deny"), `Global missing read deny '${pat}'`);
      assert(hasRule(gp, "edit", pat, "deny"), `Global missing edit deny '${pat}'`);
    }
    for (const act of ["read", "edit"]) {
      const lastEnvDeny = Math.max(
        ...gp.map((x, idx) => (x.action === act && x.effect === "deny" && x.resource.includes(".env") ? idx : -1))
      );
      for (const ex of ALLOWED_ENV_EXAMPLES) {
        const exIdx = gp.findIndex(x => x.action === act && x.resource === ex && x.effect === "allow");
        assert(exIdx > lastEnvDeny, `Global ${act} missing '${ex}' allow after .env denies`);
      }
    }

    // Plan restrictions
    const planObj = cfg.agents.plan;
    assert(Object.keys(planObj).length === 1 && "permissions" in planObj, "agents.plan must declare only permissions");
    const pp = planObj.permissions;
    assertValidPermissionRuleArray(pp, "agents.plan.permissions");
    assertNoWildcardActionNonDeny(pp, "agents.plan.permissions");
    for (const deniedAct of requiredGlobalToolDenies) {
      assert(
        !pp.some(x => matchesDeniedToolAction(x.action, deniedAct) && x.effect !== "deny"),
        `agents.plan must not allow or ask ${deniedAct}`
      );
    }
    assert(!pp.some(x => x.action === "shell" && x.effect === "allow"), "agents.plan must not contain shell allow rules");

    const planExtSingleIdx = pp.findIndex(
      x => x.action === "external_directory" && x.resource === "~/.opencode/plan/*" && x.effect === "allow"
    );
    const planExtDeepIdx = pp.findIndex(
      x => x.action === "external_directory" && x.resource === "~/.opencode/plan/**" && x.effect === "allow"
    );
    assert(planExtSingleIdx !== -1 && planExtDeepIdx !== -1, "agents.plan missing ~/.opencode/plan/* or ~/.opencode/plan/** external_directory allow");
    const allowedPlanExt = new Set(["~/.opencode/plan/*", "~/.opencode/plan/**"]);
    assert(
      !pp.some(x => x.action === "external_directory" && x.effect !== "deny" && !allowedPlanExt.has(x.resource)),
      "agents.plan contains unexpected external_directory allow/ask rule"
    );
    const lastPlanExtAllowIdx = Math.max(planExtSingleIdx, planExtDeepIdx);
    for (const extDeny of ["*.secrets*", "*.ssh*", "*Chrome*User Data*"]) {
      const dIdx = pp.findIndex(x => x.action === "external_directory" && x.resource === extDeny && x.effect === "deny");
      assert(dIdx > lastPlanExtAllowIdx, `agents.plan external_directory deny '${extDeny}' missing or before allow`);
    }

    // Plan explicit edit defense-in-depth
    const planEditDenyIdx = pp.findIndex(x => x.action === "edit" && x.resource === "*" && x.effect === "deny");
    assert(planEditDenyIdx !== -1, "agents.plan missing explicit edit:*:deny guard");
    const planEditSingleIdx = pp.findIndex(x => x.action === "edit" && x.resource === "~/.opencode/plan/*" && x.effect === "allow");
    const planEditDeepIdx = pp.findIndex(x => x.action === "edit" && x.resource === "~/.opencode/plan/**" && x.effect === "allow");
    assert(
      planEditSingleIdx > planEditDenyIdx && planEditDeepIdx > planEditDenyIdx,
      "agents.plan missing ~/.opencode/plan/* or ~/.opencode/plan/** edit allow after edit:*:deny"
    );
    assert(
      !pp.some(x => x.action === "edit" && x.effect !== "deny" && !allowedPlanExt.has(x.resource)),
      "agents.plan contains unexpected edit allow/ask outside ~/.opencode/plan/"
    );

    for (const r of [
      "npm i",
      "npm i *",
      "npm ci",
      "npm ci *",
      "npm install",
      "npm install *",
      "npm run *",
      "npm test*",
      "pip install *",
    ]) {
      assert(hasRule(pp, "shell", r, "deny"), `agents.plan missing shell deny '${r}'`);
    }
    for (const r of ["python *", "py *", "node *"]) {
      assert(hasRule(pp, "shell", r, "ask"), `agents.plan missing shell ask '${r}'`);
    }
    const subSeq = pp.filter(x => x.action === "subagent").map(x => `${x.resource}:${x.effect}`);
    assert(
      JSON.stringify(subSeq) === '["*:deny","explore:allow","red-team:allow"]',
      `agents.plan subagent sequence invalid: ${JSON.stringify(subSeq)}`
    );

    // Explore restrictions
    const exp = cfg.agents.explore;
    assert(
      Object.keys(exp).sort().join(",") === "permissions,steps" && exp.steps === 10,
      "agents.explore must set steps: 10 and permissions only"
    );
    const ep = exp.permissions;
    assertValidPermissionRuleArray(ep, "agents.explore.permissions");
    assertNoWildcardActionNonDeny(ep, "agents.explore.permissions");
    assert(
      ep[0].action === "*" && ep[0].resource === "*" && ep[0].effect === "deny",
      "agents.explore first rule must be *:*:deny"
    );
    for (const reqAct of ["read", "grep", "glob"]) {
      assert(
        ep.some((x, idx) => idx > 0 && x.action === reqAct && x.resource === "*" && x.effect === "allow"),
        `agents.explore missing required '${reqAct}:*:allow'`
      );
    }
    const expNonDeny = ep.filter(x => x.effect !== "deny");
    assert(
      expNonDeny.length >= 3 && expNonDeny.every(x => ["read", "grep", "glob"].includes(x.action)),
      "agents.explore grants unapproved capability outside read/grep/glob"
    );
    const expReadAllowIdx = ep.findIndex(x => x.action === "read" && x.resource === "*" && x.effect === "allow");
    const expFirstReadDenyIdx = ep.findIndex(x => x.action === "read" && x.effect === "deny");
    assert(expFirstReadDenyIdx > expReadAllowIdx, "agents.explore sensitive read denies must follow read:*:allow");
    for (let i = expFirstReadDenyIdx; i < ep.length; i++) {
      if (ep[i].effect !== "deny") {
        assert(
          ep[i].action === "read" && ALLOWED_ENV_EXAMPLES.has(ep[i].resource) && ep[i].effect === "allow",
          `agents.explore unexpected rule after sensitive denies: ${ep[i].action}:${ep[i].resource}:${ep[i].effect}`
        );
      }
    }
    const expEnvDenies = [".env", ".env.*", "*.env", "*.env.*", "**/.env", "**/.env.*"];
    let expLastEnvDeny = -1;
    for (const pat of expEnvDenies) {
      const idx = ep.findIndex(x => x.action === "read" && x.resource === pat && x.effect === "deny");
      assert(idx !== -1, `agents.explore missing sensitive read deny '${pat}'`);
      if (idx > expLastEnvDeny) expLastEnvDeny = idx;
    }
    for (const ex of ALLOWED_ENV_EXAMPLES) {
      const idx = ep.findIndex(x => x.action === "read" && x.resource === ex && x.effect === "allow");
      assert(idx > expLastEnvDeny, `agents.explore missing '${ex}' allow after .env denies`);
    }
    for (const pat of [
      "*.pem",
      "*.key",
      "*id_rsa*",
      "*id_ed25519*",
      "*id_ecdsa*",
      "~/.config/opencode/auth.json",
      "~/.config/opencode/service.json",
      "~/.local/share/opencode/auth.json",
      ...REQUIRED_SUBAGENT_CREDENTIAL_DENIES,
    ]) {
      assert(hasRule(ep, "read", pat, "deny"), `agents.explore missing sensitive read deny '${pat}'`);
    }
    for (const broad of FORBIDDEN_BROAD_SUBAGENT_READ_DENIES) {
      assert(
        !hasRule(ep, "read", broad, "deny"),
        `agents.explore: overly broad read deny '${broad}' risks false-blocking ordinary code`
      );
    }

    // Red-team restrictions & A3 cross-subagent read-rule parity (exact content & order)
    const rtRules = assertRedTeamFrontmatter(extractFrontmatter(readUtf8("agents/red-team.md")));
    const expReadRules = ep.filter(r => r.action === "read");
    const rtReadRules = rtRules.filter(r => r.action === "read");
    assert(
      expReadRules.length === rtReadRules.length,
      `Subagent read-rule parity mismatch: agents.explore has ${expReadRules.length} read rules, agents/red-team.md has ${rtReadRules.length}`
    );
    for (let i = 0; i < expReadRules.length; i++) {
      const e = expReadRules[i];
      const r = rtReadRules[i];
      assert(
        e.action === r.action && e.resource === r.resource && e.effect === r.effect,
        `Subagent read-rule parity mismatch at read index ${i}: explore=${e.resource}:${e.effect} vs red-team=${r.resource}:${r.effect}`
      );
    }
    return "Selected static permission declarations, rule order & explore/red-team read parity checked (Global, Plan, Explore, Red-Team)";
  });

  check("4. Workflow & Memory Contract", () => {
    const agentsTxt = readUtf8("AGENTS.md").replace(/\r\n/g, "\n");
    const archTxt = readUtf8("commands/arch.md").replace(/\r\n/g, "\n");
    const progressTxt = readUtf8("commands/progress.md").replace(/\r\n/g, "\n");
    const saveTxt = readUtf8("commands/save-progress.md").replace(/\r\n/g, "\n");

    assert(
      !/Build handoff\s*:\s*\$ARGUMENTS/i.test(archTxt) &&
        !/\bhandoff\b[^\n]*\$ARGUMENTS/i.test(archTxt),
      "commands/arch.md: must not invite pasting Build handoffs into $ARGUMENTS"
    );

    const canonicalSections = [
      "## 0. Project and Goals",
      "## 1. Environment",
      "## 2. Verified Facts",
      "## 3. Decisions",
      "## 4. Current Progress and Next Actions",
      "## 5. Failed Routes and Reconsideration Conditions",
      "## 6. Open Hypotheses and Risks",
    ];
    for (const [label, content] of [["commands/save-progress.md", saveTxt], ["commands/progress.md", progressTxt]]) {
      let prev = -1;
      for (const sec of canonicalSections) {
        const idx = content.indexOf(sec);
        assert(idx > prev, `${label}: missing or out-of-order ledger section '${sec}'`);
        prev = idx;
      }
    }

    for (const [label, content] of [["commands/arch.md", archTxt], ["commands/progress.md", progressTxt], ["commands/save-progress.md", saveTxt]]) {
      assert(content.includes("Current Handoff Summary"), `${label}: missing Current Handoff Summary contract`);
      assert(content.includes("~/.opencode/plan/PROGRESS-<slug>.md"), `${label}: missing generic ledger path convention`);
      assert(
        !content.includes("~/.opencode/plan/PROGRESS-*.md"),
        `${label}: must not hardcode '~/.opencode/plan/PROGRESS-*.md' as a single glob pattern (V2 does not expand '~' in glob pattern)`
      );
      assert(
        content.includes("~/.opencode/plan") && content.includes("PROGRESS-*.md"),
        `${label}: must pass '~/.opencode/plan' directory and 'PROGRESS-*.md' pattern separately for V2 glob`
      );
    }
    assert(agentsTxt.includes("~/.opencode/plan/PROGRESS-<slug>.md"), "AGENTS.md: missing generic ledger path convention");
    assert(agentsTxt.includes("~/.opencode/plan/archive/<slug>/NNN.md"), "AGENTS.md: missing generic archive path convention");
    assert(saveTxt.includes("~/.opencode/plan/archive/<slug>/NNN.md"), "commands/save-progress.md: missing generic archive path convention");
    assert(saveTxt.includes("Milestones") && progressTxt.includes("Milestones"), "Optional Milestones contract missing");

    for (const marker of ["Overall Status", "Goal", "Milestone Progress", "Primary Blocker", "Next Step", "Freshness"]) {
      assert(progressTxt.includes(marker), `commands/progress.md: missing dashboard block '${marker}'`);
    }

    assert(
      /^Default user-facing language:/m.test(agentsTxt),
      "AGENTS.md: missing top-level 'Default user-facing language:' switch"
    );

    assert(
      /^## 4\. Credentials, Privacy, and High-Risk Authorization$/m.test(agentsTxt),
      "AGENTS.md: missing credentials and privacy guardrails section"
    );
    for (const marker of ["`service.json`", "`auth.json`", "`opencode.db`", "`.env*`"]) {
      assert(agentsTxt.includes(marker), `AGENTS.md: missing credential protection marker ${marker}`);
    }
    assert(
      /Never read, echo, copy, request, upload, archive, or log\b/i.test(agentsTxt),
      "AGENTS.md: missing explicit prohibition against reading or echoing credentials"
    );
    assert(
      /Cross-tool isolation/i.test(agentsTxt),
      "AGENTS.md: missing cross-tool credential isolation guardrail"
    );

    assert(
      /^## 5\. Hard Denials vs\. Ordinary Missing Files$/m.test(agentsTxt),
      "AGENTS.md: missing hard-denial stop-rule section"
    );
    for (const marker of ["`permission.rejected`", "`EPERM`", "`EACCES`"]) {
      assert(agentsTxt.includes(marker), `AGENTS.md: missing hard-denial marker ${marker}`);
    }
    assert(
      /immediately stop ALL subsequent tool calls in that turn/i.test(agentsTxt),
      "AGENTS.md: missing immediate-stop rule after a true hard denial"
    );

    const enHandoffHeadings = [
      "Result",
      "Changed Relative Paths",
      "Redacted Verification Commands & Results",
      "Residual Risks or Next Steps",
    ];
    let prevEnIdx = -1;
    for (const h of enHandoffHeadings) {
      const re = new RegExp(`^${h.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m");
      const m = re.exec(agentsTxt);
      assert(m !== null && m.index > prevEnIdx, `AGENTS.md: missing or out-of-order English Build handoff heading '${h}'`);
      prevEnIdx = m.index;
    }

    const zhHandoffHeadings = ["结果", "改动相对路径", "脱敏验收命令与实测", "遗留风险或待办"];
    let prevZhIdx = -1;
    for (const h of zhHandoffHeadings) {
      const re = new RegExp(`^${h}$`, "m");
      const m = re.exec(agentsTxt);
      assert(m !== null && m.index > prevZhIdx, `AGENTS.md: missing or out-of-order Chinese Build handoff heading '${h}'`);
      prevZhIdx = m.index;
    }

    return "Workflow structural markers, language switch, V2 glob split, 7 ledger headings, dashboard blocks & bilingual Build handoff headings checked";
  });

  const hasGitMetadata = fs.existsSync(path.join(root, ".git"));

  check("5a. Release Hygiene & Sensitive-Pattern Screening", () => {
    assert(diskInventory.length === RELEASE_MANIFEST.length, "Release inventory incomplete");

    // Constructed via concatenation so this validator scans itself without false self-matches.
    const credentialPatterns = [
      {
        category: "API/token prefix",
        re: new RegExp(
          "\\b(?:" +
            "sk-" +
            "[A-Za-z0-9_-]{20,}|" +
            "ghp_" +
            "[A-Za-z0-9]{20,}|" +
            "github_pat_" +
            "[A-Za-z0-9_]{20,}|" +
            "AKIA" +
            "[0-9A-Z]{16})\\b"
        ),
      },
      {
        category: "PEM private key header",
        re: new RegExp("-----" + "BEGIN [A-Z ]*PRIVATE KEY" + "-----"),
      },
      {
        category: "Bearer token",
        re: new RegExp("Bearer" + "\\s+[A-Za-z0-9._-]{12,}"),
      },
      {
        category: "Hardcoded JSON/YAML secret field",
        re: new RegExp("\"(?:" + "apiKey|api_key|accessToken|password|secret|Authorization" + ")\"\\s*:\\s*\"[^\"]+\""),
      },
    ];
    const winUserPathRe = new RegExp("[A-Za-z]:[\\\\/]+Users[\\\\/]+[^\\\\/\\s\"'`]+", "i");
    const posixUserPathRe = new RegExp("(?:^|[\\s\"'`(])/(?:Users|home)/[^/\\s\"'`)]+", "m");
    const emailRe = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
    const concreteLedgerRe = /PROGRESS-(?!<slug>\.md\b|example\.md\b|\*\.md\b)[A-Za-z0-9_-]+\.md\b/;
    const conflictMarkerRe = /^(?:<{7}|={7}|>{7})(?: |$)/m;
    const utf8Decoder = new TextDecoder("utf-8", { fatal: true });

    for (const rel of RELEASE_MANIFEST) {
      const rawBuf = readRawBuffer(rel);
      assert(
        !(rawBuf.length >= 3 && rawBuf[0] === 0xef && rawBuf[1] === 0xbb && rawBuf[2] === 0xbf),
        `${rel}: unexpected UTF-8 BOM detected`
      );
      let txt;
      try {
        txt = utf8Decoder.decode(rawBuf);
      } catch {
        throw new Error(`${rel}: invalid UTF-8 byte sequence detected`);
      }
      assert(!conflictMarkerRe.test(txt), `${rel}: merge conflict marker detected`);
      for (const { category, re } of credentialPatterns) {
        assert(!re.test(txt), `${rel}: potential sensitive pattern (${category})`);
      }
      assert(!winUserPathRe.test(txt), `${rel}: personal Windows home path reference detected`);
      assert(!posixUserPathRe.test(txt), `${rel}: personal POSIX home path reference detected`);
      assert(!emailRe.test(txt), `${rel}: unexpected email address detected in public file`);
      assert(!concreteLedgerRe.test(txt), `${rel}: concrete personal ledger filename detected`);

      const urls = [...txt.matchAll(/https?:\/\/[^\s"',)`>\u3000-\uFFFF]+/gi)].map(m => m[0].replace(/[.;:]+$/, ""));
      for (const u of urls) {
        assert(ALLOWED_PUBLIC_URLS.has(u), `${rel}: unapproved URL endpoint detected (${u})`);
      }
    }

    const jsoncUrls = [...readUtf8("opencode.example.jsonc").matchAll(/https?:\/\/[^\s"',]+/gi)].map(m => m[0]);
    assert(
      jsoncUrls.length === 1 && jsoncUrls[0] === "https://opencode.ai/config.json",
      "opencode.example.jsonc must contain only the official schema URL"
    );

    const gitignoreLines = readUtf8(".gitignore")
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map(l => l.trim())
      .filter(l => l && !l.startsWith("#"));
    assert(gitignoreLines[0] === "*", ".gitignore must begin with default-deny '*'");
    for (const rel of RELEASE_MANIFEST) {
      assert(gitignoreLines.includes(`!/${rel}`), `.gitignore missing explicit allowlist entry '!/${rel}'`);
    }

    return `${RELEASE_MANIFEST.length}/${RELEASE_MANIFEST.length} manifest files checked; UTF-8/BOM clean and no configured sensitive patterns detected`;
  });

  if (!hasGitMetadata) {
    skip("5b. Git Allowlist & Ignore Verification", "Git metadata (.git) not present; standalone distribution mode");
  } else {
    check("5b. Git Allowlist & Ignore Verification", () => {
      const realRoot = fs.realpathSync(root);
      const git = args =>
        execFileSync("git", ["--no-optional-locks", "-C", root, ...args], {
          encoding: "utf8",
          stdio: ["pipe", "pipe", "pipe"],
        }).trim();

      const topLevel = fs.realpathSync(git(["rev-parse", "--show-toplevel"]));
      assert(topLevel === realRoot, "Git top-level does not match distribution root");

      const cached = git(["ls-files", "--cached"]).split(/\r?\n/).filter(Boolean);
      const others = git(["ls-files", "--others", "--exclude-standard"]).split(/\r?\n/).filter(Boolean);
      const candidates = [...new Set([...cached, ...others])].sort();

      for (const c of candidates) {
        assert(RELEASE_MANIFEST.includes(c), `Unapproved Git release candidate exposed: ${c}`);
      }
      assert(
        JSON.stringify(candidates) === JSON.stringify(expectedSorted),
        `Expected ${RELEASE_MANIFEST.length} Git candidates, found ${candidates.length}`
      );

      const ignRes = spawnSync("git", ["--no-optional-locks", "-C", root, "check-ignore", "--no-index", "--stdin"], {
        input: SYNTHETIC_IGNORED_PATHS.join("\n") + "\n",
        encoding: "utf8",
      });
      assert(ignRes.status === 0, "git check-ignore --no-index failed on synthetic ignored paths");
      const ignoredOut = ignRes.stdout.trim().split(/\r?\n/).filter(Boolean);
      assert(
        ignoredOut.length === SYNTHETIC_IGNORED_PATHS.length,
        `Expected all ${SYNTHETIC_IGNORED_PATHS.length} synthetic sensitive/unapproved paths to be ignored, got ${ignoredOut.length}`
      );

      const allowRes = spawnSync("git", ["--no-optional-locks", "-C", root, "check-ignore", "--no-index", "--stdin"], {
        input: RELEASE_MANIFEST.join("\n") + "\n",
        encoding: "utf8",
      });
      assert(
        allowRes.status === 1 && allowRes.stdout.trim() === "",
        "One or more required public distribution files are unexpectedly ignored by Git"
      );

      return `${candidates.length}/${RELEASE_MANIFEST.length} Git candidates matched manifest; ${SYNTHETIC_IGNORED_PATHS.length}/${SYNTHETIC_IGNORED_PATHS.length} synthetic private paths ignored`;
    });
  }

  return !failed;
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(__filename);
  } catch {
    return path.resolve(process.argv[1]) === path.resolve(__filename);
  }
})();

if (isMain) {
  const ok = runValidation(defaultRoot, console);
  if (!ok) process.exit(1);
}
