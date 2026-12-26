const fs = require("fs");
const path = require("path");
const { ethers } = require("hardhat");

const CAPACITY = 11n;
const UNIT_PRICE = 4n;
const RESULTS_FILE = path.join("results", "deploy_trace.txt");

const lines = [];

function log(text = "") {
  console.log(text);
  lines.push(text);
}

async function logState(booking, studentA, label) {
  const cred = await booking.credits(studentA.address);
  const booked = await booking.seats(studentA.address);
  const total = await booking.totalBooked();
  const avail = await booking.availableSeats();

  log(`  State after ${label}:`);
  log(`    credits[A]: ${cred}`);
  log(`    seats[A]: ${booked}`);
  log(`    totalBooked: ${total}`);
  log(`    availableSeats: ${avail}`);
}

function findEvent(receipt, iface, eventName) {
  for (const rawLog of receipt.logs) {
    try {
      const parsed = iface.parseLog(rawLog);
      if (parsed && parsed.name === eventName) {
        return parsed;
      }
    } catch (_) {
      // skip logs that do not match this ABI
    }
  }
  return null;
}

async function main() {
  const network = await ethers.provider.getNetwork();
  const [owner, studentA] = await ethers.getSigners();

  log("Part D1 - Local deployment and interaction trace");
  log("Student ID: 241967 (n = 67, C = 11, P = 4)");
  log(`Chain ID: ${network.chainId}`);
  log(`Owner address: ${owner.address}`);
  log(`Student A address: ${studentA.address}`);
  log();

  const Factory = await ethers.getContractFactory("WorkshopBooking");
  const booking = await Factory.deploy(CAPACITY, UNIT_PRICE);
  const deployTx = booking.deploymentTransaction();
  const deployReceipt = await deployTx.wait();
  const deployedAddress = await booking.getAddress();

  log("Deployment:");
  log(`  Contract: WorkshopBooking`);
  log(`  Address: ${deployedAddress}`);
  log(`  Owner: ${await booking.owner()}`);
  log(`  Constructor args: C = ${CAPACITY}, P = ${UNIT_PRICE}`);
  log(`  Tx hash: ${deployReceipt.hash}`);
  log(`  Gas used: ${deployReceipt.gasUsed}`);
  await logState(booking, studentA, "deploy");
  log();

  // 1. owner grants student A 3 * P = 12 credits
  const grantAmount = 3n * UNIT_PRICE;
  const grantTx = await booking.connect(owner).grantCredits(studentA.address, grantAmount);
  const grantReceipt = await grantTx.wait();
  const grantEvent = findEvent(grantReceipt, booking.interface, "CreditsGranted");

  log(`Step 1: grantCredits(studentA, ${grantAmount})`);
  log(`  Tx hash: ${grantReceipt.hash}`);
  log(`  Gas used: ${grantReceipt.gasUsed}`);
  log(`  Event: CreditsGranted(student=${grantEvent.args.student}, amount=${grantEvent.args.amount})`);
  await logState(booking, studentA, "grantCredits");
  log();

  // 2. student A books 2 seats
  const bookTx = await booking.connect(studentA).book(2n);
  const bookReceipt = await bookTx.wait();
  const bookEvent = findEvent(bookReceipt, booking.interface, "SeatsBooked");

  log("Step 2: book(2) by studentA");
  log(`  Tx hash: ${bookReceipt.hash}`);
  log(`  Gas used: ${bookReceipt.gasUsed}`);
  log(`  Event: SeatsBooked(student=${bookEvent.args.student}, quantity=${bookEvent.args.quantity}, totalCost=${bookEvent.args.totalCost})`);
  await logState(booking, studentA, "book(2)");
  log();

  // 3. student A cancels 1 seat
  const cancelTx = await booking.connect(studentA).cancel(1n);
  const cancelReceipt = await cancelTx.wait();
  const cancelEvent = findEvent(cancelReceipt, booking.interface, "SeatsCancelled");

  log("Step 3: cancel(1) by studentA");
  log(`  Tx hash: ${cancelReceipt.hash}`);
  log(`  Gas used: ${cancelReceipt.gasUsed}`);
  log(`  Event: SeatsCancelled(student=${cancelEvent.args.student}, quantity=${cancelEvent.args.quantity}, refund=${cancelEvent.args.refund})`);
  await logState(booking, studentA, "cancel(1)");

  fs.mkdirSync("results", { recursive: true });
  fs.writeFileSync(RESULTS_FILE, lines.join("\n") + "\n", "utf-8");
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
