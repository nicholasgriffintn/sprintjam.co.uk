import { THEME_STORAGE_KEY } from "@/constants";

const themeScript = `
(function () {
  var storageKey = "${THEME_STORAGE_KEY}";
  var root = document.documentElement;
  var getPreferredTheme = function () {
    try {
      var stored = localStorage.getItem(storageKey);
      if (stored === "light" || stored === "dark") return stored;
    } catch (_) {}
    var prefersDark =
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    return prefersDark ? "dark" : "light";
  };
  root.classList.remove("light", "dark");
  root.classList.add(getPreferredTheme());
})();
`;

export function ThemeScript({ nonce }: { nonce?: string }) {
  return (
    <script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeScript }} />
  );
}
