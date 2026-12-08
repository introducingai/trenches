// Runtime compiled directly with solc 0.8.28, Cancun, Yul optimizer enabled.
// Input is a 20-byte target address followed by its exact ABI calldata.
object "StaticMeter" {
    code {
        if lt(calldatasize(), 20) { revert(0, 0) }
        let target := shr(96, calldataload(0))
        let size := sub(calldatasize(), 20)
        calldatacopy(64, 20, size)
        let start := gas()
        let ok := staticcall(40000000, target, 64, size, 0, 32)
        let used := sub(start, gas())
        // Status 2 is a failed call, a non-32-byte return, or a noncanonical bool.
        // Only a canonical false counts as a negative verdict.
        let status := mload(0)
        if or(or(iszero(ok), iszero(eq(returndatasize(), 32))), gt(status, 1)) {
            status := 2
        }
        mstore(0, status)
        mstore(32, used)
        return(0, 64)
    }
}
