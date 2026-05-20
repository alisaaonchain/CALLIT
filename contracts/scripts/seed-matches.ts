import { ethers } from "hardhat";

const MATCHES = [
  { home: "Mexico", away: "Colombia", kickoff: "2026-06-11T21:00:00Z" },
  { home: "USA", away: "Morocco", kickoff: "2026-06-12T18:00:00Z" },
  { home: "Argentina", away: "TBD", kickoff: "2026-06-13T21:00:00Z" },
  { home: "Brazil", away: "TBD", kickoff: "2026-06-14T18:00:00Z" },
  { home: "England", away: "TBD", kickoff: "2026-06-14T21:00:00Z" },
  { home: "France", away: "TBD", kickoff: "2026-06-15T18:00:00Z" },
  { home: "Germany", away: "TBD", kickoff: "2026-06-15T21:00:00Z" },
  { home: "Spain", away: "TBD", kickoff: "2026-06-16T18:00:00Z" },
];

async function main() {
  const [deployer] = await ethers.getSigners();
  const marketAddr = process.env.CALLIT_MARKET_ADDRESS;
  if (!marketAddr) throw new Error("Set CALLIT_MARKET_ADDRESS env var");

  const market = await ethers.getContractAt("CallItMarket", marketAddr);

  for (const match of MATCHES) {
    const kickoff = Math.floor(new Date(match.kickoff).getTime() / 1000);
    const tx = await market.createMatch(kickoff);
    const receipt = await tx.wait();
    console.log(`Created: ${match.home} vs ${match.away} (kickoff: ${match.kickoff})`);
  }

  const count = await market.matchCount();
  console.log(`\nTotal matches created: ${count}`);

  console.log("\nOpening first 3 matches for minting...");
  for (let i = 0; i < 3 && i < Number(count); i++) {
    const tx = await market.setMatchState(i, 1); // OPEN
    await tx.wait();
    console.log(`Match ${i} set to OPEN`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
