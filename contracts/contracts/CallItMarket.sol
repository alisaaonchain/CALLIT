// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./CallItNFT.sol";

contract CallItMarket is AccessControl, ReentrancyGuard {
    bytes32 public constant ORACLE_ROLE = keccak256("ORACLE_ROLE");

    enum MatchState { UPCOMING, OPEN, LIVE, RESOLVED }

    struct MatchData {
        MatchState state;
        uint8 winningOutcome;
        uint256 totalPool;
        uint256[3] outcomeTotals; // [homeWin, draw, awayWin]
        uint256 kickoffTime;
        bool exists;
    }

    struct Listing {
        uint256 tokenId;
        address seller;
        uint256 price;
        bool active;
    }

    CallItNFT public nft;
    address public treasury;
    uint256 public constant MIN_STAKE = 0.001 ether;
    uint256 public constant PROTOCOL_FEE_BPS = 250; // 2.5%
    uint256 public constant MARKET_FEE_BPS = 100; // 1%

    mapping(uint256 => MatchData) public matches;
    mapping(uint256 => Listing) public listings;
    uint256 public matchCount;
    uint256 public totalCommitted; // funds owed to unclaimed winners

    event MatchCreated(uint256 indexed matchId, uint256 kickoffTime);
    event MatchStateChanged(uint256 indexed matchId, MatchState newState);
    event ConvictionMinted(uint256 indexed matchId, uint8 outcome, uint256 stakeAmount, address indexed minter, uint256 tokenId);
    event NFTListed(uint256 indexed tokenId, uint256 price, address indexed seller);
    event NFTDelisted(uint256 indexed tokenId, address indexed seller);
    event NFTPurchased(uint256 indexed tokenId, uint256 price, address indexed buyer, address indexed seller);
    event MatchResolved(uint256 indexed matchId, uint8 winningOutcome);
    event WinningsClaimed(uint256 indexed tokenId, address indexed claimer, uint256 amount);

    constructor(address _nft, address _treasury) {
        require(_nft != address(0), "Zero NFT address");
        require(_treasury != address(0), "Zero treasury address");
        nft = CallItNFT(_nft);
        treasury = _treasury;
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ORACLE_ROLE, msg.sender);
    }

    function createMatch(uint256 kickoffTime) external onlyRole(DEFAULT_ADMIN_ROLE) returns (uint256) {
        uint256 matchId = matchCount++;
        matches[matchId] = MatchData({
            state: MatchState.UPCOMING,
            winningOutcome: 255,
            totalPool: 0,
            outcomeTotals: [uint256(0), uint256(0), uint256(0)],
            kickoffTime: kickoffTime,
            exists: true
        });
        emit MatchCreated(matchId, kickoffTime);
        return matchId;
    }

    function setMatchState(uint256 matchId, MatchState newState) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(matches[matchId].exists, "Match not found");
        MatchState current = matches[matchId].state;
        require(newState != current, "Already in state");
        require(
            (current == MatchState.UPCOMING && newState == MatchState.OPEN) ||
            (current == MatchState.OPEN && newState == MatchState.LIVE),
            "Invalid state transition"
        );
        matches[matchId].state = newState;
        emit MatchStateChanged(matchId, newState);
    }

    function mint(uint256 matchId, uint8 outcome) external payable nonReentrant {
        MatchData storage m = matches[matchId];
        require(m.exists, "Match not found");
        require(m.state == MatchState.OPEN, "Minting not open");
        require(outcome <= 2, "Invalid outcome");
        require(msg.value >= MIN_STAKE, "Below min stake");

        m.totalPool += msg.value;
        m.outcomeTotals[outcome] += msg.value;

        uint256 tokenId = nft.mintConviction(msg.sender, matchId, outcome, msg.value);
        emit ConvictionMinted(matchId, outcome, msg.value, msg.sender, tokenId);
    }

    function list(uint256 tokenId, uint256 price) external nonReentrant {
        require(nft.ownerOf(tokenId) == msg.sender, "Not owner");
        require(price > 0, "Price must be > 0");
        CallItNFT.Conviction memory c = nft.getConviction(tokenId);
        MatchData storage m = matches[c.matchId];
        require(m.state == MatchState.OPEN || m.state == MatchState.LIVE, "Trading closed");

        nft.transferFrom(msg.sender, address(this), tokenId);
        listings[tokenId] = Listing({
            tokenId: tokenId,
            seller: msg.sender,
            price: price,
            active: true
        });
        emit NFTListed(tokenId, price, msg.sender);
    }

    function buy(uint256 tokenId) external payable nonReentrant {
        Listing storage l = listings[tokenId];
        require(l.active, "Not listed");
        require(msg.value >= l.price, "Insufficient payment");

        CallItNFT.Conviction memory c = nft.getConviction(tokenId);
        MatchData storage m = matches[c.matchId];
        require(m.state == MatchState.OPEN || m.state == MatchState.LIVE, "Trading closed");

        l.active = false;
        address seller = l.seller;
        uint256 fee = (l.price * MARKET_FEE_BPS) / 10000;
        uint256 sellerProceeds = l.price - fee;

        nft.transferFrom(address(this), msg.sender, tokenId);
        (bool sent,) = seller.call{value: sellerProceeds}("");
        require(sent, "Transfer failed");
        if (fee > 0) {
            (bool feeSent,) = treasury.call{value: fee}("");
            require(feeSent, "Fee transfer failed");
        }
        if (msg.value > l.price) {
            (bool refund,) = msg.sender.call{value: msg.value - l.price}("");
            require(refund, "Refund failed");
        }
        emit NFTPurchased(tokenId, l.price, msg.sender, seller);
    }

    function delist(uint256 tokenId) external nonReentrant {
        Listing storage l = listings[tokenId];
        require(l.active, "Not listed");
        require(l.seller == msg.sender, "Not seller");

        l.active = false;
        nft.transferFrom(address(this), msg.sender, tokenId);
        emit NFTDelisted(tokenId, msg.sender);
    }

    function postResult(uint256 matchId, uint8 winningOutcome) external onlyRole(ORACLE_ROLE) {
        MatchData storage m = matches[matchId];
        require(m.exists, "Match not found");
        require(m.state == MatchState.LIVE, "Match not live");
        require(winningOutcome <= 2, "Invalid outcome");

        m.state = MatchState.RESOLVED;
        m.winningOutcome = winningOutcome;

        // Track funds owed to winners (if any exist)
        if (m.outcomeTotals[winningOutcome] > 0) {
            totalCommitted += m.totalPool;
        }

        emit MatchResolved(matchId, winningOutcome);
        emit MatchStateChanged(matchId, MatchState.RESOLVED);
    }

    function claim(uint256 tokenId) external nonReentrant {
        require(nft.ownerOf(tokenId) == msg.sender, "Not owner");
        CallItNFT.Conviction memory c = nft.getConviction(tokenId);
        require(!c.claimed, "Already claimed");

        MatchData storage m = matches[c.matchId];
        require(m.state == MatchState.RESOLVED, "Not resolved");
        require(c.outcome == m.winningOutcome, "Wrong outcome");

        uint256 winningTotal = m.outcomeTotals[m.winningOutcome];
        require(winningTotal > 0, "No winners");

        uint256 grossPayout = (c.stakeAmount * m.totalPool) / winningTotal;
        uint256 fee = (grossPayout * PROTOCOL_FEE_BPS) / 10000;
        uint256 payout = grossPayout - fee;

        totalCommitted -= grossPayout;
        nft.markClaimed(tokenId);

        (bool sent,) = msg.sender.call{value: payout}("");
        require(sent, "Transfer failed");
        if (fee > 0) {
            (bool feeSent,) = treasury.call{value: fee}("");
            require(feeSent, "Fee transfer failed");
        }
        emit WinningsClaimed(tokenId, msg.sender, payout);
    }

    function getMatch(uint256 matchId) external view returns (MatchData memory) {
        return matches[matchId];
    }

    function getOutcomeTotals(uint256 matchId) external view returns (uint256[3] memory) {
        return matches[matchId].outcomeTotals;
    }

    function withdrawDust() external onlyRole(DEFAULT_ADMIN_ROLE) {
        uint256 balance = address(this).balance;
        require(balance > totalCommitted, "No dust to withdraw");
        uint256 dust = balance - totalCommitted;
        (bool sent,) = treasury.call{value: dust}("");
        require(sent, "Transfer failed");
    }

    receive() external payable {}
}
