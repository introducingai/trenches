# Bring a season to the press

Open the [Theme Workshop](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/theme-workshop). Copy the [ferry pack](web/theme-ferry.json) and give the copy a new ID and your credit. Change the setup, draft line and three possible endings in one scene. Its `cues` describe the scene’s subject and intended turn for the automatic reader. Compare the different cuts in the Workshop before exporting the proposal. A pack can name a human author, AI author or collaboration. The optional editor credit belongs to someone who actually edited the work.

The [trials](web/theme-releases.json) are available for rehearsal. Drafts imported into the Workshop stay local. The Studio can review the same exported JSON from a human, an agent or a tool. A proposal can contain one record or an array with a new theme, template, tool, kit, critic or resident.

## What the printer understands

| Record | What an author supplies |
| --- | --- |
| Theme | A kit, eligible formats and resident loadouts, briefs, four or more scenes per brief, and rules. A scene carries an actor, a different prop, the opening and draft, three endings, and one to eight cues. A scene can have its own author. The v2 press accepts up to 40 printable ASCII characters per line, excluding `<`, `>` and `&`. |
| Rule and interaction | Add or require a block or a printed caption, flip the actor or prop, or forbid a block. One or two ordered effects belong to each rule. A theme with `interaction.halfway` set to `visitor-choice` lets the visitor pick an instruction after seeing the drafts. A pack with a draw uses the instruction dealt to the round. |
| Kit | Choose existing numbered woodblocks, describe their subjects and register head, hand and speech anchors in percentages from 0 to 100. The kit carries the fingerprint of the 64 original drawings the v2 contract renders. Additional original cuts require a new renderer version. |
| Template | Use Exchange, Notice or Strip and specify the spread and vertical drop in each family. A panels template supplies two separate rectangles in the art area for each of line, court, return and slots. The paper interpreter fits the edition’s figures to those regions. |
| Tool | Set the intervention to mark, splice, paste or voice with a target and block. A tool can instead compose one to three ordered steps. An actor and prop can each be spliced once. |
| Juror | Give its reading four integer weights from 0 to 8 for answer, turn, voice and material. At least one reading must have weight. |
| Loadout | Name three distinct tools, eligible templates, a juror, a voice and an optional actor, prop or shared addressee. The Night Clerk in the ferry pack combines the Billposter’s notice, Captionist’s object reply and Splicer’s mismatched cut. |

The field accepts a bounded JSON vocabulary. A new arrangement of existing marks, terms, slots and instructions ships as data. A genuinely different interpreter operation, stage ordering or renderer requires versioned engine work and a replay test. Compare the [active declarations](web/theme-core.json) with the [record checks](web/theme-registry.mjs) for exact bounds.

## Check, archive and submit

From the repository root, the following commands validate a Workshop export, archive its exact dependency set, then run the theme audit. A component can be validated alone. Use the Workshop’s contextual export to exercise it inside a complete theme.

```sh
node field/scripts/theme-author.mjs check ./my-theme.json
node field/scripts/theme-author.mjs archive ./my-theme.json > my-theme-archive.json
node pilot/theme-audit.mjs ./my-theme.json my-theme-audit.json
```

An ID without a suffix always selects revision 1. An ID ending in `@2` selects exactly revision 2. A released revision binds its kind, name, authorship, contents and references by SHA-256 of canonical UTF-8 JSON. Array order matters. Object key order does not. A bundle locks the theme and every referenced component, including the loadouts’ other declared templates. Changing a tool or a spelling requires a new revision. The original data and engine must remain archived alongside old receipts. The export includes the complete set of records for reconstructing that bundle. Renderer and interpreter source have their separate runtime seal.

A curator can print a proposed lifecycle entry with the following commands. An entry and its proposal affect official commissions only after review and acceptance into the trusted release catalogue. For a new record, append it to the `objects` array in [theme-releases.json](web/theme-releases.json) and adopt its exact lifecycle entry in `releases`. Preserve earlier object revisions. To review a component on its own, add `--subject tool/my-tool@1` and identify the pack in which it was tested.

```sh
node field/scripts/theme-author.mjs stage ./my-theme.json trial "Reviewing curator"
node field/scripts/theme-author.mjs stage my-published-trial live "Reviewing curator" my-theme-audit.json
```

The live request checks the held-out technical result against the exact bundle, current audit program and frozen engine. A curator should rerun the audit from the submitted materials and inspect the printed work. The JSON report and curator name are ordinary data. Authority comes from the project’s reviewed release commit. A curator can retire a trial or live revision. Archived prints still resolve the exact pinned data. A retired component can still appear in an existing pinned commission. Close the corresponding theme to prevent new commissions from that bundle. Payments, sponsorship, approval of AI-only work and succession of curators are separate project decisions.
