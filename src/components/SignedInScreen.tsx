"use client";

import { useEvmAddress, useIsSignedIn } from "@coinbase/cdp-hooks";
import { useCallback, useEffect, useMemo, useState, lazy, Suspense } from "react";
import {
  createPublicClient,
  http,
  formatEther,
  type PublicClient,
  type Transport,
  type Address,
} from "viem";
import { baseSepolia, base } from "viem/chains";

import FundWallet from "@/components/FundWallet";
import Header from "@/components/Header";
import UserBalance from "@/components/UserBalance";
  
const EVMTransactionComponent = lazy(() => import("@/components/EOATransaction"));

/**
 * Create a viem client to access user's balance on the Base network
 */
const client = createPublicClient({
  chain: base,
  transport: http(),
});

/**
 * Create a viem client to access user's balance on the Base Sepolia network
 */
const sepoliaClient = createPublicClient({
  chain: baseSepolia,
  transport: http(),
});

const useEvmBalance = (
  address: Address | null,
  client: PublicClient<Transport, typeof base | typeof baseSepolia, undefined, undefined>,
  poll = false,
) => {
  const [balance, setBalance] = useState<bigint | undefined>(undefined);

  const formattedBalance = useMemo(() => {
    if (balance === undefined) return undefined;
    return formatEther(balance);
  }, [balance]);

  const getBalance = useCallback(async () => {
    if (!address) return;
    const balance = await client.getBalance({ address });
    setBalance(balance);
  }, [address, client]);

  useEffect(() => {
    if (!poll) {
      return;
    }
    getBalance();
    const interval = setInterval(getBalance, 500);
    return () => clearInterval(interval);
  }, [getBalance, poll]);

  return { balance, formattedBalance, getBalance };
};

/**
 * The Signed In screen with onramp support for EVM
 */
export default function SignedInScreen() {
  const { isSignedIn } = useIsSignedIn();
  const { evmAddress } = useEvmAddress();

  const { formattedBalance, getBalance } = useEvmBalance(evmAddress, client, true);
  const { formattedBalance: formattedBalanceSepolia, getBalance: getBalanceSepolia } =
    useEvmBalance(evmAddress, sepoliaClient, true);

  return (
    <>
      <Header />
      <main className="main flex-col-container flex-grow">
        {evmAddress && (
          <>
            <p className="page-heading">Fund your EVM wallet on Base</p>
            <div className="main-inner flex-col-container">
              <div className="card card--user-balance">
                <UserBalance balance={formattedBalance} />
              </div>
              <div className="card card--transaction">
                {isSignedIn && (
                  <FundWallet
                    onSuccess={getBalance}
                    network="base"
                    cryptoCurrency="eth"
                    destinationAddress={evmAddress}
                  />
                )}
              </div>
            </div>
            <hr className="page-divider" />
            <p className="page-heading">Send an EVM transaction on Base Sepolia</p>
            <div className="main-inner flex-col-container">
              <div className="card card--user-balance">
                <UserBalance
                  balance={formattedBalanceSepolia}
                  faucetName="Base Sepolia Faucet"
                  faucetUrl="https://portal.cdp.coinbase.com/products/faucet"
                />
              </div>
              <div className="card card--transaction">
                {isSignedIn && (
                  <Suspense fallback={<div>Loading transaction component...</div>}>
                    <EVMTransactionComponent
                      balance={formattedBalanceSepolia}
                      onSuccess={getBalanceSepolia}
                    />
                  </Suspense>
                )}
              </div>
            </div>
          </>
        )}

      </main>
    </>
  );
}
