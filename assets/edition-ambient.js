(() => {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      target.classList.toggle('is-in-view', isIntersecting);
    });
  });

  document.querySelectorAll('.edition-ambient, .mail-stage-light').forEach((layer) => observer.observe(layer));
})();
