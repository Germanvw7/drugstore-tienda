export type Theme = "dark" | "light";
export const THEME_STORAGE_KEY = "drugstore-theme";

/** Script inline para pegar en <head>: fija el tema antes del primer paint (sin flash). */
export const themeInitScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY
)});if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;}}catch(e){}})();`;
