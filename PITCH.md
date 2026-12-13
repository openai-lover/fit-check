# Fit Check • One wrong digit, one reviewable line

**KYUMIN KIM** · Individual entry · Bittensor Global Hackathon · Track 3

## Submission summary

Three printers appear under a 522 black ink refill. Two are listed by the manufacturer. The third, ET-2850, differs from ET-2800 by one digit and appears under 502. Fit Check isolates that line before a merchant publishes it. The editor sees the conflicting code, the source and the original claim. When the digit is unreadable the tool holds the row for a clearer image.

US office-supply sellers often work with compatibility tables. We can demonstrate the risk without assuming a return rate. Across [15 model IDs for 522](https://epson.com/InkFinder/i/C11CJ66201) and [25 for 502](https://epson.com/i/C11CJ63201), 15 of 375 cross-list pairs differ by just one digit. Every pair is selectable in the demo. These are manufacturer facts and constructed examples. We have no customer or sales data.

A spreadsheet handles typed rows well. A supplier image adds transcription work and a stale lookup table leaves new models unresolved. In image mode Chutes SN64 reads the original crop and Desearch SN22 locates manufacturer evidence for each distinct legible printer. A local rule requires the exact printer and black SKU in the same source block. Only the operator can queue a change. Separate API boundaries let us test retrieval coverage independently of reading accuracy and change the vision model without changing the evidence rule.

The offline audit covers 85 structured cases, including ambiguous strings, with 64 distinct inputs. It measures rule behavior only. Both provider adapters have simulated contract tests. A live provider benchmark remains to be run with existing credits.

## 90-second product walkthrough

| Time | Action | Narration |
| --- | --- | --- |
| 0–12 s | Open the default three-line example. | “A seller put all three printers under 522. Which line would you stop?” |
| 12–25 s | Point to the highlighted digit in ET-2850, then open the Epson 502 source. | “The model differs by a single digit. The manufacturer lists this exact model under black bottle T502120-S.” |
| 25–40 s | Queue the correction and export CSV. | “The original claim, reference and decision travel together. No listing changes automatically.” |
| 40–53 s | Choose Unreadable digit. | “What if the photo cuts off that digit? Both readings are possible. The editor gets a hold.” |
| 53–65 s | Explore a second pair and the two source tables. | “Fifteen pairs across these two US lists have the same risk. This is a count of names, not a rate of returns.” |
| 65–80 s | Open Scan image and download the generated crop. | “The live path sends a crop to Chutes and only distinct model queries to Desearch. A missing source blocks a decision.” |
| 80–90 s | Open Review log for the current run. | “This log identifies the evidence mode. The examples used the local snapshot. Provider activity appears only after an actual server run.” |

For a funded live walkthrough, run the generated image through the local server first. Show the resulting boxes, official links, source counts and log. Include any unresolved rows. Label simulated and provider runs separately and never present the sample crop as a real seller mistake.

## Route to market

**First buyer.** A catalog lead at a US office-supply reseller who imports compatibility charts from several suppliers. Start at the pre-publication review step. No store credentials or inventory integration are required.

**Distribution experiment.** Publish the free local checker and a sample correction CSV alongside a guide for catalog operations teams. Invite five operators to run one supplier sheet each, using only non-sensitive crops and explicit consent. Measure imports, corrections accepted after manual verification, repeated use and elapsed review time. These are proposed pilots.

**Commercial hypothesis.** Keep local CSV checking free. Test a $29 monthly workspace for review history, scheduled source refreshes and team approvals, with any provider costs separately capped. Ask whether verified time savings exceed that price before building billing. No subscriptions or customers have been secured.

**Decision rule for expansion.** Start with opt-in, manually labeled images that were excluded from development. Compare against the same operator using a spreadsheet and official pages. Randomize order, reserve unseen model IDs, include blurry and mixed-code crops, and count dropped rows. Track exact row recovery, source-backed coverage, incorrect approvals, time per reviewed row and total provider spend per verified row. Compare a fixed lookup against the live retrieval path using the same transcriptions. Evaluate a second vision provider on identical crops only when an existing budget permits it. Publish missing costs as unknown.

Expand to another cartridge family only if median review time improves by at least 25% without increasing incorrect approvals on that held-out set. If retrieval coverage is poor, prioritize source ingestion and keep the typed checker available. This threshold is a proposed pilot criterion, not an achieved result.
