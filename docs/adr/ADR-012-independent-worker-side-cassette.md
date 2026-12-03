# ADR-012 — Independent worker-side cassette

## Context

The current Worker combines three independent concerns: acquiring bytes, running the Wirth–Markov automaton, and managing the shared data buffer and structural tape. The last concern already behaves as a cassette automaton and does not depend on CSV grammar.

## Decision

Extract the worker-side cassette as an independent runtime component.

The cassette manages the finite byte buffer and structural tape as one publication unit without interpreting either the bytes or coordinate semantics. It owns:

- shared-memory views and published-region boundaries;
- detection of all four data/tape capacity states;
- publication, synchronization, backpressure, and ownership transfer;
- reuse of released regions;
- cancellation and protocol termination.

Before publication, a region is producer-owned computation space. After publication, the producer must not modify it until the consumer releases it.

The Worker retains byte acquisition and computation orchestration. The parser retains recognition and structural-coordinate production. Atomics remain an internal cassette detail.

The existing Worker remains the reference implementation. A minimal experimental Worker will be built alongside it using a plain JavaScript cassette object. Replacement is allowed only after both implementations produce equivalent observable results.

## Rationale

This does not introduce a new mechanism. It exposes a mechanism already living inside the working Worker, giving memory ownership and publication one explicit boundary while keeping Source, parser, and consumer evolution independent.

## Consequences

- The cassette interface must connect parser progress to publication and return the valid working positions after any region reset.
- The worker-side extraction must not change the public `OWNED`/`BORROWED` behaviour, although materialization of `OWNED` records remains outside this component.
- Source extraction, main-side cassette work, parser refactoring, tape-format changes, and performance optimization are separate decisions.

## Status

Draft

Related issue: [#10](https://github.com/kshakirov/MarkovWirth/issues/10)
