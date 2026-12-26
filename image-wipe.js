/* Drive each reveal from a number so its mask is independent of CSS interpolation. */
(() => {
  window.TishaImageWipe = element => {
    const state={value:100};
    const render=()=>{
      const value=Math.max(0,Math.min(100,state.value));
      const mask=`inset(0% 0% 0% ${value}% round .75em)`;
      element.style.clipPath=mask;
      element.style.webkitClipPath=mask;
    };
    render();
    return {state,render};
  };
})();
