const fs = require("fs");
const path = require("path");
const { ethers } = require("hardhat");

const CAPACITY = 11n;
const UNIT_PRICE = 4n;
const GRANT_AMOUNT = 3n * UNIT_PRICE;
const RESULTS_FILE = path.join("results", "gas_comparison.txt");

const lines = [];

function log(text = "") {
  console.log(text);
  lines.push(text);
}

async function measureVersion(contractName, owner, studentA) {
  const Factory = await ethers.getContractFactory(contractName);
  const contract = await Factory.deploy(CAPACITY, UNIT_PRICE);
  const deployReceipt = await contract.deploymentTransaction().wait();

  const grantTx = await contract.connect(owner).grantCredits(studentA.address, GRANT_AMOUNT);
  await grantTx.wait();

  const bookTx = await contract.connect(studentA).book(1n);
  const bookReceipt = await bookTx.wait();

  return {
    name: contractName,
    address: await contract.getAddress(),
    deployGas: Number(deployReceipt.gasUsed),
    bookGas: Number(bookReceipt.gasUsed),
    deployTxHash: deployReceipt.hash,
    bookTxHash: bookReceipt.hash,
  };
}

async function main() {
  const [owner, studentA] = await ethers.getSigners();

  const base = await measureVersion("WorkshopBooking", owner, studentA);
  const imm = await measureVersion("WorkshopBookingImmutable", owner, studentA);

  const deployDiff = imm.deployGas - base.deployGas;
  const deployPct = ((deployDiff / base.deployGas) * 100).toFixed(2);

  const bookDiff = imm.bookGas - base.bookGas;
  const bookPct = ((bookDiff / base.bookGas) * 100).toFixed(2);

  log("Part D2 - Controlled gas comparison (storage vs immutable unitPrice)");
  log("Conditions: solc 0.8.26, optimizer enabled (200 runs), evmVersion cancun, C = 11, P = 4");
  log(`Setup per version: fresh deploy, grantCredits(A, ${GRANT_AMOUNT}), then first book(1) by A`);
  log();

  log("Baseline (WorkshopBooking, unitPrice in storage):");
  log(`  Address: ${base.address}`);
  log(`  Deployment gasUsed: ${base.deployGas} (tx: ${base.deployTxHash})`);
  log(`  book(1) gasUsed: ${base.bookGas} (tx: ${base.bookTxHash})`);
  log();

  log("Immutable (WorkshopBookingImmutable, unitPrice immutable):");
  log(`  Address: ${imm.address}`);
  log(`  Deployment gasUsed: ${imm.deployGas} (tx: ${imm.deployTxHash})`);
  log(`  book(1) gasUsed: ${imm.bookGas} (tx: ${imm.bookTxHash})`);
  log();

  log("Difference (immutable - baseline):");
  log(`  Deployment gas change: ${deployDiff} gas (${deployPct}%)`);
  log(`  book(1) gas change: ${bookDiff} gas (${bookPct}%)`);

  fs.mkdirSync("results", { recursive: true });
  fs.writeFileSync(RESULTS_FILE, lines.join("\n") + "\n", "utf-8");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
