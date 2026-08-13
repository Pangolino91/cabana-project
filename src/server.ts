import path from "node:path";
import { createApp } from "./app";
import { ResortService } from "./resort";

function valueFor(flag: string, args: string[]): string | undefined {
  const index = args.indexOf(flag);
  return index === -1 ? undefined : args[index + 1];
}

const args = process.argv.slice(2);
const mapPath = path.resolve(valueFor("--map", args) ?? "map.ascii");
const bookingsPath = path.resolve(
  valueFor("--bookings", args) ?? "bookings.json",
);
const port = Number(process.env.PORT ?? 3000);

try {
  const service = new ResortService(mapPath, bookingsPath);
  createApp(service, path.resolve("src/public"), path.resolve("assets")).listen(
    port,
    () => {
      console.log(`Resort Map is running at http://localhost:${port}`);
    },
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
