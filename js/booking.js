/* Browser-only, fictional resort stay calculator with validation. */
"use strict";

document.addEventListener("DOMContentLoaded", function () {
  const form = document.getElementById("booking-form");
  const arrival = document.getElementById("arrival");
  const departure = document.getElementById("departure");
  const cabin = document.getElementById("cabin");
  const guests = document.getElementById("guests");
  const kayakDays = document.getElementById("kayak-days");
  const breakfastDays = document.getElementById("breakfast-days");
  const status = document.getElementById("booking-status");
  const result = document.getElementById("estimate-result");
  const fields = [arrival, departure, cabin, guests, kayakDays, breakfastDays];
  const dayMilliseconds = 24 * 60 * 60 * 1000;
  const cabins = {
    woodland: { name: "Woodland Cabin", rate: 180, capacity: 2 },
    lakeview: { name: "Lakeview Cabin", rate: 250, capacity: 4 },
    family: { name: "Family Lodge", rate: 320, capacity: 6 }
  };
  const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

  // Local current date for the minimum allowed booking date.
  function localToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  // UTC timestamps avoid daylight-saving changes when counting calendar nights.
  function dateTimestamp(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
    const parts = value.split("-").map(Number);
    const timestamp = Date.UTC(parts[0], parts[1] - 1, parts[2]);
    const date = new Date(timestamp);
    if (date.getUTCFullYear() !== parts[0] || date.getUTCMonth() !== parts[1] - 1 || date.getUTCDate() !== parts[2]) return NaN;
    return timestamp;
  }

  function summerCheckIn(value) {
    if (!value) return false;
    const monthDay = value.slice(5);
    return monthDay >= "06-01" && monthDay <= "09-29";
  }

  function summerCheckOut(value) {
    if (!value) return false;
    const monthDay = value.slice(5);
    return monthDay >= "06-02" && monthDay <= "09-30";
  }

  function updateMinimumDates() {
    arrival.min = localToday();
    departure.min = localToday();
    const start = dateTimestamp(arrival.value);
    if (Number.isFinite(start)) {
      const earliest = new Date(start + dayMilliseconds).toISOString().slice(0, 10);
      if (earliest > departure.min) departure.min = earliest;
    }
  }

  // Set and clear custom HTML5 validation messages as the user edits the form.
  function validateFields() {
    fields.forEach(function (field) { field.setCustomValidity(""); });
    updateMinimumDates();
    const begin = dateTimestamp(arrival.value);
    const end = dateTimestamp(departure.value);
    const nights = Number.isFinite(begin) && Number.isFinite(end) ? Math.round((end - begin) / dayMilliseconds) : NaN;
    const todayValue = localToday();

    if (arrival.value && arrival.value < todayValue) {
      arrival.setCustomValidity("Choose today or a future check-in date.");
    } else if (arrival.value && !summerCheckIn(arrival.value)) {
      arrival.setCustomValidity("Check-in must be between June 1 and September 29.");
    }

    if (departure.value && !summerCheckOut(departure.value)) {
      departure.setCustomValidity("Check-out must be between June 2 and September 30.");
    } else if (departure.value && arrival.value && departure.value.slice(0, 4) !== arrival.value.slice(0, 4)) {
      departure.setCustomValidity("Check-in and check-out must be in the same summer season.");
    } else if (departure.value && Number.isFinite(nights) && nights <= 0) {
      departure.setCustomValidity("Check-out must be after the check-in date.");
    } else if (departure.value && Number.isFinite(nights) && nights > 14) {
      departure.setCustomValidity("A demonstration stay cannot exceed 14 nights.");
    }

    const chosen = cabins[cabin.value];
    if (chosen && guests.value !== "" && Number(guests.value) > chosen.capacity) {
      guests.setCustomValidity(chosen.name + " accommodates at most " + chosen.capacity + " guests.");
    }

    if (Number.isFinite(nights) && nights > 0) {
      if (kayakDays.value !== "" && Number(kayakDays.value) > nights) {
        kayakDays.setCustomValidity("Kayak rental days cannot exceed the number of nights (" + nights + ").");
      }
      if (breakfastDays.value !== "" && Number(breakfastDays.value) > nights) {
        breakfastDays.setCustomValidity("Breakfast days cannot exceed the number of nights (" + nights + ").");
      }
    }
    return nights;
  }

  function displayErrors() {
    let count = 0;
    fields.forEach(function (field) {
      const messageElement = document.getElementById(field.id + "-error");
      const error = field.validity.valid ? "" : field.validationMessage;
      messageElement.textContent = error;
      field.classList.toggle("has-error", Boolean(error));
      if (error) {
        field.setAttribute("aria-invalid", "true");
        count += 1;
      } else {
        field.removeAttribute("aria-invalid");
      }
    });
    return count;
  }

  function calculate(nights) {
    const selected = cabins[cabin.value];
    const lodging = selected.rate * nights;
    const kayak = Number(kayakDays.value || 0) * 35;
    const breakfast = Number(breakfastDays.value || 0) * Number(guests.value) * 18;
    const discount = nights >= 7 ? lodging * 0.10 : 0;
    const total = lodging + kayak + breakfast - discount;

    document.getElementById("estimate-description").textContent = selected.name + " · " + guests.value + " " + (guests.value === "1" ? "guest" : "guests") + " · " + nights + " " + (nights === 1 ? "night" : "nights") + " (" + arrival.value + " to " + departure.value + ").";
    document.getElementById("estimate-lodging").textContent = currency.format(lodging);
    document.getElementById("estimate-kayak").textContent = currency.format(kayak);
    document.getElementById("estimate-breakfast").textContent = currency.format(breakfast);
    document.getElementById("estimate-discount").textContent = "−" + currency.format(discount);
    document.getElementById("estimate-total").textContent = currency.format(total);
    result.hidden = false;
  }

  // HTML5 blocks the submit event for missing required fields. Check on button
  // click first so the visitor still receives our field-level feedback.
  document.getElementById("calculate-estimate").addEventListener("click", function () {
    form.dataset.attempted = "true";
    validateFields();
    const errors = displayErrors();
    if (errors > 0) {
      result.hidden = true;
      status.textContent = "Please correct " + errors + " highlighted " + (errors === 1 ? "field" : "fields") + " before calculating your estimate.";
    }
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault(); // The demo never submits or stores booking information.
    form.dataset.attempted = "true";
    const nights = validateFields();
    const errors = displayErrors();
    if (errors > 0 || !form.checkValidity()) {
      result.hidden = true;
      status.textContent = "Please correct " + errors + " highlighted " + (errors === 1 ? "field" : "fields") + " before calculating your estimate.";
      form.reportValidity();
      return;
    }
    calculate(nights);
    status.textContent = "Estimate calculated. Review the itemized total below; no reservation has been made.";
  });

  fields.forEach(function (field) {
    const eventName = field.tagName === "SELECT" ? "change" : "input";
    field.addEventListener(eventName, function () {
      validateFields();
      if (form.dataset.attempted === "true") {
        displayErrors();
        status.textContent = "Your selection changed. Select Calculate estimate to update the total.";
      }
      result.hidden = true; // Never show stale price calculations.
    });
  });

  form.addEventListener("reset", function () {
    // Reset happens after the browser restores the input defaults.
    window.setTimeout(function () {
      form.dataset.attempted = "false";
      fields.forEach(function (field) {
        field.setCustomValidity("");
        field.classList.remove("has-error");
        field.removeAttribute("aria-invalid");
        document.getElementById(field.id + "-error").textContent = "";
      });
      updateMinimumDates();
      result.hidden = true;
      status.textContent = "Selections reset. Enter summer travel dates to calculate a new estimate.";
    }, 0);
  });

  updateMinimumDates();
});
