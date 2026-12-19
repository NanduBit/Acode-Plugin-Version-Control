const fs = require("node:fs");
const { execFileSync } = require("node:child_process");

function parseVersion(version) {
  const match = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(version);
  if (!match) {
    throw new Error(`Expected a stable x.y.z version, received "${version}".`);
  }
  return match.slice(1).map(Number);
}

function compareVersions(left, right) {
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) {
      return left[index] - right[index];
    }
  }
  return 0;
}

function formatVersion(parts) {
  return parts.join(".");
}

function getGeneratedNotes(previousTag) {
  const range = previousTag ? `${previousTag}..HEAD` : "HEAD";
  if (previousTag) {
    try {
      execFileSync("git", ["rev-parse", "--verify", `${previousTag}^{commit}`], { stdio: "ignore" });
    } catch {
      throw new Error(`Previous release tag "${previousTag}" is missing from the checkout.`);
    }
  }

  const subjects = execFileSync(
    "git",
    ["log", range, "--no-merges", "--format=%s"],
    { encoding: "utf8" },
  )
    .split(/\r?\n/)
    .map((subject) => subject.trim())
    .filter(Boolean);

  if (subjects.length === 0) {
    throw new Error("No commits were found to use as release notes.");
  }

  return subjects.map((subject) => `- ${subject}`).join("\n");
}

function findSection(changelog, version) {
  const lines = changelog.split(/\r?\n/);
  const heading = `## [${version}]`;
  const start = lines.findIndex((line) => line === heading || line.startsWith(`${heading} -`));
  if (start === -1) {
    return null;
  }

  let end = start + 1;
  while (end < lines.length && !lines[end].startsWith("## [")) {
    end += 1;
  }
  const notes = lines.slice(start + 1, end).join("\n").trim();
  return notes || null;
}

const packageJson = JSON.parse(fs.readFileSync("package.json", "utf8"));
const pluginJson = JSON.parse(fs.readFileSync("plugin.json", "utf8"));
const packageVersion = parseVersion(packageJson.version);
const pluginVersion = parseVersion(pluginJson.version);
const sourceVersion = compareVersions(packageVersion, pluginVersion) >= 0 ? packageVersion : pluginVersion;
const previousTag = process.env.PREVIOUS_TAG || "";
let version = sourceVersion;

if (previousTag) {
  const previousVersionString = process.env.PREVIOUS_VERSION || previousTag.replace(/^v/, "");
  const previousVersion = parseVersion(previousVersionString);
  if (compareVersions(sourceVersion, previousVersion) <= 0) {
    version = [...previousVersion];
    version[2] += 1;
  }
}

const versionString = formatVersion(version);
packageJson.version = versionString;
pluginJson.version = versionString;

const changelogPath = "changelogs.md";
let changelog = fs.readFileSync(changelogPath, "utf8");
let releaseNotes = findSection(changelog, versionString);

if (!releaseNotes) {
  releaseNotes = getGeneratedNotes(previousTag);
  const date = new Date().toISOString().slice(0, 10);
  const section = `## [${versionString}] - ${date}\n\n${releaseNotes}\n\n`;
  const header = /^#\s+ChangeLog\s*$/im.exec(changelog);
  const insertionPoint = header ? header.index + header[0].length : 0;
  changelog = `${changelog.slice(0, insertionPoint)}\n\n${section}${changelog.slice(insertionPoint).replace(/^\s*/, "")}`;
}

fs.writeFileSync("package.json", `${JSON.stringify(packageJson, null, 2)}\n`);
fs.writeFileSync("plugin.json", `${JSON.stringify(pluginJson, null, 2)}\n`);
fs.writeFileSync(changelogPath, changelog);
fs.writeFileSync("release-notes.md", `${releaseNotes.trim()}\n`);

if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `version=${versionString}\n`);
}

console.log(`Prepared release v${versionString}.`);
