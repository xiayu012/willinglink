// 给钱包测试用的假链：先另开一条空的本机链（npx hardhat@2 node，chainId 137、enableRip7212），
// 再跑这个，把 Polygon 上那几份公开合约的代码抄进去，并造两个只在假链上用的账户。
// 只读 Polygon，不花钱，不碰真账户。打印出来的几行放进环境变量。
// 它会一直开着，假装是垫网费的 Pimlico（8546 端口），测完关掉。
import { createServer } from "node:http";
import {
  createPublicClient,
  createWalletClient,
  http,
  keccak256,
  parseAbi,
  parseEventLogs,
  toHex,
} from "viem";
import {
  entryPoint07Abi,
  toPackedUserOperation,
} from "viem/account-abstraction";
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
const SENDERS = "0x91E60e0613810449d098b0b5Ec8b51A0FE8c8985";
const sender = await real.readContract({
  address: SENDERS,
  abi: parseAbi(["function accountImplementation() view returns (address)"]),
  functionName: "accountImplementation",
});
for (const address of [
  SENDERS,
  sender,
  "0x0000000071727De22E5E9d8BAf0edAc6f37da032", // EntryPoint v0.7
  "0xEFC2c1444eBCC4Db75e7613d20C6a62fF67A167C", // 它建账户用的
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

// ---- 假的 Pimlico：不收费，用一个有假 POL 的账户把单子送上去 ----
const ENTRY = "0x0000000071727De22E5E9d8BAf0edAc6f37da032";
const payer = privateKeyToAccount(generatePrivateKey());
await local("hardhat_setBalance", [payer.address, toHex(10n ** 21n)]);
const chain = createPublicClient({ chain: polygon, transport: http(LOCAL) });
const send = createWalletClient({
  account: payer,
  chain: polygon,
  transport: http(LOCAL),
});
const done = new Map();
let line = Promise.resolve();
const big = (op) =>
  Object.fromEntries(
    Object.entries(op).map(([k, v]) => [
      k,
      /nonce|Gas/.test(k) && typeof v === "string" ? BigInt(v) : v,
    ])
  );
// 测“送到了、回话丢了”：下一单照送，但假装没有回音
let mute = false;
const does = {
  test_mute: () => {
    mute = true;
    return true;
  },
  pimlico_getUserOperationGasPrice: () => ({
    fast: { maxFeePerGas: "0x0", maxPriorityFeePerGas: "0x0" },
  }),
  pm_sponsorUserOperation: () => ({
    callGasLimit: toHex(2_500_000),
    verificationGasLimit: toHex(900_000),
    preVerificationGas: "0x0",
  }),
  eth_sendUserOperation: ([op]) => {
    // 一张一张送，免得同一个付款账户的号码撞上
    const sent = line.then(async () => {
      const tx = await send.writeContract({
        address: ENTRY,
        abi: entryPoint07Abi,
        functionName: "handleOps",
        args: [[toPackedUserOperation(big(op))], payer.address],
        gas: 6_000_000n,
      });
      const receipt = await chain.waitForTransactionReceipt({ hash: tx });
      // 里面那笔付款也会留一条同名的记录，只认外面这层的
      const event = parseEventLogs({
        abi: entryPoint07Abi,
        eventName: "UserOperationEvent",
        logs: receipt.logs,
      }).find((e) => e.address.toLowerCase() === ENTRY.toLowerCase());
      if (!event) {
        throw new Error("operation refused");
      }
      done.set(event.args.userOpHash, {
        success: event.args.success,
        logs: JSON.parse(
          JSON.stringify(receipt.logs, (_, v) =>
            typeof v === "bigint" ? toHex(v) : v
          )
        ),
      });
      if (mute) {
        mute = false;
        throw new Error("no reply");
      }
      return event.args.userOpHash;
    });
    line = sent.catch(() => undefined);
    return sent;
  },
  eth_getUserOperationReceipt: ([hash]) => done.get(hash) ?? null,
};
createServer(async (request, response) => {
  let text = "";
  for await (const part of request) {
    text += part;
  }
  const { id, method, params } = JSON.parse(text);
  const reply = await Promise.resolve()
    .then(() => does[method](params))
    .then(
      (result) => ({ result }),
      (error) => ({ error: { message: String(error.message).slice(0, 300) } })
    );
  response.setHeader("content-type", "application/json");
  response.end(JSON.stringify({ jsonrpc: "2.0", id, ...reply }));
}).listen(8546, "127.0.0.1", () =>
  console.log(`STREAM_POLYGON_RPC=${LOCAL}
STREAM_BUNDLER=http://127.0.0.1:8546
STREAM_RELAY_KEY=${relay}
STREAM_COMPANY_WALLET=${privateKeyToAccount(generatePrivateKey()).address}`)
);
