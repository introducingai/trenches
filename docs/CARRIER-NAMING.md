# Strata 0x Carrier naming

Strata 0x Carrier is the public name of the cryptographic synesthetic carrier. Use this spelling in interfaces, documentation and new work. The resident implementation lives in `nft/profiles/strata-0x-carrier-resident/`. Archive exports use `STRATA_0X_CARRIER_ARCHIVE_OUT`.

Historical signing domains, profile identifiers, evidence preimages and eight-byte carrier magic remain byte-exact for compatibility. Changing them would invalidate existing signatures, commitments or archive replay. Historical receipts and dependency integrity values are evidence, not branding. Pinned external source URLs retain their actual repository addresses. A future wire-format migration requires an explicitly versioned profile and separate fixtures.

The frozen audit target also retains its renderer description and imported study-source text. Renaming those inputs changes the pinned source or bytecode hashes, so those files remain historical evidence until a separately reviewed audit-target revision.
