# Orvyn access history

This standalone Node.js and SQLite study tests a storage design for the [Orvyn browser prototype](https://github.com/Harsh02709/Orvyn). The original React demo keeps events and ledger entries in memory. It has no connection to this database. No server or persistent user tracking runs on the portfolio.

## A retry after a lost response

Suppose an event was written successfully but a client lost the response. Retrying the request with the same key should return the first sequence number. The unique key includes document and recipient copy so another recipient can reuse the same request identifier independently. Reusing a key for another action fails.

The database enforces a registered document and copy pair. The client cannot supply a timestamp or sequence. A descending index serves bounded history queries for each copy. The last sequence on a page becomes the exclusive cursor for the next page. New inserts do not shift later pages.

## Reproduce

Use Node.js 22.13+ or 24. From the repository root run `node --test tests/journal.test.js`. Node.js 22.12 needs the `--experimental-sqlite` flag. Tests use synthetic identifiers and temporary databases.

[Storage implementation](audit.mjs) · [Integration tests](../../tests/journal.test.js)

## Limits

This measures correctness under sequential retries and a reopen. It gives no throughput or concurrent-writer guarantee. The storage interface assumes a trusted caller. Authentication, authorization, retention, an HTTP API and deployment remain outside the study. The database is writable by its owner and is unsuitable as proof of tamper resistance.
