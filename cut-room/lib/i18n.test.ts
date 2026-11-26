import assert from "node:assert/strict";
import test from "node:test";
import { translatePhrase } from "./i18n";

test("translates core game controls to Portuguese and Simplified Chinese", () => {
  assert.equal(translatePhrase("Join Room", "pt-BR"), "Entrar na sala");
  assert.equal(translatePhrase("Join Room", "zh-CN"), "加入房间");
  assert.equal(translatePhrase("Deep Fry Lab", "zh-CN"), "炸图实验室");
});

test("preserves live values in translated game status", () => {
  assert.equal(translatePhrase("Mutation in 00:14", "pt-BR"), "Mutação em 00:14");
  assert.equal(translatePhrase("Ready 2/4", "zh-CN"), "已准备 2/4");
});
