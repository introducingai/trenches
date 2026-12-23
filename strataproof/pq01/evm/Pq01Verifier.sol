// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Sha3} from "./Sha3.sol";

interface IMLDSA65 {
    function verify(bytes calldata publicKey, bytes32 message, bytes calldata signature)
        external view returns (bool);
}

/// @notice Research-only signature and exact-action membership benchmark.
/// The reader must pin the expected action commitments before running the comparison.
/// This contract cannot authorize a transfer, issue a print or spend a right.
contract Pq01Verifier {
    address constant VERIFIER = 0xB758993b30a4Ac00dDd45592551a6d35C33388d6;
    bytes32 constant VERIFIER_CODE = 0xdb5761606475baf94709e61efef0892cb673ce9269261f5590dc213167de2b8f;

    // Global ordinal -> keccak256(abi.encode(keccak256(controller key),keccak256(canonical action))).
    // The benchmark loads a frozen manifest into this slot via read-only RPC state overrides.
    mapping(uint256 => bytes32) private commitments;
    mapping(bytes32 => bool) private opened;
    mapping(uint256 => bool) private consumed;

    struct Item {
        uint256 ordinal;
        uint256 index;
        bytes action;
        bytes32[] siblings;
    }

    modifier metered() {
        uint256 beforeGas = gasleft();
        _;
        uint256 spent = beforeGas - gasleft();
        // On Nitro, block.number can be the L1 number. Label the simulation with its L2 block.
        (bool ok, bytes memory result) = address(100).staticcall(abi.encodeWithSignature("arbBlockNumber()"));
        uint256 n = ok && result.length == 32 ? abi.decode(result, (uint256)) : block.number;
        bytes32 parent;
        if (n > 0) {
            (ok, result) = address(100).staticcall(abi.encodeWithSignature("arbBlockHash(uint256)", n - 1));
            parent = ok && result.length == 32 ? abi.decode(result, (bytes32)) : blockhash(n - 1);
        }
        assembly ("memory-safe") {
            let out := mload(0x40)
            mstore(out, spent)
            mstore(add(out,32), n)
            mstore(add(out,64), parent)
            return(out,96)
        }
    }

    function single(bytes calldata key, bytes32 root, bytes calldata sig, Item calldata item)
        external metered returns (uint256, uint256, bytes32)
    {
        require(item.siblings.length == 0, "singleton");
        authenticate(key, root, sig);
        useAction(keccak256(key), root, item);
    }

    function openAndUse(bytes calldata key, bytes32 root, bytes calldata sig, Item calldata item)
        external metered returns (uint256, uint256, bytes32)
    {
        authenticate(key, root, sig);
        bytes32 keyHash = keccak256(key);
        bytes32 id = keccak256(abi.encode(keyHash, root));
        require(!opened[id], "root already open");
        opened[id] = true;
        useAction(keyHash, root, item);
    }

    function use(bytes32 keyHash, bytes32 root, Item calldata item)
        external metered returns (uint256, uint256, bytes32)
    {
        require(opened[keccak256(abi.encode(keyHash, root))], "unopened");
        useAction(keyHash, root, item);
    }

    function authenticate(bytes calldata key, bytes32 root, bytes calldata sig) private view {
        require(VERIFIER.codehash == VERIFIER_CODE, "verifier code");
        require(key.length == 1952 && sig.length == 3309, "shape");
        require(IMLDSA65(VERIFIER).verify(key, root, sig), "signature");
    }

    function useAction(bytes32 keyHash, bytes32 root, Item calldata item) private {
        require(!consumed[item.ordinal], "already consumed");
        require(commitments[item.ordinal] == keccak256(abi.encode(keyHash, keccak256(item.action))), "action or controller");
        bytes32 hash = Sha3.digest(abi.encodePacked(hex"00", "leafstrata.pq-01.research.v0", item.action));
        uint256 position = item.index;
        for (uint256 j; j < item.siblings.length; j++) {
            bytes32 sibling = item.siblings[j];
            hash = position & 1 == 0
                ? Sha3.digest(abi.encodePacked(hex"01", "node", hash, sibling))
                : Sha3.digest(abi.encodePacked(hex"01", "node", sibling, hash));
            position >>= 1;
        }
        require(position == 0 && hash == root, "path");
        consumed[item.ordinal] = true;
    }
}
