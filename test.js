import { spawn } from "node:child_process";
import assert from "node:assert/strict";
const proc = spawn(process.execPath, ["server.js"], {
  env: { ...process.env, PORT: "3456", MONGODB_URI: "", GEMINI_API_KEY: "" },
  stdio: ["ignore", "pipe", "inherit"],
});
try {
  await new Promise((resolve, reject) => {
    proc.stdout.on("data", (s) => {
      if (s.toString().includes("COSMOS ready")) resolve();
    });
    proc.once("exit", () => reject(Error("Server stopped")));
  });
  async function call(
    path,
    data,
    status = 200,
    token = "",
    method = data ? "POST" : "GET",
  ) {
    let res = await fetch("http://127.0.0.1:3456/api/" + path, {
      method,
      body: data ? JSON.stringify(data) : undefined,
      headers: {
        "Content-Type": "application/json",
        authorization: "Bearer " + token,
      },
    });
    assert.equal(res.status, status, path);
    return res.json();
  }
  assert.equal((await call("planets")).length, 8);
  await call("planets/pluto", null, 404);
  await call("auth/me", null, 401);
  const user = {
    email: "test@example.org",
    password: "testpass123",
    name: "Explorer",
  };
  await call("auth/register", user);
  await call("auth/register", user, 409);
  await call("auth/login", { ...user, password: "incorrect" }, 401);
  let { token, profile } = await call("auth/login", user);
  await call("user/profile", { ...profile, best: 5 }, 200, token, "PATCH");
  assert.equal((await call("auth/me", null, 200, token)).best, 5);
  assert.match(
    (await call("ai/chat", { q: "Compare Jupiter and Mars" })).a,
    /Jupiter/,
  );
  console.log("API smoke tests passed");
} finally {
  proc.kill();
}
