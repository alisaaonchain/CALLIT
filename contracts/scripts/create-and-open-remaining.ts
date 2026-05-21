import { ethers } from "hardhat";

// Matches 8-11 that need to be created (matching frontend lib/matches.ts)
const REMAINING_MATCHES = [
  { home: "Portugal", away: "Canada", kickoff: "2026-06-16T21:00:00Z" },    // contractMatchId 8
  { home: "Italy", away: "South Korea", kickoff: "2026-06-17T18:00:00Z" },  // contractMatchId 9
  { home: "Nigeria", away: "Senegal", kickoff: "2026-06-17T21:00:00Z" },    // contractMatchId 10
  { home: "Uruguay", away: "Croatia", kickoff: "2026-06-18T18:00:00Z" },    // contractMatchId 11
];

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Using account:", deployer.address);

  const marketAddr = process.env.CALLIT_MARKET_ADDRESS;
  if (!marketAddr) throw new Error("Set CALLIT_MARKET_ADDRESS env var");

  const market = await ethers.getContractAt("CallItMarket", marketAddr);

  let count = await market.matchCount();
  console.log(`Current match count: ${count}\n`);

  // Create remaining matches
  for (const match of REMAINING_MATCHES) {
    const kickoff = Math.floor(new Date(match.kickoff).getTime() / 1000);
    const tx = await market.createMatch(kickoff);
    const receipt = await tx.wait();
    const newCount = await market.matchCount();
    const matchId = Number(newCount) - 1;
    console.log(`Created match ${matchId}: ${match.home} vs ${match.away}`);
  }

  count = await market.matchCount();
  console.log(`\nTotal matches: ${count}`);

  // Open all newly created matches (they start as UPCOMING)
  for (let i = 8; i < Number(count); i++) {
    const matchData = await market.getMatch(i);
    const state = Number(matchData.state);
    if (state === 0) {
      console.log(`Opening match ${i}...`);
      const tx = await market.setMatchState(i, 1);
      await tx.wait();
      console.log(`✓ Match ${i} is now OPEN`);
    }
  }

  console.log("\nAll 12 matches are now OPEN!");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
