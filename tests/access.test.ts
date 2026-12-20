import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { proxy } from "../proxy";
test("private deployment requires complete credentials on pages, photos and client chunks", () => {
  const old = [
    process.env.VERCEL,
    process.env.PLANNER_USER,
    process.env.PLANNER_PASSWORD,
  ];
  try {
    process.env.VERCEL = "1";
    delete process.env.PLANNER_USER;
    delete process.env.PLANNER_PASSWORD;
    for (const path of [
      "/",
      "/photos/hong-kong.webp",
      "/_next/static/chunks/sample.js",
    ]) {
      const u = "http://localhost" + path;
      assert.equal(proxy(new NextRequest(u)).status, 503);
      process.env.PLANNER_USER = "test";
      process.env.PLANNER_PASSWORD = "local-test-only";
      assert.equal(proxy(new NextRequest(u)).status, 401);
      assert.equal(
        proxy(
          new NextRequest(u, {
            headers: {
              authorization:
                "Basic " +
                Buffer.from("test:local-test-only").toString("base64"),
            },
          }),
        ).status,
        200,
      );
      delete process.env.PLANNER_USER;
      delete process.env.PLANNER_PASSWORD;
    }
  } finally {
    ["VERCEL", "PLANNER_USER", "PLANNER_PASSWORD"].forEach((k, i) => {
      if (old[i] === undefined) delete process.env[k];
      else process.env[k] = old[i];
    });
  }
});
