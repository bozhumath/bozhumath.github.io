const root = document.documentElement;
const toggle = document.querySelector('#language');
const url = new URL(location.href);

function language(zh) {
  root.lang = zh ? 'zh' : 'en';
  document.title = zh ? '朱波 · 清华大学丘成桐数学科学中心' : 'Bo Zhu 朱波 · Mathematics at Tsinghua University';
  toggle.setAttribute('aria-label',zh ? 'Switch to English' : '切换至中文');
  document.querySelector('nav').setAttribute('aria-label',zh ? '主导航' : 'Main');
  document.querySelector('.skip').textContent=zh ? '跳到正文' : 'Skip to content';
}
language(url.searchParams.get('lang') === 'zh');
toggle.hidden = false;
toggle.onclick = () => {
  const zh = root.lang !== 'zh';
  language(zh);
  const here = new URL(location.href);
  if (zh) here.searchParams.set('lang','zh');
  else here.searchParams.delete('lang');
  if (/^https?:$/.test(location.protocol)) history.replaceState(null,'',here);
};
