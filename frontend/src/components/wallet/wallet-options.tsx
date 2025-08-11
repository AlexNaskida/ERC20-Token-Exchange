import { useConnect } from "wagmi";
import { Button } from "@/components/ui/button";

export function WalletOptions() {
  const { connectors, connect } = useConnect();

  return connectors.map((connector) => (
    <Button
      className="bg-purple-800 hover:bg-purple-900"
      key={connector.uid}
      onClick={() => connect({ connector })}
    >
      {connector.name}
    </Button>
  ));
}
