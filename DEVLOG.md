# Development Log

Student ID: 241967 (`n = 67`, `C = 11`, `P = 4`)

## Commit History

| Date | Commit | Summary | Why |
| --- | --- | --- | --- |
| 2026-12-26 | `cf60292` | Initial Hardhat setup and WorkshopBooking design notes | Pinned Hardhat 2.30.0, Solidity 0.8.26, and OpenZeppelin 5.3.0; recorded `n/C/P` and Part D prediction in `docs/design.md`. |
| 2026-12-26 | `a3a4518` | Implement BookingMath library and WorkshopBooking contract | Separated `BookingMath.sol` and `WorkshopBooking.sol`, initialized `Ownable(msg.sender)`, added `positiveQuantity` modifier and events, verified clean compilation. |
| 2026-12-26 | `9ea3473` | Add T1-T10 test suite and record baseline coverage | Automated all 10 scenarios (16 checks) with fresh fixtures, event/revert assertions, and saved intermediate output (`results/tests_intermediate.txt`) and 100% coverage (`results/coverage.txt`). |
| 2026-12-26 | `8a80a86` | Add local deployment trace, immutable variant, and gas comparison | Added `WorkshopBookingImmutable.sol`, reused the exact T1-T10 suite for both contracts (32 passing), and added `deploy_and_trace.js` and `gas_comparison.js`. |
| 2026-12-26 | final commit | Add README, development log, and final report | Documented setup/run commands, development decisions, and compiled `report.pdf`. |

## Key Design Decision

While adding `WorkshopBookingImmutable.sol` for Part D2, I had two options for testing both contract versions: duplicate the test file or parameterize the suite. I wrapped the T1-T10 scenarios in `runWorkshopBookingSuite(contractName)` inside `test/WorkshopBooking.test.js` and called it once for `"WorkshopBooking"` and once for `"WorkshopBookingImmutable"`. That way both versions run the exact same 16 assertions (32 total) without risking drift between two copied test files, and `solidity-coverage` automatically reported 100% statement, branch, function, and line coverage across all three source files (`BookingMath.sol`, `WorkshopBooking.sol`, `WorkshopBookingImmutable.sol`).
