(() => {
  const repo = 'TobyWu666/lm-releases';
  const releaseRoot = `https://github.com/${repo}/releases`;
  let pending = false;

  async function latestDiskImage() {
    const response = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(6000)
    });
    if (!response.ok) throw new Error('Could not get the latest release');

    const release = await response.json();
    const tag = release.tag_name;
    if (typeof tag !== 'string' || !tag.startsWith('v')) {
      throw new Error('Unexpected release tag');
    }

    const filename = `LM-${tag.slice(1)}.dmg`;
    const expectedURL = `${releaseRoot}/download/${encodeURIComponent(tag)}/${encodeURIComponent(filename)}`;
    const diskImage = release.assets.find(asset =>
      asset.name === filename && asset.browser_download_url === expectedURL
    );
    if (!diskImage) throw new Error('No matching disk image in the latest release');

    return expectedURL;
  }

  document.querySelectorAll('[data-lm-download]').forEach(link => {
    link.addEventListener('click', async event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (pending) return;
      pending = true;

      const label = link.textContent;
      link.textContent = '正在取得下載連結…';
      link.setAttribute('aria-busy', 'true');
      try {
        window.location.assign(await latestDiskImage());
      } catch {
        window.location.assign(link.href);
      } finally {
        link.textContent = label;
        link.removeAttribute('aria-busy');
        pending = false;
      }
    });
  });
})();
