# V146+ backup and rollback policy

Automatic snapshots are created as immutable backup refs for each push to the platform branch. Snapshots are never force-updated or automatically deleted.

The manual rollback workflow accepts a full commit SHA, verifies that the commit exists, and creates an isolated rollback candidate branch. It does not move main, overwrite V141, deploy or merge. A human reviews the candidate and opens a pull request.

A release candidate must pass platform tests, existing NE-003 core tests, the browser matrix and release packaging checks. A failed or unavailable check blocks release. itch.io publication remains manual.

Repository branch protection/ruleset administration was unavailable through the connected account at audit time (HTTP 403). Administrators must enable protection separately when plan and permissions allow it.
