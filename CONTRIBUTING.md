# Contributing

Thanks for helping keep this directory accurate. Accuracy beats size: a smaller list with sources is worth more than a bigger list with guesses.

## Adding or updating a program

1. Edit `data/programs.json`. One object per program, fields as in `data/schema.json`.
2. **Evidence requirement:** every factual field (prize pool, deadline, eligibility, entry URL) must be supported by at least one URL in `sources`. Prefer the official program page. If only secondary reporting exists, say so in `notes`.
3. **Never guess.** If you cannot find a prize pool, deadline, or entry URL in a source, set it to `null` and note that it is unpublished/unknown.
4. Set `lastVerified` to the date you actually checked the sources (YYYY-MM-DD).
5. Keep descriptions in your own words. Do not copy text from other lists or from program pages beyond short factual terms.
6. Do not add personal data: no account names, earnings, participation status, or referral links. No rule-bypass tips.
7. Run the checks and regenerate the READMEs:

```bash
npm test
node tools/validate.mjs
node tools/render.mjs --write
```

8. Open a PR describing what changed and linking the sources you used. For a status change (active -> ended), link evidence that the program ended.

## Marking a program ended

Keep the entry, set `status: "ended"`, and explain in `notes` when/how it ended. Ended entries protect readers from outdated guides.
