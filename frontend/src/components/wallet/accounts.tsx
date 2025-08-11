import { useAccount, useDisconnect } from "wagmi";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Jazzicon, { jsNumberForAddress } from "react-jazzicon";

export function Account() {
  const { address } = useAccount();
  const { disconnect } = useDisconnect();

  return (
    <div className="flex flex-row items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger className="flex-row inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive h-9 p-2 has-[>svg]:px-3 bg-[#1B1F38]">
          <Jazzicon diameter={22} seed={jsNumberForAddress(address!)} />
          {`${address?.slice(0, 6).toLowerCase()}...${address
            ?.slice(-4)
            .toLowerCase()}`}
        </DropdownMenuTrigger>
        <DropdownMenuContent className="border-none bg-[#1B1F38] !min-w-32 text-white">
          <DropdownMenuItem
            onClick={() => {
              if (address) navigator.clipboard.writeText(address);
            }}
          >
            Copy
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => disconnect()}>
            Disconnect
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
