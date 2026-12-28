# Development Log

Student ID: 241967 (`n = 67`, `C = 11`, `P = 4`)

## Commit History

| Date | Commit | Summary | Why |
| --- | --- | --- | --- |
| 2026-12-26 | `cf60292` | Initial Hardhat setup and WorkshopBooking design notes | Pinned Hardhat 2.30.0, Solidity 0.8.26, and OpenZeppelin 5.3.0; recorded `n/C/P` and Part D prediction in `docs/design.md`. |
| 2026-12-26 | `a3a4518` | Implement BookingMath library and WorkshopBooking contract | Separated `BookingMath.sol` and `WorkshopBooking.sol`, initialized `Ownable(msg.sender)`, added `positiveQuantity` modifier and events, verified clean compilation. |
| 2026-12-26 | `9ea3473` | Add T1-T10 test suite and record baseline coverage | Automated all 10 scenarios (16 checks) with fresh fixtures, event/revert assertions, and saved intermediate output (`results/tests_intermediate.txt`) and 100% coverage (`results/coverage.txt`). |
| 2026-12-26 | `8a80a86` | Add local deployment trace, immutable variant, and gas comparison | Added `WorkshopBookingImmutable.sol`, reused the exact T1-T10 suite for both contracts (32 passing), and added `deploy_and_trace.js` and `gas_comparison.js`. |
| 2026-12-26 | `253da03` | Add README, development log, and final report | Documented setup/run commands, development decisions, and compiled `report.pdf`. |
| 2026-12-29 | `HEAD` | Update report with real terminal screenshots and DEVLOG diff | Replaced text-block outputs in `report.pdf` with real Terminal screenshots, tightened explanations, and added the `8a80a86` test refactor diff. |

## Key Design Decision

While preparing the tests for `WorkshopBooking` and then adding `WorkshopBookingImmutable.sol` for Part D2, I had two options: copy-paste the whole test file for the second contract, or wrap the T1-T10 scenarios in a helper function `runWorkshopBookingSuite(contractName)` inside `test/WorkshopBooking.test.js`. Choosing the helper meant adding the immutable contract to the full suite took a single line in commit `8a80a86`, guaranteeing both contracts run the exact same 16 assertions (32 total) without copy-paste drift:

```diff
diff --git a/test/WorkshopBooking.test.js b/test/WorkshopBooking.test.js
index 032b6c9..b1081dd 100644
--- a/test/WorkshopBooking.test.js
+++ b/test/WorkshopBooking.test.js
@@ -255,3 +255,4 @@ function runWorkshopBookingSuite(contractName) {
 }
 
 runWorkshopBookingSuite("WorkshopBooking");
+runWorkshopBookingSuite("WorkshopBookingImmutable");
```

With both variants tested by the same suite, `solidity-coverage` automatically covered all three source files (`BookingMath.sol`, `WorkshopBooking.sol`, and `WorkshopBookingImmutable.sol`) at 100%.
