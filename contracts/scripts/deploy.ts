import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with:", deployer.address);
  console.log("Balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "OKB");

  const NFT = await ethers.getContractFactory("CallItNFT");
  const nft = await NFT.deploy();
  await nft.waitForDeployment();
  const nftAddr = await nft.getAddress();
  console.log("CallItNFT deployed:", nftAddr);

  const treasury = process.env.TREASURY_ADDRESS || deployer.address;
  const Market = await ethers.getContractFactory("CallItMarket");
  const market = await Market.deploy(nftAddr, treasury);
  await market.waitForDeployment();
  const marketAddr = await market.getAddress();
  console.log("CallItMarket deployed:", marketAddr);

  const tx = await nft.setMarket(marketAddr);
  await tx.wait();
  console.log("NFT market set to:", marketAddr);

  if (process.env.ORACLE_ADDRESS && process.env.ORACLE_ADDRESS !== deployer.address) {
    const oracleRole = await market.ORACLE_ROLE();
    const tx2 = await market.grantRole(oracleRole, process.env.ORACLE_ADDRESS);
    await tx2.wait();
    console.log("Oracle role granted to:", process.env.ORACLE_ADDRESS);
  }

  console.log("\n--- Deployment Summary ---");
  console.log("CallItNFT:", nftAddr);
  console.log("CallItMarket:", marketAddr);
  console.log("Treasury:", treasury);
  console.log("\nSet these in frontend/.env.local:");
  console.log(`NEXT_PUBLIC_CALLIT_NFT_ADDRESS=${nftAddr}`);
  console.log(`NEXT_PUBLIC_CALLIT_MARKET_ADDRESS=${marketAddr}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
