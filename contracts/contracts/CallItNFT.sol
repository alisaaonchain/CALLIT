// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract CallItNFT is ERC721, Ownable {
    struct Conviction {
        uint256 matchId;
        uint8 outcome; // 0 = Home Win, 1 = Draw, 2 = Away Win
        uint256 stakeAmount;
        address minter;
        bool claimed;
    }

    uint256 private _nextTokenId;
    address public market;

    mapping(uint256 => Conviction) public convictions;

    modifier onlyMarket() {
        require(msg.sender == market, "Only market");
        _;
    }

    constructor() ERC721("CALLIT Conviction", "CALLIT") Ownable(msg.sender) {}

    function setMarket(address _market) external onlyOwner {
        require(_market != address(0), "Zero address");
        market = _market;
    }

    function mintConviction(
        address to,
        uint256 matchId,
        uint8 outcome,
        uint256 stakeAmount
    ) external onlyMarket returns (uint256) {
        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        convictions[tokenId] = Conviction({
            matchId: matchId,
            outcome: outcome,
            stakeAmount: stakeAmount,
            minter: to,
            claimed: false
        });
        return tokenId;
    }

    function markClaimed(uint256 tokenId) external onlyMarket {
        convictions[tokenId].claimed = true;
    }

    function burn(uint256 tokenId) external onlyMarket {
        _burn(tokenId);
    }

    function getConviction(uint256 tokenId) external view returns (Conviction memory) {
        return convictions[tokenId];
    }

    function totalMinted() external view returns (uint256) {
        return _nextTokenId;
    }
}
