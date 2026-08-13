import assert from "node:assert/strict";
import http from "node:http";
import path from "node:path";
import { createApp } from "../app";
import { ResortService } from "../resort";

async function run() {
  const service = new ResortService(path.resolve("map.ascii"), path.resolve("bookings.json"));
  const server = http.createServer(createApp(service, path.resolve("src/public"), path.resolve("assets")));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  try {
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const initialMap = await getJson(`${baseUrl}/api/map`);
    const initialAvailable = initialMap.cells.filter((cell: { type: string; available?: boolean }) => cell.type === "W" && cell.available).length;
    const cabana = initialMap.cells.find((cell: { type: string }) => cell.type === "W");
    assert.ok(cabana);

    const booking = await requestJson(`${baseUrl}/api/bookings`, "POST", { cabanaId: cabana.id, room: "101", guestName: "Alice Smith" });
    assert.equal(booking.status, 201);

    const updatedMap = await getJson(`${baseUrl}/api/map`);
    const updatedCabana = updatedMap.cells.find((cell: { id: string }) => cell.id === cabana.id);
    const updatedAvailable = updatedMap.cells.filter((cell: { type: string; available?: boolean }) => cell.type === "W" && cell.available).length;
    assert.equal(updatedCabana.available, false);
    assert.equal(updatedAvailable, initialAvailable - 1);

    const secondGuestAttempt = await requestJson(`${baseUrl}/api/bookings`, "POST", { cabanaId: cabana.id, room: "102", guestName: "Bob Jones" });
    assert.equal(secondGuestAttempt.status, 409);
    console.log("PASS E2E: app server accepts a valid booking and exposes its updated map state");
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

async function getJson(url: string): Promise<any> {
  const response = await requestJson(url);
  assert.equal(response.status, 200);
  return response.body;
}

function requestJson(url: string, method = "GET", body?: unknown): Promise<{ status: number; body: any }> {
  const payload = body === undefined ? undefined : JSON.stringify(body);
  return new Promise((resolve, reject) => {
    const request = http.request(url, {
      method,
      headers: payload ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(payload) } : undefined
    }, (response) => {
      let responseText = "";
      response.setEncoding("utf8");
      response.on("data", (chunk) => { responseText += chunk; });
      response.on("end", () => resolve({ status: response.statusCode ?? 0, body: JSON.parse(responseText) }));
    });
    request.on("error", reject);
    if (payload) request.write(payload);
    request.end();
  });
}

run().catch((error: unknown) => {
  console.error("FAIL E2E", error);
  process.exitCode = 1;
});
