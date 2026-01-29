#!/usr/bin/env node

/**
 * Version Bump Script
 *
 * Usage:
 *   pnpm version:bump patch   # 0.1.0 -> 0.1.1
 *   pnpm version:bump minor   # 0.1.0 -> 0.2.0
 *   pnpm version:bump major   # 0.1.0 -> 1.0.0
 *   pnpm version:bump 1.2.3   # Set specific version
 */

import { readFileSync, writeFileSync } from "fs";

const bumpType = process.argv[2] || "patch";

function readPackage() {
  return JSON.parse(readFileSync("package.json", "utf-8"));
}

function writePackage(pkg) {
  writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n");
}

function bumpVersion(currentVersion, type) {
  // Check if it's a specific version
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

function main() {
  const pkg = readPackage();
  const oldVersion = pkg.version;
  const newVersion = bumpVersion(oldVersion, bumpType);

  pkg.version = newVersion;
  writePackage(pkg);

  console.log(`\n📦 Version bumped: ${oldVersion} -> ${newVersion}\n`);
  console.log("Next steps:");
  console.log("  1. Review changes");
  console.log("  2. Run: pnpm release:local");
  console.log("");
}

main();
