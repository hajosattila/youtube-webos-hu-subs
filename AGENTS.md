# Repository instructions

## Session Initialization

- At the start of each new development session, read PROJECT_STATE.md to establish the current project context.
- Verify the active Git branch and working tree status before making changes.
- Use the repository as the source of truth.
- Do not assume access to previous conversation history.
- Follow the established Git workflow and branch-specific rules.
- If documentation conflicts with the current implementation, report the discrepancy instead of silently resolving it.

## Execution Efficiency

- Inspect only files relevant to the current task.
- Avoid unnecessary repository-wide analysis.
- Keep changes minimal and strictly within the requested scope.
- Avoid redundant tool calls and repeated file reads.
- Run targeted validation appropriate to the change.
- Do not skip necessary validation solely to reduce token usage.
- Keep progress updates and final summaries concise.
- Recommend a higher reasoning effort when complex debugging or architectural changes justify it.
- Reuse existing components and established patterns.
- Avoid unsolicited refactoring, dependencies, and feature additions.

## Documentation Maintenance

- Update PROJECT_STATE.md when significant project decisions, milestones, or unresolved issues change.
- Update AGENTS.md only when permanent development rules change.
- Keep both files concise, accurate, and free of redundant or obsolete information.
- Do not turn PROJECT_STATE.md into a chronological development log.
- Do not include credentials, tokens, secrets, or sensitive personal information.
- Preserve relevant project context when preparing a session handoff.

## Cross-AI Compatibility

- Use AGENTS.md and PROJECT_STATE.md as the canonical project documentation across all AI development tools.
- Keep project documentation independent of any specific AI model, provider, or development environment.
- Do not create or maintain separate AI-specific project memory or instruction files within the repository without explicit user approval.
- If an AI-specific instruction file is required, prefer a minimal reference to the canonical documentation instead of duplicating its contents.
- Do not automatically delete, overwrite, or modify existing AI-specific configuration or instruction files.
- Do not introduce provider-specific dependencies into the canonical project documentation.
- Report any conflicting AI-specific instructions before proceeding.
- Preserve compatibility with AI development environments that require manual initialization.

## Testing and Release Workflow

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
