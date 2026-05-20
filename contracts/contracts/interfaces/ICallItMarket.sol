// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

interface ICallItMarket {
    enum MatchState { UPCOMING, OPEN, LIVE, RESOLVED }

    struct MatchData {
        MatchState state;
        uint8 winningOutcome;
        uint256 totalPool;
        uint256[3] outcomeTotals;
    }

    struct Listing {
        uint256 tokenId;
        address seller;
        uint256 price;
        bool active;
    }

    event MatchCreated(uint256 indexed matchId, uint256 kickoffTime);
    event MatchStateChanged(uint256 indexed matchId, MatchState newState);
    event ConvictionMinted(uint256 indexed matchId, uint8 outcome, uint256 stakeAmount, address indexed minter, uint256 tokenId);
    event NFTListed(uint256 indexed tokenId, uint256 price, address indexed seller);
    event NFTDelisted(uint256 indexed tokenId, address indexed seller);
    event NFTPurchased(uint256 indexed tokenId, uint256 price, address indexed buyer, address indexed seller);
    event MatchResolved(uint256 indexed matchId, uint8 winningOutcome);
    event WinningsClaimed(uint256 indexed tokenId, address indexed claimer, uint256 amount);

    function mint(uint256 matchId, uint8 outcome) external payable;
    function list(uint256 tokenId, uint256 price) external;
    function buy(uint256 tokenId) external payable;
    function delist(uint256 tokenId) external;
    function claim(uint256 tokenId) external;
    function postResult(uint256 matchId, uint8 winningOutcome) external;
}
