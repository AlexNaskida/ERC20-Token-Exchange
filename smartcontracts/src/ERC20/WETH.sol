// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

// WETH ERC20 Token ratio is 1:1 with real ETH
contract WETH is ERC20, Ownable {
    constructor() ERC20("Wrapped ETH", "WETH") Ownable(msg.sender) {
        _mint(msg.sender, 1_000_000 * 10 ** decimals());
    }

    function mint(address to, uint256 amount) public onlyOwner {
        _mint(to, amount);
    }

    function burn(uint256 amount) public onlyOwner {
        _burn(msg.sender, amount);
    }

    function decimals() public pure virtual override returns (uint8) {
        return 18;
    }

    function deposit() external payable {
        require(msg.value > 0, "Must send ETH to deposit");
        _mint(msg.sender, msg.value);
    }

    function withdraw(uint256 amount) external {
        require(balanceOf(msg.sender) >= amount, "Insufficient WETH balance");
        _burn(msg.sender, amount);
        payable(msg.sender).transfer(amount); // Send ETH back to the user
    }
}
