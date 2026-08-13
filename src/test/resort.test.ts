import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "../app";
import { ResortService } from "../resort";

const temporaryDirectory = fs.mkdtempSync(
  path.join(os.tmpdir(), "resort-map-"),
);
const mapPath = path.join(temporaryDirectory, "map.ascii");
const bookingsPath = path.join(temporaryDirectory, "bookings.json");
fs.writeFileSync(mapPath, "Wp\n.c\n");
fs.writeFileSync(
  bookingsPath,
  JSON.stringify([{ room: "101", guestName: "Alice Smith" }]),
);

export function testBookingService() {
  const service = new ResortService(mapPath, bookingsPath);
  const cabana = service.getMap().cells.find((cell) => cell.type === "W");
  assert.ok(cabana?.available);
  assert.equal(service.book(cabana.id, "101", "Wrong Name").ok, false);
  const result = service.book(cabana.id, "101", "alice smith");
  assert.equal(result.ok, true);
  assert.equal(
    service.getMap().cells.find((cell) => cell.id === cabana.id)?.available,
    false,
  );
  assert.equal(service.book(cabana.id, "101", "Alice Smith").ok, false);
}

export async function testRestApi() {
  const request = require("supertest");
  const service = new ResortService(mapPath, bookingsPath);
  const app = createApp(
    service,
    path.resolve("src/public"),
    path.resolve("assets"),
  );
  const mapResponse = await request(app).get("/api/map").expect(200);
  const cabana = mapResponse.body.cells.find(
    (cell: { type: string }) => cell.type === "W",
  );
  assert.equal(cabana.available, true);
  await request(app)
    .post("/api/bookings")
    .send({ cabanaId: cabana.id, room: "101", guestName: "Alice Smith" })
    .expect(201);
  const updatedMap = await request(app).get("/api/map").expect(200);
  assert.equal(
    updatedMap.body.cells.find((cell: { id: string }) => cell.id === cabana.id)
      .available,
    false,
  );
  await request(app)
    .post("/api/bookings")
    .send({ cabanaId: cabana.id, room: "101", guestName: "Alice Smith" })
    .expect(409);
}

export function testFrontendContract() {
  const client = fs.readFileSync(path.resolve("src/public/app.js"), "utf8");
  const markup = fs.readFileSync(path.resolve("src/public/index.html"), "utf8");
  assert.match(markup, /id="booking-form"/);
  assert.match(client, /fetch\("\/api\/map"\)/);
  assert.match(client, /fetch\("\/api\/bookings"/);
  assert.match(client, /await loadMap\(\)/);
  assert.match(client, /dialog\.showModal\(\)/);
}
