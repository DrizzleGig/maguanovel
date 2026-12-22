'use strict';

// Keep old shared URLs useful without adding a second entry to browser history.
const home = document.querySelector('a');
const fragment = location.hash.slice(1);
const targets = {
  '#download': ['windows', 'mac', 'android', 'iphone', 'verify'],
  '#community': ['progress'],
  '#changelog': ['windows', 'mac', 'android', 'all'],
};
if (targets[home.hash]?.includes(fragment)) {
  home.hash = home.hash === '#changelog' ? 'changelog-' + fragment : fragment;
}
location.replace(home.href);
