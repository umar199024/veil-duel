import { expect } from "chai";
import { ethers, fhevm } from "hardhat";

async function fixture() {
  const [, alice, bob, other] = await ethers.getSigners();
  const contract = await (await ethers.getContractFactory("VeilDuel")).deploy();
  await contract.waitForDeployment();
  const addr = await contract.getAddress();
  await contract.connect(alice).create(bob.address);
  async function encrypted(who: string, xs: number[]) {
    const input = fhevm.createEncryptedInput(addr, who);
    xs.forEach(x => input.add8(x));
    return input.encrypt();
  }
  return {contract, alice, bob, other, encrypted};
}

describe("Veil Duel", function () {
  this.timeout(60000);
  const cases = [
    {label: "weighted draw", a: [0,0,0], b:[2,1,2], winner:0},
    {label: "first player wins", a: [1,1,1], b:[0,0,0], winner:1},
    {label: "second player wins", a: [0,0,0], b:[1,1,1], winner:2},
    {label: "out-of-range move forfeits", a: [255,1,1], b:[0,0,0], winner:2},
  ];
  for(const c of cases) it(c.label, async function(){
    const {contract,alice,bob,other,encrypted}=await fixture();
    const a=await encrypted(alice.address,c.a), b=await encrypted(bob.address,c.b);
    await expect(contract.compute(1)).to.be.revertedWith("Not ready");
    await expect(contract.connect(other).lockMoves(1,a.handles,a.inputProof)).to.be.revertedWith("Not invited");
    await contract.connect(alice).lockMoves(1,a.handles,a.inputProof);
    await expect(contract.connect(alice).lockMoves(1,a.handles,a.inputProof)).to.be.revertedWith("Already locked");
    await contract.connect(bob).lockMoves(1,b.handles,b.inputProof);
    await contract.compute(1);
    const state=await contract.state(1);
    const proof=await fhevm.publicDecrypt([state.resultHandle]);
    const forged=ethers.AbiCoder.defaultAbiCoder().encode(["uint8"],[(c.winner+1)%3]);
    await expect(contract.settle(1,forged,proof.decryptionProof)).to.be.reverted;
    await contract.settle(1,proof.abiEncodedClearValues,proof.decryptionProof);
    expect((await contract.state(1)).result).to.equal(c.winner);
    await expect(contract.settle(1,proof.abiEncodedClearValues,proof.decryptionProof)).to.be.revertedWith("No unsettled result");
  });
});
