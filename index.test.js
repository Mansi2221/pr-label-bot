const assert = require("assert");
const { globToRegex, matchFile, DEFAULT_RULES } = require("./index");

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

test("matches spec files as testing", () => {
  const labels = matchFile("src/app.spec.ts", DEFAULT_RULES);
  assert(labels.has("testing"));
});

test("matches lock files as dependencies", () => {
  const labels = matchFile("yarn.lock", DEFAULT_RULES);
  assert(labels.has("dependencies"));
  const labels2 = matchFile("pnpm-lock.yaml", DEFAULT_RULES);
  assert(labels2.has("dependencies"));
});

test("matches docker-compose as docker", () => {
  const labels = matchFile("docker-compose.yml", DEFAULT_RULES);
  assert(labels.has("docker"));
});

test("matches css files as styles", () => {
  const labels = matchFile("src/theme.scss", DEFAULT_RULES);
  assert(labels.has("styles"));
});

test("matches tsx files as typescript", () => {
  const labels = matchFile("src/App.tsx", DEFAULT_RULES);
  assert(labels.has("typescript"));
  assert(labels.has("source"));
});

test("matches lib directory as source", () => {
  const labels = matchFile("lib/utils.js", DEFAULT_RULES);
  assert(labels.has("source"));
});

console.log(`\nResults: ${pass}/${pass + fail} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
