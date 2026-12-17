/** Keeps a freshly issued code across the navigation to the screen that shows it once. */
const KEY = "wanwan.recoveryCode";

export const recoveryStorage = {
  set: (code: string) => sessionStorage.setItem(KEY, code),
  get: () => sessionStorage.getItem(KEY),
  clear: () => sessionStorage.removeItem(KEY),
};
