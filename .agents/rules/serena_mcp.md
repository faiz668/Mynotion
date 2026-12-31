---
description: Guidance on utilizing Serena MCP for semantic code navigation and persistent memories
globs: *
---

# Serena MCP Integration Guidelines

The agent has access to the local `serena` MCP server. Follow these guidelines when working in this project:

## 1. Persistent Memories
- **Reading Memories**: Check `list_memories` when tackling complex tasks or domain-specific workflows (e.g. `global/edgeone-cli`, `global/edgeone-deploy-rules`, `global/tools/ssh-and-tccli-channels`, `notionnext/seo-troubleshooting-2026-08`). Use `read_memory` to fetch relevant context before writing code or making architectural decisions.
- **Writing / Updating Memories**: When discovering critical domain knowledge, troubleshooting steps, or project-specific architectural decisions, persist them using `write_memory` or `edit_memory`.

## 2. Semantic Code Navigation & Refactoring
- Use Serena's semantic tools (`find_symbol`, `get_symbols_overview`, `find_referencing_symbols`) for deep code exploration, finding implementations, and refactoring symbols.
- Use `replace_symbol_body`, `insert_after_symbol`, or `insert_before_symbol` when modifying entire methods/functions cleanly.
