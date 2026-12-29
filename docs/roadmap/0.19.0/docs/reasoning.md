# 0.19.0 WHY

What to build is [INDEX](../INDEX.md). This file records why, and what was rejected.

## Why duplicate drop still sat in the model reply

The program already pastes asking and pending files into the clarify-generate prompt, assigns asking ids, and enforces the 0–5 ceiling. Whether a returned string is exactly a question already on disk is a string compare. A missed compare writes a second asking file for the same fact.

## Rejected: fail the job on a duplicate

A duplicate is a wasted question, not a broken vault. Dropping it keeps the job successful and still writes any new question in the same reply.

## Rejected: synonym detection

Near-duplicate wording is a judgment about what to ask. This version compares trim-equal strings only.

## Rejected: ship earlier versions inside this one

Ship still waits for the user.
