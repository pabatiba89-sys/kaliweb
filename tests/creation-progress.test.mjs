import test from "node:test";
import assert from "node:assert/strict";
import { assetState, filmState, configState } from "../src/creationProgress.js";
const records = (...keys) => keys.map((key) => ({ status: { key } }));
test("training and failed assets never count as ready", () => {
  assert.equal(assetState([]), "todo");
  assert.equal(assetState(records("failed")), "failed");
  assert.equal(assetState(records("processing", "failed")), "training");
  assert.equal(assetState(records("processing", "success")), "done");
  assert.equal(assetState(records("ready")), "unknown");
});
test("only explicit publication finishes step six", () => {
  assert.deepEqual(filmState(records("draft")), ["todo", "todo"]);
  assert.deepEqual(filmState(records("processing")), ["making", "todo"]);
  assert.deepEqual(filmState(records("failed")), ["failed", "todo"]);
  assert.deepEqual(filmState(records("success")), ["done", "todo"]);
  assert.deepEqual(filmState(records("published")), ["done", "done"]);
});
test("settings are scoped to the active account", () => {
  globalThis.localStorage = {
    getItem: (key) => (key === "director:flows:1:a" ? '{"oral":{}}' : null),
  };
  try {
    assert.equal(configState("a"), "done");
    assert.equal(configState("b"), "todo");
    assert.equal(configState(""), "unknown");
  } finally {
    delete globalThis.localStorage;
  }
});
