// 给钱包测试用的假链：先另开一条空的本机链（npx hardhat@2 node，chainId 137、enableRip7212），
// 再跑这个，把 Polygon 上那几份公开合约的代码抄进去，并造两个只在假链上用的账户。
// 只读 Polygon，不花钱，不碰真账户。打印出来的几行放进环境变量。
import { createPublicClient, http, keccak256, parseAbi, toHex } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { polygon } from "viem/chains";

const LOCAL = "http://127.0.0.1:8545";
const real = createPublicClient({
  chain: polygon,
  transport: http("https://polygon-bor-rpc.publicnode.com"),
});
const local = async (method, params) => {
  const res = await fetch(LOCAL, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const { error } = await res.json();
  if (error) {
    throw new Error(`${method}: ${error.message}`);
  }
};
const FACTORY = "0xBA5ED110eFDBa3D005bfC882d75358ACBbB85842";
const USDC = "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359";
const slot = keccak256(toHex("org.zeppelinos.proxy.implementation"));
const usdcCode = await real.getStorageAt({ address: USDC, slot });
const wallet = await real.readContract({
  address: FACTORY,
  abi: parseAbi(["function implementation() view returns (address)"]),
  functionName: "implementation",
});
for (const address of [
  FACTORY,
  wallet,
  "0xf85210B21cC50302F477BA56686d2019dC9b67Ad", // 额度
  "0xcfCE48B757601F3f351CB6f434CB0517aEEE293D", // 额度合约验签字用的
  "0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789", // EntryPoint v0.6
  "0x7fc98430eAEdbb6070B35B39D798725049088348", // EntryPoint 建钱包用的
  USDC,
  `0x${usdcCode.slice(26)}`,
]) {
  await local("hardhat_setCode", [address, await real.getCode({ address })]);
}
await local("hardhat_setStorageAt", [USDC, slot, usdcCode]);
const relay = generatePrivateKey();

await local("hardhat_setBalance", [
  privateKeyToAccount(relay).address,
  toHex(10n ** 20n),
]);
console.log(`STREAM_POLYGON_RPC=${LOCAL}
STREAM_RELAY_KEY=${relay}
STREAM_COMPANY_WALLET=${privateKeyToAccount(generatePrivateKey()).address}`);
