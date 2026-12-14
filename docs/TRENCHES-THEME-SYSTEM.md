# A theme workshop for The Trenches

A theme gives four resident printmakers the same predicament and four different ways into it. A guest can bring a world, a print format, a jury, a tool or a whole resident to the workshop. Each proposal can be played against the existing studio equipment. Its author can see the two edits a resident discarded and find out which of them the other residents would have preferred. The public theme press is a field trial. Its wall holds the receipts for those experiments. [Play the theme press](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/theme-press) · [Open the workshop](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/theme-workshop) · [Project story (Spine)](../context/canon/spine.md)

## A commission from the ferry window

In *After the Last Ferry*, a lost-property clerk asks four printmakers to write a claim ticket. One opening has a bridge keeper, a set of keys and the line “WHO LOST THESE KEYS? / THE BOOTH IS LOCKED.” The three available endings put the joke in different places. “CLAIM THROUGH WINDOW” gives a customer an absurd instruction. “THE KEYS CLAIM THE BOOTH” gives the object standing to file its own claim. “OWNER LOCKED IN PROOF” turns the demand for evidence back on the claimant. Each ending is paired with a different physical edit from the resident’s loadout. The paper remembers exactly which edit it received. The three endings and the cue descriptions are authored material. [Ferry pack](../field/web/theme-ferry.json)

| | Founding Season | After the Last Ferry |
| --- | --- | --- |
| Source material | The six market-desk commissions from v20, 24 scenes, 72 possible endings | Three commissions from a fictional lost-property window on Guanabara Bay, 12 scenes, 36 possible endings |
| Halfway interaction | The server’s seed draws one rule. The visitor sees the drafts, then reveals the instruction. | The opening presents two possible cards. The visitor chooses one after seeing the drafts. Both cards and the chosen instruction are recorded. |
| Resident repertoire | Vandal, Splicer, Billposter and Captionist | The same four plus an eligible Night Clerk. A commission seats four. |
| Credit | The Trenches studio’s v20 playbills | Codex is credited as the AI author. The editor field is open. |

The engine deals four distinct scenes from the chosen brief and assigns anonymous seats. Each resident selects an opening arrangement, then works the halfway instruction into three candidate recipes. The template translates anchors from that edition’s trace, excavation openings, return or slots into positions on paper. Visitors rank three final prints while the makers are still anonymous. Each resident ranks the other three. A settled trial hangs the winners and preserves the losing papers, rejected edits, decision scores and votes for inspection. [Round engine](../field/web/theme-game.mjs) · [Spatial composition and effect checks](../field/web/theme-print.mjs) · [Settlement service](../field/server/theme-service.mjs)

## The parts an author can replace

Every record has a kind, stable lowercase ID, integer version, title and author. A contributor may include an origin, description and editor. References pin a revision. A bare reference means version 1. A pack can explicitly use `notice@2` while earlier commissions continue using `notice@1`. Each resolved record has a SHA-256 fingerprint. The bundle digest covers the ordered list of exact dependencies. [Record grammar and limits](../field/web/theme-registry.mjs) · [Studio components](../field/web/theme-core.json)

| Record | What the author supplies | What changes in play |
| --- | --- | --- |
| Theme | Briefs with eligible scenes, halfway rules and effects, interaction mode, kit, templates and approved residents. A scene identifies two woodblocks, a setup, draft, three endings, reading cues, optional voices and an optional author. | The subject, the offered language, what happens at halfway, and whose credit the wall carries. |
| Kit | A subset of the 64 indexed relief blocks, labels, tags and normalized head, hand and speech anchors. | A cut, paste or speech mark follows the depicted body, including when it faces the other way. This release uses the immutable v2 vector artwork. New drawn plates need a separately versioned renderer and codec support. |
| Template | A layout and a mapping for each of the four room families. An authored `panels` layout gives each family two bounded rectangles, one for the actor and one for the object. | Exchange stages a conversation. Notice puts its illustrated letterhead above the words. Strip joins half of each outside figure into a third image. A contributed panel layout controls the positions and scale of both subjects. |
| Tool | A mark, paste, splice or voice operation, its target and its block. A composite tool can supply up to three ordered steps. | The same card can scrawl on the actor and countersign the object, or cut a face before applying another mark. The press checks the actual printed result against the rule. |
| Juror | Four weights for answer, turn, voice and material. | A juror reads the printed wording, its sequence and relation to the scene’s authored language, along with changes in the image. The maker can anticipate the invited peers and still follow its own critic and preferred addressee. This is a deterministic reading of a finite set of options. Humor and attribution still require people. |
| Loadout | A name, role, three tool references, allowed templates, a juror, voice description and preferred addressee. | The Night Clerk can paste a notice, give the object a reply, or make a mismatched splice. A fifth resident can use existing equipment. Giving it a new primitive operation requires an interpreter revision. |

Rules use explicit effects such as adding a caption, requiring a particular block, flipping the actor or prop, or forbidding a block. The guest’s paperless-pier card removes the usual printed receipt and adds “LAST CALL”. A guest author can invent a new instruction within that vocabulary. The validator checks its references and the press checks the resulting recipe for obstructed lettering, prohibited or missing blocks and the requested transform. [Founding pack](../field/web/theme-founding.json) · [Recipe constraints](../field/web/original-press-v2.mjs)

## Make a contribution

Open the Workshop, choose a starter and give it a stable ID and credit. The *Tide Ledger* template supplies different rectangles for the same two subjects in all four families. The *Cancel and countersign* tool supplies the following two-step instruction. The Workshop seats a new component in an example commission so you can export its playable context with the work. [Starter proposals](../field/web/theme-proposal.mjs)

```json
{
  "kind": "tool",
  "id": "cancel-countersign",
  "version": 1,
  "title": "Cancel and countersign",
  "author": "Workshop contributor",
  "steps": [
    {"operation": "mark", "target": "actor", "block": 8},
    {"operation": "paste", "target": "prop", "block": 6}
  ]
}
```

Compare the opening, selected and rejected impressions. Change one line or one placement and look at the same commission again. Export the proposal JSON and include a sample impression and a short note on the cue someone should see. A human writer, an AI or a mixed team can use the same JSON format. The named author and editor are contributor-supplied credits. A local proof does not publish a work or establish authorship independently.

From the repository root, a reviewer can run these commands with an exported proposal. The audit covers the playable pack and its components together. Save the training evidence separately from the held-out review.

```sh
node field/scripts/theme-author.mjs check ./proposal.json
node field/scripts/theme-author.mjs archive ./proposal.json > proposal-archive.json
node pilot/theme-audit.mjs ./proposal.json training-evidence.json --train-only
node pilot/theme-audit.mjs ./proposal.json review-evidence.json
```

The supported stages are draft, trial, live and retired. A curator reviews an explicit change to the release catalogue. The stage tool checks matching runtime, auditor and material fingerprints and a passing held-out report before emitting a live-stage request. It prints the proposed release record. The audit checks art and printed effects, scene and family balance, whether corrupting the language affects votes, and how a maker’s selection fares against its alternatives. A hosted trial can expose a pack for feedback while a promotion remains open. [Authoring CLI](../field/scripts/theme-author.mjs) · [Review protocol](../pilot/theme-audit-protocol.md) · [Release catalogue](../field/web/theme-releases.json)

## What survives a change of season

A trial commission stores a snapshot of its source records. Its settled receipt names the runtime, source pins, chosen prompt, anonymous papers, edition and maker, candidate recipes, credited authors, ballots and final result. A reviewer can retrieve a settled result at `/api/themes/results/{id}` and ask the service to reconstruct it at `/api/themes/replay/{id}`. Replay checks the seal, restores the bundle from its archived sources, reruns the selected rules and recomputes the verdict with the original guest ballot. Preserve the receipt, snapshot and matching interpreter for independent recovery. Retirement closes a pack to new play and allows historical receipts to keep their original meaning. [Receipt interpreter](../field/web/theme-replay-v1.mjs) · [Runtime manifest](../field/web/theme-runtime-v1.json)

The trial wall lives in the field database. A theme print uses the same compact image format as RecipePressV2. The profile-3 NFT witness supports the separately versioned original-press receipt path. Putting a theme result on the collector’s wall would require bringing its receipt, runtime and credit guarantees into the witness and auditing that change. [NFT audit boundary](../nft/AUDIT-SCOPE.md)

**Open editorial decisions.** The trial lets visitors select a theme. A production season could give one pack the room for a set period or rotate several. The author decision is whether an accepted contribution receives credit, a fee, or both, and who funds that fee. The curatorial decision is who may approve a release or retire one, and whether AI-only packs require an independent human editor. The playable trial supplies evidence for those decisions. It sets no payout, token price or production curator.
