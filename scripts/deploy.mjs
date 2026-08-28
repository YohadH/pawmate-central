// PawMate guarded deploy — OWNER-RUN ONLY.
//
// Agents BUILD this script; a human (the owner) RUNS it. Per the repo's
// LOCAL-ONLY / no-push policy, agents commit locally and never `git push`;
// this tool exists so the owner has one safe, repeatable way to push the
// local `main` backlog to origin/main and end the recurring deploy gap.
//
// What it does, in order:
//   1. Verify the working tree is clean (aborts on any uncommitted change).
//   2. Verify HEAD is on branch `main` (aborts on detached HEAD / other branch).
//   3. `git fetch origin main` so the ahead-count + diff shown are against the
//      TRUE current remote (not a stale cached ref).
//   4. Run the repo's checks and ABORT ON ANY FAILURE (do not push broken code):
//        - typecheck : `tsc -b`      (blocking by default — see note below)
//        - build     : `vite build`  (blocking; this is the real prod artifact)
//        - tests     : `vitest run`  (blocking)
//   5. Show HEAD sha, how many commits ahead of origin/main, and the full
//      commit log of exactly those commits — so the owner sees what ships.
//   6. Require EXPLICIT confirmation (`--yes` flag, or an interactive y/N
//      prompt). Never pushes silently.
//   7. Re-verify the tree is STILL clean and HEAD unchanged (a background
//      agent could have touched the repo during the checks), then `git push`
//      (NOT --force) to origin main.
//   8. Print a clear success / failure result.
//
// TYPECHECK DEBT NOTE (important):
//   As of this script's authoring, `tsc -b` FAILS on pre-existing type errors
//   in the 39-commit backlog, while `vite build` and `vitest run` pass. tsc is
//   BLOCKING BY DEFAULT (matches the deploy contract: "abort on any failure").
//   To deploy the known-good backlog despite that pre-existing type debt, pass
//   the loud, deliberate one-time bypass:
//       --allow-known-typecheck-debt
//   which downgrades ONLY the typecheck to a warning for THIS run. Build and
//   tests are never bypassable. This keeps the unsafe path an explicit choice
//   instead of a silent default.
//
// USAGE (owner runs these from the repo root):
//   node scripts/deploy.mjs --dry-run                         # preview only, never pushes
//   node scripts/deploy.mjs --dry-run --allow-known-typecheck-debt
//   node scripts/deploy.mjs                                   # real deploy, interactive y/N
//   node scripts/deploy.mjs --yes                             # real deploy, no prompt
//   node scripts/deploy.mjs --yes --allow-known-typecheck-debt   # ship the current backlog
//
// FLAGS:
//   --dry-run                      Run every step EXCEPT the confirmation prompt
//                                  and the final push. Safe preview.
//   --yes                          Skip the interactive prompt (still shows the
//                                  full summary). Required for non-interactive use.
//   --allow-known-typecheck-debt   Downgrade `tsc -b` from blocking to a warning
//                                  for this run only. Build + tests stay blocking.

import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import readline from "node:readline";

const argv = process.argv.slice(2);
const DRY_RUN = argv.includes("--dry-run");
const ASSUME_YES = argv.includes("--yes");
const ALLOW_TSC_DEBT = argv.includes("--allow-known-typecheck-debt");

// Resolve the repo root from this file's location (AP-T37: no hardcoded abs path).
const REPO_ROOT = path.resolve(fileURLToPath(new URL(".", import.meta.url)), "..");

const C = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  gray: "\x1b[90m",
};
const paint = (color, s) => `${color}${s}${C.reset}`;

function heading(s) {
  console.log("\n" + paint(C.bold + C.cyan, `── ${s} ──`));
}
function fail(msg) {
  console.error("\n" + paint(C.bold + C.red, "✗ DEPLOY ABORTED") + " — " + msg);
  process.exit(1);
}

// Run a git command, capture stdout. Throws (via fail) on non-zero unless allowFail.
function git(args, { allowFail = false } = {}) {
  const r = spawnSync("git", args, { cwd: REPO_ROOT, encoding: "utf8" });
  if (r.error) fail(`git ${args.join(" ")} could not run: ${r.error.message}`);
  if (r.status !== 0 && !allowFail) {
    const err = (r.stderr || r.stdout || "").trim();
    fail(`git ${args.join(" ")} failed (exit ${r.status}):\n${err}`);
  }
  return { status: r.status, stdout: (r.stdout || "").trim(), stderr: (r.stderr || "").trim() };
}

// Run a check command inheriting stdio so the owner sees full output live.
// Returns the exit code (does not throw) so the caller decides blocking vs advisory.
function runCheck(label, cmdArgs) {
  heading(`check: ${label}  (${cmdArgs.join(" ")})`);
  // Use npx to resolve the local binary; shell:true on win32 so npx.cmd resolves.
  const r = spawnSync("npx", cmdArgs, {
    cwd: REPO_ROOT,
    stdio: "inherit",
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  if (r.error) {
    console.error(paint(C.red, `  could not launch ${label}: ${r.error.message}`));
    return 1;
  }
  return r.status == null ? 1 : r.status;
}

async function confirm(promptText) {
  if (ASSUME_YES) {
    console.log(paint(C.gray, "  (--yes supplied; skipping interactive prompt)"));
    return true;
  }
  if (!process.stdin.isTTY) {
    fail(
      "no TTY and --yes not supplied — refusing to hang waiting on stdin.\n" +
        "  This script is owner-run and interactive. Re-run with --yes if you truly intend to push non-interactively."
    );
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await new Promise((resolve) => rl.question(promptText, resolve));
  rl.close();
  return /^y(es)?$/i.test(answer.trim());
}

async function main() {
  console.log(paint(C.bold, "\nPawMate guarded deploy") + (DRY_RUN ? paint(C.yellow, "  [DRY-RUN — nothing will be pushed]") : ""));
  console.log(paint(C.gray, `  repo: ${REPO_ROOT}`));

  // ── 1. Clean working tree ──
  heading("1. working tree");
  const dirty = git(["status", "--porcelain"]).stdout;
  if (dirty) {
    fail(
      "working tree is not clean. Commit or stash all changes before deploying:\n" +
        dirty.split("\n").map((l) => "    " + l).join("\n")
    );
  }
  console.log(paint(C.green, "  ✓ clean"));

  // ── 2. On branch main (guard detached HEAD) ──
  heading("2. branch");
  const branch = git(["branch", "--show-current"]).stdout;
  if (!branch) {
    fail("HEAD is detached (no current branch). Checkout `main` before deploying.");
  }
  if (branch !== "main") {
    fail(`current branch is "${branch}", expected "main". Checkout main before deploying.`);
  }
  console.log(paint(C.green, `  ✓ on ${branch}`));

  // ── 3. Fetch so the ahead-count / diff reflect the TRUE remote ──
  heading("3. fetch origin/main");
  const fetch = git(["fetch", "origin", "main"], { allowFail: true });
  if (fetch.status !== 0) {
    // Offline / no network: warn but continue using the cached ref. The
    // non-fast-forward guard at push time still protects against a bad push.
    console.log(
      paint(C.yellow, "  ⚠ git fetch failed (offline?). Continuing with the cached origin/main ref.")
    );
    if (fetch.stderr) console.log(paint(C.gray, "    " + fetch.stderr.split("\n")[0]));
  } else {
    console.log(paint(C.green, "  ✓ fetched"));
  }
  // origin/main must exist to compute a diff.
  const originMain = git(["rev-parse", "--verify", "--quiet", "origin/main"], { allowFail: true }).stdout;
  if (!originMain) {
    fail("origin/main ref not found locally even after fetch — cannot compute the deploy diff.");
  }

  // ── 4. Checks — ABORT ON FAILURE (do not push broken code) ──
  const tscCode = runCheck("typecheck (tsc -b)", ["tsc", "-b"]);
  if (tscCode !== 0) {
    if (ALLOW_TSC_DEBT) {
      console.log(
        paint(
          C.yellow,
          "\n  ⚠ typecheck FAILED but --allow-known-typecheck-debt was supplied — treating as a warning for THIS run only."
        )
      );
      console.log(paint(C.yellow, "    You are choosing to ship known pre-existing type debt. Build + tests must still pass."));
    } else {
      fail(
        "typecheck (tsc -b) failed. Fix the type errors, or — only if this is the known pre-existing\n" +
          "  backlog debt — re-run with --allow-known-typecheck-debt to ship it deliberately."
      );
    }
  } else {
    console.log(paint(C.green, "  ✓ typecheck passed"));
  }

  const buildCode = runCheck("build (vite build)", ["vite", "build"]);
  if (buildCode !== 0) fail("build (vite build) failed. This is the production artifact — not pushing broken code.");
  console.log(paint(C.green, "  ✓ build passed"));

  const testCode = runCheck("tests (vitest run)", ["vitest", "run"]);
  if (testCode !== 0) fail("tests (vitest run) failed. Not pushing broken code.");
  console.log(paint(C.green, "  ✓ tests passed"));

  // ── 5. Summary of what ships ──
  heading("5. what will be pushed");
  const head = git(["rev-parse", "HEAD"]).stdout;
  const aheadStr = git(["rev-list", "--count", "origin/main..HEAD"]).stdout;
  const ahead = parseInt(aheadStr, 10) || 0;
  const behind = parseInt(git(["rev-list", "--count", "HEAD..origin/main"]).stdout, 10) || 0;

  console.log(`  HEAD:          ${paint(C.bold, head)}`);
  console.log(`  origin/main:   ${originMain}`);
  console.log(`  commits ahead: ${paint(C.bold, String(ahead))}`);
  if (behind > 0) {
    console.log(paint(C.red, `  commits behind origin/main: ${behind}  ← remote has diverged!`));
  }

  if (ahead === 0) {
    console.log(paint(C.green, "\n  Nothing to push — origin/main is already up to date. Done."));
    return;
  }
  if (behind > 0) {
    fail(
      "origin/main has commits your local main does not (non-fast-forward). A plain push would be REJECTED.\n" +
        "  Do NOT force-push. Reconcile first: `git fetch origin`, review, then `git rebase origin/main` or merge,\n" +
        "  re-run the checks, and re-run this script. Aborting so nothing is lost."
    );
  }

  console.log(paint(C.bold, `\n  The ${ahead} commit(s) that will go to origin/main:`));
  const log = git(["log", "--pretty=format:%h  %ad  %s", "--date=short", "origin/main..HEAD"]).stdout;
  console.log(log.split("\n").map((l) => "    " + l).join("\n"));

  // ── 6. Confirmation ──
  if (DRY_RUN) {
    console.log(
      "\n" +
        paint(C.yellow, "DRY-RUN complete — no confirmation requested and nothing pushed.") +
        paint(C.gray, "\n  Re-run without --dry-run to actually push (you'll be asked to confirm).")
    );
    return;
  }

  heading("6. confirm");
  const ok = await confirm(
    paint(C.bold, `Push these ${ahead} commit(s) to origin/main? `) + paint(C.gray, "[y/N] ")
  );
  if (!ok) {
    console.log(paint(C.yellow, "  Not confirmed — nothing pushed."));
    return;
  }

  // ── 7. Re-verify state immediately before push (multi-agent box) then push ──
  heading("7. push");
  const dirtyNow = git(["status", "--porcelain"]).stdout;
  if (dirtyNow) fail("working tree changed during the run (no longer clean). Re-run from a clean tree.");
  const headNow = git(["rev-parse", "HEAD"]).stdout;
  if (headNow !== head) fail(`HEAD moved during the run (${head} → ${headNow}). Re-run and re-review before pushing.`);

  const push = git(["push", "origin", "main"], { allowFail: true });
  if (push.status !== 0) {
    const err = push.stderr || push.stdout || "";
    if (/non-fast-forward|fetch first|rejected/i.test(err)) {
      fail(
        "push REJECTED as non-fast-forward — origin/main moved since the last fetch.\n" +
          "  Do NOT force-push. Run `git fetch origin`, review the new remote commits, reconcile, then re-run this script.\n" +
          "  git said:\n    " + err.split("\n").join("\n    ")
      );
    }
    fail("git push failed:\n    " + err.split("\n").join("\n    "));
  }
  if (push.stderr) console.log(paint(C.gray, push.stderr));

  console.log("\n" + paint(C.bold + C.green, "✓ DEPLOY SUCCESS") + ` — pushed ${ahead} commit(s) to origin/main (${head}).`);
}

main().catch((e) => {
  console.error("\n" + paint(C.bold + C.red, "✗ DEPLOY ABORTED") + " — unexpected error:");
  console.error(e && e.stack ? e.stack : e);
  process.exit(1);
});
