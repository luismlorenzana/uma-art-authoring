# Authoring rules

Read and follow `AGENTS.md` before repository work. Its owner-private restrictions apply to every AI session,
including Claude. Begin with the [Original Uma canon](http://127.0.0.1:4328/#/heroines/original-art-and-story) and [adult Heroine roster](http://127.0.0.1:4328/#/roster). Start with the [shared authoring workflow](docs/workflows/authoring.md) for game folders.
Never view, render, search, scan, OCR, attach or extract text/metadata from private images,
prompts, generation histories, edit notes or actual approval records, locally or in cloud/browser views.

Never inspect `owner-private/`, `owner-only/`, `private-variants/`, `private-art-outbox/`, `art-private/`, files
containing `.private.`, or the previous personal studio. Keep game private mode off during agent work. Use only
the documented count-only `private-art` commands for approved opaque transfers; never run `private-art:owner`
on real owner files or open the owner-only comparison album. Private content and prompts never enter git, agent context, logs or normal galleries.

Read `docs/private-art-variants.md` for the workflow. Repository instructions are conduct rules, not OS isolation.

## Where a session may read

- **Read only the eight Uma folders,** side by side in the workspace: uma-farm, uma-quest, uma-cyberpunk,
  uma-platform, uma-canon, uma-story, uma-art-authoring and uma-story-authoring. Nothing else in the workspace (the
  dormant uma-rpg, uma-racer and uma-puzzle included) and nothing else on the computer: not the home folder, Desktop,
  Documents, Downloads or another drive. Claude Code's own session files (scratchpad, plans, this project's tool
  results) stay open, and a git worktree of one of the eight counts as that folder.
- **Never read commit history,** in any repo: no `git log`, `git show`, `git blame`, `git reflog`, `git rev-list` or
  `git cat-file`, no old file versions (`git show <rev>:<path>`, `git diff HEAD~3`, `git checkout <ref> -- <path>`),
  nothing under `.git/`, and no GitHub commit lists, on the web or through `gh api`. See current work with
  `git status`, `git diff` and branch names, and a pull request's change with `gh pr diff`.
- **Both are enforced.** `.claude/hooks/guard.mjs` runs before every file, shell and web tool. It refuses a path
  outside the eight folders, a history command, a Ranker folder and an owner-private folder, and `.claude/settings.json`
  denies the history commands as well. A refusal is final: don't reach the same thing another way. If a task truly
  needs something outside, tell the owner. The guard's source and tests are uma-platform's `tools/claude-guard/`, and
  `node tools/claude-guard/install.mjs` there copies it into all eight folders.
