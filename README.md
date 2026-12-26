# Assignment 2: Solidity Workshop Booking

Student ID: 241967  
Parameters: `n = 67`, `C = 11` (`10 + 67 mod 6`), `P = 4` (`1 + 67 mod 4`)  
Node.js: `v26.13.0` | Hardhat: `2.30.0` | Solidity: `0.8.26` (`optimizer: enabled, runs: 200`, `evmVersion: cancun`)  
Dependencies (`package.json` + `package-lock.json`): `@openzeppelin/contracts@5.3.0`, `@nomicfoundation/hardhat-toolbox@5.0.0`

## Files

- `report.pdf`: assignment report (Parts A-E, conclusion, work history, references)
- `contracts/BookingMath.sol`: internal pure `cost(quantity, price)` library
- `contracts/WorkshopBooking.sol`: baseline workshop booking contract inheriting OpenZeppelin 5.x `Ownable`
- `contracts/WorkshopBookingImmutable.sol`: D2 gas-comparison variant with `immutable unitPrice`
- `test/WorkshopBooking.test.js`: automated scenarios T1-T10 executed against both contract versions
- `scripts/deploy_and_trace.js`: local deployment and grant/book/cancel trace script
- `scripts/gas_comparison.js`: controlled deployment and `book(1)` gas comparison script
- `docs/design.md`: initial design notes and Part D prediction
- `results/`: saved outputs (`tests_intermediate.txt`, `tests_final.txt`, `coverage.txt`, `deploy_trace.txt`, `gas_comparison.txt`)
- `DEVLOG.md`: development log linked to commits
- `history.txt` and `history.bundle`: exported Git history (included in submission ZIP)

## Setup

Run commands from the `Blockchain_A2` folder.

Install pinned dependencies:

```bash
npm ci
```

Compile contracts:

```bash
npx hardhat compile
```

## Running tests, coverage, and scripts

Run the full T1-T10 test suite against both `WorkshopBooking` and `WorkshopBookingImmutable`:

```bash
npx hardhat test
```

Generate the Solidity coverage report (excludes `node_modules/@openzeppelin/contracts`):

```bash
npx hardhat coverage
```

Run the local deployment and state trace (writes `results/deploy_trace.txt`):

```bash
npx hardhat run scripts/deploy_and_trace.js
```

Run the controlled storage-vs-immutable gas comparison (writes `results/gas_comparison.txt`):

```bash
npx hardhat run scripts/gas_comparison.js
```
