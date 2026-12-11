# Ship and demo checklist

## Deploy and test on Sepolia
1. Open the arena from the website in a desktop browser with a wallet extension, or a mobile wallet's own browser. Prepare two dedicated Sepolia wallets with test ETH. Never share seed phrases, private keys or GitHub tokens.
2. With the first test wallet, connect and expand **First-time setup**, then click **Deploy to Sepolia**. Confirm in the test wallet. Save the contract address and deployment transaction. Both players use the same address.
3. Enter the second wallet's public address and select **Create duel**. Copy the duel link and open it with wallet two. Before distributing the link, verify the intended viewers can reach the website.
4. For a deterministic demo, first wallet locks **Ward / Strike / Ward**. Second wallet locks **Strike / Ward / Strike**. Player 1 wins both wings, Player 2 wins Core; result must be draw.
5. Use **Compute the encrypted result**, then **Verify proof and reveal result**. If the relayer is pending, wait and retry that proof step. Check the contract state and transaction on Sepolia explorer. Save the settlement transaction link. Verify no individual move is visible in the normal UI or emitted as plaintext onchain.
6. A second example (if useful): first wallet locks Ward / Ward / Ward, second Strike / Strike / Strike, yielding a Player 1 win. For filming, preload the page and avoid displaying wallets' private material.

## Submission
- Public GitHub repo URL and judge-accessible live website URL
- Sepolia contract address, one settled demo link and the real-person video
- X intro post with links
- Submit through the form linked on the [official Season 5 page](https://www.zama.org/post/zama-developer-program-mainnet-season-5-confidential-gaming).
- Deadline **15 December 2026, 15:59 UAE (11:59 UTC)**.
