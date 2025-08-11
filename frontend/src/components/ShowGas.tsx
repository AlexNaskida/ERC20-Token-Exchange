import { useState, useEffect } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Separator } from "@/components/ui/separator";
import { useSwap } from "@/Providers/ExchangeProvider";
import {
  gasFeePercent,
  calculateExchangeFee,
  getSymbolByTokenAddress,
  getLogoByTokenAddress,
  getTokenDecimals,
  swapContract,
} from "@/utils/tokens";
import { ArrowRight } from "lucide-react";
import { contractAddresses } from "@/constants/contractAddresses";
import {
  useAccount,
  useGasPrice,
  useReadContracts,
  usePublicClient,
} from "wagmi";
import { parseUnits } from "viem";

const ShowGas = () => {
  const {
    firstTokenAddress,
    secondTokenAddress,
    firstTokenAmount,
    firstTokenAmountInUSD,
    exchangeRate,
    exchangeRateInUSD,
  } = useSwap();

  const { address } = useAccount();
  const publicClient = usePublicClient();
  // fetched in wei
  const { data: gasPrice } = useGasPrice();
  const [networkCostInETH, setNetworkCostInETH] = useState<number>(0);
  const [networkCostInUSD, setNetworkCostInUSD] = useState<number>(0);

  const { data: fetchEthPricesInUSD } = useReadContracts({
    contracts: [
      {
        ...swapContract,
        functionName: "getTokenLatestPriceInUSD",
        args: [
          contractAddresses.wethTokenContract as `0x${string}`,
          parseUnits(
            networkCostInETH.toString(),
            getTokenDecimals(contractAddresses.wethTokenContract)
          ),
        ],
      },
    ],
    query: {
      enabled: true,
    },
  });

  useEffect(() => {
    const estimateGas = async () => {
      if (
        !address ||
        !firstTokenAddress ||
        !secondTokenAddress ||
        !firstTokenAmount
      ) {
        return;
      }

      const gasEstimate = await publicClient?.estimateContractGas({
        ...swapContract,
        functionName: "swapTokenForToken",
        args: [
          firstTokenAddress as `0x${string}`,
          secondTokenAddress as `0x${string}`,
          parseUnits(firstTokenAmount, getTokenDecimals(firstTokenAddress)),
        ],
        account: address,
      });

      const totalGasCost = Number(gasEstimate) * Number(gasPrice);

      const totalGasCostInETH = totalGasCost / 1e18; // Convert to ETH

      setNetworkCostInETH(totalGasCostInETH);
      const EthPricesInUSD = fetchEthPricesInUSD?.[0].result;

      setNetworkCostInUSD(Number(EthPricesInUSD) / 1e8); // Convert to USD
    };
    estimateGas();
  }, [
    address,
    firstTokenAddress,
    secondTokenAddress,
    firstTokenAmount,
    publicClient,
    gasPrice,
    fetchEthPricesInUSD,
  ]);

  return (
    <Accordion type="single" collapsible className="w-full">
      <AccordionItem value="1">
        <AccordionTrigger>
          <div className="w-full flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Transaction summary</p>
            <div className="flex flex-row items-center gap-2">
              <img src="/assets/gas.svg" alt="gas icon" className="size-3" />
              <p className="text-sm">${networkCostInUSD?.toFixed(2)}</p>
            </div>
          </div>
        </AccordionTrigger>
        <AccordionContent className="flex flex-col gap-3 text-balance">
          <Separator className="bg-muted-foreground" />
          <div className="flex flex-row justify-between">
            <p>Exchange rate:</p>
            <div className="flex flex-row gap-2 items-center">
              <p>
                1 {getSymbolByTokenAddress(firstTokenAddress)} ={" "}
                {Number(exchangeRate)}{" "}
                {getSymbolByTokenAddress(secondTokenAddress)}
              </p>
              <p className="text-muted-foreground">($ {exchangeRateInUSD})</p>
            </div>
          </div>
          <div className="flex flex-row justify-between">
            <p>Price impact:</p>
            <p>~0.12%</p>
          </div>
          <div className="flex flex-row justify-between">
            <p>Max. slippage:</p>
            <p>5%</p>
          </div>
          <div className="flex flex-row justify-between">
            <p>Fee:</p>
            <div className="flex flex-row gap-2 items-center">
              {/* Fix these lines */}
              <p>{gasFeePercent}%</p>
              <p className="text-muted-foreground">
                ($
                {calculateExchangeFee(Number(firstTokenAmountInUSD)).toFixed(2)}
                )
              </p>
            </div>
          </div>
          <div className="flex flex-row justify-between">
            <p>Network Cost:</p>
            <div className="flex flex-row items-center gap-2">
              <img src="/assets/gas.svg" alt="gas icon" className="size-3" />
              <p>{networkCostInETH?.toFixed(7)} ETH</p>
              <p className="text-muted-foreground">
                (${networkCostInUSD?.toFixed(2)})
              </p>
            </div>
          </div>

          <Separator className="bg-muted-foreground" />
          <div className="flex flex-row justify-center items-center gap-3 py-2">
            {firstTokenAddress && (
              <div className="flex items-center gap-2">
                <img
                  src={getLogoByTokenAddress(firstTokenAddress)}
                  alt={getSymbolByTokenAddress(firstTokenAddress)}
                  className="size-8"
                />
                <span className="font-medium">
                  {getSymbolByTokenAddress(firstTokenAddress)}
                </span>
              </div>
            )}
            <div className="flex items-center gap-1 text-muted-foreground">
              <ArrowRight strokeWidth={2.5} className="size-4 animate-pulse" />
            </div>
            {secondTokenAddress && (
              <div className="flex items-center gap-2">
                <img
                  src={getLogoByTokenAddress(secondTokenAddress)}
                  alt={getSymbolByTokenAddress(secondTokenAddress)}
                  className="size-8"
                />
                <span className="font-medium">
                  {getSymbolByTokenAddress(secondTokenAddress)}
                </span>
              </div>
            )}
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
};

export default ShowGas;
