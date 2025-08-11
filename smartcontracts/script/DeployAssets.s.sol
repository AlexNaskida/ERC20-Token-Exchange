// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "forge-std/Script.sol";
import "forge-std/console.sol";
import "@/ERC20/WETH.sol";
import "@/ERC20/WBTC.sol";
import "@/ERC20/WSUI.sol";
import "@/ERC20/USDT.sol";
import "@/ERC20/USDC.sol";
import "@/ERC20/WBNB.sol";
import "chainlink/v0.8/tests/MockV3Aggregator.sol";
import "@/PriceConsumerV3.sol";
import "@/SwapContract.sol";

contract DeployAssets is Script {
    function run() external {
        // Load private keys from .env
        uint256 deployerPrivateKey = vm.envUint("OWNER_PRIVATE_KEY");
        uint256 wallet1PrivateKey = vm.envUint("WALLET_1_PRIVATE_KEY");

        address wallet1 = vm.addr(wallet1PrivateKey);
        vm.startBroadcast(deployerPrivateKey);

        // Deploy mock tokens
        WETH weth = new WETH();
        WBTC wbtc = new WBTC();
        WSUI wsui = new WSUI();
        USDT usdt = new USDT();
        USDC usdc = new USDC();
        WBNB wbnb = new WBNB();

        weth.mint(wallet1, 1_0000 * 10 ** weth.decimals());
        wbtc.mint(wallet1, 500 * 10 ** wbtc.decimals());
        wsui.mint(wallet1, 1_000 * 10 ** wsui.decimals());
        usdt.mint(wallet1, 1_000 * 10 ** usdt.decimals());
        usdc.mint(wallet1, 1_000 * 10 ** usdc.decimals());
        wbnb.mint(wallet1, 1_000 * 10 ** wbnb.decimals());

        // Chainlink price feeds return integer values, not floats.
        // By oracle standart decimals should be set to 8
        MockV3Aggregator wethOracle = new MockV3Aggregator(8, 424500000000); // $4,245.00
        MockV3Aggregator wbtcOracle = new MockV3Aggregator(8, 11859800000000); // $118,598.00
        MockV3Aggregator wsuiOracle = new MockV3Aggregator(8, 387000000); // $3.87
        MockV3Aggregator usdtOracle = new MockV3Aggregator(8, 100000000); // $1.00
        MockV3Aggregator usdcOracle = new MockV3Aggregator(8, 100000000); // $1.00
        MockV3Aggregator wbnbOracle = new MockV3Aggregator(8, 80988000000); // $809.88

        // Deploy PriceConsumerV3 contract
        PriceConsumerV3 priceConsumer = new PriceConsumerV3(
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
        SwapContract swap = new SwapContract(
            address(weth),
            address(wbtc),
            address(wsui),
            address(usdt),
            address(usdc),
            address(wbnb),
            address(priceConsumer)
        );

        weth.mint(address(swap), 10_0000 * 10 ** weth.decimals());
        wbtc.mint(address(swap), 10_0000 * 10 ** wbtc.decimals());
        wsui.mint(address(swap), 10_0000 * 10 ** wsui.decimals());
        usdt.mint(address(swap), 10_0000 * 10 ** usdt.decimals());
        usdc.mint(address(swap), 10_0000 * 10 ** usdc.decimals());
        wbnb.mint(address(swap), 10_0000 * 10 ** wbnb.decimals());

        vm.stopBroadcast();

        // Approve swap contract to spend tokens from wallet1
        vm.startBroadcast(wallet1PrivateKey);

        weth.approve(address(swap), type(uint256).max);
        wbtc.approve(address(swap), type(uint256).max);
        wsui.approve(address(swap), type(uint256).max);

        vm.stopBroadcast();

        // Console logs
        console.log("-------------------------------------------");
        console.log("Deployed WETH at:        ", address(weth));
        console.log("Deployed WBTC at:        ", address(wbtc));
        console.log("Deployed WSUI at:        ", address(wsui));
        console.log("Deployed USDT at:        ", address(usdt));
        console.log("Deployed USDC at:        ", address(usdc));
        console.log("Deployed WBNB at:        ", address(wbnb));
        console.log("Minted 10,000 WETH to:   ", wallet1);
        console.log("Minted 500 WBTC to:      ", wallet1);
        console.log("Minted 1,000 WSUI to:    ", wallet1);
        console.log("Minted 1,000 USDT to:    ", wallet1);
        console.log("Minted 1,000 USDC to:    ", wallet1);
        console.log("Minted 1,000 WBNB to:    ", wallet1);
        console.log("-------------------------------------------");
        console.log("WETH Oracle at:          ", address(wethOracle));
        console.log("WBTC Oracle at:          ", address(wbtcOracle));
        console.log("WSUI Oracle at:          ", address(wsuiOracle));
        console.log("USDT Oracle at:         ", address(usdtOracle));
        console.log("USDC Oracle at:         ", address(usdcOracle));
        console.log("WBNB Oracle at:         ", address(wbnbOracle));
        console.log("PriceConsumerV3 at:      ", address(priceConsumer));
        console.log("SwapContract at:         ", address(swap));
        console.log("-------------------------------------------");
        console.log("Deployer address:        ", vm.addr(deployerPrivateKey));
        console.log("Wallet 1 address:        ", wallet1);
        console.log("-------------------------------------------");
    }
}
