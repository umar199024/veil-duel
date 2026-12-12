# VEIL DUEL
**Three lanes. Six secret moves. One public result.**

Veil Duel is a no-stakes strategy game for two players. Each player secretly places Strike, Ward, or Feint in West, Core, and East. Strike beats Feint, Ward beats Strike, and Feint beats Ward. Core is worth two points, each side lane one. You can win the Core, split the sides, or give up the middle and fight for a draw. Only the overall winner or draw is published.

## Play
- **Local training:** Solo against Echo or hand the same device to a friend. First to three rounds. No wallet. Local hiding is not cryptographic.
- **Sepolia multiplayer:** Open the arena in a browser with an injected Ethereum wallet on Sepolia. Use dedicated test wallets and test ETH only. No stakes. See [deployment and judge walkthrough](docs/DEMO.md).
- [Public demo on GitHub Pages](https://umar199024.github.io/veil-duel/). The home page supports wallet-free training; the arena uses Sepolia test ETH only.
- [Verified Sepolia result for Duel #1](https://sepolia.etherscan.io/tx/0xe1ca09fd32bc0d56721488f4094671eea45ca16a181d8ced3f2db40eb40a50a1): draw. You can inspect the receipt without connecting a wallet. Do not proceed if your wallet shows a security warning.

## Why FHE?
A transparent contract exposes a moving player's lineup before the second player commits. Conventional commit–reveal needs players to come back and disclose their moves; revealing every move also makes strategy public. In Veil Duel, players never reveal their inputs after locking. Zama validates each encrypted input, the contract scores the six encrypted moves, and anyone can submit the decryption proof of the single aggregate result. The proof is verified onchain and bound to that duel's result handle.

Wallets, timestamps, lock states and the winner/draw are public. Individual moves and lane outcomes are never marked publicly decryptable. The result can still let a player who knows their own lineup infer some information. A duel may expire after 24 hours if both moves were not locked. The game has no funds, house edge or payouts; it needs no randomness for two-player matches.

## Run the code
Requires Node 20+ and Python 3 for the example web server.

```sh
npm ci
node --test test/game.test.cjs
npx hardhat test test/VeilDuel.ts
node scripts/prepare-web.mjs
python3 -m http.server 8080 --directory web
```

- `contracts/VeilDuel.sol`: no owner controls; wallet allowlist per duel; encrypted weighted lanes; verified settlement and replay rejection.
- `web/`: static frontend with local training and Sepolia wallet mode.
- `web/deploy-artifact.mjs`: compiled contract used for wallet-based deployment; `web/arena.mjs` checks Sepolia chain ID and exact runtime against this artifact before enabling contract calls.
- `test/`: local game tests and Zama mock-contract tests. Mock proofs do not verify live Sepolia service behavior.
- `docs/`: setup, judge walkthrough and pitch.

Based on the [official Zama FHEVM Hardhat template](https://github.com/zama-ai/fhevm-hardhat-template), BSD-3-Clause-Clear. Vendored browser dependencies are copied with their license files by the setup script.

**Submission gate:** Do not call this ready until a complete two-wallet Sepolia round has settled, the public code and site open without an account, and the real-person video is recorded.
