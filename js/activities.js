/* Filter fictional activities without reloading the page. */
"use strict";

document.addEventListener("DOMContentLoaded", function () {
  const buttons = document.querySelectorAll(".filter-button");
  const cards = document.querySelectorAll(".activity-card[data-category]");
  const status = document.getElementById("activity-results");

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      const category = button.dataset.filter;
      let count = 0;

      cards.forEach(function (card) {
        const visible = category === "all" || card.dataset.category === category;
        card.hidden = !visible;
        if (visible) count += 1;
      });

      buttons.forEach(function (item) {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });

      const label = category === "all" ? "all categories" : category === "relax" ? "relaxation" : category;
      status.textContent = "Showing " + count + " " + (count === 1 ? "activity" : "activities") + " in " + label + ".";
    });
  });
});
