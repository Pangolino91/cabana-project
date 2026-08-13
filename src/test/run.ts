import {
  testBookingService,
  testFrontendContract,
  testRestApi,
} from "./resort.test";

async function run() {
  testBookingService();
  console.log("PASS booking service validates guests and changes availability");
  await testRestApi();
  console.log("PASS REST API returns map data and booking responses");
  testFrontendContract();
  console.log(
    "PASS frontend uses the API, opens the booking UI, and refreshes the map",
  );
}

run().catch((error: unknown) => {
  console.error("FAIL", error);
  process.exitCode = 1;
});
