const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

// student ID 241967 -> n = 67 -> C = 10 + (67 % 6) = 11, P = 1 + (67 % 4) = 4
const CAPACITY = 11n;
const UNIT_PRICE = 4n;

function runWorkshopBookingSuite(contractName) {
  describe(contractName, function () {
    async function deployFixture() {
      const [owner, studentA, studentB] = await ethers.getSigners();
      const Factory = await ethers.getContractFactory(contractName);
      const booking = await Factory.deploy(CAPACITY, UNIT_PRICE);
      await booking.waitForDeployment();
      return { booking, Factory, owner, studentA, studentB };
    }

    describe("T1: Constructor", function () {
      it("initializes owner, capacity, unitPrice, totalBooked, and availableSeats", async function () {
        const { booking, owner } = await loadFixture(deployFixture);

        expect(await booking.owner()).to.equal(owner.address);
        expect(await booking.capacity()).to.equal(CAPACITY);
        expect(await booking.unitPrice()).to.equal(UNIT_PRICE);
        expect(await booking.totalBooked()).to.equal(0n);
        expect(await booking.availableSeats()).to.equal(CAPACITY);
      });

      it("rejects zero capacity", async function () {
        const Factory = await ethers.getContractFactory(contractName);
        await expect(Factory.deploy(0n, UNIT_PRICE)).to.be.revertedWith(
          "Capacity must be greater than zero"
        );
      });

      it("rejects zero price", async function () {
        const Factory = await ethers.getContractFactory(contractName);
        await expect(Factory.deploy(CAPACITY, 0n)).to.be.revertedWith(
          "Price must be greater than zero"
        );
      });
    });

    describe("T2: Grant succeeds", function () {
      it("owner grants credits to student A and emits CreditsGranted", async function () {
        const { booking, studentA } = await loadFixture(deployFixture);
        const amount = 3n * UNIT_PRICE;

        await expect(booking.grantCredits(studentA.address, amount))
          .to.emit(booking, "CreditsGranted")
          .withArgs(studentA.address, amount);

        expect(await booking.credits(studentA.address)).to.equal(amount);
      });
    });

    describe("T3: Grant rejects", function () {
      it("rejects grant from a non-owner and keeps state unchanged", async function () {
        const { booking, studentA, studentB } = await loadFixture(deployFixture);

        await expect(
          booking.connect(studentA).grantCredits(studentB.address, 10n)
        )
          .to.be.revertedWithCustomError(booking, "OwnableUnauthorizedAccount")
          .withArgs(studentA.address);

        expect(await booking.credits(studentB.address)).to.equal(0n);
        expect(await booking.totalBooked()).to.equal(0n);
      });

      it("rejects grant to the zero address", async function () {
        const { booking } = await loadFixture(deployFixture);

        await expect(
          booking.grantCredits(ethers.ZeroAddress, 10n)
        ).to.be.revertedWith("Invalid student address");

        expect(await booking.credits(ethers.ZeroAddress)).to.equal(0n);
      });

      it("rejects grant of zero credits", async function () {
        const { booking, studentA } = await loadFixture(deployFixture);

        await expect(
          booking.grantCredits(studentA.address, 0n)
        ).to.be.revertedWith("Amount must be greater than zero");

        expect(await booking.credits(studentA.address)).to.equal(0n);
      });
    });

    describe("T4: First booking", function () {
      it("student A books seats, updates balances, and emits SeatsBooked", async function () {
        const { booking, studentA } = await loadFixture(deployFixture);
        const grantAmount = 3n * UNIT_PRICE;
        const qty = 2n;
        const expectedCost = qty * UNIT_PRICE;

        await booking.grantCredits(studentA.address, grantAmount);

        await expect(booking.connect(studentA).book(qty))
          .to.emit(booking, "SeatsBooked")
          .withArgs(studentA.address, qty, expectedCost);

        expect(await booking.credits(studentA.address)).to.equal(grantAmount - expectedCost);
        expect(await booking.seats(studentA.address)).to.equal(qty);
        expect(await booking.totalBooked()).to.equal(qty);
        expect(await booking.availableSeats()).to.equal(CAPACITY - qty);
      });
    });

    describe("T5: Repeat booking", function () {
      it("accumulates student A bookings without affecting student B", async function () {
        const { booking, studentA, studentB } = await loadFixture(deployFixture);
        const grantAmount = 4n * UNIT_PRICE;

        await booking.grantCredits(studentA.address, grantAmount);
        await booking.connect(studentA).book(2n);

        await expect(booking.connect(studentA).book(1n))
          .to.emit(booking, "SeatsBooked")
          .withArgs(studentA.address, 1n, UNIT_PRICE);

        expect(await booking.seats(studentA.address)).to.equal(3n);
        expect(await booking.credits(studentA.address)).to.equal(UNIT_PRICE);
        expect(await booking.totalBooked()).to.equal(3n);
        expect(await booking.availableSeats()).to.equal(CAPACITY - 3n);

        expect(await booking.credits(studentB.address)).to.equal(0n);
        expect(await booking.seats(studentB.address)).to.equal(0n);
      });
    });

    describe("T6: Zero booking", function () {
      it("rejects book(0) and keeps state unchanged", async function () {
        const { booking, studentA } = await loadFixture(deployFixture);
        const grantAmount = 3n * UNIT_PRICE;
        await booking.grantCredits(studentA.address, grantAmount);

        await expect(booking.connect(studentA).book(0n)).to.be.revertedWith(
          "Quantity must be greater than zero"
        );

        expect(await booking.credits(studentA.address)).to.equal(grantAmount);
        expect(await booking.seats(studentA.address)).to.equal(0n);
        expect(await booking.totalBooked()).to.equal(0n);
      });
    });

    describe("T7: Credit limit", function () {
      it("rejects booking when credits are insufficient despite enough capacity", async function () {
        const { booking, studentA } = await loadFixture(deployFixture);
        // 7 credits is less than 2 * 4 = 8, while capacity is 11
        const grantAmount = 2n * UNIT_PRICE - 1n;
        await booking.grantCredits(studentA.address, grantAmount);

        await expect(booking.connect(studentA).book(2n)).to.be.revertedWith(
          "Insufficient credits"
        );

        expect(await booking.credits(studentA.address)).to.equal(grantAmount);
        expect(await booking.seats(studentA.address)).to.equal(0n);
        expect(await booking.totalBooked()).to.equal(0n);
      });
    });

    describe("T8: Capacity limit", function () {
      it("rejects booking above remaining capacity even with plenty of credits", async function () {
        const { booking, studentA, studentB } = await loadFixture(deployFixture);
        const plentyCredits = (CAPACITY + 5n) * UNIT_PRICE;

        await booking.grantCredits(studentA.address, plentyCredits);
        await booking.grantCredits(studentB.address, plentyCredits);

        // student A takes 9 seats, leaving 2 seats out of 11
        await booking.connect(studentA).book(9n);
        const bCreditsBefore = await booking.credits(studentB.address);

        await expect(booking.connect(studentB).book(3n)).to.be.revertedWith(
          "Not enough remaining capacity"
        );

        expect(await booking.credits(studentB.address)).to.equal(bCreditsBefore);
        expect(await booking.seats(studentB.address)).to.equal(0n);
        expect(await booking.totalBooked()).to.equal(9n);
        expect(await booking.availableSeats()).to.equal(2n);
      });
    });

    describe("T9: Partial cancellation", function () {
      it("cancels part of student A booking, refunds credits, and emits SeatsCancelled", async function () {
        const { booking, studentA } = await loadFixture(deployFixture);
        const grantAmount = 3n * UNIT_PRICE;

        await booking.grantCredits(studentA.address, grantAmount);
        await booking.connect(studentA).book(3n);

        await expect(booking.connect(studentA).cancel(1n))
          .to.emit(booking, "SeatsCancelled")
          .withArgs(studentA.address, 1n, UNIT_PRICE);

        expect(await booking.credits(studentA.address)).to.equal(UNIT_PRICE);
        expect(await booking.seats(studentA.address)).to.equal(2n);
        expect(await booking.totalBooked()).to.equal(2n);
        expect(await booking.availableSeats()).to.equal(CAPACITY - 2n);
      });
    });

    describe("T10: Cancel rejects", function () {
      it("rejects cancel(0) and keeps state unchanged", async function () {
        const { booking, studentA } = await loadFixture(deployFixture);
        await booking.grantCredits(studentA.address, 3n * UNIT_PRICE);
        await booking.connect(studentA).book(2n);

        await expect(booking.connect(studentA).cancel(0n)).to.be.revertedWith(
          "Quantity must be greater than zero"
        );

        expect(await booking.credits(studentA.address)).to.equal(UNIT_PRICE);
        expect(await booking.seats(studentA.address)).to.equal(2n);
        expect(await booking.totalBooked()).to.equal(2n);
      });

      it("rejects cancelling more seats than booked", async function () {
        const { booking, studentA } = await loadFixture(deployFixture);
        await booking.grantCredits(studentA.address, 3n * UNIT_PRICE);
        await booking.connect(studentA).book(2n);

        await expect(booking.connect(studentA).cancel(3n)).to.be.revertedWith(
          "Not enough booked seats"
        );

        expect(await booking.credits(studentA.address)).to.equal(UNIT_PRICE);
        expect(await booking.seats(studentA.address)).to.equal(2n);
        expect(await booking.totalBooked()).to.equal(2n);
      });

      it("rejects cancellation by an account with no booking", async function () {
        const { booking, studentA, studentB } = await loadFixture(deployFixture);
        await booking.grantCredits(studentA.address, 3n * UNIT_PRICE);
        await booking.connect(studentA).book(2n);

        await expect(booking.connect(studentB).cancel(1n)).to.be.revertedWith(
          "Not enough booked seats"
        );

        expect(await booking.credits(studentB.address)).to.equal(0n);
        expect(await booking.seats(studentB.address)).to.equal(0n);
        expect(await booking.seats(studentA.address)).to.equal(2n);
        expect(await booking.totalBooked()).to.equal(2n);
      });
    });
  });
}

runWorkshopBookingSuite("WorkshopBooking");
runWorkshopBookingSuite("WorkshopBookingImmutable");
