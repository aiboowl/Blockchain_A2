# WorkshopBooking Design Notes

Student ID: 241967
Parameters:
- n = 67 (last two digits of 241967)
- C = 10 + (67 mod 6) = 10 + 1 = 11 (workshop capacity)
- P = 1 + (67 mod 4) = 1 + 3 = 4 (price per seat in practice credits)

## Actors and Roles
- Owner (deployer EOA): grants practice credits via `grantCredits(student, amount)` (protected by OpenZeppelin `Ownable.onlyOwner`).
- Student A / Student B (EOAs): book seats for themselves via `book(quantity)` and cancel their own seats via `cancel(quantity)`.
- Anyone: reads public state variables and calls `availableSeats()` (view).

## State Variables
- `capacity` (`uint256`, public): maximum seats (`11`), set once in constructor, no setter.
- `unitPrice` (`uint256`, public): credits required per seat (`4`), set once in constructor, no setter (changed to `immutable` in D2 variant).
- `totalBooked` (`uint256`, public): sum of all currently booked seats, starts at `0`, updated by `book` and `cancel`.
- `credits` (`mapping(address => uint256)`, public): unspent credit balance per address, updated by `grantCredits`, `book`, and `cancel`.
- `seats` (`mapping(address => uint256)`, public): booked seat count per address, updated by `book` and `cancel`.

## Predicted Part D Trace (C = 11, P = 4)
1. Deploy `WorkshopBooking(11, 4)`:
   - credits[A] = 0, seats[A] = 0, totalBooked = 0, availableSeats = 11
2. Owner calls `grantCredits(A, 12)` (3 * P = 12):
   - credits[A] = 12, seats[A] = 0, totalBooked = 0, availableSeats = 11
   - Event: CreditsGranted(A, 12)
3. Student A calls `book(2)` (cost = 2 * 4 = 8):
   - credits[A] = 4, seats[A] = 2, totalBooked = 2, availableSeats = 9
   - Event: SeatsBooked(A, 2, 8)
4. Student A calls `cancel(1)` (refund = 1 * 4 = 4):
   - credits[A] = 8, seats[A] = 1, totalBooked = 1, availableSeats = 10
   - Event: SeatsCancelled(A, 1, 4)
