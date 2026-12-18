<!-- AI workflow template: 1.1.1 -->

# Repository instructions

## Session Initialization

- Read PROJECT_STATE.md at session start; use the repository as the source of truth, not assumed conversation history.
- Verify the active Git branch and working tree before changes; follow branch-specific rules.
- Report discrepancies between documentation and implementation instead of silently resolving them.

## Execution Efficiency

- Inspect only relevant files; avoid redundant reads, tool calls, and repository-wide analysis.
- Keep changes minimal and scoped; reuse existing patterns. Avoid unsolicited refactors, dependencies, and features.
- Run targeted validation; never skip required checks to save tokens. Keep updates concise.

## Model and Reasoning Recommendations

- Assess complexity before implementation. Recommend a lighter model or lower reasoning for routine tasks, or escalation for complex work; briefly justify recommendations when useful.
- Pause and report blockers after repeated failures instead of making speculative changes.
- Never claim unconfirmed model switches or invent token, quota, or context statistics.

## Session Lifecycle and Completion

- Continue related work; flag stale or conflicting context. Recommend a fresh session for unrelated objectives or unreliable context, not length alone.
- End each implementation task with a concise status, changed files, validation, limitations, and next-step model/reasoning recommendation if useful.
- Include one session recommendation: CONTINUE (related work remains), NEW SESSION (fresh context needed), or CLOSE (objective complete).
- Preserve necessary handoff state. Session closure never authorizes release.

## Documentation Maintenance

- Update PROJECT_STATE.md for significant decisions, milestones, unresolved issues, and handoffs; change AGENTS.md only for permanent rules.
- Keep both concise and current. Remove obsolete or duplicate material; never store secrets, sensitive personal information, or a chronological log.

## Cross-AI Compatibility

- AGENTS.md and PROJECT_STATE.md are canonical and provider-independent; support manual initialization.
- Do not create or maintain separate AI-specific memory or instruction files without explicit approval; if required, use a minimal reference without duplicating content.
- Preserve existing AI-specific files and report conflicting instructions; avoid provider-specific documentation dependencies.

## Testing and Release Workflow

- Before pushing a build for user testing through an existing version-based update mechanism, increment its version according to project conventions so installed copies detect the update. Documentation-only changes must not bump application versions; this does not authorize a stable release.
- Implement, validate, commit, and push development changes to `testing` first. If the active branch is not the designated development branch, report this and request permission before switching. Preserve explicitly designated independent development tracks.
- After pushing to `testing`, report the commit, validation results, any unverified behavior, and the simplest existing way for the owner to test the change. Stop and wait for release approval.
- Do not publish to `main`, deploy to production, or create a stable release without explicit approval for the completed change. A development request, approval to test, or session closure alone is not release approval.
- A clear approval such as "mehet" after the testing handoff is sufficient to release the pending change when its meaning is unambiguous. Manual owner testing is optional unless required by existing project-specific validation rules; never claim it occurred unless confirmed.
- After approval, follow the existing project-specific release, versioning, changelog, and branch synchronization rules. Preserve unrelated experimental changes on `testing` and independent branches.
- Do not introduce beta versioning, new branches, CI/CD workflows, or additional testing infrastructure without explicit approval. Use existing project-specific testing methods and report their limitations.
- Record pending release approval and relevant testing commits and verification limits in PROJECT_STATE.md at session handoff. Documentation-only rule synchronization across existing branches is allowed when explicitly authorized; it does not authorize an application release.

## Development and Git

- This fork packages a JavaScript and TypeScript webOS app with Webpack. See PROJECT_STATE.md for entry points and current behavior.
- Follow .editorconfig, ESLint, and Prettier. Use English for project documentation, code comments, and developer-facing text. Communicate with the project owner in Hungarian. Preserve existing localization and UI language.
- Check the active branch and preserve unrelated changes. The fork base is main. Use the branch specified for the task, keep commits scoped, and never force-push or open pull requests against upstream.
- Use the Node.js requirement and pnpm version in package.json. Install with `pnpm install --frozen-lockfile`. For application changes, run the relevant lint checks, production build, ES compatibility check, and packaging command. Run `pnpm run build:dev` when validating the development bundle.
- Build with `pnpm run build` before `pnpm run test:compat` and `pnpm run package`. Both build modes write to dist.
- Preserve manual closed-caption controls and the existing player OSD. Do not use Google Translate as a fallback. Verify caption playback on LG webOS hardware before publishing a subtitle build. Follow the established release version and artifact requirements in PROJECT_STATE.md.
