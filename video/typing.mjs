function keystrokes(name, text, frames) {
  if (text.length !== frames.length)
    throw new Error(`Missing timing for ${name}`);
  return Array.from(text, (key, index) => ({
    key,
    frame: frames[index],
    image: `${name}-${index + 1}`,
  }));
}

export const connector = keystrokes("connector", "on ", [221, 224, 227]);
export const prompt = keystrokes(
  "draft",
  "Check the API logs.",
  [
    287, 291, 293, 296, 298, 301, 305, 307, 310, 312, 318, 322, 325, 328, 333,
    336, 338, 341, 345,
  ],
);
