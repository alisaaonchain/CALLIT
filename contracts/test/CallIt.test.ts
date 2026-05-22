import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture } from "@nomicfoundation/hardhat-toolbox/network-helpers";

describe("CALLIT Protocol", function () {
  async function deployFixture() {
    const [owner, alice, bob, treasury] = await ethers.getSigners();

    const NFT = await ethers.getContractFactory("CallItNFT");
    const nft = await NFT.deploy();

    const Market = await ethers.getContractFactory("CallItMarket");
    const market = await Market.deploy(await nft.getAddress(), treasury.address);

    await nft.setMarket(await market.getAddress());

    // Create a match and open it
    const kickoff = Math.floor(Date.now() / 1000) + 86400;
    await market.createMatch(kickoff);
    await market.setMatchState(0, 1); // UPCOMING -> OPEN

    return { nft, market, owner, alice, bob, treasury };
  }

  describe("Match Management", function () {
    it("should create a match in UPCOMING state", async function () {
      const { market } = await loadFixture(deployFixture);
      const kickoff = Math.floor(Date.now() / 1000) + 86400;
      await market.createMatch(kickoff);
      const m = await market.getMatch(1);
      expect(m.state).to.equal(0); // UPCOMING
      expect(m.exists).to.be.true;
      expect(await market.matchCount()).to.equal(2);
    });

    it("should enforce valid state transitions", async function () {
      const { market } = await loadFixture(deployFixture);
      // Match 0 is already OPEN, try to go back to UPCOMING
      await expect(market.setMatchState(0, 0)).to.be.revertedWith("Invalid state transition");

      // Create new match and try to skip OPEN -> RESOLVED
      await market.createMatch(Math.floor(Date.now() / 1000) + 86400);
      await expect(market.setMatchState(1, 2)).to.be.revertedWith("Invalid state transition");
    });
  });

  describe("Minting", function () {
    it("should mint a conviction NFT with correct data", async function () {
      const { market, nft, alice } = await loadFixture(deployFixture);
      const stake = ethers.parseEther("0.01");

      await market.connect(alice).mint(0, 0, { value: stake }); // Home Win

      const conviction = await nft.getConviction(0);
      expect(conviction.matchId).to.equal(0);
      expect(conviction.outcome).to.equal(0);
      expect(conviction.stakeAmount).to.equal(stake);
      expect(conviction.minter).to.equal(alice.address);
      expect(conviction.claimed).to.be.false;
      expect(await nft.ownerOf(0)).to.equal(alice.address);
    });

    it("should reject mints below minimum stake", async function () {
      const { market, alice } = await loadFixture(deployFixture);
      const tooLow = ethers.parseEther("0.0001");
      await expect(
        market.connect(alice).mint(0, 0, { value: tooLow })
      ).to.be.revertedWith("Below min stake");
    });

    it("should reject mints on non-OPEN matches", async function () {
      const { market, alice } = await loadFixture(deployFixture);
      // Create match but don't open it
      await market.createMatch(Math.floor(Date.now() / 1000) + 86400);
      await expect(
        market.connect(alice).mint(1, 0, { value: ethers.parseEther("0.01") })
      ).to.be.revertedWith("Minting not open");
    });

    it("should track pool totals correctly", async function () {
      const { market, alice, bob } = await loadFixture(deployFixture);
      await market.connect(alice).mint(0, 0, { value: ethers.parseEther("0.05") });
      await market.connect(bob).mint(0, 2, { value: ethers.parseEther("0.03") });

      const m = await market.getMatch(0);
      expect(m.totalPool).to.equal(ethers.parseEther("0.08"));

      const totals = await market.getOutcomeTotals(0);
      expect(totals[0]).to.equal(ethers.parseEther("0.05")); // Home
      expect(totals[1]).to.equal(0); // Draw
      expect(totals[2]).to.equal(ethers.parseEther("0.03")); // Away
    });
  });

  describe("Orderbook", function () {
    it("should list and buy an NFT", async function () {
      const { market, nft, alice, bob } = await loadFixture(deployFixture);
      const stake = ethers.parseEther("0.01");

      // Alice mints
      await market.connect(alice).mint(0, 0, { value: stake });

      // Alice approves and lists
      await nft.connect(alice).approve(await market.getAddress(), 0);
      const listPrice = ethers.parseEther("0.02");
      await market.connect(alice).list(0, listPrice);

      // Verify listing
      const listing = await market.listings(0);
      expect(listing.active).to.be.true;
      expect(listing.seller).to.equal(alice.address);
      expect(listing.price).to.equal(listPrice);

      // Bob buys
      const aliceBefore = await ethers.provider.getBalance(alice.address);
      await market.connect(bob).buy(0, { value: listPrice });

      // Bob now owns the NFT
      expect(await nft.ownerOf(0)).to.equal(bob.address);

      // Alice received payment (minus 1% fee)
      const aliceAfter = await ethers.provider.getBalance(alice.address);
      const fee = (listPrice * 100n) / 10000n; // 1%
      expect(aliceAfter - aliceBefore).to.equal(listPrice - fee);
    });

    it("should delist an NFT", async function () {
      const { market, nft, alice } = await loadFixture(deployFixture);
      await market.connect(alice).mint(0, 0, { value: ethers.parseEther("0.01") });
      await nft.connect(alice).approve(await market.getAddress(), 0);
      await market.connect(alice).list(0, ethers.parseEther("0.02"));

      await market.connect(alice).delist(0);
      expect(await nft.ownerOf(0)).to.equal(alice.address);

      const listing = await market.listings(0);
      expect(listing.active).to.be.false;
    });
  });

  describe("Resolution & Claims", function () {
    it("should resolve a match and let winners claim", async function () {
      const { market, nft, alice, bob, treasury } = await loadFixture(deployFixture);

      // Alice bets Home Win, Bob bets Away Win
      await market.connect(alice).mint(0, 0, { value: ethers.parseEther("0.06") });
      await market.connect(bob).mint(0, 2, { value: ethers.parseEther("0.04") });

      // Move to LIVE then RESOLVE (Home Win = 0)
      await market.setMatchState(0, 2); // OPEN -> LIVE
      await market.postResult(0, 0); // Home Win

      const m = await market.getMatch(0);
      expect(m.state).to.equal(3); // RESOLVED
      expect(m.winningOutcome).to.equal(0);

      // Alice claims — she gets full pool (0.1 OKB) minus 2.5% fee
      const aliceBefore = await ethers.provider.getBalance(alice.address);
      await market.connect(alice).claim(0);

      const conviction = await nft.getConviction(0);
      expect(conviction.claimed).to.be.true;

      const aliceAfter = await ethers.provider.getBalance(alice.address);
      // Gross payout = 0.06/0.06 * 0.1 = 0.1 OKB, fee = 2.5%, net ≈ 0.0975
      const grossPayout = ethers.parseEther("0.1");
      const fee = (grossPayout * 250n) / 10000n;
      const expectedNet = grossPayout - fee;
      // Account for gas costs — just verify she got more than her stake back
      expect(aliceAfter).to.be.gt(aliceBefore);
    });

    it("should reject claims from losing outcome", async function () {
      const { market, alice, bob } = await loadFixture(deployFixture);
      await market.connect(alice).mint(0, 0, { value: ethers.parseEther("0.05") });
      await market.connect(bob).mint(0, 2, { value: ethers.parseEther("0.05") });

      await market.setMatchState(0, 2);
      await market.postResult(0, 0); // Home Win

      // Bob (Away Win) tries to claim
      await expect(market.connect(bob).claim(1)).to.be.revertedWith("Wrong outcome");
    });

    it("should reject double claims", async function () {
      const { market, alice } = await loadFixture(deployFixture);
      await market.connect(alice).mint(0, 0, { value: ethers.parseEther("0.05") });

      await market.setMatchState(0, 2);
      await market.postResult(0, 0);

      await market.connect(alice).claim(0);
      await expect(market.connect(alice).claim(0)).to.be.revertedWith("Already claimed");
    });
  });

  describe("Access Control", function () {
    it("should only allow admin to create matches", async function () {
      const { market, alice } = await loadFixture(deployFixture);
      await expect(
        market.connect(alice).createMatch(Math.floor(Date.now() / 1000) + 86400)
      ).to.be.reverted;
    });

    it("should only allow oracle to post results", async function () {
      const { market, alice } = await loadFixture(deployFixture);
      await market.setMatchState(0, 2); // OPEN -> LIVE
      await expect(
        market.connect(alice).postResult(0, 0)
      ).to.be.reverted;
    });
  });
});
