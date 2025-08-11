// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "forge-std/Test.sol";
import "chainlink/v0.8/tests/MockV3Aggregator.sol";
import "@/PriceConsumerV3.sol";
import "@/ERC20/WETH.sol";
import "@/ERC20/WBTC.sol";
import "@/ERC20/WSUI.sol";
import "@/ERC20/USDT.sol";
import "@/ERC20/USDC.sol";
import "@/ERC20/WBNB.sol";
import "@/SwapContract.sol";

contract OracleTest is Test {
    WETH public weth;
    WBTC public wbtc;
    WSUI public wsui;
    USDT public usdt;
    USDC public usdc;
    WBNB public wbnb;

    PriceConsumerV3 public priceConsumer;
    MockV3Aggregator public wethOracle;
    MockV3Aggregator public wbtcOracle;
    MockV3Aggregator public wsuiOracle;
    MockV3Aggregator public usdtOracle;
    MockV3Aggregator public usdcOracle;
    MockV3Aggregator public wbnbOracle;

    address public owner;
    address public wallet1;
    address public swapContract;

    SwapContract public swap;

    function setUp() public {
        // Create a new oracle
        uint256 deployerPrivateKey = vm.envUint("OWNER_PRIVATE_KEY");
        uint256 wallet1PrivateKey = vm.envUint("WALLET_1_PRIVATE_KEY");

        owner = vm.addr(deployerPrivateKey);
        wallet1 = vm.addr(wallet1PrivateKey);

        vm.startBroadcast(deployerPrivateKey);

        // Deploy mock tokens
        weth = new WETH();
        wbtc = new WBTC();
        wsui = new WSUI();
        usdt = new USDT();
        usdc = new USDC();
        wbnb = new WBNB();

        weth.mint(wallet1, 1_0000 * 10 ** weth.decimals());
        wbtc.mint(wallet1, 500 * 10 ** wbtc.decimals());
        wsui.mint(wallet1, 1_000 * 10 ** wsui.decimals());
        usdt.mint(wallet1, 1_000 * 10 ** usdt.decimals());
        usdc.mint(wallet1, 1_000 * 10 ** usdc.decimals());
        wbnb.mint(wallet1, 1_000 * 10 ** wbnb.decimals());

        // Deploy mock Chainlink oracles
        // By oracle standard decimals should be set to 8
        wethOracle = new MockV3Aggregator(8, 424500000000); // $4,245.00
        wbtcOracle = new MockV3Aggregator(8, 11859800000000); // $118,598.00
        wsuiOracle = new MockV3Aggregator(8, 387000000); // $3.87
        usdtOracle = new MockV3Aggregator(8, 100000000); // $1.00
        usdcOracle = new MockV3Aggregator(8, 100000000); // $1.00
        wbnbOracle = new MockV3Aggregator(8, 80988000000); // $809.88

        // Deploy PriceConsumerV3 contract
        priceConsumer = new PriceConsumerV3(
            address(weth),
            address(wbtc),
            address(wsui),
            address(usdt),
            address(usdc),
            address(wbnb),
            address(wethOracle),
            address(wbtcOracle),
            address(wsuiOracle),
            address(usdtOracle),
            address(usdcOracle),
            address(wbnbOracle)
        );

        // Deploy SwapContract contract
        swap = new SwapContract(
            address(weth),
            address(wbtc),
            address(wsui),
            address(usdt),
            address(usdc),
            address(wbnb),
            address(priceConsumer)
        );

        swapContract = address(swap);

        weth.mint(swapContract, 10_0000 * 10 ** weth.decimals());
        wbtc.mint(swapContract, 10_0000 * 10 ** wbtc.decimals());
        wsui.mint(swapContract, 10_0000 * 10 ** wsui.decimals());
        usdt.mint(swapContract, 10_0000 * 10 ** wsui.decimals());
        usdc.mint(swapContract, 10_0000 * 10 ** wsui.decimals());
        wbnb.mint(swapContract, 10_0000 * 10 ** wsui.decimals());

        vm.stopBroadcast();

        vm.startPrank(wallet1);

        weth.approve(address(swap), type(uint256).max);
        wbtc.approve(address(swap), type(uint256).max);
        wsui.approve(address(swap), type(uint256).max);
        usdt.approve(address(swap), type(uint256).max);
        usdc.approve(address(swap), type(uint256).max);
        wbnb.approve(address(swap), type(uint256).max);
        vm.stopPrank();

        // Console logs
        console.log("-------------------------------------------");
        console.log("Deployed WETH at:        ", address(weth));
        console.log("Deployed WBTC at:        ", address(wbtc));
        console.log("Deployed WSUI at:        ", address(wsui));
        console.log("Minted 500 WBTC to:      ", wallet1);
        console.log("Minted 1,000 WSUI to:    ", wallet1);
        console.log("-------------------------------------------");
        console.log("WBTC Oracle at:          ", address(wbtcOracle));
        console.log("WSUI Oracle at:          ", address(wsuiOracle));
        console.log("WETH Oracle at:          ", address(wethOracle));
        console.log("PriceConsumerV3 at:      ", address(priceConsumer));
        console.log("SwapContract at:         ", address(swap));
        console.log("-------------------------------------------");
        console.log("Deployer address:        ", vm.addr(deployerPrivateKey));
        console.log("Wallet 1 address:        ", wallet1);
        console.log("-------------------------------------------");
    }

    function testCallOracleData() public view {
        int wethPrice = priceConsumer.getLatestPrice(address(weth)); //call oracle price from consumer
        int wbtcPrice = priceConsumer.getLatestPrice(address(wbtc));
        int wsuiPrice = priceConsumer.getLatestPrice(address(wsui));

        assertEq(wethPrice, 424500000000); // ETH price should be 3700
        assertEq(wbtcPrice, 11859800000000); // WBTC price should be 114,000
        assertEq(wsuiPrice, 387000000); // WSUI price should be

        console.log("Oracle price: %s", wethPrice);
        console.log("Oracle price: %s", wbtcPrice);
        console.log("Oracle price: %s", wsuiPrice);
        console.log("SUI price divided by 1e8: %s", wsuiPrice / 1e8);
    }

    function testCalculateSwapAmount() public view {
        uint256 fromWETHtoWSUIAmount = swap.calculateSwapAmount(
            address(weth),
            address(wsui),
            1 * 10 ** weth.decimals() // 1 ETH
        );

        uint256 fromWSUItoWETHAmount = swap.calculateSwapAmount(
            address(wsui),
            address(weth),
            20 * 10 ** wsui.decimals() // 20 WSUI
        );

        uint256 fromWSUItoWETHAmountRetrievedFromWETHtoWSUI = swap
            .calculateSwapAmount(
                address(wsui),
                address(weth),
                fromWETHtoWSUIAmount
            );

        console.log("From WETH to WSUI Amount: %s", fromWETHtoWSUIAmount);
        console.log("From WSUI to WETH Amount: %s", fromWSUItoWETHAmount);
        console.log(
            "From WSUI to WETH Amount Retrieved from WETH to WSUI: %s",
            fromWSUItoWETHAmountRetrievedFromWETHtoWSUI
        );
    }

    function testTokenLatestPricesInUSD() public view {
        uint256 fromWETHtoWSUIAmount = swap.calculateSwapAmount(
            address(weth),
            address(wsui),
            1 * 10 ** weth.decimals() // 1 ETH
        );

        uint256 fromWSUItoWETHAmount = swap.calculateSwapAmount(
            address(wsui),
            address(weth),
            20 * 10 ** wsui.decimals() // 20 WSUI
        );

        uint256 fromWSUItoWETHAmountRetrievedFromWETHtoWSUI = swap
            .calculateSwapAmount(
                address(wsui),
                address(weth),
                fromWETHtoWSUIAmount
            );

        uint256 fromWETHtoWSUIAmountInUSD = swap.getTokenLatestPriceInUSD(
            address(weth),
            fromWETHtoWSUIAmount
        );

        uint256 fromWSUItoWETHAmountInUSD = swap.getTokenLatestPriceInUSD(
            address(wsui),
            fromWSUItoWETHAmount
        );

        uint256 wethPrice = swap.getTokenLatestPriceInUSD(
            address(weth),
            1 * 10 ** weth.decimals() // 1 WETH
        );

        console.log("ETH Price in USD: %s", wethPrice);
        console.log(
            "From ETH to WSUI Swap Amount of SUI In USD: %s",
            fromWETHtoWSUIAmountInUSD
        );
        console.log(
            "From WSUI to ETH Swap Amount of ETH In USD: %s",
            fromWSUItoWETHAmountInUSD
        );

        console.log(
            "From WSUI to ETH Amount Retrieved from ETH to WSUI: %s",
            fromWSUItoWETHAmountRetrievedFromWETHtoWSUI
        );
    }

    function testGetExchangeRate() public view {
        uint256 exchangeRateFromWETHtoWBTC = swap.getExchangeRate(
            address(weth), // ETH
            address(wbtc) // WBTC
        );

        uint256 exchangeRateFromWBTCtoWETH = swap.getExchangeRate(
            address(wbtc), // WBTC
            address(weth) // ETH
        );

        uint256 exchangeRateFromWBTCtoWSUI = swap.getExchangeRate(
            address(wbtc), // WBTC
            address(wsui) // WSUI
        );

        uint256 exchangeRateFromWSUItoWBTC = swap.getExchangeRate(
            address(wsui), // WSUI
            address(wbtc) // WBTC
        );

        console.log(
            "Exchange Rate for 1 ETH to WBTC: %s",
            exchangeRateFromWETHtoWBTC
        );

        console.log(
            "Exchange Rate for 1 WBTC to ETH: %s",
            exchangeRateFromWBTCtoWETH
        );

        console.log(
            "Exchange Rate for 1 WBTC to WSUI: %s",
            exchangeRateFromWBTCtoWSUI
        );

        console.log(
            "Exchange Rate for 1 WSUI to WBTC: %s",
            exchangeRateFromWSUItoWBTC
        );

        int wethPrice = priceConsumer.getLatestPrice(address(weth));
        int wbtcPrice = priceConsumer.getLatestPrice(address(wbtc));
        int wsuiPrice = priceConsumer.getLatestPrice(address(wsui));

        console.log("WETH Price: %s", wethPrice);
        console.log("WBTC Price: %s", wbtcPrice);
        console.log("WSUI Price: %s", wsuiPrice);

        console.log(
            "Dividing WETH by WBTC: %s",
            (wethPrice * 1e18) / wbtcPrice
        );
    }

    function testFunction() public view {
        uint256 amount = 3245614;

        uint256 priceInUSD = swap.getTokenLatestPriceInUSD(
            address(wbtc),
            amount
        );

        console.log("Price of WBTC in USD: ", amount, "------", priceInUSD);
    }

    function testTokenLatestPriceInUSDDecimals() public view {
        // Let's test 1 full token unit for each token (amount = 1 * 10**decimals)

        uint256 oneWeth = 1 * 10 ** weth.decimals();
        uint256 oneWbtc = 1 * 10 ** wbtc.decimals();
        uint256 oneWsui = 1 * 10 ** wsui.decimals();

        uint256 wethPriceUSD = swap.getTokenLatestPriceInUSD(
            address(weth),
            oneWeth
        );
        uint256 wbtcPriceUSD = swap.getTokenLatestPriceInUSD(
            address(wbtc),
            oneWbtc
        );
        uint256 wsuiPriceUSD = swap.getTokenLatestPriceInUSD(
            address(wsui),
            oneWsui
        );

        // Expected oracle prices (8 decimals):
        uint256 expectedWethPrice = 4245 * 10 ** 8; // $3700.00 * 1e8
        uint256 expectedWbtcPrice = 118598 * 10 ** 8; // $114,000.00 * 1e8
        uint256 expectedWsuiPrice = 3.87 * 10 ** 8; // $3.50 * 1e8

        // Log results for manual verification
        console.log("WETH price in USD (scaled 1e8): %s", wethPriceUSD);
        console.log("WBTC price in USD (scaled 1e8): %s", wbtcPriceUSD);
        console.log("WSUI price in USD (scaled 1e8): %s", wsuiPriceUSD);

        // Assert approximate equality (exact equality may fail if decimals are off by small amounts)
        assertApproxEqRel(wethPriceUSD, expectedWethPrice, 1e14); // 0.01% tolerance
        assertApproxEqRel(wbtcPriceUSD, expectedWbtcPrice, 1e14);
        assertApproxEqRel(wsuiPriceUSD, expectedWsuiPrice, 1e14);
    }

    function testSwapTokenForToken() public {
        // Test swapping 1 WETH for WSUI
        uint256 amount = 1 * 10 ** weth.decimals(); // 1 WETH

        console.log("WETH amount before swap: %s", weth.balanceOf(wallet1));
        console.log("WSUI amount before swap: %s", wsui.balanceOf(wallet1));
        console.log("Swapping 1 WETH for WSUI: %s", amount);

        console.log(
            "calculated swap amount out: %s",
            swap.calculateSwapAmount(address(weth), address(wsui), amount)
        );

        // Perform the swap
        vm.startPrank(wallet1);

        SwapContract.SwapStatus status = swap.swapTokenForToken(
            address(weth),
            address(wsui),
            amount
        );

        vm.stopPrank();
        console.log("Swap status: %s", uint256(status));
        console.log("WETH amount after swap: %s", weth.balanceOf(wallet1));
        console.log("WSUI amount after swap: %s", wsui.balanceOf(wallet1));
    }
}
