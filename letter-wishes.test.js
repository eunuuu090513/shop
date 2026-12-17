import { strict as assert } from "node:assert";
import { test } from "node:test";
import { loadEntries, saveEntries, STORAGE_KEY } from "./letter-wishes.js";

const sampleEntry = {
  id: "entry-1",
  type: "letter",
  nickname: "손님",
  content: "안녕하세요.",
  createdAt: "2026-12-17T00:00:00.000Z",
  reply: null,
};

function createStorage(initialValue = null) {
  const values = new Map();
  if (initialValue !== null) {
    values.set(STORAGE_KEY, initialValue);
  }
  return {
    values,
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
  };
}

test("처음 방문한 브라우저에는 빈 목록을 반환한다", () => {
  assert.deepEqual(loadEntries(createStorage()), []);
});

test("편지와 답장을 브라우저 저장소에 저장하고 다시 읽는다", () => {
  const storage = createStorage();
  const entries = [{ ...sampleEntry, reply: "고맙습니다." }];

  saveEntries(storage, entries);

  assert.deepEqual(loadEntries(storage), entries);
});

test("깨진 JSON이나 잘못된 데이터 구조는 오류로 알린다", () => {
  assert.throws(() => loadEntries(createStorage("{")), SyntaxError);
  assert.throws(
    () => loadEntries(createStorage(JSON.stringify([{ ...sampleEntry, type: "unknown" }]))),
    /데이터 형식이 올바르지 않습니다/
  );
});
