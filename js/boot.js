/* Runs in <head> before first paint: marks that JavaScript is available,
   so reveal animations only hide content when scripts can show it again. */
document.documentElement.classList.add("js");
