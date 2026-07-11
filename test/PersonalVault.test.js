const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("PersonalVault", function () {
  let vault;
  let owner;
  let addr1;
  let unlockTime;

  beforeEach(async function () {
    [owner, addr1] = await ethers.getSigners();
    
    // set unlock time to 1 hour from now
    unlockTime = (await time.latest()) + 3600;
    
    const PersonalVault = await ethers.getContractFactory("PersonalVault");
    vault = await PersonalVault.deploy(unlockTime);
  });

  describe("Deployment", function () {
    it("should set the right owner", async function () {
      expect(await vault.owner()).to.equal(owner.address);
    });

    it("should set the correct unlock time", async function () {
      expect(await vault.unlockTime()).to.equal(unlockTime);
    });

    it("should revert if unlock time is in the past", async function () {
      const PersonalVault = await ethers.getContractFactory("PersonalVault");
      const pastTime = (await time.latest()) - 100;
      
      await expect(
        PersonalVault.deploy(pastTime)
      ).to.be.revertedWithCustomError(
        await ethers.getContractFactory("PersonalVault"),
        "UnlockTimeMustBeInFuture"
      );
    });
  });

  describe("Deposits", function () {
    it("should accept deposits and emit event", async function () {
      const depositAmount = ethers.parseEther("1.0");
      
      await expect(vault.deposit({ value: depositAmount }))
        .to.emit(vault, "Deposit")
        .withArgs(owner.address, depositAmount);
      
      expect(await ethers.provider.getBalance(vault.target)).to.equal(depositAmount);
    });

    it("should revert if non-owner tries to deposit", async function () {
      const depositAmount = ethers.parseEther("1.0");
      
      await expect(
        vault.connect(addr1).deposit({ value: depositAmount })
      ).to.be.revertedWithCustomError(vault, "NotOwner");
    });

    it("should accept deposits via receive function", async function () {
      const depositAmount = ethers.parseEther("0.5");
      
      await expect(
        owner.sendTransaction({ to: vault.target, value: depositAmount })
      ).to.emit(vault, "Deposit")
        .withArgs(owner.address, depositAmount);
    });

    it("should revert if non-owner sends eth directly", async function () {
      const depositAmount = ethers.parseEther("0.5");
      
      await expect(
        addr1.sendTransaction({ to: vault.target, value: depositAmount })
      ).to.be.revertedWithCustomError(vault, "NotOwner");
    });

    it("should accept multiple deposits", async function () {
      await vault.deposit({ value: ethers.parseEther("1.0") });
      await vault.deposit({ value: ethers.parseEther("2.0") });
      
      expect(await ethers.provider.getBalance(vault.target)).to.equal(
        ethers.parseEther("3.0")
      );
    });
  });

  describe("Withdrawals", function () {
    beforeEach(async function () {
      // deposit some funds
      await vault.deposit({ value: ethers.parseEther("1.0") });
    });

    it("should revert if called before unlock time", async function () {
      await expect(vault.withdraw()).to.be.revertedWithCustomError(
        vault,
        "FundsLocked"
      );
    });

    it("should revert if not called by owner", async function () {
      await time.increaseTo(unlockTime);
      
      await expect(
        vault.connect(addr1).withdraw()
      ).to.be.revertedWithCustomError(vault, "NotOwner");
    });

    it("should allow owner to withdraw after unlock time", async function () {
      await time.increaseTo(unlockTime);
      
      const balanceBefore = await ethers.provider.getBalance(owner.address);
      const vaultBalance = await ethers.provider.getBalance(vault.target);
      
      const tx = await vault.withdraw();
      const receipt = await tx.wait();
      const gasUsed = receipt.gasUsed * receipt.gasPrice;
      
      const balanceAfter = await ethers.provider.getBalance(owner.address);
      
      expect(balanceAfter).to.equal(balanceBefore + vaultBalance - gasUsed);
    });

    it("should emit Withdrawal event", async function () {
      await time.increaseTo(unlockTime);
      const amount = await ethers.provider.getBalance(vault.target);
      
      const tx = await vault.withdraw();
      const receipt = await tx.wait();
      const block = await ethers.provider.getBlock(receipt.blockNumber);
      
      expect(tx).to.emit(vault, "Withdrawal").withArgs(amount, block.timestamp);
    });

    it("should revert if contract has no balance", async function () {
      await time.increaseTo(unlockTime);
      await vault.withdraw();
      
      await expect(vault.withdraw()).to.be.revertedWithCustomError(
        vault,
        "NoFundsToWithdraw"
      );
    });

    it("should transfer entire balance", async function () {
      await vault.deposit({ value: ethers.parseEther("2.0") });
      await time.increaseTo(unlockTime);
      
      await vault.withdraw();
      
      expect(await ethers.provider.getBalance(vault.target)).to.equal(0);
    });
  });

  describe("Extend Lock", function () {
    it("should allow owner to extend lock time", async function () {
      const newUnlockTime = unlockTime + 7200; // 2 hours later
      
      await expect(vault.extendLock(newUnlockTime))
        .to.emit(vault, "LockExtended")
        .withArgs(newUnlockTime);
      
      expect(await vault.unlockTime()).to.equal(newUnlockTime);
    });

    it("should revert if not called by owner", async function () {
      const newUnlockTime = unlockTime + 3600;
      
      await expect(
        vault.connect(addr1).extendLock(newUnlockTime)
      ).to.be.revertedWithCustomError(vault, "NotOwner");
    });

    it("should revert if trying to shorten lock time", async function () {
      const shorterTime = unlockTime - 1800;
      
      await expect(
        vault.extendLock(shorterTime)
      ).to.be.revertedWithCustomError(vault, "InvalidUnlockTime");
    });

    it("should revert if new time equals current time", async function () {
      await expect(
        vault.extendLock(unlockTime)
      ).to.be.revertedWithCustomError(vault, "InvalidUnlockTime");
    });

    it("should allow extending multiple times", async function () {
      const firstExtension = unlockTime + 3600;
      const secondExtension = firstExtension + 3600;
      
      await vault.extendLock(firstExtension);
      await vault.extendLock(secondExtension);
      
      expect(await vault.unlockTime()).to.equal(secondExtension);
    });
  });

  describe("Balance Checks", function () {
    it("should correctly track balance after deposits", async function () {
      await vault.deposit({ value: ethers.parseEther("5.0") });
      
      expect(await ethers.provider.getBalance(vault.target)).to.equal(
        ethers.parseEther("5.0")
      );
    });

    it("should have zero balance after withdrawal", async function () {
      await vault.deposit({ value: ethers.parseEther("1.0") });
      await time.increaseTo(unlockTime);
      await vault.withdraw();
      
      expect(await ethers.provider.getBalance(vault.target)).to.equal(0);
    });
  });
});
