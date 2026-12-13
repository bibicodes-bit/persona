/** Runs before first paint (inlined in <head>) so the saved theme never flashes. */
export const THEME_INIT_SCRIPT = `try{var t=localStorage.getItem("persona:theme");document.documentElement.setAttribute("data-theme",t==="dark"?"dark":"light")}catch(e){}`;
