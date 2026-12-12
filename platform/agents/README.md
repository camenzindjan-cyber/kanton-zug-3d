# Agent roles and execution policy

Nine roles are registered: coordinator, engine, geometry, facade, roof, performance, browser, database and qa.

The coordinator dispatches structured tasks to an injected executor. It does not spawn shells, run arbitrary scripts, commit code or merge pull requests. A production AI-provider adapter must enforce repository allowlists, token scopes, timeouts, output limits and audit logging.

No provider credentials are stored here. Without an executor, the worker cannot run; autonomous model execution is not active.
