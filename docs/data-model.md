# Data model

## Principles

All save-universe data is career-scoped. UUID strings are application-generated,
in-game football dates are YYYY-MM-DD, audit timestamps are UTC epoch
milliseconds, and money is stored as non-negative integers in minor units.

Every major child row carries career_id. Composite foreign keys pair it with
the referenced ID, so a valid ID from a different career is still rejected.
Partial unique indexes enforce one managed club and one current season per
career. SQLite foreign-key enforcement is enabled on every connection.

Players are persistent identities shared by squad membership, historical
appearances, transfers, and recruitment. Observed OVR, attributes, age, and
market value live in append-only snapshots. The latest observation is selected
by recorded_on, then created_at, then ID.

Snapshot dates are dates from the career save and are never inferred from the
computer clock. Outfield snapshots support pace, shooting, passing, dribbling,
defending, and physical; goalkeeper snapshots support diving, handling,
kicking, reflexes, speed, and positioning.

## Entity relationship diagram

```mermaid
erDiagram
  CAREERS ||--o{ CLUBS : owns
  CAREERS ||--o{ SEASONS : contains
  CAREERS ||--o{ COMPETITIONS : defines
  CAREERS ||--o{ FORMATIONS : defines
  CAREERS ||--o{ PLAYERS : contains

  SEASONS ||--o{ SEASON_COMPETITIONS : schedules
  COMPETITIONS ||--o{ SEASON_COMPETITIONS : participates
  SEASON_COMPETITIONS ||--o{ MATCHES : categorizes
  SEASONS ||--o{ MATCHES : contains
  CLUBS ||--o{ MATCHES : opponent
  FORMATIONS ||--o{ MATCHES : used_by

  PLAYERS ||--o{ PLAYER_POSITIONS : has
  PLAYERS ||--o{ CLUB_TENURES : has
  CLUBS ||--o{ CLUB_TENURES : membership
  SEASONS ||--o{ CLUB_TENURES : joined_in
  CLUB_TENURES ||--o{ PLAYER_CONTRACTS : governs
  PLAYERS ||--o{ PLAYER_SNAPSHOTS : observed
  SEASONS ||--o{ PLAYER_SNAPSHOTS : contains

  MATCHES ||--o{ MATCH_APPEARANCES : includes
  PLAYERS ||--o{ MATCH_APPEARANCES : records

  PLAYERS ||--o{ TRANSFERS : moves
  SEASONS ||--o{ TRANSFERS : contains
  CLUBS ||--o{ TRANSFERS : counterparty
  TRANSFERS ||--o{ TRANSFER_INSTALLMENTS : schedules

  PLAYERS ||--o| RECRUITMENT_TARGETS : board_record
  CLUBS ||--o{ RECRUITMENT_TARGETS : current_club
  TRANSFERS ||--o| RECRUITMENT_TARGETS : signed_as
```

## Tables

| Table                 | Responsibility                                                   |
| --------------------- | ---------------------------------------------------------------- |
| careers               | Display name, manager, currency, notes, archive time             |
| clubs                 | Managed, opponent, current, previous, and counterparty clubs     |
| seasons               | Label, years/dates, unique status, opening/current budget        |
| competitions          | Career-wide normalized competition definitions                   |
| season_competitions   | Season association referenced by matches                         |
| formations            | Career-wide normalized, create-capable labels                    |
| players               | Persistent player identity and archive state                     |
| player_positions      | Ordered primary and secondary position codes                     |
| club_tenures          | Managed-club membership, joining/leaving, role and status        |
| player_contracts      | Tenure-linked wage, expiry precision, and status history         |
| player_snapshots      | In-game date, OVR, position-specific attributes, age, and value  |
| matches               | Result, opponent, competition, formation, and optional team data |
| match_appearances     | Starting/substitute contribution and optional detail             |
| transfers             | Direction, type, counterparty, fee, add-ons, and source          |
| transfer_installments | Optional due date/season and paid state                          |
| recruitment_targets   | Board state and estimates linked to one player                   |

## Invariants

Database checks enforce numeric ranges and non-negative values. Composite
foreign keys reject cross-career references. Services additionally enforce
invariants that require multiple rows:

- a match has exactly eleven starters;
- a player appears at most once per match;
- attributed player goals cannot exceed team goals;
- referenced players and seasons belong to the command career;
- season rollover completes the prior current season before creating another;
- target signing reuses its player and links the new transfer;
- permanent exits and releases close the tenure;
- outgoing loans keep tenure open and change roster state;
- budget changes only through explicit synchronization.

A referenced player is archived rather than hard-deleted. Match deletion
cascades appearances only. Historical seasons remain editable for correction.
