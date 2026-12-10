/* 写实图片覆盖层：在 art.js 之后加载。把一部分 CW.art 的矢量图换成 img/*.jpg；图片加载失败时自动退回矢量图。 */
(function () {
'use strict';
const CW = window.CW = window.CW || {}; const A = CW.art = CW.art || {};
const fb = window.__cwfb = window.__cwfb || {}; let n = 0;
const wrap = (src, svgFn, cls) => (...a) => { const id = 'f' + (++n); try { fb[id] = svgFn ? svgFn(...a) : ''; } catch (e) { fb[id] = ''; } return `<img class="cw-photo${cls ? ' ' + cls : ''}" src="${src}" alt="" style="width:100%;height:auto;display:block" onerror="this.outerHTML=(window.__cwfb||{})['${id}']||''">`; };
const M = {van: 'van', netbar: 'netbar', gate: 'gate', room3f: 'room3f', office: 'office', dawn: 'dawn', deal: 'deal', heTofu: 'tofu', family: 'family'};
for (const [k, f] of Object.entries(M)) A[k] = wrap(`img/${f}.jpg`, A[k]);
const cam0 = A.cam;
A.cam = state => wrap(`img/cam_${['sleep', 'stand', 'look', 'empty7'].includes(state) ? state : 'sleep'}.jpg`, () => cam0 ? cam0(state) : '')();
CW.photo = (name, cap) => `<span class="cw-ph"><img src="img/${name}.jpg" alt="" onerror="this.parentNode.style.display='none'">${cap ? `<i>${cap}</i>` : ''}</span>`;
})();
