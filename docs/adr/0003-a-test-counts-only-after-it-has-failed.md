# A test counts only after it has failed

The owner won't read this code, so a green test run has to mean something by itself. Every test must have been seen to fail against a deliberate break. For rules, counting, scoring and money, a mutation testing tool makes the breaks, and the build fails if any test catches none of them. For screens, each test has an entry in the break log saying what was broken and what the failure looked like.

## Consequences

- Fewer tests, each tied to a behavior a player would notice.
- Mutation runs are slow, so pull requests check only changed files and the full run happens at the end of each phase.
- A test that catches nothing is deleted or rewritten, even if it raises coverage.
