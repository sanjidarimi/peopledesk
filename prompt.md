Act as a Senior Technical Project Manager.

Convert my existing `docs/milestone2.md` into well-structured GitHub Milestones and Issues.

### Requirements

1. Read `docs/milestone2.md` and `completed.md` carefully.
2. Create one GitHub Milestone for each roadmap milestone (M01–M10).
3. Break each milestone's detailed development tasks into small, independently manageable GitHub Issues.
4. Every issue must include:
   - Clear, actionable title with milestone ID (e.g. `[M02-01] Create Project Database Schema`).
   - Objective and detailed task description.
   - Relevant file paths.
   - Implementation scope and expected behavior.
   - Acceptance criteria as checkboxes.
   - Dependencies on other issues, if applicable.
5. Apply appropriate labels:
   - Priority: `priority:P0`, `priority:P1`, `priority:P2`, `priority:P3`
   - Type: `type:frontend`, `type:backend`, `type:database`, `type:security`, `type:testing`
6. Check `completed.md` to avoid creating duplicate issues for already completed work. Only create issues for incomplete or remaining tasks.
7. Preserve the original milestone dependencies, priorities, and roadmap scope.
8. Do not invent features, file paths, or requirements.
9. Keep issues focused and small enough to be implemented and reviewed independently.
10. Use the GitHub CLI (`gh`) to create milestones, labels, and issues in the connected repository.

### Important

- Verify the repository before creating anything.
- Avoid duplicate milestones, labels, and issues.
- Link each issue to its corresponding GitHub Milestone.
- Do not modify application source code.
- After completion, provide a summary of created milestones, issues, skipped completed tasks, and any errors.

Start by auditing the existing roadmap and completion status, then create the GitHub project structure.
