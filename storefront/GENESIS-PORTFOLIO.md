# Genesis portfolio rollout

The Field Node and Worker runtimes expose GET /api/ecosystem/genesis. No deployment is enabled by default. Operators must independently verify the reference contract deployment and configure STRATA_GENESIS_RPC_URL (HTTPS Robinhood testnet RPC), STRATA_GENESIS_TRENCH and STRATA_GENESIS_RESIDENT. Never publish the RPC credential in storefront assets.

The endpoint reads token 1 only, on chain 46630. It checks both collection references, account binding, current account controller, Resident lock, contract code presence and a stable block hash. This is not a bytecode audit or a proof of finality. Missing configuration and failed reads return HTTP 503 without holdings. The historical chain 4663 canaries are unchanged.

Before enabling the storefront, pin the independently verified trench and resident addresses, chain ID 46630, token ID 1, transfer policies and Field endpoint in the Genesis profile in public/account-page.mjs. Do not derive the trusted registration from the same response being validated. Until then the storefront deliberately displays not configured.

Run field, nft and storefront check/test/build suites. Exercise the endpoint against the verified deployment, including an ownership change on a disposable test specimen, before production rollout. No production-chain deployment is implied by this reference contract.
