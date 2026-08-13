import fs from "node:fs";

export type CellType = "W" | "p" | "#" | "c" | ".";

export interface MapCell {
  id: string;
  type: CellType;
  row: number;
  column: number;
  available?: boolean;
}

export interface Guest {
  room: string;
  guestName: string;
}

export interface ResortMap {
  rows: number;
  columns: number;
  cells: MapCell[];
}

export class ResortService {
  private readonly map: ResortMap;
  private readonly guests: Guest[];
  private readonly booked = new Set<string>();

  constructor(mapPath: string, bookingsPath: string) {
    this.map = readMap(mapPath);
    this.guests = readGuests(bookingsPath);
  }

  getMap(): ResortMap {
    return {
      ...this.map,
      cells: this.map.cells.map((cell) =>
        cell.type === "W"
          ? { ...cell, available: !this.booked.has(cell.id) }
          : { ...cell },
      ),
    };
  }

  book(
    cabanaId: string,
    room: string,
    guestName: string,
  ):
    | {
        ok: true;
        booking: { cabanaId: string; room: string; guestName: string };
      }
    | { ok: false; status: number; message: string } {
    const cabana = this.map.cells.find(
      (cell) => cell.id === cabanaId && cell.type === "W",
    );
    if (!cabana)
      return { ok: false, status: 404, message: "Cabana not found." };
    if (this.booked.has(cabanaId))
      return {
        ok: false,
        status: 409,
        message: "This cabana is no longer available.",
      };

    const matchingGuest = this.guests.find(
      (guest) =>
        guest.room.trim() === room.trim() &&
        guest.guestName.trim().toLocaleLowerCase() ===
          guestName.trim().toLocaleLowerCase(),
    );
    if (!matchingGuest)
      return {
        ok: false,
        status: 400,
        message: "Room number and guest name do not match a current guest.",
      };

    this.booked.add(cabanaId);
    return {
      ok: true,
      booking: {
        cabanaId,
        room: matchingGuest.room,
        guestName: matchingGuest.guestName,
      },
    };
  }
}

export function readMap(path: string): ResortMap {
  const lines = fs
    .readFileSync(path, "utf8")
    .replace(/\r/g, "")
    .split("\n")
    .filter((line) => line.length > 0);
  if (!lines.length) throw new Error("The map file is empty.");
  const columns = Math.max(...lines.map((line) => line.length));
  const cells: MapCell[] = [];
  lines.forEach((line, row) => {
    for (let column = 0; column < columns; column += 1) {
      const character = (line[column] ?? ".") as CellType;
      if (!["W", "p", "#", "c", "."].includes(character)) {
        throw new Error(
          `Unsupported map character '${character}' at row ${row + 1}, column ${column + 1}.`,
        );
      }
      cells.push({
        id:
          character === "W"
            ? `cabana-${row + 1}-${column + 1}`
            : `cell-${row + 1}-${column + 1}`,
        type: character,
        row,
        column,
      });
    }
  });
  return { rows: lines.length, columns, cells };
}

export function readGuests(path: string): Guest[] {
  const parsed: unknown = JSON.parse(fs.readFileSync(path, "utf8"));
  if (
    !Array.isArray(parsed) ||
    parsed.some(
      (guest) =>
        !guest ||
        typeof guest.room !== "string" ||
        typeof guest.guestName !== "string",
    )
  ) {
    throw new Error(
      "Bookings file must be a JSON array of { room, guestName } objects.",
    );
  }
  return parsed as Guest[];
}
