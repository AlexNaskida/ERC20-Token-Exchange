import { useEffect, useCallback } from "react";
import { ArrowDownUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { assets } from "@/constants/assets";
import {
  useAccount,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import ShowGas from "@/components/ShowGas";
import Spinner from "@/components/Spinner";
import {
  swapContract,
  getTokenBalance,
  getTokenDecimals,
  formatTokenAmountInUSD,
} from "@/utils/tokens";
import { useSwap } from "@/Providers/ExchangeProvider";
import { parseUnits } from "viem";

const formSchema = z.object({
  firstSwapField: z
    .string()
    .min(1, { message: "Amount is required" })
    .refine(
      (val) => val === "" || /^0$|^0\.\d+$|^[1-9]\d*(\.\d+)?$/.test(val),
      {
        message: "Enter a valid number",
      }
    )
    .refine((val) => val === "" || parseFloat(val) > 0, {
      message: "Must be greater than zero",
    }),
  secondSwapField: z
    .string()
    .min(1, { message: "Amount is required" })
    .refine(
      (val) => val === "" || /^0$|^0\.\d+$|^[1-9]\d*(\.\d+)?$/.test(val),
      {
        message: "Enter a valid number",
      }
    )
    .refine((val) => val === "" || parseFloat(val) > 0, {
      message: "Must be greater than zero",
    }),
});

type FormSchema = z.infer<typeof formSchema>;

const Exchange = () => {
  const { address } = useAccount();

  const { writeContract, data: txHash } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash: txHash,
  });

  const {
    firstTokenAddress,
    setFirstTokenAddress,
    secondTokenAddress,
    setSecondTokenAddress,
    setFirstTokenAmount,
    setSecondTokenAmount,
    firstTokenAmount,
    firstTokenAmountInUSD,
    secondTokenAmountInUSD,
    balanceLoading,
    setBalanceLoading,
    firstTokenBalance,
    setFirstTokenBalance,
    secondTokenBalance,
    setSecondTokenBalance,
    calculateSwapError,
    usdPricesLoading,
    usdPricesError,

    amountInSecondToken,
  } = useSwap();

  const form = useForm<FormSchema>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      firstSwapField: "",
      secondSwapField: "",
    },
  });

  const validateBalance = useCallback(() => {
    if (firstTokenAmount && firstTokenBalance) {
      if (parseFloat(firstTokenAmount) > parseFloat(firstTokenBalance)) {
        form.setError("firstSwapField", {
          type: "manual",
          message: "Insufficient balance",
        });
      } else if (parseFloat(firstTokenAmountInUSD) < 10) {
        form.setError("root", {
          type: "manual",
          message: "Minimum amount is $10",
        });
      } else {
        form.clearErrors("firstSwapField");
        form.clearErrors("root");
      }
    }
  }, [form, firstTokenAmount, firstTokenBalance, firstTokenAmountInUSD]);

  // Set max available token balance in input fields
  const setMaxAvailableTokenBalance = (
    field: "firstSwapField" | "secondSwapField"
  ) => {
    if (field === "firstSwapField" && firstTokenAddress) {
      form.setValue(field, firstTokenBalance, {
        shouldValidate: true,
        shouldDirty: true,
      });
      setFirstTokenAmount(firstTokenBalance);
    } else if (field === "secondSwapField" && secondTokenAddress) {
      form.setValue(field, secondTokenBalance, {
        shouldValidate: true,
        shouldDirty: true,
      });
      setSecondTokenAmount(secondTokenBalance);
    }
  };

  // Fetch token balances when address or selected assets change
  useEffect(() => {
    const fetchTokenBalances = async () => {
      if (!address) return;

      const fetchBalance = async (
        tokenAddress: string,
        setBalance: (val: string) => void
      ) => {
        setBalanceLoading(true);

        const asset = assets.find((a) => a.tokenAddress === tokenAddress);

        if (asset?.tokenAddress) {
          const balance = await getTokenBalance(address, asset.tokenAddress);
          setBalance(balance);
        } else {
          setBalance("0");
        }

        setBalanceLoading(false);
      };

      // Fetch both balances in parallel
      await Promise.all([
        firstTokenAddress
          ? fetchBalance(firstTokenAddress, setFirstTokenBalance)
          : Promise.resolve(),
        secondTokenAddress
          ? fetchBalance(secondTokenAddress, setSecondTokenBalance)
          : Promise.resolve(),
      ]);
    };

    fetchTokenBalances();
  }, [
    isSuccess,
    address,
    firstTokenAddress,
    secondTokenAddress,
    setBalanceLoading,
    setFirstTokenBalance,
    setSecondTokenBalance,
  ]);

  useEffect(() => {
    validateBalance();
  }, [validateBalance]);

  // Keep form and state in sync when amount changes
  useEffect(() => {
    if (amountInSecondToken) {
      form.setValue("secondSwapField", amountInSecondToken, {
        shouldValidate: true,
        shouldDirty: true,
      });

      setSecondTokenAmount(amountInSecondToken);
    }
  }, [form, amountInSecondToken, setSecondTokenAmount]);

  // Watch form changes and update local state
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === "firstSwapField") {
        if (value.firstSwapField === "" || value.firstSwapField === "0") {
          form.setValue("secondSwapField", "", { shouldValidate: false });
          setFirstTokenAmount("");
          setSecondTokenAmount("");
        } else {
          console.log("First Token Amount:", value.firstSwapField);
          setFirstTokenAmount(value.firstSwapField || "");
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [form, setFirstTokenAmount, setSecondTokenAmount]);

  const onSubmit = async () => {
    writeContract({
      address: swapContract.address,
      abi: swapContract.abi,
      functionName: "swapTokenForToken",
      args: [
        firstTokenAddress as `0x${string}`,
        secondTokenAddress as `0x${string}`,
        parseUnits(firstTokenAmount, getTokenDecimals(firstTokenAddress)),
      ],
    });
  };

  return (
    <div className="text-white w-full max-w-lg p-6 mx-auto ">
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="h-full flex flex-col justify-between"
        >
          <h2 className="text-center text-3xl font-bold mb-4">Exchange</h2>
          <div className="flex flex-col gap-2 relative h-fit shadow-md">
            <div className="flex flex-col h-40 rounded-sm p-4 py-3 bg-[#111526]">
              <FormField
                control={form.control}
                name="firstSwapField"
                render={({ field }) => (
                  <FormItem className="h-full flex flex-col">
                    <FormLabel className="!text-muted-foreground text-sm">
                      From
                    </FormLabel>
                    <FormControl>
                      <div className="flex flex-row items-center flex-1">
                        <Input
                          placeholder="0"
                          className="w-full hide-number-spin h-full !text-6xl bg-transparent placeholder-black shadow-none p-0 !border-none !ring-0 focus:!ring-0 focus:!border-none hover:!border-none font-semibold flex items-center"
                          type="number"
                          inputMode="decimal"
                          pattern="^\d*\.?\d*$"
                          disabled={
                            firstTokenAddress === "" ||
                            secondTokenAddress === ""
                          }
                          onWheel={(e) => e.currentTarget.blur()}
                          {...field}
                        />
                        <Select
                          value={firstTokenAddress}
                          onValueChange={(val) => {
                            setFirstTokenAddress(val);
                            // Reset amounts when changing tokens
                            form.setValue("firstSwapField", "");
                            form.setValue("secondSwapField", "");
                            setFirstTokenAmount("");
                            setSecondTokenAmount("");
                          }}
                        >
                          <SelectTrigger className="min-w-36 w-auto text-xs !h-2/3 rounded-3xl border-none bg-[#1B1F38]">
                            <SelectValue placeholder="Select an asset" />
                          </SelectTrigger>
                          <SelectContent className="w-40 bg-[#1B1F38] text-white">
                            <SelectGroup className="text-3xl">
                              <SelectLabel>Assets</SelectLabel>
                              {assets
                                .filter(
                                  (asset) =>
                                    asset.tokenAddress !== secondTokenAddress
                                )
                                .map((asset) => (
                                  <SelectItem
                                    key={asset.symbol}
                                    value={asset.tokenAddress}
                                    className="flex flex-row gap-1 text-lg"
                                  >
                                    <img
                                      src={asset.logo}
                                      alt={asset.assetName}
                                      className="size-9"
                                    />
                                    <p className="text-lg">{asset.symbol}</p>
                                  </SelectItem>
                                ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </div>
                    </FormControl>
                    <div className="flex flex-row justify-between text-muted-foreground items-center h-5">
                      <div className="flex flex-row items-center gap-2">
                        {form.formState.errors.firstSwapField ? (
                          <p className="text-red-500 text-sm">
                            {form.formState.errors.firstSwapField.message}
                          </p>
                        ) : usdPricesLoading ? (
                          <Spinner />
                        ) : usdPricesError || calculateSwapError ? (
                          <p className="text-red-500 text-sm">
                            Error while calculating price
                          </p>
                        ) : (
                          <>
                            <p className="text-sm">
                              ${" "}
                              {formatTokenAmountInUSD(
                                Number(firstTokenAmountInUSD)
                              )}{" "}
                              USD
                            </p>
                            <ArrowDownUp strokeWidth={2.5} size={14} />
                          </>
                        )}
                      </div>
                      <div className="flex flex-row items-center text-sm gap-2">
                        <p>Bal:</p>
                        <div className="text-white">
                          {balanceLoading ? (
                            <Spinner />
                          ) : (
                            formatTokenAmountInUSD(Number(firstTokenBalance))
                          )}
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          className="rounded-sm px-1.5 h-6 text-[9px] bg-[#1B1F38]"
                          onClick={() =>
                            setMaxAvailableTokenBalance("firstSwapField")
                          }
                          disabled={
                            firstTokenAddress === "" ||
                            secondTokenAddress === ""
                          }
                        >
                          MAX
                        </Button>
                      </div>
                    </div>
                  </FormItem>
                )}
              />
            </div>
            <div className="flex flex-col h-40 rounded-sm p-4  bg-[#111526]">
              <FormField
                control={form.control}
                name="secondSwapField"
                render={({ field }) => (
                  <FormItem className="h-full flex flex-col">
                    <FormLabel className="!text-muted-foreground text-sm">
                      To
                    </FormLabel>
                    <FormControl>
                      <div className="flex flex-row items-center flex-1">
                        <Input
                          placeholder="0"
                          className="w-full hide-number-spin h-full !text-6xl bg-transparent placeholder-black shadow-none p-0 !border-none !ring-0 focus:!ring-0 focus:!border-none hover:!border-none font-semibold flex items-center"
                          type="text"
                          inputMode="decimal"
                          pattern="^\d*\.?\d*$"
                          disabled={
                            firstTokenAddress === "" ||
                            secondTokenAddress === ""
                          }
                          onWheel={(e) => e.currentTarget.blur()}
                          {...field}
                        />
                        <Select
                          value={secondTokenAddress}
                          onValueChange={(val) => {
                            setSecondTokenAddress(val);
                            // Reset amounts when changing tokens
                            form.setValue("firstSwapField", "");
                            form.setValue("secondSwapField", "");
                            setFirstTokenAmount("");
                            setSecondTokenAmount("");
                          }}
                        >
                          <SelectTrigger className="min-w-36 w-auto text-xs !h-2/3 rounded-3xl border-none bg-[#1B1F38]">
                            <SelectValue placeholder="Select an asset" />
                          </SelectTrigger>
                          <SelectContent className="w-40 bg-[#1B1F38] text-white">
                            <SelectGroup className="text-3xl">
                              <SelectLabel>Assets</SelectLabel>
                              {assets
                                .filter(
                                  (asset) =>
                                    asset.tokenAddress !== firstTokenAddress
                                )
                                .map((asset) => (
                                  <SelectItem
                                    key={asset.symbol}
                                    value={asset.tokenAddress}
                                    className="flex flex-row gap-1 text-lg"
                                  >
                                    <img
                                      src={asset.logo}
                                      alt={asset.assetName}
                                      className="size-9"
                                    />
                                    <p className="text-lg">{asset.symbol}</p>
                                  </SelectItem>
                                ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </div>
                    </FormControl>
                    <div className="flex flex-row justify-between text-muted-foreground items-center h-5">
                      <div className="flex flex-row items-center gap-2">
                        {form.formState.errors.secondSwapField ? (
                          <p className="text-red-500 text-sm">
                            {form.formState.errors.secondSwapField.message}
                          </p>
                        ) : usdPricesLoading ? (
                          <Spinner />
                        ) : usdPricesError || calculateSwapError ? (
                          <p className="text-red-500 text-sm">
                            Error while calculating price
                          </p>
                        ) : (
                          <>
                            <p className="text-sm">
                              ${" "}
                              {formatTokenAmountInUSD(
                                Number(secondTokenAmountInUSD)
                              )}{" "}
                              USD
                            </p>
                            <ArrowDownUp strokeWidth={2.5} size={14} />
                          </>
                        )}
                      </div>
                      <div className="flex flex-row items-center gap-2">
                        <p>Bal:</p>
                        <div className="text-white">
                          {balanceLoading ? (
                            <Spinner />
                          ) : (
                            formatTokenAmountInUSD(Number(secondTokenBalance))
                          )}
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          className="rounded-sm px-1.5 h-6 text-[9px] bg-[#1B1F38]"
                          onClick={() =>
                            setMaxAvailableTokenBalance("secondSwapField")
                          }
                          disabled={
                            firstTokenAddress === "" ||
                            secondTokenAddress === ""
                          }
                        >
                          MAX
                        </Button>
                      </div>
                    </div>
                  </FormItem>
                )}
              />
            </div>

            <div className="hover:scale-105 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-[#111526] border-4 border-[#07060D] rounded-lg size-12 flex items-center justify-center">
              <ArrowDownUp strokeWidth={2.5} className="text-white" />
            </div>
          </div>

          <div className="flex flex-col mt-2 h-fit rounded-sm !px-4 bg-[#111526]">
            <ShowGas />
          </div>

          <div className="h-6 mt-2">
            {form.formState.errors.root ? (
              <div className="text-red-500 text-center mb-4">
                {form.formState.errors.root.message!}
              </div>
            ) : null}
          </div>

          <Button
            type="submit"
            className="font-bold bg-purple-800 hover:bg-purple-900 px-10 mt-2"
            size="lg"
            disabled={!address}
          >
            {!address ? (
              "Connect Wallet First"
            ) : isConfirming ? (
              <Spinner />
            ) : (
              "Swap"
            )}
          </Button>
        </form>
      </Form>
    </div>
  );
};

export default Exchange;
