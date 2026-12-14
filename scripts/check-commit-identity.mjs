// Rejects commits authored or committed with a corporate address.
// Usage: node scripts/check-commit-identity.mjs --local   (pre-commit: checks the identity about to be used)
//        node scripts/check-commit-identity.mjs <range>   (CI: checks every commit in a git range)
import { execFileSync } from "node:child_process";

const PERSONAL = "andrewvijaykumar123@gmail.com";
const BLOCKED = /@(?:[\w-]+\.)*cat\.com$/iu;

function git(...args) {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

const arg = process.argv[2];
const failures = [];

if (arg === "--local") {
  for (const kind of ["GIT_AUTHOR_IDENT", "GIT_COMMITTER_IDENT"]) {
    const email = /<([^>]*)>/u.exec(git("var", kind))?.[1] ?? "";
    if (BLOCKED.test(email)) failures.push(`${kind} is a blocked corporate address: ${email}`);
    else if (email.toLowerCase() !== PERSONAL) failures.push(`${kind} must be ${PERSONAL}, found: ${email || "(empty)"}`);
  }
} else if (arg) {
  const rows = git("log", "--format=%h|%ae|%ce", arg).split("\n").filter(Boolean);
  for (const row of rows) {
    const [hash, author, committer] = row.split("|");
    for (const email of [author, committer]) {
      if (BLOCKED.test(email)) failures.push(`${hash} uses a blocked corporate address: ${email}`);
    }
  }
} else {
  console.error("Usage: check-commit-identity.mjs --local | <git-range>");
  process.exit(2);
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  console.error(`Fix with: git config user.email ${PERSONAL}`);
  process.exit(1);
}
