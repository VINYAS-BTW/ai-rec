/** The kinds of recommendation AiREC offers, in a customer's words. `id` is AiREC's model type. */
export const KINDS = [
  {
    id: "content",
    title: "More like this",
    text: "Someone is looking at an item. Show them similar ones.",
    data: "an items file",
  },
  {
    id: "collaborative",
    title: "Picks for a person",
    text: "Use what a person liked before, and what similar people liked.",
    data: "a ratings file",
  },
  {
    id: "hybrid",
    title: "Similar and well rated",
    text: "Combine what items are like with how people rated them.",
    data: "an items file and a ratings file",
  },
  {
    id: "parameter_driven",
    title: "Match my needs",
    text: "Set the values you want and get the closest matches.",
    data: "one file with a column to recommend",
  },
];

export const kindOf = (id) => KINDS.find((kind) => kind.id === id);

export const SHOP_COLORS = { Rose: "#f43f5e", Cyan: "#06b6d4", Amber: "#f59e0b", Black: "#262626", Wine: "#881337" };
