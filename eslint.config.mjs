import globals from 'globals';
export default [
 {files:['js/**/*.js','sw.js'],languageOptions:{ecmaVersion:'latest',sourceType:'module',globals:{...globals.browser,...globals.serviceworker}},
  rules:{'no-undef':'error','no-unused-vars':['warn',{vars:'all',args:'none',caughtErrors:'none'}]}},
 {files:['tests/**/*.js'],languageOptions:{ecmaVersion:'latest',sourceType:'module',globals:{...globals.node,...globals.browser}}}
];
