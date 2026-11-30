const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const DEFAULT_RULES = {
  "docs/**": "documentation",
  "*.md": "documentation",
  "tests/**": "testing",
  "test/**": "testing",
  "**/*.test.*": "testing",
  "**/*.spec.*": "testing",
  ".github/**": "ci",
  "src/**": "source",
  "lib/**": "source",
  "package.json": "dependencies",
  "package-lock.json": "dependencies",
  "pnpm-lock.yaml": "dependencies",
  "yarn.lock": "dependencies",
  "requirements*.txt": "dependencies",
  "pyproject.toml": "dependencies",
  "Dockerfile*": "docker",
  "docker-compose*": "docker",
  "*.css": "styles",
  "*.scss": "styles",
  "*.ts": "typescript",
  "*.tsx": "typescript",
  "*.py": "python",
};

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

async function run() {
  const token = process.env.INPUT_GITHUB_TOKEN || process.env.GITHUB_TOKEN;
  const configInput = process.env.INPUT_CONFIG || "";
  const eventPath = process.env.GITHUB_EVENT_PATH;

  if (!eventPath) {
    console.log("No GITHUB_EVENT_PATH set — not running in GitHub Actions");
    process.exit(0);
  }

  const event = JSON.parse(fs.readFileSync(eventPath, "utf8"));
  const prNumber = event.pull_request?.number;
  const repo = process.env.GITHUB_REPOSITORY;

  if (!prNumber || !repo) {
    console.log("Not a pull request event — skipping");
    process.exit(0);
  }

  let rules = DEFAULT_RULES;
  if (configInput) {
    try {
      rules = JSON.parse(configInput);
    } catch {
      const configPath = path.resolve(configInput);
      if (fs.existsSync(configPath)) {
        rules = JSON.parse(fs.readFileSync(configPath, "utf8"));
      }
    }
  } else {
    const defaultConfig = ".github/pr-labels.json";
    if (fs.existsSync(defaultConfig)) {
      rules = JSON.parse(fs.readFileSync(defaultConfig, "utf8"));
    }
  }

  const filesJson = execSync(
    `curl -s -H "Authorization: token ${token}" ` +
      `"https://api.github.com/repos/${repo}/pulls/${prNumber}/files?per_page=100"`,
    { encoding: "utf8" }
  );
  const files = JSON.parse(filesJson);

  const labels = new Set();
  for (const file of files) {
    const matched = matchFile(file.filename, rules);
    for (const label of matched) {
      labels.add(label);
    }
  }

  if (labels.size === 0) {
    console.log("No labels matched for changed files");
    process.exit(0);
  }

  const labelsArray = Array.from(labels);
  console.log(`Adding labels: ${labelsArray.join(", ")}`);

  execSync(
    `curl -s -X POST -H "Authorization: token ${token}" ` +
      `-H "Content-Type: application/json" ` +
      `-d '${JSON.stringify(labelsArray)}' ` +
      `"https://api.github.com/repos/${repo}/issues/${prNumber}/labels"`,
    { encoding: "utf8" }
  );

  console.log(`::set-output name=labels::${labelsArray.join(",")}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
