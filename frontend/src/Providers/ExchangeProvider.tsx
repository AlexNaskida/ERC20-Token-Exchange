import {
  useState,
  useMemo,
  createContext,
  useContext,
  type ReactNode,
} from "react";
import { useReadContracts } from "wagmi";
import { formatUnits, parseUnits } from "viem";
import { getTokenDecimals } from "@/utils/tokens";
import { swapContract } from "@/utils/tokens";

interface SwapContextType {
  firstTokenAddress: string;
  setFirstTokenAddress: (address: string) => void;
  secondTokenAddress: string;
  setSecondTokenAddress: (address: string) => void;
  firstTokenAmount: string;
  setFirstTokenAmount: (amount: string) => void;
  secondTokenAmount: string;
  setSecondTokenAmount: (amount: string) => void;
  firstTokenAmountInUSD: string;
  secondTokenAmountInUSD: string;
  balanceLoading: boolean;
  setBalanceLoading: (loading: boolean) => void;
  firstTokenBalance: string;
  setFirstTokenBalance: (balance: string) => void;
  secondTokenBalance: string;
  setSecondTokenBalance: (balance: string) => void;
  exchangeRate?: string;
  exchangeRateInUSD?: string;
  calculateSwapError?: boolean;
  usdPricesLoading?: boolean;
  usdPricesError?: boolean;
  amountInSecondToken?: string;
}

const SwapContext = createContext<SwapContextType | null>(null);

export const ExchangeProvider = ({ children }: { children: ReactNode }) => {
  const [firstTokenAddress, setFirstTokenAddress] = useState<string>("");
  const [secondTokenAddress, setSecondTokenAddress] = useState<string>("");

  const [firstTokenAmount, setFirstTokenAmount] = useState<string>("");
  const [secondTokenAmount, setSecondTokenAmount] = useState<string>("");

  const [balanceLoading, setBalanceLoading] = useState<boolean>(false);
  const [firstTokenBalance, setFirstTokenBalance] = useState<string>("0");
  const [secondTokenBalance, setSecondTokenBalance] = useState<string>("0");

  const [exchangeRate, setExchangeRate] = useState<string>("0");
  const [exchangeRateInUSD, setExchangeRateInUSD] = useState<string>("0");

  const { data: calculateSwapAmount, isError: calculateSwapError } =
    useReadContracts({
      contracts: [
        {
          ...swapContract,
          functionName: "calculateSwapAmount",
          args: [
            firstTokenAddress as `0x${string}`,
            secondTokenAddress as `0x${string}`,
            parseUnits(firstTokenAmount, getTokenDecimals(firstTokenAddress)),
          ],
        },
      ],
      query: {
        enabled: Boolean(
          firstTokenAddress && secondTokenAddress && firstTokenAmount
        ),
      },
    });

  // Get USD prices
  const {
    data: tokenPricesInUSD,
    isLoading: usdPricesLoading,
    isError: usdPricesError,
  } = useReadContracts({
    contracts: [
      {
        ...swapContract,
        functionName: "getTokenLatestPriceInUSD",
        args: [
          firstTokenAddress as `0x${string}`,
          parseUnits(firstTokenAmount, getTokenDecimals(firstTokenAddress)),
        ],
      },
      {
        ...swapContract,
        functionName: "getTokenLatestPriceInUSD",
        args: [
          secondTokenAddress as `0x${string}`,
          parseUnits(secondTokenAmount, getTokenDecimals(secondTokenAddress)),
        ],
      },
    ],
    query: {
      enabled: Boolean(
        (firstTokenAddress && firstTokenAmount) ||
          (secondTokenAddress && secondTokenAmount)
      ),
    },
  });

  const { data: fetchExchangeRate } = useReadContracts({
    contracts: [
      {
        ...swapContract,
        functionName: "getExchangeRate",
        args: [
          firstTokenAddress as `0x${string}`,
          secondTokenAddress as `0x${string}`,
        ],
      },
    ],
    query: {
      enabled: Boolean(firstTokenAddress && secondTokenAddress),
    },
  });

  const { data: fetchExchangeRateInUSD } = useReadContracts({
    contracts: [
      {
        ...swapContract,
        functionName: "getTokenLatestPriceInUSD",
        args: [
          secondTokenAddress as `0x${string}`,
          parseUnits(
            exchangeRate.toString(),
            getTokenDecimals(secondTokenAddress)
          ),
        ],
      },
    ],
    query: {
      enabled: Boolean(
        secondTokenAddress && exchangeRate && Number(exchangeRate) > 0
      ),
    },
  });

  const { firstTokenAmountInUSD, secondTokenAmountInUSD } = useMemo(() => {
    return {
      firstTokenAmountInUSD: (
        Number(tokenPricesInUSD?.[0]?.result || 0) /
        10 ** 8
      ).toString(),
      secondTokenAmountInUSD: (
        Number(tokenPricesInUSD?.[1]?.result || 0) /
        10 ** 8
      ).toString(),
    };
  }, [tokenPricesInUSD]);

  const amountInSecondToken = useMemo(() => {
    const swapResult = calculateSwapAmount?.[0];
    if (
      swapResult &&
      swapResult.status === "success" &&
      typeof swapResult.result === "bigint"
    ) {
      return formatUnits(
        swapResult.result,
        getTokenDecimals(secondTokenAddress)
      );
    }

    return "";
  }, [calculateSwapAmount, secondTokenAddress]);

  useMemo(() => {
    const response = fetchExchangeRate?.[0];
    if (response?.status === "success" && typeof response.result === "bigint") {
      const rateStr = formatUnits(response.result, 18); // Assuming the rate is in wei
      const formattedRate = Number(rateStr).toFixed(6);

      setExchangeRate(formattedRate);
    }
  }, [fetchExchangeRate]);

  useMemo(() => {
    const response = fetchExchangeRateInUSD?.[0];

    if (response?.status === "success" && typeof response.result === "bigint") {
      // Use formatUnits to convert from wei (or smallest unit) to decimal string
      const rateInUsdStr = formatUnits(response.result, 8);

      setExchangeRateInUSD(rateInUsdStr);
    }
  }, [fetchExchangeRateInUSD]);

  return (
    <SwapContext.Provider
      value={{
        firstTokenAddress,
        setFirstTokenAddress,
        secondTokenAddress,
        setSecondTokenAddress,
        firstTokenAmount,
        setFirstTokenAmount,
        secondTokenAmount,
        setSecondTokenAmount,
        firstTokenAmountInUSD,
        secondTokenAmountInUSD,
        balanceLoading,
        setBalanceLoading,
        firstTokenBalance,
        setFirstTokenBalance,
        secondTokenBalance,
        setSecondTokenBalance,
        exchangeRate,
        exchangeRateInUSD,
        calculateSwapError,
        usdPricesLoading,
        usdPricesError,
        amountInSecondToken,
      }}
    >
      {children}
    </SwapContext.Provider>
  );
};

export const useSwap = () => {
  const context = useContext(SwapContext);
  if (!context) {
    throw new Error("useSwap must be used within an ExchangeProvider");
  }
  return context;
};
