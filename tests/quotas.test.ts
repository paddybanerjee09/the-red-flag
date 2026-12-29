import assert from "node:assert/strict";
import test from "node:test";
import { Quotas, type Actor } from "../lib/photo/quotas.ts";

const minute = 60_000;
const hour = 60 * minute;
const MiB = 1024 * 1024;
const batch = 40 * MiB;
const actor = (session: number, network = 1): Actor => ({ session: "s" + session, network: "n" + network });

test("private preflight and full 60 MiB uploads can accompany every permitted start", () => {
  const q = new Quotas(true);
  const who = actor(1);
  for (let i = 0; i < 100; i++) {
    const at = Math.floor(i / 25) * 30 * minute;
    q.sweep(at);
    assert.equal(q.small(who, at), 0);
    assert.equal(q.small(who, at), 0);
    assert.equal(q.beginUpload(who, at, String(i), 60 * MiB), 0);
    q.finishUpload(String(i), 60 * MiB);
    start(q, who, at);
  }
  assert.equal(q.wait(who, 24 * hour - 1), 1);
  assert.equal(q.wait(who, 24 * hour), 0);
});

function start(quotas: Quotas, who: Actor, now: number) {
  assert.equal(quotas.wait(who, now), 0);
  quotas.start(who, now);
}

test("preflight and eligibility share rolling session and network counts, with no charge for denials", () => {
  const q = new Quotas();
  for (let i = 0; i < 10; i++) {
    for (let session = 0; session < 6; session++) {
      assert.equal(q.small(actor(session), i * 1000), 0);
      if (i === 9) assert.equal(q.small(actor(session), i * 1000), 591);
    }
  }
  assert.equal(q.small(actor(6), 9_001), 591);
  assert.equal(q.small(actor(0, 2), 10 * minute - 1), 1);
  assert.equal(q.small(actor(6), 10 * minute - 1), 1);
  // None of the denials consumed this session's allowance on a different network.
  for (let i = 0; i < 10; i++) assert.equal(q.small(actor(6, 2), 10 * minute - 1), 0);
  q.sweep(10 * minute);
  assert.equal(q.small(actor(0), 10 * minute), 0);
  assert.equal(q.small(actor(0), 10 * minute), 1);
  assert.equal(q.small(actor(0), 10 * minute + 1000), 0);
});

test("checking report capacity never starts a report or consumes a small check", () => {
  const q = new Quotas();
  const who = actor(1);
  for (let i = 0; i < 20; i++) assert.equal(q.wait(who, 0), 0);
  for (let i = 0; i < 10; i++) assert.equal(q.small(who, 0), 0);
  start(q, who, 0);
  start(q, who, 100);
  start(q, who, 1500);
  assert.equal(q.wait(actor(1, 2), 1500), 1799);
  assert.equal(q.wait(actor(2), 1500), 0);
  assert.equal(q.wait(who, 30 * minute - 1), 1);
  start(q, who, 30 * minute);
  assert.equal(q.wait(who, 30 * minute + 99), 1);
  assert.equal(q.wait(who, 30 * minute + 100), 0);
});

test("the sixth site start fits, with the longest applicable wait returned across windows", () => {
  const q = new Quotas();
  for (let i = 0; i < 3; i++) start(q, actor(1), 1000);
  for (let i = 2; i < 5; i++) start(q, actor(i, i), 2000);
  assert.equal(q.wait(actor(1), 2000), 1799);
  assert.equal(q.wait(actor(9, 9), 2000), 59);
  assert.equal(q.wait(actor(9, 9), minute + 999), 1);
  start(q, actor(9, 9), minute + 1000);
  assert.equal(q.small(actor(1), minute + 1000), 0);
});

test("network report counts roll independently over an hour and 24 hours", () => {
  const q = new Quotas();
  for (let i = 0; i < 6; i++) start(q, actor(i), 0);
  for (let i = 6; i < 10; i++) start(q, actor(i), minute);
  assert.equal(q.wait(actor(10), minute), 3540);
  assert.equal(q.wait(actor(10, 2), minute), 0);
  assert.equal(q.wait(actor(10), hour - 1), 1);
  q.sweep(hour);
  start(q, actor(10), hour);
  start(q, actor(11), hour);
  assert.equal(q.wait(actor(12), hour), 23 * 3600);
  q.sweep(24 * hour - 1);
  assert.equal(q.wait(actor(12), 24 * hour - 1), 1);
  start(q, actor(12), 24 * hour);
});

test("a byte reservation waits until enough older charges expire, even without a sweep", () => {
  const q = new Quotas();
  const who = actor(1);
  assert.equal(q.beginUpload(who, 0, "a", MiB), 0);
  assert.equal(q.beginUpload(who, 20_000, "b", 39 * MiB), 0);
  assert.equal(q.beginUpload(who, 40_000, "c", batch), 0);
  assert.equal(q.beginUpload(who, 60_000, "d", batch), 0);
  assert.equal(q.beginUpload(who, 60_000, "e", 1), 1740);
  assert.equal(q.beginUpload(who, 60_000, "f", batch), 1760);
  assert.equal(q.beginUpload(who, 30 * minute, "g", MiB + 1), 20);
  assert.equal(q.beginUpload(who, 30 * minute, "h", MiB), 0);
  assert.equal(q.beginUpload(who, 30 * minute + 20_000, "i", 39 * MiB), 0);
});

test("only the unsent portion of one reservation is refunded, once", () => {
  const q = new Quotas();
  const who = actor(1);
  for (const id of ["a", "b", "c"]) assert.equal(q.beginUpload(who, 0, id, batch), 0);
  assert.equal(q.beginUpload(who, 0, "denied", 1), 1800);
  q.finishUpload("denied", 0);
  q.finishUpload("a", 1);
  assert.equal(q.beginUpload(who, 0, "d", batch), 1800);
  assert.equal(q.beginUpload(who, 0, "e", batch - 1), 0);
  q.finishUpload("a", 0);
  q.finishUpload("b", batch);
  q.finishUpload("b", 0);
  q.finishUpload("c", -1);
  q.finishUpload("c", 0);
  assert.equal(q.beginUpload(who, 0, "f", 1), 1800);
  assert.equal(q.wait(who, 0), 0);
});

test("a site byte cap spans networks and settles the same charge as the session", () => {
  const q = new Quotas();
  for (let i = 0; i < 6; i++) assert.equal(q.beginUpload(actor(i, i), 0, "r" + i, batch), 0);
  assert.equal(q.beginUpload(actor(6, 6), 1, "denied", 1), 60);
  q.finishUpload("r0", 0);
  assert.equal(q.beginUpload(actor(7, 7), 1000, "replacement", batch), 0);
  assert.equal(q.beginUpload(actor(8, 8), minute - 1, "denied2", 1), 1);
  assert.equal(q.beginUpload(actor(8, 8), minute, "next", batch), 0);
});

test("network byte cap spans sessions and has no daily limit or late refund of new usage", () => {
  const q = new Quotas();
  for (let i = 0; i < 12; i++) {
    assert.equal(q.beginUpload(actor(i), i < 6 ? 0 : minute, "r" + i, batch), 0);
  }
  assert.equal(q.beginUpload(actor(12), minute, "blocked", batch), 3540);
  q.sweep(30 * minute);
  assert.equal(q.beginUpload(actor(0), 30 * minute, "blocked2", 1), 1800);
  assert.equal(q.beginUpload(actor(0, 2), 30 * minute, "independent", batch), 0);
  q.finishUpload("r1", batch - 1);
  assert.equal(q.beginUpload(actor(13), 30 * minute, "one", 1), 0);
  assert.equal(q.beginUpload(actor(14), hour - 1, "blocked3", 1), 1);
  q.sweep(hour + minute);
  for (let i = 0; i < 3; i++) {
    assert.equal(q.beginUpload(actor(0), hour + minute, "later" + i, batch), 0);
  }
  q.finishUpload("r0", 0);
  assert.equal(q.beginUpload(actor(0), hour + minute, "blocked4", 1), 1800);
});
