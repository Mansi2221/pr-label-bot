const assert = require("assert");

// Extract functions from index.js by re-implementing (they're not exported)
// This tests the globToRegex and matchFile logic directly

function globToRegex(glob) {
  let re = glob
    .replace(/\./g, "\\.")
    .replace(/\*\*/g, "<<GLOBSTAR>>")
    .replace(/\*/g, "[^/]*")
    .replace(/<<GLOBSTAR>>/g, ".*");
  return new RegExp("(^|/)" + re + "$");
}

function matchFile(filePath, rules) {
  const matched = new Set();
  for (const [pattern, label] of Object.entries(rules)) {
    if (globToRegex(pattern).test(filePath)) {
      matched.add(label);
    }
  }
  return matched;
}

const DEFAULT_RULES = {
  "docs/**": "documentation",
  "*.md": "documentation",
  "tests/**": "testing",
  "**/*.test.*": "testing",
  ".github/**": "ci",
  "src/**": "source",
  "package.json": "dependencies",
  "Dockerfile*": "docker",
  "*.ts": "typescript",
  "*.py": "python",
};

let pass = 0;
let fail = 0;

function test(name, fn) {
  try {
    fn();
    pass++;
    console.log(`  PASS: ${name}`);
  } catch (e) {
    fail++;
    console.log(`  FAIL: ${name} — ${e.message}`);
  }
}

console.log("=== globToRegex ===");

test("matches exact file", () => {
  assert(globToRegex("package.json").test("package.json"));
});

test("rejects non-matching file", () => {
  assert(!globToRegex("package.json").test("yarn.lock"));
});

test("matches wildcard extension", () => {
  assert(globToRegex("*.md").test("README.md"));
  assert(globToRegex("*.md").test("CONTRIBUTING.md"));
});

test("matches nested wildcard extension", () => {
  assert(globToRegex("*.md").test("docs/guide.md"));
});

test("matches globstar directory", () => {
  assert(globToRegex("docs/**").test("docs/api.md"));
  assert(globToRegex("docs/**").test("docs/guides/setup.md"));
});

test("matches double-star pattern", () => {
  assert(globToRegex("**/*.test.*").test("src/utils.test.ts"));
  assert(globToRegex("**/*.test.*").test("lib/deep/nested.test.js"));
});

console.log("\n=== matchFile ===");

test("matches markdown files as documentation", () => {
  const labels = matchFile("README.md", DEFAULT_RULES);
  assert(labels.has("documentation"));
});

test("matches src files as source", () => {
  const labels = matchFile("src/app.ts", DEFAULT_RULES);
  assert(labels.has("source"));
  assert(labels.has("typescript"));
});

test("matches test files", () => {
  const labels = matchFile("src/utils.test.ts", DEFAULT_RULES);
  assert(labels.has("testing"));
});

test("matches Dockerfile", () => {
  const labels = matchFile("Dockerfile", DEFAULT_RULES);
  assert(labels.has("docker"));
});

test("matches GitHub config as ci", () => {
  const labels = matchFile(".github/workflows/ci.yml", DEFAULT_RULES);
  assert(labels.has("ci"));
});

test("returns empty set for unmatched file", () => {
  const labels = matchFile("random.xyz", DEFAULT_RULES);
  assert.strictEqual(labels.size, 0);
});

test("returns multiple labels for multi-match", () => {
  const labels = matchFile("tests/helper.py", DEFAULT_RULES);
  assert(labels.has("testing"));
  assert(labels.has("python"));
});

console.log(`\nResults: ${pass}/${pass + fail} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
