import { getBalance } from "@wagmi/core";
import { config } from "@/constants/config";
import { formatUnits } from "viem";
import { assets } from "@/constants/assets";
import SWAP_ABI from "@/abi/SwapABI.json";
import { contractAddresses } from "@/constants/contractAddresses";

export const gasFeePercent = 0.2;

export const swapContractAddress = contractAddresses.swapContract;

export const swapContract = {
  address: swapContractAddress as `0x${string}`,
  abi: SWAP_ABI,
} as const;

export const getTokenBalance = async (
  userAddress: string,
  tokenAddress: string
) => {
  const balance = await getBalance(config, {
    address: userAddress as `0x${string}`,
    token: tokenAddress as `0x${string}`,
  });

  const tokenDecimals =
    assets.find((asset) => asset.tokenAddress === tokenAddress)?.decimals ?? 18;

  return formatUnits(balance.value, tokenDecimals);
};

export const calculateExchangeFee = (amount: number): number => {
  return (amount * gasFeePercent) / 100;
};

export const getTokenDecimals = (tokenAddress: string) => {
  const asset = assets.find((a) => a.tokenAddress === tokenAddress);
  return asset ? asset.decimals : 18; // Default to 18 if not found
};

export const getSymbolByTokenAddress = (tokenAddress: string): string => {
  const asset = assets.find((a) => a.tokenAddress === tokenAddress);
  return asset ? asset.symbol : "Unknown";
};

export const getLogoByTokenAddress = (tokenAddress: string): string => {
  const asset = assets.find((a) => a.tokenAddress === tokenAddress);
  return asset ? asset.logo : "";
};

export const formatTokenAmountInUSD = (amount: number): string => {
  const formattedAmountInUSD = amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return formattedAmountInUSD.replace(/\.?0+$/, "");
};
