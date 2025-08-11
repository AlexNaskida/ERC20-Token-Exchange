import { contractAddresses } from "@/constants/contractAddresses";

export const assets = [
  {
    assetName: "Ethereum",
    symbol: "WETH",
    decimals: 18,
    tokenAddress: contractAddresses.wethTokenContract,
    logo: "/assets/eth.svg",
  },
  {
    assetName: "Bitcoin",
    symbol: "WBTC",
    decimals: 8,
    tokenAddress: contractAddresses.wbtcTokenContract,
    logo: "/assets/btc.svg",
  },
  {
    assetName: "SUI",
    symbol: "WSUI",
    decimals: 8,
    tokenAddress: contractAddresses.wsuiTokenContract,
    logo: "/assets/sui.svg",
  },
  {
    assetName: "Tether",
    symbol: "USDT",
    decimals: 6,
    tokenAddress: contractAddresses.usdtTokenContract,
    logo: "/assets/usdt.svg",
  },
  {
    assetName: "USD Coin",
    symbol: "USDC",
    decimals: 6,
    tokenAddress: contractAddresses.usdcTokenContract,
    logo: "/assets/usdc.svg",
  },
  {
    assetName: "BNB",
    symbol: "WBNB",
    decimals: 8,
    tokenAddress: contractAddresses.wbnbTokenContract,
    logo: "/assets/bnb.svg",
  },
];
