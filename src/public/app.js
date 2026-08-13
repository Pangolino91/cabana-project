const mapElement = document.querySelector("#map");
const availabilityElement = document.querySelector("#availability");
const dialog = document.querySelector("#booking-dialog");
const form = document.querySelector("#booking-form");
const message = document.querySelector("#form-message");
const toast = document.querySelector("#toast");
let selectedCabanaId = null;

function cellClass(cell) {
  if (cell.type === "W")
    return cell.available ? "cabana available" : "cabana booked";
  return { p: "pool", c: "chalet", "#": "path", ".": "empty" }[cell.type];
}

function drawMap(data) {
  mapElement.style.gridTemplateColumns = `repeat(${data.columns}, minmax(20px, 1fr))`;
  mapElement.replaceChildren();
  data.cells.forEach((cell) => {
    const element = document.createElement(
      cell.type === "W" ? "button" : "div",
    );
    element.className = `tile ${cellClass(cell)}`;
    element.dataset.cabanaId = cell.type === "W" ? cell.id : "";
    element.setAttribute("role", "gridcell");
    if (cell.type === "W") {
      element.type = "button";
      element.disabled = !cell.available;
      element.setAttribute(
        "aria-label",
        `Cabana ${cell.row + 1}-${cell.column + 1}, ${cell.available ? "available" : "booked"}`,
      );
      element.addEventListener("click", () => openBooking(cell));
    }
    mapElement.append(element);
  });
  const cabanas = data.cells.filter((cell) => cell.type === "W");
  const available = cabanas.filter((cell) => cell.available).length;
  availabilityElement.textContent = `${available} of ${cabanas.length} cabanas available`;
}

async function loadMap() {
  const response = await fetch("/api/map");
  if (!response.ok) throw new Error("Could not load the resort map.");
  drawMap(await response.json());
}

function openBooking(cabana) {
  selectedCabanaId = cabana.id;
  document.querySelector("#cabana-label").textContent =
    `Cabana ${cabana.row + 1}-${cabana.column + 1} is waiting for you.`;
  message.textContent = "";
  form.reset();
  dialog.showModal();
  document.querySelector("#room").focus();
}

function showToast(text) {
  toast.textContent = text;
  toast.classList.add("visible");
  window.setTimeout(() => toast.classList.remove("visible"), 4000);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.textContent = "";
  const values = new FormData(form);
  const response = await fetch("/api/bookings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      cabanaId: selectedCabanaId,
      room: values.get("room"),
      guestName: values.get("guestName"),
    }),
  });
  const payload = await response.json();
  if (!response.ok) {
    message.textContent = payload.message || "Booking could not be completed.";
    return;
  }
  dialog.close();
  await loadMap();
  showToast(`Confirmed — enjoy your cabana, ${payload.guestName}.`);
});

document
  .querySelector(".close")
  .addEventListener("click", () => dialog.close());
loadMap().catch((error) => {
  mapElement.textContent = error.message;
});
