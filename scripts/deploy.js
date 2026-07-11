const hre = require("hardhat");

async function main() {
  // set unlock time to 1 hour from now
  const unlockTime = Math.floor(Date.now() / 1000) + 3600;
  
  console.log("Deploying PersonalVault...");
  console.log("Unlock time:", new Date(unlockTime * 1000).toLocaleString());

  const PersonalVault = await hre.ethers.getContractFactory("PersonalVault");
  const vault = await PersonalVault.deploy(unlockTime);

  await vault.waitForDeployment();
  
  const address = await vault.getAddress();
  console.log("PersonalVault deployed to:", address);
  console.log("Owner:", await vault.owner());
  console.log("Unlock time:", await vault.unlockTime());
  
  console.log("\nTo verify on Etherscan, run:");
  console.log(`npx hardhat verify --network sepolia ${address} ${unlockTime}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
