import { expect } from "chai";
import { ethers } from "hardhat";
import { CallItNFT, CallItMarket } from "../typechain-types";

describe("CallItMarket", function () {
  let nft: CallItNFT;
  let market: CallItMarket;
  let owner: any, user1: any, user2: any, treasury: any;

  beforeEach(async function () {
    [owner, user1, user2, treasury] = await ethers.getSigners();

    const NFT = await ethers.getContractFactory("CallItNFT");
    nft = await NFT.deploy();
    await nft.waitForDeployment();

    const Market = await ethers.getContractFactory("CallItMarket");
    market = await Market.deploy(await nft.getAddress(), treasury.address);
    await market.waitForDeployment();

    await nft.setMarket(await market.getAddress());

    await market.createMatch(Math.floor(Date.now() / 1000) + 86400);
    await market.setMatchState(0, 1); // UPCOMING -> OPEN
  });

  describe("Minting", function () {
    it("should mint with valid stake", async function () {
      await expect(
        market.connect(user1).mint(0, 0, { value: ethers.parseEther("0.01") })
      ).to.emit(market, "ConvictionMinted");
      expect(await nft.ownerOf(0)).to.equal(user1.address);
    });

    it("should reject below min stake", async function () {
      await expect(
        market.connect(user1).mint(0, 0, { value: ethers.parseEther("0.0001") })
      ).to.be.revertedWith("Below min stake");
    });

    it("should reject invalid outcome", async function () {
      await expect(
        market.connect(user1).mint(0, 3, { value: ethers.parseEther("0.01") })
      ).to.be.revertedWith("Invalid outcome");
    });

    it("should reject minting on non-open match", async function () {
      // Create a second match that stays UPCOMING
      await market.createMatch(Math.floor(Date.now() / 1000) + 86400);
      await expect(
        market.connect(user1).mint(1, 0, { value: ethers.parseEther("0.01") })
      ).to.be.revertedWith("Minting not open");
    });

    it("should reject minting on LIVE match", async function () {
      await market.setMatchState(0, 2); // OPEN -> LIVE
      await expect(
        market.connect(user1).mint(0, 0, { value: ethers.parseEther("0.01") })
      ).to.be.revertedWith("Minting not open");
    });

    it("should track pool totals", async function () {
      await market.connect(user1).mint(0, 0, { value: ethers.parseEther("0.05") });
      await market.connect(user2).mint(0, 1, { value: ethers.parseEther("0.03") });
      const m = await market.getMatch(0);
      expect(m.totalPool).to.equal(ethers.parseEther("0.08"));
      const totals = await market.getOutcomeTotals(0);
      expect(totals[0]).to.equal(ethers.parseEther("0.05"));
      expect(totals[1]).to.equal(ethers.parseEther("0.03"));
    });
  });

  describe("State Transitions", function () {
    it("should allow valid forward transitions", async function () {
      // Already OPEN from beforeEach
      await market.setMatchState(0, 2); // OPEN -> LIVE
      const m1 = await market.getMatch(0);
      expect(m1.state).to.equal(2);
      // LIVE -> RESOLVED must go through postResult, not setMatchState
    });

    it("should reject LIVE to RESOLVED via setMatchState", async function () {
      await market.setMatchState(0, 2); // OPEN -> LIVE
      await expect(
        market.setMatchState(0, 3) // LIVE -> RESOLVED (must use postResult)
      ).to.be.revertedWith("Invalid state transition");
    });

    it("should reject backward state transitions", async function () {
      await market.setMatchState(0, 2); // OPEN -> LIVE
      await expect(
        market.setMatchState(0, 1) // LIVE -> OPEN (invalid)
      ).to.be.revertedWith("Invalid state transition");
    });

    it("should reject skipping states", async function () {
      // match 0 is OPEN, try to jump to RESOLVED
      await expect(
        market.setMatchState(0, 3) // OPEN -> RESOLVED (invalid, must go through LIVE)
      ).to.be.revertedWith("Invalid state transition");
    });
  });

  describe("Listing & Trading", function () {
    beforeEach(async function () {
      await market.connect(user1).mint(0, 0, { value: ethers.parseEther("0.01") });
      await nft.connect(user1).approve(await market.getAddress(), 0);
    });

    it("should list an NFT", async function () {
      await expect(
        market.connect(user1).list(0, ethers.parseEther("0.02"))
      ).to.emit(market, "NFTListed");
      expect(await nft.ownerOf(0)).to.equal(await market.getAddress());
    });

    it("should allow buying a listed NFT", async function () {
      await market.connect(user1).list(0, ethers.parseEther("0.02"));
      const sellerBal = await ethers.provider.getBalance(user1.address);
      await market.connect(user2).buy(0, { value: ethers.parseEther("0.02") });
      expect(await nft.ownerOf(0)).to.equal(user2.address);
      const sellerBalAfter = await ethers.provider.getBalance(user1.address);
      expect(sellerBalAfter).to.be.gt(sellerBal);
    });

    it("should allow delisting", async function () {
      await market.connect(user1).list(0, ethers.parseEther("0.02"));
      await market.connect(user1).delist(0);
      expect(await nft.ownerOf(0)).to.equal(user1.address);
    });

    it("should reject buying unlisted NFT", async function () {
      await expect(
        market.connect(user2).buy(0, { value: ethers.parseEther("0.02") })
      ).to.be.revertedWith("Not listed");
    });

    it("should send market fee to treasury on buy", async function () {
      await market.connect(user1).list(0, ethers.parseEther("0.1"));
      const treasuryBefore = await ethers.provider.getBalance(treasury.address);
      await market.connect(user2).buy(0, { value: ethers.parseEther("0.1") });
      const treasuryAfter = await ethers.provider.getBalance(treasury.address);
      expect(treasuryAfter).to.be.gt(treasuryBefore);
    });
  });

  describe("Resolution & Claims", function () {
    beforeEach(async function () {
      await market.connect(user1).mint(0, 0, { value: ethers.parseEther("0.05") }); // Home Win
      await market.connect(user2).mint(0, 1, { value: ethers.parseEther("0.03") }); // Draw
      await market.setMatchState(0, 2); // OPEN -> LIVE
    });

    it("should resolve match", async function () {
      await expect(market.postResult(0, 0))
        .to.emit(market, "MatchResolved")
        .withArgs(0, 0);
      const m = await market.getMatch(0);
      expect(m.state).to.equal(3); // RESOLVED
      expect(m.winningOutcome).to.equal(0);
    });

    it("should allow winner to claim", async function () {
      await market.postResult(0, 0);
      const balBefore = await ethers.provider.getBalance(user1.address);
      await market.connect(user1).claim(0);
      const balAfter = await ethers.provider.getBalance(user1.address);
      expect(balAfter).to.be.gt(balBefore);
    });

    it("should reject claim for wrong outcome", async function () {
      await market.postResult(0, 0);
      await expect(market.connect(user2).claim(1)).to.be.revertedWith("Wrong outcome");
    });

    it("should reject double claim", async function () {
      await market.postResult(0, 0);
      await market.connect(user1).claim(0);
      await expect(market.connect(user1).claim(0)).to.be.revertedWith("Already claimed");
    });

    it("should reject claim before resolution", async function () {
      await expect(market.connect(user1).claim(0)).to.be.revertedWith("Not resolved");
    });

    it("should reject resolve on non-live match", async function () {
      await market.postResult(0, 0); // resolve it first
      // Create a new match, keep it UPCOMING
      await market.createMatch(Math.floor(Date.now() / 1000) + 86400);
      await expect(market.postResult(1, 0)).to.be.revertedWith("Match not live");
    });

    it("should send fees to treasury on claim", async function () {
      await market.postResult(0, 0);
      const treasuryBefore = await ethers.provider.getBalance(treasury.address);
      await market.connect(user1).claim(0);
      const treasuryAfter = await ethers.provider.getBalance(treasury.address);
      expect(treasuryAfter).to.be.gt(treasuryBefore);
    });

    it("should reject buying after resolution", async function () {
      await nft.connect(user1).approve(await market.getAddress(), 0);
      await market.connect(user1).list(0, ethers.parseEther("0.01"));
      await market.postResult(0, 0);
      await expect(
        market.connect(user2).buy(0, { value: ethers.parseEther("0.01") })
      ).to.be.revertedWith("Trading closed");
    });

    it("should allow delisting after resolution", async function () {
      await nft.connect(user1).approve(await market.getAddress(), 0);
      await market.connect(user1).list(0, ethers.parseEther("0.01"));
      await market.postResult(0, 0);
      await market.connect(user1).delist(0);
      expect(await nft.ownerOf(0)).to.equal(user1.address);
    });
  });

  describe("WithdrawDust", function () {
    it("should not allow withdrawing committed funds", async function () {
      await market.connect(user1).mint(0, 0, { value: ethers.parseEther("0.05") });
      await market.connect(user2).mint(0, 1, { value: ethers.parseEther("0.03") });
      await market.setMatchState(0, 2); // LIVE
      await market.postResult(0, 0); // user1 wins

      // Contract holds 0.08 ETH, all committed to winners — should revert
      await expect(market.withdrawDust()).to.be.revertedWith("No dust to withdraw");
    });

    it("should allow withdrawing dust after all claims", async function () {
      await market.connect(user1).mint(0, 0, { value: ethers.parseEther("0.05") });
      await market.connect(user2).mint(0, 1, { value: ethers.parseEther("0.03") });
      await market.setMatchState(0, 2);
      await market.postResult(0, 0);

      // Claim all winnings
      await market.connect(user1).claim(0);

      // Now totalCommitted should be 0, any remaining dust is withdrawable
      const contractBal = await ethers.provider.getBalance(await market.getAddress());
      if (contractBal > 0n) {
        const treasuryBefore = await ethers.provider.getBalance(treasury.address);
        await market.withdrawDust();
        const treasuryAfter = await ethers.provider.getBalance(treasury.address);
        expect(treasuryAfter).to.be.gt(treasuryBefore);
      }
    });

    it("should allow withdrawing when no winners exist", async function () {
      await market.connect(user1).mint(0, 0, { value: ethers.parseEther("0.05") });
      await market.setMatchState(0, 2);
      await market.postResult(0, 1); // outcome 1 wins but nobody bet on it

      // No committed funds since winningTotal is 0
      const treasuryBefore = await ethers.provider.getBalance(treasury.address);
      await market.withdrawDust();
      const treasuryAfter = await ethers.provider.getBalance(treasury.address);
      expect(treasuryAfter).to.be.gt(treasuryBefore);
    });

    it("should reject non-admin withdrawDust", async function () {
      await expect(
        market.connect(user1).withdrawDust()
      ).to.be.reverted;
    });
  });
});
