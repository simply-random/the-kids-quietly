import legacy from '@vitejs/plugin-legacy';
import type { Plugin as PostcssPlugin } from 'postcss';
import type { PluginOption } from 'vite';

/**
 * Support for older browsers, such as the one in a Kindle. Three parts:
 * - oldBrowsers(): JavaScript from Chrome 64 on, plus a separate copy for anything older, which only those load.
 * - flexGapFallback: spacing for browsers that ignore `gap` between flex items (before Chrome 84).
 * - startupCheck(): marks those browsers, and shows what went wrong instead of a blank page.
 */
export function oldBrowsers(): PluginOption {
  return [
    legacy({
      targets: ['chrome >= 49', 'safari >= 9'],
      // Used by the app and missing from browsers that still take the main copy.
      modernPolyfills: [
        'es.array.at',
        'es.array.flat',
        'es.array.flat-map',
        'es.global-this',
        'es.object.from-entries',
        'es.object.has-own',
      ],
    }),
    startupCheck(),
  ];
}

/** Plain old JavaScript: it has to run where nothing else does. */
const STARTUP = `(function(d,w){
var r=d.getElementById('root'),f=d.createElement('div'),e='';
f.style.cssText='display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden';
f.appendChild(d.createElement('div'));f.appendChild(d.createElement('div'));
d.body.appendChild(f);if(f.scrollHeight!==1)d.documentElement.className+=' no-flex-gap';d.body.removeChild(f);
function note(m){if(m&&e.length<400)e+=m+'\\n'}
w.addEventListener('error',function(x){note(x.message)});
w.addEventListener('unhandledrejection',function(x){note(String(x.reason))});
setTimeout(function(){
if(r.firstChild)return;
function add(t,s){var p=d.createElement('p');p.style.cssText='margin:20px;line-height:1.5;'+s;p.appendChild(d.createTextNode(t));r.appendChild(p)}
add('Sorry, this browser could not open the app. Please try a phone, tablet or computer.','font-size:20px');
add('抱歉，这个浏览器打不开本应用。请换用手机、平板或电脑。','font-size:20px');
add(e+w.navigator.userAgent,'font-size:14px;word-wrap:break-word;white-space:pre-wrap');
},20000);
})(document,window)`;

function startupCheck(): PluginOption {
  return {
    name: 'startup-check',
    apply: 'build',
    transformIndexHtml: () => [{ tag: 'script', injectTo: 'body', children: STARTUP }],
  };
}

/** The last class of a selector: what `.card--read .answer` is a variant of. */
const target = (selector: string) => selector.match(/\.[\w-]+(?=[^.\w-]*$)/)?.[0] ?? selector;

/**
 * PostCSS: after each flex rule with a `gap`, adds the same spacing as margins under `.no-flex-gap`.
 * Works on one stylesheet at a time, so a rule that only changes `gap` must be in the file with its `display`.
 */
export const flexGapFallback: PostcssPlugin = {
  postcssPlugin: 'flex-gap-fallback',
  Once(root, { Rule, Declaration }) {
    const known = new Map<string, { flex: boolean; column: boolean; wrap: boolean }>();
    root.walkRules((rule) => {
      const value = (prop: string) =>
        rule.nodes.flatMap((n) => (n.type === 'decl' && n.prop === prop ? [n.value] : [])).pop();
      for (const selector of rule.selector.split(',').map((s) => s.trim())) {
        const before = known.get(selector) ?? known.get(target(selector)) ?? { flex: false, column: false, wrap: false };
        const display = value('display');
        const direction = value('flex-direction');
        const wrap = value('flex-wrap');
        const now = {
          flex: display ? display.endsWith('flex') : before.flex,
          column: direction ? direction.startsWith('column') : before.column,
          wrap: wrap ? wrap === 'wrap' : before.wrap,
        };
        known.set(selector, now);
        const gap = value('gap');
        if (!gap || !now.flex) continue;
        const spaced = now.wrap ? `${selector} > *` : `${selector} > * + *`;
        const margin = now.wrap
          ? [{ prop: 'margin', value: `calc(${gap} / 2)` }]
          : [
              { prop: 'margin-top', value: now.column ? gap : '0' },
              { prop: 'margin-left', value: now.column ? '0' : gap },
            ];
        const { source } = rule;
        rule.after(
          new Rule({
            selector: `.no-flex-gap ${spaced}`,
            source,
            nodes: margin.map((m) => new Declaration({ ...m, source })),
          }),
        );
      }
    });
  },
};
