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
]);

const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

export function extractFrontmatter(src) {
  if (typeof src !== "string") return null;
  const norm = src.replace(/\r\n/g, "\n");
  if (norm.includes("\r")) return null;
  const m = norm.match(/^---\n([\s\S]*?)\n---\n/);
  return m && m[1].trim() ? m[1] : null;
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
  assert(/^"[^"\r\n]+"$/.test(seen.get("description")), `${file}: description must be a non-empty quoted string`);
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
        const unquote = v => v.trim().replace(/^"(.*)"$/, "$1");
        rules.push({
          action: unquote(mAct[1]),
          resource: unquote(mRes[1]),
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
  assert(
    topKeys.size === 4 &&
      /^"[^"\r\n]+"$/.test(topKeys.get("description") || "") &&
      topKeys.get("mode") === "subagent" &&
      topKeys.get("steps") === "15" &&
      Array.isArray(topKeys.get("permissions")),
    "agents/red-team.md: frontmatter metadata invalid"
  );
  return topKeys.get("permissions");
}

export function assertRedTeamFrontmatter(fm) {
  const rules = parseRedTeamFrontmatter(fm);
  assert(rules.length > 0, "agents/red-team.md: empty permissions list");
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
        rules[i].action === "read" && rules[i].resource === "*.env.example" && rules[i].effect === "allow",
        `agents/red-team.md: unexpected reopening rule (${rules[i].action}:${rules[i].resource}:${rules[i].effect})`
      );
    }
  }
  for (const pat of ["*.env", "*.pem", "*.key", "*id_rsa*", "*auth.json", "*service.json"]) {
    assert(
      rules.some(r => r.action === "read" && r.resource === pat && r.effect === "deny"),
      `agents/red-team.md: missing sensitive read deny '${pat}'`
    );
  }
  return rules;
}

export function parseJsonc(src) {
  assert(typeof src === "string", "JSONC input must be a string");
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
      if (s[j] === "}" || s[j] === "]") continue;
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
    assert(
      resolvedDir === realRoot || resolvedDir.startsWith(realRoot + path.sep),
      `Directory escapes distribution root: ${relDir || "."}`
    );
    for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
      if (!relDir && entry.name === ".git") continue;
      const relPath = relDir ? `${relDir}/${entry.name}` : entry.name;
      const absPath = path.join(rootDir, relPath);
      const st = fs.lstatSync(absPath);
      assert(!st.isSymbolicLink(), `Symlink or reparse point rejected in release tree: ${relPath}`);
      const resolved = fs.realpathSync(absPath);
      assert(resolved.startsWith(realRoot + path.sep), `Path escapes distribution root: ${relPath}`);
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
  const readUtf8 = rel => (hasOverride(rel) ? String(overrides[rel]) : fs.readFileSync(path.join(root, rel), "utf8"));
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
      assert(fs.realpathSync(abs).startsWith(realRoot + path.sep), `Release file escapes root: ${rel}`);
    }

    diskInventory = collectRegularInventory(root, realRoot);
    for (const f of diskInventory) {
      assert(RELEASE_MANIFEST.includes(f), `Unexpected file in release directory: ${f}`);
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
      assert(!(k in cfg), `Disallowed personal or legacy V1 key in opencode.example.jsonc: '${k}'`);
    }
    const allowedTopKeys = new Set(["$schema", "share", "policies", "permissions", "agents"]);
    for (const k of Object.keys(cfg)) {
      assert(allowedTopKeys.has(k), `Unexpected top-level key in opencode.example.jsonc: '${k}'`);
    }

    assertValidPermissionRuleArray(cfg.policies, "policies");
    const pairRules = cfg.policies.filter(p => p.action === "experimental.server.pair");
    assert(
      pairRules.length > 0 && pairRules[pairRules.length - 1].effect === "deny" && pairRules[pairRules.length - 1].resource === "*",
      "Expected policy denying experimental.server.pair"
    );

    assertValidPermissionRuleArray(cfg.permissions, "permissions");
    assert(cfg.agents && typeof cfg.agents === "object" && !Array.isArray(cfg.agents), "Expected V2 agents object");
    const agentNames = Object.keys(cfg.agents).sort();
    assert(JSON.stringify(agentNames) === '["explore","plan"]', `Unexpected agents in template: ${agentNames.join(", ")}`);
    for (const [name, agentCfg] of Object.entries(cfg.agents)) {
      assert(agentCfg && typeof agentCfg === "object", `Invalid agent block: ${name}`);
      assert(!("model" in agentCfg) && !("provider" in agentCfg), `Agent '${name}' must not pin model or provider`);
    }

    return `${RELEASE_MANIFEST.length}/${RELEASE_MANIFEST.length} files verified, V2 schema & provider-free template valid`;
  });

  check("2. Commands & Agent Frontmatter", () => {
    for (const cmd of ["commands/arch.md", "commands/save-progress.md"]) {
      const txt = readUtf8(cmd);
      assertCommandFrontmatter(cmd, extractFrontmatter(txt));
      assert((txt.match(/\$ARGUMENTS/g) || []).length === 1, `${cmd} must contain exactly one $ARGUMENTS placeholder`);
      assert(!/\$[1-9]\b/.test(txt), `${cmd} must not use positional placeholders`);
    }

    const progressTxt = readUtf8("commands/progress.md");
    assertCommandFrontmatter("commands/progress.md", extractFrontmatter(progressTxt));
    assert(!/\$ARGUMENTS\b|\$[1-9]\b/.test(progressTxt), "commands/progress.md must take zero argument placeholders");
    assert(!/!`[^`]*`|^!\S|\$\(/m.test(progressTxt), "commands/progress.md must not contain executable shell interpolation");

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

    return `LF/CRLF verified (${mdFiles.length} files) + malformed/invalid frontmatter rejected`;
  });

  check("3. Static Permission Declarations (static rule audit, not runtime engine)", () => {
    assert(cfg, "Parsed configuration unavailable");
    const gp = cfg.permissions;
    const hasRule = (arr, a, r, e) => arr.some(x => x.action === a && x.resource === r && x.effect === e);

    // Global external_directory and conservative shell baseline
    const extAskIdx = gp.findIndex(x => x.action === "external_directory" && x.resource === "*" && x.effect === "ask");
    assert(extAskIdx !== -1, "Global permissions missing external_directory:*:ask");
    assert(!gp.some(x => x.action === "external_directory" && x.effect === "allow"), "Global permissions must not allow external_directory unconditionally");

    const shellAskIdx = gp.findIndex(x => x.action === "shell" && x.resource === "*" && x.effect === "ask");
    assert(shellAskIdx !== -1, "Global permissions missing conservative shell:*:ask baseline");
    for (const unsafeAllow of [
      "*",
      "python *",
      "py *",
      "node *",
      "npm install",
      "npm install *",
      "npm run *",
      "npm test*",
      "pip install *",
      "git diff*",
      "git log*",
      "git branch*",
    ]) {
      assert(!hasRule(gp, "shell", unsafeAllow, "allow"), `Global permissions must not unconditionally allow shell '${unsafeAllow}'`);
    }
    const broadGitAllow = gp.find(
      x =>
        x.action === "shell" &&
        x.effect === "allow" &&
        /^git\s+(?:diff|log|branch)(?:[\s*]|$)/.test(x.resource) &&
        !["git diff", "git log", "git branch"].includes(x.resource)
    );
    assert(!broadGitAllow, `Global permissions must not unconditionally allow broad git shell rule '${broadGitAllow?.resource}'`);
    for (const exactGitAllow of ["git diff", "git log", "git branch"]) {
      const idx = gp.findIndex(x => x.action === "shell" && x.resource === exactGitAllow && x.effect === "allow");
      assert(idx > shellAskIdx, `Global permissions missing exact no-arg read-only allow '${exactGitAllow}' after shell:*:ask`);
    }
    for (const catDeny of ["format *", "diskpart*", "rm -rf /", "*Remove-Item*C:\\*", "*del /f /s /q C:\\*"]) {
      const idx = gp.findIndex(x => x.action === "shell" && x.resource === catDeny && x.effect === "deny");
      assert(idx > shellAskIdx, `Global permissions missing catastrophic shell deny '${catDeny}'`);
      assert(
        !gp.slice(idx + 1).some(x => x.action === "shell" && x.effect !== "deny"),
        `Catastrophic shell deny '${catDeny}' must not be followed by later shell allow/ask rules`
      );
    }

    // Global sensitive read & edit denies without later reopening
    const readAllowIdx = gp.findIndex(x => x.action === "read" && x.resource === "*" && x.effect === "allow");
    const firstReadDenyIdx = gp.findIndex(x => x.action === "read" && x.effect === "deny");
    assert(readAllowIdx !== -1 && firstReadDenyIdx > readAllowIdx, "Global read:*:allow must precede sensitive read denies");
    for (let i = firstReadDenyIdx; i < gp.length; i++) {
      if (gp[i].action === "read" && gp[i].effect !== "deny") {
        assert(
          gp[i].resource === "*.env.example" && gp[i].effect === "allow",
          `Unexpected global read rule after sensitive denies: ${gp[i].resource}:${gp[i].effect}`
        );
      }
    }
    const firstEditDenyIdx = gp.findIndex(x => x.action === "edit" && x.effect === "deny");
    assert(firstEditDenyIdx !== -1, "Global sensitive edit denies missing");
    assert(!gp.slice(firstEditDenyIdx).some(x => x.action === "edit" && x.effect !== "deny"), "Sensitive edit denies reopened by later edit rule");
    for (const pat of [".env", "*.env", "*.pem", "*.key", "*id_rsa*", "*auth.json", "*service.json"]) {
      assert(hasRule(gp, "read", pat, "deny"), `Global missing read deny '${pat}'`);
      assert(hasRule(gp, "edit", pat, "deny"), `Global missing edit deny '${pat}'`);
    }

    // Plan restrictions
    const planObj = cfg.agents.plan;
    assert(Object.keys(planObj).length === 1 && "permissions" in planObj, "agents.plan must declare only permissions");
    const pp = planObj.permissions;
    assertValidPermissionRuleArray(pp, "agents.plan.permissions");
    assert(!pp.some(x => x.action === "edit"), "agents.plan must not override built-in workspace edit restrictions");
    assert(!pp.some(x => x.action === "shell" && x.effect === "allow"), "agents.plan must not contain shell allow rules");

    const planMemIdx = pp.findIndex(
      x => x.action === "external_directory" && x.resource === "~/.opencode/plan/*" && x.effect === "allow"
    );
    assert(planMemIdx !== -1, "agents.plan missing ~/.opencode/plan/* external_directory allow");
    assert(
      !pp.some((x, idx) => idx !== planMemIdx && x.action === "external_directory" && x.effect !== "deny"),
      "agents.plan contains unexpected external_directory allow/ask rule"
    );
    for (const extDeny of ["*.secrets*", "*.ssh*", "*Chrome*User Data*", "*.env", "*.pem", "*.key", "*auth.json", "*service.json"]) {
      const dIdx = pp.findIndex(x => x.action === "external_directory" && x.resource === extDeny && x.effect === "deny");
      assert(dIdx > planMemIdx, `agents.plan external_directory deny '${extDeny}' missing or before allow`);
    }

    for (const r of ["npm install", "npm install *", "npm run *", "npm test*", "pip install *"]) {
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
          ep[i].action === "read" && ep[i].resource === "*.env.example" && ep[i].effect === "allow",
          `agents.explore unexpected rule after sensitive denies: ${ep[i].action}:${ep[i].resource}:${ep[i].effect}`
        );
      }
    }
    for (const pat of ["*.env", "*.pem", "*.key", "*id_rsa*", "*auth.json", "*service.json"]) {
      assert(hasRule(ep, "read", pat, "deny"), `agents.explore missing sensitive read deny '${pat}'`);
    }

    // Red-team restrictions
    assertRedTeamFrontmatter(extractFrontmatter(readUtf8("agents/red-team.md")));
    return "Global, Plan, Explore, and Red-Team permission boundaries & rule order verified";
  });

  check("4. Workflow & Memory Contract", () => {
    const agentsTxt = readUtf8("AGENTS.md").replace(/\r\n/g, "\n");
    const archTxt = readUtf8("commands/arch.md").replace(/\r\n/g, "\n");
    const progressTxt = readUtf8("commands/progress.md").replace(/\r\n/g, "\n");
    const saveTxt = readUtf8("commands/save-progress.md").replace(/\r\n/g, "\n");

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
    }
    assert(agentsTxt.includes("~/.opencode/plan/PROGRESS-<slug>.md"), "AGENTS.md: missing generic ledger path convention");
    assert(agentsTxt.includes("~/.opencode/plan/archive/<slug>/NNN.md"), "AGENTS.md: missing generic archive path convention");
    assert(saveTxt.includes("~/.opencode/plan/archive/<slug>/NNN.md"), "commands/save-progress.md: missing generic archive path convention");
    assert(saveTxt.includes("Milestones") && progressTxt.includes("Milestones"), "Optional Milestones contract missing");

    for (const marker of ["里程碑进度", "当前最重要的卡点", "下一步"]) {
      assert(progressTxt.includes(marker), `commands/progress.md: missing dashboard block '${marker}'`);
    }

    const handoffHeadings = ["结果", "改动相对路径", "脱敏验收命令与实测", "遗留风险或待办"];
    let prevHeadingIdx = -1;
    for (const h of handoffHeadings) {
      const re = new RegExp(`^${h}$`, "m");
      const m = re.exec(agentsTxt);
      assert(m !== null && m.index > prevHeadingIdx, `AGENTS.md: missing or out-of-order Build handoff heading '${h}'`);
      prevHeadingIdx = m.index;
    }

    return "7 ledger sections, Current Handoff Summary, Milestones, dashboard & 4 Build handoff headings verified";
  });

  const hasGitMetadata = fs.existsSync(path.join(root, ".git"));

  check("5a. Release Hygiene & Sensitive-Pattern Screening", () => {
    assert(diskInventory.length === RELEASE_MANIFEST.length, "Release inventory incomplete");

    const credentialPatterns = [
      { category: "API/token prefix", re: /\b(?:sk-[A-Za-z0-9]{16,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AKIA[0-9A-Z]{16})\b/ },
      { category: "PEM private key header", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
      { category: "Bearer token", re: /Bearer\s+[A-Za-z0-9._-]{12,}/ },
      { category: "Hardcoded JSON/YAML secret field", re: /"(?:apiKey|api_key|accessToken|password|secret|Authorization)"\s*:\s*"[^"]+"/ },
    ];
    const winUserPathRe = new RegExp("[A-Za-z]:[\\\\/]+Users[\\\\/]+[^\\\\/\\s\"'`]+", "i");
    const posixUserPathRe = new RegExp("(?:^|[\\s\"'`(])/(?:Users|home)/[^/\\s\"'`)]+", "m");
    const emailRe = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
    const concreteLedgerRe = /PROGRESS-(?!<slug>\.md\b|example\.md\b|\*\.md\b)[A-Za-z0-9_-]+\.md\b/;
    const conflictMarkerRe = /^(?:<{7}|={7}|>{7})(?: |$)/m;

    for (const rel of RELEASE_MANIFEST) {
      const rawBuf = hasOverride(rel) ? Buffer.from(String(overrides[rel]), "utf8") : fs.readFileSync(path.join(root, rel));
      assert(
        !(rawBuf.length >= 3 && rawBuf[0] === 0xef && rawBuf[1] === 0xbb && rawBuf[2] === 0xbf),
        `${rel}: unexpected UTF-8 BOM detected`
      );
      const txt = rawBuf.toString("utf8");
      assert(!conflictMarkerRe.test(txt), `${rel}: merge conflict marker detected`);
      for (const { category, re } of credentialPatterns) {
        if (rel === "scripts/check-config.mjs") continue;
        assert(!re.test(txt), `${rel}: potential sensitive pattern (${category})`);
      }
      assert(!winUserPathRe.test(txt), `${rel}: personal Windows home path reference detected`);
      assert(!posixUserPathRe.test(txt), `${rel}: personal POSIX home path reference detected`);
      assert(!emailRe.test(txt), `${rel}: unexpected email address detected in public file`);
      assert(!concreteLedgerRe.test(txt), `${rel}: concrete personal ledger filename detected`);

      const urls = [...txt.matchAll(/https?:\/\/[^\s"',)`>]+/gi)].map(m => m[0].replace(/[.;:]+$/, ""));
      for (const u of urls) {
        assert(ALLOWED_PUBLIC_URLS.has(u), `${rel}: unapproved URL endpoint detected`);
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

    return `${RELEASE_MANIFEST.length}/${RELEASE_MANIFEST.length} manifest files clean; No configured sensitive patterns detected in approved distribution files.`;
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

      const ignRes = spawnSync("git", ["--no-optional-locks", "-C", root, "check-ignore", "--stdin"], {
        input: SYNTHETIC_IGNORED_PATHS.join("\n") + "\n",
        encoding: "utf8",
      });
      assert(ignRes.status === 0, "git check-ignore failed on synthetic ignored paths");
      const ignoredOut = ignRes.stdout.trim().split(/\r?\n/).filter(Boolean);
      assert(
        ignoredOut.length === SYNTHETIC_IGNORED_PATHS.length,
        `Expected all ${SYNTHETIC_IGNORED_PATHS.length} synthetic sensitive/unapproved paths to be ignored, got ${ignoredOut.length}`
      );

      const allowRes = spawnSync("git", ["--no-optional-locks", "-C", root, "check-ignore", "--stdin"], {
        input: RELEASE_MANIFEST.join("\n") + "\n",
        encoding: "utf8",
      });
      assert(
        allowRes.status === 1 && allowRes.stdout.trim() === "",
        "One or more required public distribution files are unexpectedly ignored by Git"
      );

      return `${candidates.length}/${RELEASE_MANIFEST.length} Git candidates matched manifest, ${SYNTHETIC_IGNORED_PATHS.length}/${SYNTHETIC_IGNORED_PATHS.length} synthetic private paths ignored`;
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
