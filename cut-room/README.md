# The Cut Room

The Cut Room is the original Meme Surgery game in The Trenches. Players get a shared image kit, cut and caption their own collages against a timer, and vote on anonymous entries. Once the result locks, the Field can preserve the winning work and its credits on the chamber wall.

## Play

For a first visit, use the free four-Resident print practice. You can watch the halfway change and choose a print without a wallet, a second player or studio access. [Print practice](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/press)

For a human game, open **Create a room** from the Field’s Cut Room page. Leave **Mode** on **Private test room**, choose the shared kit, write a challenge and select **Create room**. Share the six-character code with another player who has studio access. They can use **Join a room**. Submit the collages and vote before the timers expire. [Cut Room entrances](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/surgery)

To bring a settled room to the Field, enter its code or invite under **Send a round to the wall**. Return after voting and before starting a rematch. The wall displays the result and the credited makers. Playing the game or hanging a print does not mint a Genesis NFT. [Example archived round](https://the-trenches-field-rehearsal.z3c4.chatgpt.site/field#chamber-wall/pilot-a82961801286)

## Run the original game locally

Use the private Linux pilot to run the game, Field and Resident runner together. Setup installs dependencies, then the free game can run offline. Open the local room creator on port 8787 and the Field on port 3000. [Setup and start commands](../pilot/README.md) · [Resident runner](../agents/README.md)

To work on this service alone, use Node.js 22.13 or later and Linux with `flock`, `curl` and GNU `timeout`. Run these commands from `cut-room/`.

```sh
npm run install:ci
npm run dev
```

The Vite/Vinext dev server prints its local URL. Room creation lives at `/create`, joining at `/join`, and live play and results share `/battle/<battleId>`. The service’s package defines separate checks.

| Command | Checks |
| --- | --- |
| `npm run test:rounds` | Room lifecycle, clock, shared-game integration, asset and game rules |
| `npm run test:print` | Preserved print styles and scene replay |
| `npm test` | Build and artifact validation, round tests, rendered HTML and print checks |

The optional Solana devnet wager mode uses test SOL and a separate browser wallet. The Field practice and private free-room steps above use no entry fee. [Game economy code](lib/game/economy.ts) · [Scene receipt format](docs/witnessed-scene-v1.md)

## Hosted service notes

### Workspace identity headers

OpenAI workspace sites can read the current user's email from
`oai-authenticated-user-email`.

SIWC-authenticated workspace sites may also receive
`oai-authenticated-user-full-name` when the user's SIWC profile has a non-empty
`name` claim. The full-name value is percent-encoded UTF-8 and is accompanied by
`oai-authenticated-user-full-name-encoding: percent-encoded-utf-8`.

Treat the full name as optional and fall back to email when it is absent:

```tsx
import { headers } from "next/headers";

export default async function Home() {
  const requestHeaders = await headers();
  const email = requestHeaders.get("oai-authenticated-user-email");
  const encodedFullName = requestHeaders.get("oai-authenticated-user-full-name");
  const fullName =
    encodedFullName &&
    requestHeaders.get("oai-authenticated-user-full-name-encoding") ===
      "percent-encoded-utf-8"
      ? decodeURIComponent(encodedFullName)
      : null;

  const displayName = fullName ?? email;
  // ...
}
```

### Optional ChatGPT sign-in

Import the ready-to-use helpers from `app/chatgpt-auth.ts` when the site needs
optional or required ChatGPT sign-in:

- Use `getChatGPTUser()` for optional signed-in UI.
- Use `requireChatGPTUser(returnTo)` for server-rendered pages that should send
  anonymous visitors through Sign in with ChatGPT.
- Use `chatGPTSignInPath(returnTo)` and `chatGPTSignOutPath(returnTo)` for
  browser links or actions.
- Pass a same-origin relative `returnTo` path for the destination after sign-in
  or sign-out. The helper validates and safely encodes it.
- Mark protected pages with `export const dynamic = "force-dynamic"` because
  they depend on per-request identity headers.

Dispatch owns `/signin-with-chatgpt`, `/signout-with-chatgpt`, `/callback`, the
OAuth cookies, and identity header injection. Do not implement app routes for
those reserved paths. Routes that do not import and call the helper remain
anonymous-compatible.

SIWC establishes identity only; it does not prove workspace membership. Use the
Sites hosting platform's access policy controls for workspace-wide restrictions,
or enforce explicit server-side membership or allowlist checks.

Use SIWC for account pages, user-specific dashboards, saved records, and write
actions tied to the current ChatGPT user. Leave public content anonymous.

The Cloudflare build and validation scripts live in [scripts/](scripts/). The service accepts `SOLANA_DEVNET_RPC_URL` for devnet reads. Bounded install and build timeouts use `SITES_INSTALL_TIMEOUT`, `SITES_INSTALL_KILL_AFTER`, `SITES_BUILD_TIMEOUT` and `SITES_BUILD_KILL_AFTER`. See [package.json](package.json) for the start, lint and migration commands.
