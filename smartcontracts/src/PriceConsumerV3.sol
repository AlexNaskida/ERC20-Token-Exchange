// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "chainlink/v0.8/shared/interfaces/AggregatorV3Interface.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract PriceConsumerV3 is Ownable {
    mapping(address => address) public tokenAssignedOracles;
    constructor(
        address wethToken,
        address wbtcToken,
        address wsuiToken,
        address usdtToken,
        address usdcToken,
        address wbnbToken,
        address wethFeed,
        address wbtcFeed,
        address wsuiFeed,
        address usdtFeed,
        address usdcFeed,
        address wbnbFeed
    ) Ownable(msg.sender) {
        tokenAssignedOracles[wethToken] = wethFeed;
        tokenAssignedOracles[wbtcToken] = wbtcFeed;
        tokenAssignedOracles[wsuiToken] = wsuiFeed;
        tokenAssignedOracles[usdtToken] = usdtFeed;
        tokenAssignedOracles[usdcToken] = usdcFeed;
        tokenAssignedOracles[wbnbToken] = wbnbFeed;
    }

    function getLatestPrice(address token) public view returns (int) {
        address feedAddress = tokenAssignedOracles[token];
        require(feedAddress != address(0), "Feed not assigned for token");

        AggregatorV3Interface feed = AggregatorV3Interface(feedAddress);
        (, int price, , , ) = feed.latestRoundData();
        return price;
    }

    function getFeedAddress(address token) public view returns (address) {
        return address(tokenAssignedOracles[token]);
    }

    function addTokenFeed(address token, address feed) public onlyOwner {
        require(
            tokenAssignedOracles[token] == address(0),
            "Feed already assigned"
        );
        tokenAssignedOracles[token] = feed;
    }

    function updateTokenFeed(address token, address newFeed) public onlyOwner {
        require(tokenAssignedOracles[token] != address(0), "Feed not assigned");
        tokenAssignedOracles[token] = newFeed;
    }

    function removeTokenFeed(address token) public onlyOwner {
        require(tokenAssignedOracles[token] != address(0), "Feed not assigned");
        delete tokenAssignedOracles[token];
    }
}
