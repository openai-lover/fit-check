# Fit Check

[Open the interactive example](https://fit-check-kyumin.vercel.app/) · The hosted example uses public lists and runs in your browser. The optional photo workflow requires a private server.

**Catch the one digit that changes a black ink listing before it goes live.**

KYUMIN KIM · [2026 Bittensor Global Hackathon](https://www.hackquest.io/hackathons/2026-Bittensor-Global-Hackathon) · Track 3 · Build with Bittensor Subnets

An editor sees ET-2800, ET-2850 and ET-2803 under the same 522 refill. Which line needs attention? Fit Check points at ET-2850, links the US manufacturer's 502 record and keeps the seller's original value alongside the proposed edit. A smudged ET-28?0 stays on hold.

[Written pitch and go-to-market plan](PITCH.md) · [Example CSV](data/sample.csv) · [Auditable regression results](data/benchmark.csv)

## Use it now

1. Open `index.html` directly in a modern browser. No package installation, accounts, local server or network access required for the examples. Only this file needs to be on a static host.
2. Inspect the highlighted digit. Open the linked Epson listing, locate the black bottle SKU and use **Works With** to verify the exact printer. Source links require internet access.
3. Choose **Queue correction** or **Exclude row**. The next undecided exception takes priority over routine confirmations. Export the CSV and save the JSON review log. Decisions stay in the tab until reloading or changing the listing. The app cannot publish, order or email.
4. Try **Unreadable digit** and **Clean rows**, then change the pair. To test your own data choose **Paste or import** and load `data/sample.csv`. Accepted inputs have two fields, model and black ink code, separated by commas, tabs or semicolons. Maximum 100 rows. Use a question mark for an unclear digit.

## Evidence and limits

The US snapshot is dated 13 December 2026. It keeps unique ET identifiers from the **Works With** block directly below the black bottle SKU. Names are uppercased, prefixes normalized and duplicates removed within each list. Other printer families, colors, regions and third-party claims are outside the reference.

| Manufacturer record | Black ink SKU | Distinct ET identifiers |
| --- | --- | ---: |
| [Epson US 522](https://epson.com/InkFinder/i/C11CJ66201) | T522120-S | 15 |
| [Epson US 502](https://epson.com/i/C11CJ63201) | T502120-S | 25 |

The source tables contain 375 cross-list combinations. Of these, 15 pairs involving 17 different model identifiers have equal length and differ by exactly one digit. Unequal lengths are counted in the 375 combinations and never qualify as a single substitution. This characterizes naming ambiguity in two lists. It gives no estimate of how often sellers make mistakes, how many products are returned or how much money could be saved.

**Listed** requires an exact printer and code pair. **Review** requires positive evidence for a different code. **Hold** covers missing, contradictory, ambiguous or out-of-scope evidence. Neighboring model names only illustrate the risk. They cannot resolve a row. A manufacturer recommendation does not establish that every other product is incompatible.

## Optional live review

The browser demo reads structured claims locally. Live image review uses two separate Bittensor providers. Their outputs feed the decision logic directly. This repository includes working request code and mock-based contract tests. No authenticated provider run, customer study, latency result or cost savings claim is included.

| Step | Role | Failure behavior |
| --- | --- | --- |
| [Chutes SN64](https://docs.chutes.ai/) | Read up to four visible US model and black ink pairs from a PNG crop. Parse explicit uncertainty and an optional bounding box. | Refuse truncated, invalid or oversized output. Hold unclear readings. |
| [Desearch SN22](https://www.desearch.ai/docs/guide/introduction/desearch-x-bittensor) | Query once per distinct legible model. Request full page text from the Epson domain. | Missing evidence or provider errors leave the model on hold, even if the offline cache knows it. |
| Local evidence check | Require an exact model in the same Works With block as a black SKU. Reject disagreement with the snapshot. Keep URL, model, SKU and block digest. | Hold conflicting sources. Keep original and decision separate. |

Search can surface a page beyond the two saved lists. A search hit alone cannot support a decision. When text is insufficient the server may read one HTTPS US Epson product URL from the returned results per query, without credentials or redirects. Search text may be stale, OCR may omit rows or read a clear-looking digit incorrectly, and HTML changes may reduce coverage. Always compare the crop and official record before approving a change.

### Run locally with existing credits

Use Node.js 24. The server binds to `127.0.0.1:8787`. Use a trusted single-user machine. Do not expose it to the internet or run it on a shared host. Do not put provider keys in a web build, this repository or the browser.

```sh
node server.mjs
```

Open [the local review tool](http://127.0.0.1:8787). Image review is locked by default. To enable a single run, verify prepaid balances, hard spending caps and disabled auto-recharge on **both** providers first. Leave it locked if additional billing is possible. Check the currently supported image inputs in [Chutes vision](https://chutes.ai/docs/inference/vision/), [Chutes authentication](https://chutes.ai/docs/getting-started/first-api-request/) and [Desearch Search API](https://www.desearch.ai/docs/guide/apis/search-api).

Supply the following process environment values through a secret manager or a private file outside this repository and outside any web root.

| Variable | Meaning |
| --- | --- |
| `CHUTES_API_KEY` | Chutes inference key |
| `CHUTES_MODEL` | Exact available chat model ID supporting image URL data URIs |
| `DESEARCH_API_KEY` | Desearch Search API key |
| `FITCHECK_CREDITS_CONFIRMED` | Set to `yes` only after verifying prepaid limits |

```sh
node --env-file=/absolute/private/path/fit-check.env server.mjs
```

Choose **Scan image**, download the example PNG, select that PNG, confirm consent and run once. Avoid personal or sensitive information. The browser resamples a JPEG or PNG of up to 6 MiB and sends a PNG to the local process. Chutes receives that image. Desearch receives model queries only. Provider data policies apply. There is at most one Chutes inference plus up to four distinct searches per server start, with no automatic retries. An upstream failure can consume credits and closes that session. This request limit cannot guarantee a dollar ceiling.

Check **Review log** for actual provider timings, requested model identifiers, matching URLs, hashes and any reported token use or costs. A null cost is unknown. The server writes no uploads or logs to disk. A downloaded report can contain listing details, so keep it private. A digest supports later comparison and does not authenticate a provider response.

## Reproduce the offline evaluation

```sh
node --test test.mjs
node benchmark.mjs
```

Twelve tests exercise the shared rules, rendered UI logic in a stub DOM, strict parsing, service handoffs with simulated provider responses, request authorization and the single-use limit with in-memory HTTP requests. They need no key or internet access. The suite checks the standalone browser copy of the rules against `core.mjs`. The tests do not cover actual browser layout, provider execution or the local network transport.

| Input group | Rows | Expected and observed |
| --- | ---: | --- |
| Assign each of the 40 reference models its listed code | 40 | Listed |
| Exchange the two codes for each one-digit pair in both directions | 30 | Review |
| Mask the differing digit for each pair and leave the code blank | 15 | Hold |

All 85 rows agreed with the rule specification. The fixture file contains **64 distinct input combinations** because some identifiers or masked strings occur in multiple pairs. [Source fixtures](data/fixtures.csv) use the same facts as the rules. This is a regression check on structured values. It cannot measure OCR quality, real listing prevalence, search coverage or production accuracy. A separate test keeps the proposed ink visible while masking a model digit to verify that the tool never infers the ambiguous model from the ink.

## Files

- `index.html` contains the entire browser experience and a copy of the rules for offline use.
- `core.mjs` contains manufacturer facts, normalization, review rules and spreadsheet export.
- `subnets.mjs` contains both adapters and the evidence extractor.
- `server.mjs` serves one document and exposes only the status and review API routes.
- `test.mjs` and `benchmark.mjs` cover regression testing and export generation. No external dependencies.

Independent prototype by KYUMIN KIM, developed with OpenAI Codex for implementation, testing and documentation. MIT license for the project code. Manufacturer names and trademarks belong to their owners. No manufacturer endorsement.
