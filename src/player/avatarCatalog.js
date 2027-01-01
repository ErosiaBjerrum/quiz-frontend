const images = import.meta.glob("../assets/avatars/*.webp", { eager: true, query: "?url", import: "default" });
export const avatars = Object.fromEntries(Object.entries(images).map(([path, url]) => [path.split("/").at(-1).replace(".webp", ""), url]));
export const avatarIds = [35, 17, 29, 16, 1, 25, 9, 32, 4, 10, 5, 27, 13, 8, 30, 20, 31, 26,
  19, 18, 3, 12, 34, 22, 33, 2, 6, 11, 21, 28, 36, 7, 24, 14, 15, 23]
  .map(number => `avatar-${String(number).padStart(2, "0")}`);
