// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.24;
import {FHE, euint8, ebool, externalEuint8} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @notice Two invited players lock three moves. Only the aggregate result is decryptable.
contract VeilDuel is ZamaEthereumConfig {
    enum Phase { Missing, Locking, AwaitingProof, Settled, Expired }
    struct Duel {
        address p1;
        address p2;
        uint64 deadline;
        Phase phase;
        uint8 result; // 0 draw, 1 player one, 2 player two
        bool aLocked;
        bool bLocked;
        euint8[3] a;
        euint8[3] b;
        euint8 resultHandle;
    }
    uint256 public count;
    mapping(uint256 => Duel) private duels;
    event Created(uint256 indexed id, address indexed p1, address indexed p2, uint64 deadline);
    event Locked(uint256 indexed id, address indexed player);
    event ResultReady(uint256 indexed id, bytes32 handle);
    event Settled(uint256 indexed id, uint8 result);
    event Expired(uint256 indexed id);

    function create(address opponent) external returns (uint256 id) {
        require(opponent != address(0) && opponent != msg.sender, "Invalid opponent");
        id = ++count;
        Duel storage d = duels[id];
        d.p1 = msg.sender;
        d.p2 = opponent;
        d.deadline = uint64(block.timestamp + 1 days);
        d.phase = Phase.Locking;
        emit Created(id, d.p1, d.p2, d.deadline);
    }

    function state(uint256 id) external view returns (
        address p1, address p2, uint64 deadline, Phase phase,
        uint8 result, bool aLocked, bool bLocked, bytes32 resultHandle
    ) {
        Duel storage d = duels[id];
        return (d.p1, d.p2, d.deadline, d.phase, d.result, d.aLocked, d.bLocked, FHE.toBytes32(d.resultHandle));
    }

    function expire(uint256 id) external {
        Duel storage d = duels[id];
        require(d.phase == Phase.Locking && !(d.aLocked && d.bLocked) && block.timestamp >= d.deadline, "Cannot expire");
        d.phase = Phase.Expired;
        emit Expired(id);
    }

    function lockMoves(uint256 id, externalEuint8[3] calldata handles, bytes calldata inputProof) external {
        Duel storage d = duels[id];
        require(d.phase == Phase.Locking && block.timestamp < d.deadline, "Not accepting moves");
        bool p1 = msg.sender == d.p1;
        require(p1 || msg.sender == d.p2, "Not invited");
        require(p1 ? !d.aLocked : !d.bLocked, "Already locked");
        for (uint256 i; i < 3; ++i) {
            euint8 move = FHE.fromExternal(handles[i], inputProof);
            FHE.allowThis(move);
            if (p1) d.a[i] = move;
            else d.b[i] = move;
        }
        if (p1) d.aLocked = true;
        else d.bLocked = true;
        emit Locked(id, msg.sender);
    }

    /// @notice Separate compute from the second lock to keep their transaction cost comparable.
    function compute(uint256 id) external {
        Duel storage d = duels[id];
        require(d.phase == Phase.Locking && d.aLocked && d.bLocked, "Not ready");
        d.resultHandle = compare(d.a, d.b);
        d.phase = Phase.AwaitingProof;
        FHE.allowThis(d.resultHandle);
        FHE.makePubliclyDecryptable(d.resultHandle);
        emit ResultReady(id, FHE.toBytes32(d.resultHandle));
    }

    function settle(uint256 id, bytes calldata clear, bytes calldata proof) external {
        Duel storage d = duels[id];
        require(d.phase == Phase.AwaitingProof, "No unsettled result");
        bytes32[] memory hs = new bytes32[](1);
        hs[0] = FHE.toBytes32(d.resultHandle);
        FHE.checkSignatures(hs, clear, proof);
        d.result = abi.decode(clear, (uint8));
        d.phase = Phase.Settled;
        emit Settled(id, d.result);
    }

    function compare(euint8[3] storage a, euint8[3] storage b) private returns (euint8) {
        euint8 zero = FHE.asEuint8(0);
        euint8 one = FHE.asEuint8(1);
        euint8 two = FHE.asEuint8(2);
        euint8 wa = zero;
        euint8 wb = zero;
        ebool av = FHE.asEbool(true);
        ebool bv = FHE.asEbool(true);
        for (uint256 i; i < 3; ++i) {
            av = FHE.and(av, FHE.lt(a[i], 3));
            bv = FHE.and(bv, FHE.lt(b[i], 3));
            euint8 delta = FHE.sub(FHE.add(a[i], 3), b[i]);
            euint8 weight = i == 1 ? two : one;
            wa = FHE.add(wa, FHE.select(FHE.or(FHE.eq(delta, 1), FHE.eq(delta, 4)), weight, zero));
            wb = FHE.add(wb, FHE.select(FHE.or(FHE.eq(delta, 2), FHE.eq(delta, 5)), weight, zero));
        }
        euint8 result = FHE.select(FHE.gt(wa, wb), one, FHE.select(FHE.gt(wb, wa), two, zero));
        // Invalid encrypted input forfeits without revealing its value. Both invalid is a draw.
        return FHE.select(av, FHE.select(bv, result, one), FHE.select(bv, two, zero));
    }
}
