import { expect } from "chai";
import { ethers } from "hardhat";
import { CallItNFT, CallItMarket } from "../typechain-types";

describe("CallItNFT", function () {
  let nft: CallItNFT;
  let market: CallItMarket;
  let owner: any, user1: any, user2: any;

  beforeEach(async function () {
    [owner, user1, user2] = await ethers.getSigners();

    const NFT = await ethers.getContractFactory("CallItNFT");
    nft = await NFT.deploy();
    await nft.waitForDeployment();

    const Market = await ethers.getContractFactory("CallItMarket");
    market = await Market.deploy(await nft.getAddress(), owner.address);
    await market.waitForDeployment();

    await nft.setMarket(await market.getAddress());
  });

  it("should only allow market to mint", async function () {
    await expect(
      nft.connect(user1).mintConviction(user1.address, 0, 0, ethers.parseEther("0.01"))
    ).to.be.revertedWith("Only market");
  });

  it("should store conviction data correctly", async function () {
    await market.createMatch(Math.floor(Date.now() / 1000) + 86400);
    await market.setMatchState(0, 1);
    await market.connect(user1).mint(0, 2, { value: ethers.parseEther("0.01") });

    const conviction = await nft.getConviction(0);
    expect(conviction.matchId).to.equal(0);
    expect(conviction.outcome).to.equal(2);
    expect(conviction.stakeAmount).to.equal(ethers.parseEther("0.01"));
    expect(conviction.minter).to.equal(user1.address);
    expect(conviction.claimed).to.equal(false);
  });

  it("should track total minted", async function () {
    await market.createMatch(Math.floor(Date.now() / 1000) + 86400);
    await market.setMatchState(0, 1);
    await market.connect(user1).mint(0, 0, { value: ethers.parseEther("0.01") });
    await market.connect(user2).mint(0, 1, { value: ethers.parseEther("0.02") });
    expect(await nft.totalMinted()).to.equal(2);
  });
});
