# A crash is not a catch

`npm run prove` makes small breaks in the core code with Stryker and fails if a test caught none of them ([ADR (architecture decision record) 0003](0003-a-test-counts-only-after-it-has-failed.md)). Stryker's report names every test that failed for each break, as we needed. Checked on the sample module in session 1: with its stop-at-first-failure option on, each of 18 breaks named one test. With it off, they named two to six.

But failing isn't the same as noticing. When a break crashes setup that several tests share, they all fail together, and the report credits every one of them. In our trial, a test that only said "true is true" was credited with two breaks this way.

So a break counts as caught only when two sources agree: Stryker saw the test fail, and a small recorder running beside the tests saw one of the test's own checks fail. If the recorder ever stops working, no test gets credit and the proof fails, instead of quietly passing.

Vitest, not Stryker, supplies the list of tests to judge. Stryker leaves out test files that touch no core code, and treats two tests with the same name as one.

## Considered options

- **Trust Stryker's report alone**: simpler, but it passes empty tests in exactly the code that needs most setup, such as a table with five hands.
- **Stryker's own score**: it measures how much of the code is tested, not whether each test is worth having.

## Consequences

- A test that can only crash, and never fails a check, is named as catching nothing. Give it a real check.
- On a pull request, a test first gets breaks in the code it imports directly. If it catches none, the proof breaks everything that test can reach before naming it.
- Breaks that no test noticed are listed but don't fail the proof, and so is code with no tests. They're worth reading: each is a change to the game that would go unseen.
