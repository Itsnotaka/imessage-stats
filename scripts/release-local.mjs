#!/usr/bin/env node

/**
 * Local Release Script
 *
 * This script:
 * 1. Builds the app with electron-builder
 * 2. Copies the release artifacts to ~/.imessage-stats-updates
 * 3. Generates the latest.yml file for electron-updater
 *
 * Usage: pnpm release:local
 */

import { execSync } from "child_process";
import { copyFileSync, mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync } from "fs";
import { join } from "path";
import { homedir } from "os";
import { createHash } from "crypto";

const UPDATE_DIR = join(homedir(), ".imessage-stats-updates");
const RELEASE_DIR = join(process.cwd(), "release");

function getPackageVersion() {
  const pkg = JSON.parse(readFileSync("package.json", "utf-8"));
  return pkg.version;
}

function getFileHash(filePath) {
  const content = readFileSync(filePath);
  return createHash("sha512").update(content).digest("base64");
}

function getFileSize(filePath) {
  const stats = readFileSync(filePath);
  return stats.length;
}

async function main() {
  const version = getPackageVersion();
  console.log(`\n📦 Building release v${version}...\n`);

  // Build the app
  try {
    execSync("pnpm release", { stdio: "inherit" });
  } catch (error) {
    console.error("Build failed:", error.message);
    process.exit(1);
  }

  // Create update directory
  mkdirSync(UPDATE_DIR, { recursive: true });
  console.log(`\n📁 Update directory: ${UPDATE_DIR}\n`);

  // Find the zip file in release directory
  const files = readdirSync(RELEASE_DIR);
  const zipFile = files.find((f) => f.endsWith(".zip") && f.includes("arm64"));
  const dmgFile = files.find((f) => f.endsWith(".dmg"));

  if (!zipFile) {
    console.error("No zip file found in release directory");
    process.exit(1);
  }

  const zipPath = join(RELEASE_DIR, zipFile);
  const destZipPath = join(UPDATE_DIR, zipFile);

  // Copy zip to update directory
  console.log(`📋 Copying ${zipFile}...`);
  copyFileSync(zipPath, destZipPath);

  // Copy dmg if exists
  if (dmgFile) {
    console.log(`📋 Copying ${dmgFile}...`);
    copyFileSync(join(RELEASE_DIR, dmgFile), join(UPDATE_DIR, dmgFile));
  }

  // Generate latest-mac.yml for electron-updater
  const sha512 = getFileHash(zipPath);
  const size = getFileSize(zipPath);

  const latestYml = `version: ${version}
files:
  - url: ${zipFile}
    sha512: ${sha512}
    size: ${size}
path: ${zipFile}
sha512: ${sha512}
releaseDate: '${new Date().toISOString()}'
`;

  writeFileSync(join(UPDATE_DIR, "latest-mac.yml"), latestYml);
  console.log("📝 Generated latest-mac.yml");

  console.log(`
✅ Release v${version} published locally!

Update files are available at:
  ${UPDATE_DIR}

Files:
  - ${zipFile}
  ${dmgFile ? `- ${dmgFile}` : ""}
  - latest-mac.yml

To test the update:
  1. Install an older version of the app
  2. Launch the app - it will check for updates automatically
  3. Or manually check in Settings > Check for Updates
`);
}

main().catch(console.error);
