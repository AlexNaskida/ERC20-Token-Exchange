import Exchange from "@/components/Exchange";
import { WalletOptions } from "@/components/wallet/wallet-options";
import { Account } from "@/components/wallet/accounts";
import { useAccount } from "wagmi";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Ellipsis } from "lucide-react";
import { ExchangeProvider } from "@/Providers/ExchangeProvider";

const Dashboard = () => {
  const { isConnected } = useAccount();

  const ConnectWallet = () => (
    <Dialog>
      <DialogTrigger className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive h-9 px-4 py-2 has-[>svg]:px-3 bg-purple-800 hover:bg-purple-900">
        Connect Wallet
      </DialogTrigger>
      <DialogContent className="flex flex-col justify-center items-center bg-[#111526] border-none ring-0 text-white w-full  min-w-lg">
        <DialogHeader>
          <DialogTitle className="text-center font-semibold">
            Choose Wallet to Connect
          </DialogTitle>
          <DialogDescription className="text-center text-sm">
            Select a wallet to connect to the exchange
          </DialogDescription>
        </DialogHeader>

        <div className="w-2/3 flex flex-col gap-2">
          <WalletOptions />
        </div>
      </DialogContent>
    </Dialog>
  );

  const Menu = () => (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex-row inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive h-9 p-2 has-[>svg]:px-3 bg-[#1B1F38]">
        <Ellipsis />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="border-none bg-[#1B1F38] !min-w-32 text-white">
        <DropdownMenuItem>Profile</DropdownMenuItem>
        <DropdownMenuItem>Settings</DropdownMenuItem>
        <DropdownMenuItem>Help</DropdownMenuItem>
        <DropdownMenuItem>About</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="h-screen overflow-y-hidden w-full bg-[#07060D]">
      <nav className="flex flex-row justify-between items-center h-20 py-4 px-20 text-white">
        <h1 className="text-xl font-bold">Exchange DeFi</h1>
        <div className="flex flex-row gap-2">
          {isConnected ? <Account /> : <ConnectWallet />}
          <Menu />
        </div>
      </nav>
      <div className="flex items-center justify-center h-4/5">
        <ExchangeProvider>
          <Exchange />
        </ExchangeProvider>
      </div>
    </div>
  );
};

export default Dashboard;
