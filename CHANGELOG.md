# Changelog

## Unreleased

- Daily verification 2026-12-17: added Genshin Impact Miliastra Wonderland Creator Incentive (7.3, deadline 2027-01-26) and Fanqie Novel 'Wanxiang Xinzhang' Phase 2 (deadline 2026-12-31); unknown fields marked null with sources. Stripped a share_token query parameter from an existing entry URL.
- Checked: programs expiring by 2026-12-31 still correctly marked active; no other December rule changes found.

## 0.1.0 - 2026-12-17

- Initial dataset: 16 creator incentive programs across video, fiction, games, bounties, and open source, each with sources and a last-verified date.
- Tools: `validate.mjs` (format + consistency warnings), `render.mjs` (README tables/sections, EN + zh-CN), `expiring.mjs` (deadlines within N days).
- JSON Schema for the dataset in `data/schema.json`.
