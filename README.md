# Time-Locked Personal Vault

a personal savings vault smart contract on ethereum where you can lock your eth for a specific period. once deposited, the funds are completely inaccessible until the unlock time passes.

think of it as a digital piggy bank with a time lock - you can put money in, but you can't take it out until the timer expires.

## features

- owner can deposit eth anytime
- funds locked until a specific timestamp
- only owner can withdraw after unlock time
- owner can extend lock time (but never shorten it)
- uses custom errors for gas efficiency
- follows checks-effects-interactions pattern

## tech stack

- solidity ^0.8.20
- hardhat
- ethers.js v6
- sepolia testnet

## installation

```bash
# clone the repository
git clone https://github.com/yourusername/time-locked-personal-vault.git
cd time-locked-personal-vault

# install dependencies
npm install
```

## configuration

create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

then fill in your credentials:
- `SEPOLIA_RPC_URL`: get from [alchemy](https://www.alchemy.com/) or [infura](https://infura.io/)
- `PRIVATE_KEY`: your wallet private key (never share this!)
- `ETHERSCAN_API_KEY`: get from [etherscan](https://etherscan.io/apis)

## compile

```bash
npx hardhat compile
```

## test

run all tests:

```bash
npx hardhat test
```

run tests with gas reporting:

```bash
REPORT_GAS=true npx hardhat test
```

## deploy

### deploy to sepolia testnet

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

the script will:
1. deploy the contract with unlock time set to 1 hour from now
2. output the contract address
3. show verification command

### example deployment output

```
Deploying PersonalVault...
Unlock time: 7/12/2026, 5:06:00 AM
PersonalVault deployed to: 0x1234...5678
Owner: 0xabcd...ef00
Unlock time: 1720789560

To verify on Etherscan, run:
npx hardhat verify --network sepolia 0x1234...5678 1720789560
```

## verify contract on etherscan

after deployment, verify your contract:

```bash
npx hardhat verify --network sepolia <CONTRACT_ADDRESS> <UNLOCK_TIME>
```

example:
```bash
npx hardhat verify --network sepolia 0x1234567890123456789012345678901234567890 1720789560
```

## usage

### deposit eth

```javascript
await vault.deposit({ value: ethers.parseEther("1.0") });
```

### check unlock time

```javascript
const unlockTime = await vault.unlockTime();
console.log("Unlocks at:", new Date(unlockTime * 1000));
```

### withdraw (after unlock time)

```javascript
await vault.withdraw();
```

### extend lock time

```javascript
const newUnlockTime = Math.floor(Date.now() / 1000) + 7200; // 2 hours from now
await vault.extendLock(newUnlockTime);
```

## contract functions

### deposit()
- only owner can deposit
- emits `Deposit` event

### withdraw()
- only owner can call
- only works after unlock time
- transfers entire balance to owner
- emits `Withdrawal` event

### extendLock(uint256 newTime)
- only owner can call
- new time must be greater than current unlock time
- emits `LockExtended` event

## security features

- custom errors for gas optimization
- checks-effects-interactions pattern
- no reentrancy vulnerabilities
- proper access control with `onlyOwner` modifier
- safe eth transfer using `call`

## testing checklist

✅ deployment with future unlock time  
✅ owner initialization  
✅ successful deposits  
✅ failed early withdrawal  
✅ successful withdrawal after unlock  
✅ only owner can withdraw  
✅ only owner can extend lock  
✅ cannot shorten lock time  
✅ all events emit correctly  
✅ balance transfers correctly  

## project structure

```
time-locked-personal-vault/
├── contracts/
│   └── PersonalVault.sol
├── scripts/
│   └── deploy.js
├── test/
│   └── PersonalVault.test.js
├── hardhat.config.js
├── package.json
├── .gitignore
├── .env.example
└── README.md
```

## common issues

### "unlock time must be in the future"
make sure your unlock time is a future timestamp in seconds

### "funds locked"
you're trying to withdraw before the unlock time has passed

### "not owner"
only the contract owner can withdraw or extend the lock

## license

MIT

## resources

- [solidity docs](https://docs.soliditylang.org/)
- [hardhat docs](https://hardhat.org/docs)
- [ethers.js docs](https://docs.ethers.org/)
- [sepolia faucet](https://sepoliafaucet.com/)
