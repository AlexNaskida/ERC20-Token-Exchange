import { http, createConfig } from "wagmi";
import { mainnet, sepolia, optimism } from "wagmi/chains";
import { injected, metaMask, safe } from "wagmi/connectors";
import { defineChain } from "viem";

// const projectId = import.meta.env.WAGMI_WALLET_PROJECT_ID!;

const localhostChain = defineChain({
  id: 31337,
  name: "Anvil Testnet",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: {
    default: { http: ["http://127.0.0.1:8545"] },
    public: { http: ["http://127.0.0.1:8545"] },
  },
});

export const config = createConfig({
  chains: [localhostChain, mainnet, sepolia, optimism],
  connectors: [injected(), metaMask(), safe()],
  transports: {
    [localhostChain.id]: http(),
    [mainnet.id]: http(),
    [sepolia.id]: http(),
    [optimism.id]: http(),
  },
});
