/* How each project turns up in the queue: the colours it wears, what is on its head, what it does with its hands. */
export const LOOKS = [
  { coat: "#ff5a1f", legs: "#23262d", shoe: "#f4f5f3", hat: "beanie", hatInk: "#2340ff", pose: "coffee" },
  { coat: "#2340ff", legs: "#c9ccd1", shoe: "#ff5a1f", hat: "phones", hatInk: "#f4f5f3", pose: "hips" },
  { coat: "#b9a6e8", legs: "#18191c", shoe: "#c6f03a", hat: "bobble", hatInk: "#c6f03a", pose: "snow" },
  { coat: "#2f5a3e", legs: "#cfc4ae", shoe: "#a7663a", hat: "bucket", hatInk: "#cfc4ae", pose: "wave" },
  { coat: "#e3332b", legs: "#2f3f6e", shoe: "#f4f5f3", hat: "muffs", hatInk: "#f6d9c4", pose: "bag" },
  { coat: "#bcd8f2", legs: "#1d1f24", shoe: "#2340ff", hat: "bobble", hatInk: "#ff5a1f", pose: "ticket" },
  { coat: "#efe6d4", legs: "#6b4630", shoe: "#1b1b1d", hat: "beanie", hatInk: "#7a1f2e", pose: "coffee" },
  { coat: "#7a1f2e", legs: "#a9abae", shoe: "#f4f5f3", hat: "phones", hatInk: "#ff5a1f", pose: "wave" },
  { coat: "#f2b84b", legs: "#2f3f6e", shoe: "#23262d", hat: "bucket", hatInk: "#2340ff", pose: "hips" },
  { coat: "#1a1a1c", legs: "#c3c7cc", shoe: "#ff5a1f", hat: "beanie", hatInk: "#ff5a1f", pose: "ticket" },
  { coat: "#3e8f8a", legs: "#23262d", shoe: "#f2b84b", hat: "muffs", hatInk: "#ffffff", pose: "bag" },
  { coat: "#f29bb2", legs: "#4a4d55", shoe: "#ffffff", hat: "bobble", hatInk: "#2340ff", pose: "snow" },
];
export const lookOf = (i) => LOOKS[i % LOOKS.length];
/** The same colours for the small screens that are drawn when a project has no photo. */
export const paintOf = (i) => {
  const c = ["#2340ff", "#ff5a1f", "#2f5a3e", "#7a1f2e", "#5b45b0", "#1f6f8b"][i % 6];
  return { bg: c, word: c, side: c, pop: ["#ff5a1f", "#c4d8ff", "#ffb23e"] };
};
/** 0 is number 01. */
export const two = (i) => String(i + 1).padStart(2, "0");
