#!/usr/bin/env tsx

/**
 * Release Script - All-in-one release automation
 *
 * Usage:
 *   pnpm release         # Auto bump patch, build, and publish locally
 *   pnpm release:patch   # Same as above (explicit)
 *   pnpm release:minor   # Bump minor version
 *   pnpm release:major   # Bump major version
 */

import { execSync } from "child_process";
import { copyFileSync, mkdirSync, writeFileSync, readFileSync, readdirSync } from "fs";
import { join } from "path";
import { homedir } from "os";
import { createHash } from "crypto";

interface PackageJson {
  name: string;
  version: string;
  [key: string]: unknown;
}

type BumpType = "patch" | "minor" | "major";

const UPDATE_DIR = join(homedir(), ".imessage-stats-updates");
const RELEASE_DIR = join(process.cwd(), "release");

const bumpType = (process.argv[2] as BumpType) || "patch";

function readPackage(): PackageJson {
  return JSON.parse(readFileSync("package.json", "utf-8")) as PackageJson;
}

function writePackage(pkg: PackageJson): void {
  writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n");
}

function bumpVersion(currentVersion: string, type: BumpType | string): string {
  if (/^\d+\.\d+\.\d+$/.test(type)) {
    return type;
  }

  const [major, minor, patch] = currentVersion.split(".").map(Number);

  switch (type) {
    case "major":
      return `${major + 1}.0.0`;
    case "minor":
      return `${major}.${minor + 1}.0`;
    case "patch":
    default:
      return `${major}.${minor}.${patch + 1}`;
  }
}

function getFileHash(filePath: string): string {
  const content = readFileSync(filePath);
  return createHash("sha512").update(content).digest("base64");
}

function getFileSize(filePath: string): number {
  const content = readFileSync(filePath);
  return content.length;
}

async function main(): Promise<void> {
  // 1. Bump version
  const pkg = readPackage();
  const oldVersion = pkg.version;
  const newVersion = bumpVersion(oldVersion, bumpType);

  pkg.version = newVersion;
  writePackage(pkg);

  console.log(`\n📦 Version: ${oldVersion} -> ${newVersion}\n`);

  // 2. Build the app
  console.log("🔨 Building...\n");
  try {
    execSync("pnpm build && electron-builder --mac --publish never", { stdio: "inherit" });
  } catch {
    pkg.version = oldVersion;
    writePackage(pkg);
    console.error("\n❌ Build failed, version reverted");
    process.exit(1);
  }

  // 3. Create update directory and copy files
  mkdirSync(UPDATE_DIR, { recursive: true });

  const files = readdirSync(RELEASE_DIR);
  const zipFile = files.find((f) => f.endsWith(".zip") && f.includes("arm64"));
  const dmgFile = files.find((f) => f.endsWith(".dmg"));

  if (!zipFile) {
    console.error("❌ No zip file found in release directory");
    process.exit(1);
  }

  const zipPath = join(RELEASE_DIR, zipFile);

  console.log(`\n📋 Copying ${zipFile}...`);
  copyFileSync(zipPath, join(UPDATE_DIR, zipFile));

  if (dmgFile) {
    console.log(`📋 Copying ${dmgFile}...`);
    copyFileSync(join(RELEASE_DIR, dmgFile), join(UPDATE_DIR, dmgFile));
  }

  // 4. Generate latest-mac.yml
  const sha512 = getFileHash(zipPath);
  const size = getFileSize(zipPath);

  const latestYml = `version: ${newVersion}
files:
  - url: ${zipFile}
    sha512: ${sha512}
    size: ${size}
path: ${zipFile}
sha512: ${sha512}
releaseDate: '${new Date().toISOString()}'
`;

  writeFileSync(join(UPDATE_DIR, "latest-mac.yml"), latestYml);

  console.log(`
✅ Released v${newVersion}

Files at ${UPDATE_DIR}:
  - ${zipFile}
  ${dmgFile ? `- ${dmgFile}` : ""}
  - latest-mac.yml
`);
}

main().catch(console.error);
