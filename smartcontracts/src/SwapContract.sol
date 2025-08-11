// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "@/ERC20/WBTC.sol";
import "@/ERC20/WSUI.sol";
import "@/PriceConsumerV3.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "forge-std/console.sol";

interface IERC20WithDecimals is IERC20 {
    function decimals() external view returns (uint8);
}

contract SwapContract is Ownable {
    mapping(uint256 => address) public tokensAddressList;
    uint256 public tokenCount;

    address public weth;
    address public wbtc;
    address public wsui;
    uint16 public fee = 2; // 0.2%
    uint16 public constant FEE_DENOMINATOR = 1000;
    uint256 public minSwapAmount = 1 * 10 ** 18; // // 1 ETH
    uint256 public maxSwapAmount = 100 * 10 ** 18; // 100 ETH

    PriceConsumerV3 public priceConsumer;

    enum SwapStatus {
        PENDING,
        COMPLETED,
        FAILED
    }

    constructor(
        address _weth,
        address _wbtc,
        address _wsui,
        address _usdt,
        address _usdc,
        address _wbnb,
        address _priceConsumer
    ) Ownable(msg.sender) {
        tokensAddressList[0] = _weth;
        tokensAddressList[1] = _wbtc;
        tokensAddressList[2] = _wsui;
        tokensAddressList[3] = _usdt;
        tokensAddressList[4] = _usdc;
        tokensAddressList[5] = _wbnb;
        tokenCount = 6;

        priceConsumer = PriceConsumerV3(_priceConsumer);
    }

    function addToken(address token) external onlyOwner {
        tokensAddressList[tokenCount] = token;
        tokenCount++;
    }

    function removeToken(address token) external onlyOwner {
        for (uint256 i = 0; i < tokenCount; i++) {
            if (tokensAddressList[i] == token) {
                tokensAddressList[i] = tokensAddressList[tokenCount - 1];
                delete tokensAddressList[tokenCount - 1];
                tokenCount--;
                break;
            }
        }
    }

    function checkTokenExists(address token) public view returns (bool) {
        for (uint256 i = 0; i < tokenCount; i++) {
            if (tokensAddressList[i] == token) {
                return true;
            }
        }
        return false;
    }

    // may consider adding slippage
    function swapTokenForToken(
        address fromToken,
        address toToken,
        uint256 amount
    ) external returns (SwapStatus) {
        require(
            fromToken != address(0) && toToken != address(0),
            "Invalid token address"
        );
        require(fromToken != toToken, "Cannot swap the same token");
        require(amount > 0, "Amount must be greater than zero");

        IERC20 from = IERC20(fromToken);
        IERC20 to = IERC20(toToken);

        uint256 allowance = from.allowance(msg.sender, address(this));

        require(allowance >= amount, "Insufficient allowance");

        bool success = from.transferFrom(msg.sender, address(this), amount);
        require(success, "Transfer failed");

        uint256 toAmount = calculateSwapAmount(fromToken, toToken, amount);

        require(
            to.balanceOf(address(this)) >= toAmount,
            "Insufficient token liquidity"
        );
        success = to.transfer(msg.sender, toAmount);
        require(success, "Transfer failed");

        return SwapStatus.COMPLETED;
    }

    function calculateSwapAmount(
        address fromToken,
        address toToken,
        uint256 amount
    ) public view returns (uint256) {
        require(amount > 0, "Amount must be greater than zero");
        require(fromToken != toToken, "Cannot swap the same token");

        uint8 fromDecimals = getTokenDecimals(fromToken);
        uint8 toDecimals = getTokenDecimals(toToken);

        int256 fromPriceInt = getTokenLatestPrice(fromToken);
        int256 toPriceInt = getTokenLatestPrice(toToken);

        require(
            fromPriceInt > 0 && toPriceInt > 0,
            "Invalid price from oracle"
        );

        uint256 fromPrice = uint256(fromPriceInt); // 8 decimals
        uint256 toPrice = uint256(toPriceInt); // 8 decimals

        // Normalize `amount` to 18 decimals
        uint256 normalizedAmount = amount;
        if (fromDecimals < 18) {
            normalizedAmount = amount * (10 ** (18 - fromDecimals));
        } else if (fromDecimals > 18) {
            normalizedAmount = amount / (10 ** (fromDecimals - 18));
        }

        // Convert to USD (26 decimals)
        uint256 amountInUSD = normalizedAmount * fromPrice;

        // Convert USD to toToken
        uint256 toAmount = amountInUSD / toPrice;

        uint256 afterFee = (toAmount * (FEE_DENOMINATOR - fee)) /
            FEE_DENOMINATOR;

        // Adjust to target token decimals
        if (toDecimals < 18) {
            return afterFee / (10 ** (18 - toDecimals));
        } else if (toDecimals > 18) {
            return afterFee * (10 ** (toDecimals - 18));
        }

        return afterFee;
    }

    function getTokenLatestPrice(address token) public view returns (int) {
        int price = priceConsumer.getLatestPrice(token);

        return price;
    }

    function getTokenLatestPriceInUSD(
        address token,
        uint amount
    ) public view returns (uint256) {
        int price = priceConsumer.getLatestPrice(token);
        if (price <= 0) return 0;

        uint tokenDecimals = getTokenDecimals(token);

        uint256 priceInUSD = (uint256(price) * amount) / (10 ** tokenDecimals);

        return priceInUSD;
    }

    function getExchangeRate(
        address fromToken,
        address toToken
    ) public view returns (uint256) {
        require(
            fromToken != toToken,
            "Cannot get exchange rate the same token"
        );
        require(
            fromToken != address(0) && toToken != address(0),
            "Invalid token address"
        );

        int fromTokenPrice = priceConsumer.getLatestPrice(fromToken);
        int toTokenPrice = priceConsumer.getLatestPrice(toToken);

        require(
            fromTokenPrice > 0 && toTokenPrice > 0,
            "Invalid price from oracle"
        );

        uint256 rate = (uint256(fromTokenPrice) * 1e18) / uint256(toTokenPrice);

        require(rate > 0, "Rate cannot be zero");
        return rate;
    }

    function getTokenDecimals(address token) public view returns (uint8) {
        return IERC20WithDecimals(token).decimals();
    }

    function calculateFee(uint256 amount) public view returns (uint256) {
        return (amount * (100 + fee)) / 1000;
    }

    function swapFee() external view returns (uint16) {
        return fee;
    }
}
