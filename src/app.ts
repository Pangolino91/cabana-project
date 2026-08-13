import express from "express";
import path from "node:path";
import { ResortService } from "./resort";

export function createApp(
  service: ResortService,
  publicDirectory: string,
  assetsDirectory: string,
) {
  const app = express();
  app.use(express.json());
  app.get("/api/map", (_request, response) => response.json(service.getMap()));
  app.post("/api/bookings", (request, response) => {
    const { cabanaId, room, guestName } = request.body ?? {};
    if (
      typeof cabanaId !== "string" ||
      typeof room !== "string" ||
      typeof guestName !== "string" ||
      !room.trim() ||
      !guestName.trim()
    ) {
      return response
        .status(400)
        .json({ message: "Cabana, room number, and guest name are required." });
    }
    const result = service.book(cabanaId, room, guestName);
    return result.ok
      ? response.status(201).json(result.booking)
      : response.status(result.status).json({ message: result.message });
  });
  app.use("/assets", express.static(assetsDirectory));
  app.use(express.static(publicDirectory));
  app.get("*", (_request, response) =>
    response.sendFile(path.join(publicDirectory, "index.html")),
  );
  return app;
}
