// 钱包里浏览器和服务器都要用的部分：用哪几份公开合约、一单里写什么。规矩见 README.md。
// 两边各自算出同一单，浏览器签字，服务器照着自己算的那一单送出去：对不上就通不过，谁也改不了金额和收款人。
import {
  type Address,
  encodeFunctionData,
  type Hex,
  maxUint48,
  pad,
  parseAbi,
} from "viem";
import { getUserOperationHash } from "viem/account-abstraction";

/** Polygon：Cash App 也认这条链上的 USDC */
export const CHAIN_ID = 137;
export const USDC: Address = "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359";
/** Coinbase 公开的几份合约，都检查过（github.com/coinbase/smart-wallet、spend-permissions） */
export const FACTORY: Address = "0xBA5ED110eFDBa3D005bfC882d75358ACBbB85842";
export const ALLOWANCES: Address = "0xf85210B21cC50302F477BA56686d2019dC9b67Ad";
export const ENTRY: Address = "0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789";

export const units = (cents: number) => BigInt(cents) * 10_000n;
export const cents = (amount: bigint) => Number(amount / 10_000n);

export const usdcAbi = parseAbi([
  "function balanceOf(address) view returns (uint256)",
  "function transfer(address to, uint256 value) returns (bool)",
]);
export const factoryAbi = parseAbi([
  "function getAddress(bytes[] owners, uint256 nonce) view returns (address)",
  "function createAccount(bytes[] owners, uint256 nonce) payable returns (address)",
]);
const walletAbi = parseAbi([
  "struct Call { address target; uint256 value; bytes data; }",
  "function executeBatch(Call[] calls) payable",
]);

/** 刷脸钱包的主人：脸，和管额度的合约（它只能按他签过字的额度动钱）。 */
export const faceOwners = (publicKey: Hex): Hex[] => [
  publicKey,
  pad(ALLOWANCES),
];

/** 他刷脸答应的：这台设备最多花多少 */
export type Allow = {
  account: Address;
  spender: Address;
  cents: number;
  start: number;
  salt: Hex;
};
const FIELDS = [
  { name: "account", type: "address" },
  { name: "spender", type: "address" },
  { name: "token", type: "address" },
  { name: "allowance", type: "uint160" },
  { name: "period", type: "uint48" },
  { name: "start", type: "uint48" },
  { name: "end", type: "uint48" },
  { name: "salt", type: "uint256" },
  { name: "extraData", type: "bytes" },
] as const;
const PERMISSION = {
  type: "tuple",
  name: "permission",
  components: FIELDS,
} as const;
export const allowancesAbi = [
  {
    type: "function",
    name: "approveWithSignature",
    stateMutability: "nonpayable",
    inputs: [PERMISSION, { type: "bytes", name: "signature" }],
    outputs: [{ type: "bool" }],
  },
  {
    type: "function",
    name: "spend",
    stateMutability: "nonpayable",
    inputs: [PERMISSION, { type: "uint160", name: "value" }],
    outputs: [],
  },
  {
    type: "function",
    name: "getCurrentPeriod",
    stateMutability: "view",
    inputs: [PERMISSION],
    outputs: [
      {
        type: "tuple",
        components: [
          { type: "uint48", name: "start" },
          { type: "uint48", name: "end" },
          { type: "uint160", name: "spend" },
        ],
      },
    ],
  },
] as const;

/** 一百年才重置一次，等于花完为止 */
const FOREVER = 3_153_600_000;
export const permission = (a: Allow) => ({
  account: a.account,
  spender: a.spender,
  token: USDC,
  allowance: units(a.cents),
  period: FOREVER,
  start: a.start,
  end: Number(maxUint48),
  salt: BigInt(a.salt),
  extraData: "0x" as Hex,
});
/** 刷脸时签的就是这个 */
export const allowTypedData = (a: Allow) => ({
  domain: {
    name: "Spend Permission Manager",
    version: "1",
    chainId: CHAIN_ID,
    verifyingContract: ALLOWANCES,
  },
  types: { SpendPermission: FIELDS },
  primaryType: "SpendPermission" as const,
  message: permission(a),
});

export type Payee = { to: Address; cents: number };
const send = ({ to, cents: c }: Payee) => ({
  target: USDC,
  value: 0n,
  data: encodeFunctionData({
    abi: usdcAbi,
    functionName: "transfer",
    args: [to, units(c)],
  }),
});
const batch = (calls: { target: Address; value: bigint; data: Hex }[]) =>
  encodeFunctionData({
    abi: walletAbi,
    functionName: "executeBatch",
    args: [calls],
  });

/** 从额度里拿这些钱，当场分给每个人。要么全成，要么全不成，中间不留钱。 */
export const payData = (a: Allow, payees: Payee[]) =>
  batch([
    {
      target: ALLOWANCES,
      value: 0n,
      data: encodeFunctionData({
        abi: allowancesAbi,
        functionName: "spend",
        args: [permission(a), units(payees.reduce((n, p) => n + p.cents, 0))],
      }),
    },
    ...payees.map(send),
  ]);
/** 从钱包自己手里转出去，可以一次分给好几个人 */
export const giveData = (payees: Payee[]) => batch(payees.map(send));
export const moveData = (payee: Payee) => giveData([payee]);
/**
 * 一次下载付的钱：有刷脸钱包的从额度里拿；
 * 没有手机解锁的（简易钱包，老板 2026-12-22）直接从这台浏览器的小钥匙钱包里付。
 */
export const spendData = (a: Allow | null, payees: Payee[]) =>
  a ? payData(a, payees) : giveData(payees);

/** 一单。网费写 0：由我们送出去的那个账户付，用户不用管。 */
export const operation = (sender: Address, callData: Hex, nonce: Hex) => ({
  sender,
  // 每单一个随机的号，不用先问链上轮到第几号，连着点也不会撞
  nonce: BigInt(nonce) << 64n,
  initCode: "0x" as Hex,
  callData,
  callGasLimit: 700_000n,
  verificationGasLimit: 700_000n,
  preVerificationGas: 0n,
  maxFeePerGas: 0n,
  maxPriorityFeePerGas: 0n,
  paymasterAndData: "0x" as Hex,
});
export const operationHash = (op: ReturnType<typeof operation>) =>
  getUserOperationHash({
    chainId: CHAIN_ID,
    entryPointAddress: ENTRY,
    entryPointVersion: "0.6",
    userOperation: { ...op, signature: "0x" },
  });
