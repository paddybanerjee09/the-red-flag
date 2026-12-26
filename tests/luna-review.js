// This file is embedded in the generated HTML. Keep all state in the page.
const panels = [...document.querySelectorAll("[data-panel]")];
const selectors = [...document.querySelectorAll("[data-case]")];
const total = document.querySelector("[data-total]");

selectors.forEach((button, i) => button.addEventListener("click", () => {
  selectors.forEach(choice => choice.setAttribute("aria-pressed", String(choice === button)));
  panels.forEach((panel, index) => { panel.hidden = index !== i; });
}));

panels.forEach((panel, i) => {
  const shots = [...panel.querySelectorAll("[data-photo]")];
  const image = panel.querySelector("[data-frame]");
  const figure = panel.querySelector("figure");
  function show(photo) {
    if (shots.length) {
      shots.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.photo === photo)));
      image.src = shots[Number(photo) - 1].querySelector("img").src;
      image.alt = "Synthetic photo " + photo + " for case " + (i + 1);
      panel.querySelector("[data-index]").textContent = photo;
    }
  }
  shots.forEach(button => button.addEventListener("click", () => show(button.dataset.photo)));
  panel.querySelectorAll("[data-ref]").forEach(button => button.addEventListener("click", () => {
    show(button.dataset.ref);
    figure.focus({ preventScroll: true });
    figure.scrollIntoView({ block: "nearest" });
  }));

  const form = panel.querySelector("[data-writing]");
  const verdict = form.querySelector("[data-verdict]");
  function update() {
    const answers = Array.from(form.querySelectorAll("fieldset"), field => field.querySelector(":checked")?.value);
    const complete = answers.every(Boolean);
    const specific = answers.slice(0, 3).filter(answer => answer === "yes").length;
    const passes = specific >= 2 && answers.slice(3).every(answer => answer === "yes");
    verdict.textContent = complete ? (passes ? "Pass" : "Needs revision") : "Pending";
    verdict.dataset.state = complete ? (passes ? "pass" : "revise") : "pending";
    const reviewed = panels.filter(item => item.querySelectorAll(":checked").length === answers.length);
    total.textContent = reviewed.length + "/" + panels.length;
  }
  form.addEventListener("submit", event => event.preventDefault());
  form.addEventListener("change", update);
  form.addEventListener("reset", event => {
    // Native reset can run after the event listener. Clear the group and the
    // verdict together so the progress counter never reads the old choices.
    event.preventDefault();
    for (const input of form.querySelectorAll("input")) input.checked = false;
    update();
  });
  form.reset();
});
