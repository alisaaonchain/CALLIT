import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Using account:", deployer.address);

  const marketAddr = process.env.CALLIT_MARKET_ADDRESS;
  if (!marketAddr) throw new Error("Set CALLIT_MARKET_ADDRESS env var");

  const market = await ethers.getContractAt("CallItMarket", marketAddr);
  const count = await market.matchCount();
  console.log(`Total matches on contract: ${count}\n`);

  const states = ["UPCOMING", "OPEN", "LIVE", "RESOLVED"];

  for (let i = 0; i < Number(count); i++) {
    const matchData = await market.getMatch(i);
    const state = Number(matchData.state);
    console.log(`Match ${i}: ${states[state]} (state=${state})`);

    if (state === 0) {
      // UPCOMING → OPEN
      console.log(`  → Opening match ${i}...`);
      const tx = await market.setMatchState(i, 1);
      await tx.wait();
      console.log(`  ✓ Match ${i} is now OPEN`);
    } else if (state === 1) {
      console.log(`  → Already OPEN`);
    } else {
      console.log(`  → Cannot reopen (state=${states[state]})`);
    }
  }

  console.log("\nDone! All UPCOMING matches are now OPEN.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
