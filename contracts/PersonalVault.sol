// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract PersonalVault {
    address public owner;
    uint256 public unlockTime;

    event Deposit(address indexed sender, uint256 amount);
    event Withdrawal(uint256 amount, uint256 timestamp);
    event LockExtended(uint256 newUnlockTime);

    error FundsLocked();
    error NotOwner();
    error InvalidUnlockTime();
    error NoFundsToWithdraw();
    error UnlockTimeMustBeInFuture();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor(uint256 _unlockTime) payable {
        if (_unlockTime <= block.timestamp) revert UnlockTimeMustBeInFuture();
        owner = msg.sender;
        unlockTime = _unlockTime;
    }

    // owner deposits eth into the vault
    function deposit() external payable onlyOwner {
        emit Deposit(msg.sender, msg.value);
    }

    // owner can withdraw all funds after unlock time
    function withdraw() external onlyOwner {
        // checks
        if (block.timestamp < unlockTime) revert FundsLocked();
        uint256 amount = address(this).balance;
        if (amount == 0) revert NoFundsToWithdraw();

        // effects (none needed here)

        // interactions
        (bool success,) = owner.call{value: amount}("");
        require(success, "Transfer failed");

        emit Withdrawal(amount, block.timestamp);
    }

    // owner can extend the lock time but not shorten it
    function extendLock(uint256 newTime) external onlyOwner {
        if (newTime <= unlockTime) revert InvalidUnlockTime();
        unlockTime = newTime;
        emit LockExtended(newTime);
    }

    // allow contract to receive eth directly (only from owner)
    receive() external payable onlyOwner {
        emit Deposit(msg.sender, msg.value);
    }
}
